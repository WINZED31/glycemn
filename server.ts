import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY is not configured');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getUpstreamErrorDetails(error: unknown): { status: number; message: string } {
  const err = error as { status?: number; code?: number; message?: string };
  const rawMessage = err?.message || 'Unexpected Gemini API error';
  const status =
    typeof err?.status === 'number'
      ? err.status
      : typeof err?.code === 'number' && err.code >= 400 && err.code < 600
        ? err.code
        : rawMessage.includes('GEMINI_API_KEY')
          ? 503
          : rawMessage.includes('API_KEY_INVALID')
            ? 400
            : rawMessage.includes('PERMISSION_DENIED')
              ? 403
              : rawMessage.includes('RESOURCE_EXHAUSTED')
                ? 429
                : 500;
  return { status, message: rawMessage };
}

function formatArabicAiError(status: number, fallback: string): string {
  if (status === 503) {
    return 'مفتاح GEMINI_API_KEY غير مضاف بعد. يرجى إضافته من لوحة الإعدادات > الأسرار (Settings > Secrets) ثم إعادة المحاولة.';
  }
  if (status === 400 || status === 403) {
    return 'تعذر التحقق من مفتاح Gemini API. يرجى التأكد من صحته في الإعدادات > الأسرار (Settings > Secrets).';
  }
  if (status === 429) {
    return 'تم تجاوز حد الاستخدام الحالي لخدمة الذكاء الاصطناعي. يرجى الانتظار قليلاً أو مراجعة باقة المفتاح في Settings > Secrets.';
  }
  return fallback;
}

async function withAiRetry<T>(fn: () => Promise<T>, retries = 1): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      const { status } = getUpstreamErrorDetails(error);
      if (status < 500 || status === 503 || attempt === retries) {
        throw error;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw lastError;
}

interface PatientContextPayload {
  name?: string;
  diabetesType?: string;
  latestGlucose?: number;
  averageGlucose?: number;
  timeInRange?: number;
  estimatedHba1c?: string;
  recentReadings?: Array<{ value: number; context: string; timestamp: string; symptoms?: string[] }>;
  recentMeals?: Array<{ name: string; calories: number; carbs: number; glucoseDelta?: string }>;
  medications?: Array<{ name: string; dosage: string; status: string }>;
  doctorName?: string;
}

interface ChatRequestBody {
  message?: string;
  language?: 'ar' | 'en' | 'fr';
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  context?: PatientContextPayload;
}

interface MealAnalysisRequestBody {
  imageBase64?: string;
  mimeType?: string;
  note?: string;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const key = process.env.GEMINI_API_KEY?.trim();
    res.json({ ok: true, hasGeminiKey: Boolean(key && key !== 'MY_GEMINI_API_KEY') });
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    try {
      const body = req.body as ChatRequestBody;
      const message = typeof body?.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'يرجى كتابة سؤالك أولاً.' });
        return;
      }

      const lang = body.language === 'en' || body.language === 'fr' ? body.language : 'ar';
      const ctx = body.context ?? {};
      const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

      const langInstruction =
        lang === 'en'
          ? 'Respond strictly in clear, empathetic English.'
          : lang === 'fr'
            ? 'Répondez strictement en français clair et bienveillant.'
            : 'أجب باللغة العربية الفصحى الواضحة والبسيطة وبأسلوب داعم ومطمئن.';

      const contextSummary = JSON.stringify({
        patient: ctx.name ?? 'أحمد كريم',
        diabetesType: ctx.diabetesType ?? 'السكري النوع الثاني',
        doctor: ctx.doctorName ?? 'د. سارة المنصور',
        latestGlucoseMgDl: ctx.latestGlucose ?? 118,
        average7dMgDl: ctx.averageGlucose ?? 124,
        timeInRangePercent: ctx.timeInRange ?? 82,
        estimatedHbA1c: ctx.estimatedHba1c ?? '6.1%',
        recentReadings: (ctx.recentReadings ?? []).slice(0, 6),
        recentMeals: (ctx.recentMeals ?? []).slice(0, 4),
        medications: (ctx.medications ?? []).slice(0, 5),
      });

      const systemInstruction = [
        'You are the GlucoSafe AI Health Assistant supporting diabetes self-management.',
        langInstruction,
        'Base your response on the provided patient context (glucose readings, meals, medications, estimated HbA1c).',
        'Keep responses concise (3-5 clear sentences or short bullets) and practical.',
        'Always provide non-diagnostic guidance only: never prescribe or change insulin doses directly, and advise consulting the attending physician (e.g., Dr. Sara Al-Mansour) for any medication adjustment or concerning hypo/hyperglycemia pattern.',
        'Do not use markdown headers or code blocks.',
        `Patient context JSON: ${contextSummary}`,
      ].join('\n');

      const ai = getGeminiClient();

      const inputBlocks =
        history.length > 0
          ? [
              ...history.map((turn) =>
                turn.role === 'user'
                  ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: turn.text }] }
                  : { type: 'model_output' as const, content: [{ type: 'text' as const, text: turn.text }] },
              ),
              { type: 'user_input' as const, content: [{ type: 'text' as const, text: message }] },
            ]
          : message;

      const interaction = await withAiRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: inputBlocks,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: 'low' },
          store: false,
        }),
      );

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'لم يتم استلام رد نصي من المساعد الذكي.' });
        return;
      }

      res.json({ reply });
    } catch (error) {
      const { status, message } = getUpstreamErrorDetails(error);
      console.error('[/api/ai/chat] Error:', message);
      res.status(status).json({
        error: formatArabicAiError(
          status,
          'تعذر الاتصال بالمساعد الصحي الذكي حالياً. يرجى المحاولة مرة أخرى.',
        ),
        details: message,
      });
    }
  });

  app.post('/api/ai/analyze-meal', async (req: Request, res: Response) => {
    try {
      const body = req.body as MealAnalysisRequestBody;
      const imageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.trim() : 'image/jpeg';
      const note = typeof body?.note === 'string' ? body.note.trim() : '';

      if (!imageBase64) {
        res.status(400).json({ error: 'يرجى اختيار أو التقاط صورة للوجبة أولاً.' });
        return;
      }

      const ai = getGeminiClient();
      const interaction = await withAiRetry(() =>
        ai.interactions.create({
          model: 'gemini-helium',
          input: [
            {
              type: 'image',
              mime_type: mimeType,
              data: imageBase64,
            },
            {
              type: 'text',
              text: `حلل هذه الصورة لوجبة طعام لمريض بالسكري (النوع الثاني) وقدر المكونات والسعرات والكربوهيدرات والبروتين والدهون باللغة العربية.${note ? ` ملاحظة المريض: ${note}` : ''}`,
            },
          ],
          system_instruction:
            'You are a clinical nutrition estimator for GlucoSafe. Return conservative, realistic estimates in Arabic strictly matching the requested JSON schema. Include a short practical tip for minimizing post-meal glucose spikes.',
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                title: { type: 'string', description: 'Short Arabic meal name' },
                ingredients: {
                  type: 'string',
                  description: 'Estimated Arabic ingredients and gram portions separated by •',
                },
                calories: { type: 'integer', description: 'Estimated kcal' },
                carbs: { type: 'integer', description: 'Estimated carbohydrates in grams' },
                protein: { type: 'integer', description: 'Estimated protein in grams' },
                fat: { type: 'integer', description: 'Estimated fat in grams' },
                glycemicNote: {
                  type: 'string',
                  description: 'Short Arabic glycemic tip or swap suggestion',
                },
              },
              required: ['title', 'ingredients', 'calories', 'carbs', 'protein', 'fat', 'glycemicNote'],
            },
          },
        }),
      );

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: 'لم يتمكن المحلل من قراءة الصورة.' });
        return;
      }

      const parsed = JSON.parse(raw);
      res.json({ estimate: parsed });
    } catch (error) {
      const { status, message } = getUpstreamErrorDetails(error);
      console.error('[/api/ai/analyze-meal] Error:', message);
      res.status(status).json({
        error: formatArabicAiError(
          status,
          'تعذر تحليل صورة الوجبة حالياً. يمكنك تسجيلها يدوياً.',
        ),
        details: message,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GlucoSafe server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
