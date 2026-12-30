import React, { useEffect, useRef, useState } from 'react';
import {
  AlarmClock,
  Bot,
  Camera,
  FileText,
  FlaskConical,
  Loader2,
  Send,
  ShieldAlert,
  Sparkles,
  Utensils,
} from 'lucide-react';
import { useGluco } from '../context/GlucoContext';

const PLACEHOLDERS = {
  ar: 'اسأل المساعد الصحي (عربي / EN / FR)...',
  en: 'Ask GlucoSafe AI Assistant in English...',
  fr: 'Posez votre question à GlucoSafe AI en français...',
};

const QUICK_PROMPTS = [
  { label: 'شرح التحاليل', prompt: 'اشرح لي نتيجة HbA1c 6.1%' },
  { label: 'تقرير ذكي للطبيب', prompt: 'لخّص حالتي هذا الأسبوع للطبيب' },
  { label: 'اقتراح وجبة', prompt: 'اقترح عشاءً مناسباً للسكري' },
  { label: 'المساعد الدوائي', prompt: 'ما هي مواعيد أدويتي اليوم؟' },
];

export const AiAssistantScreen: React.FC = () => {
  const { state, setAiLanguage, appendChatMessage, setActiveScreen } = useGluco();
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [state.chatMessages.length, sending]);

  const sendMessage = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || sending) return;

    setInput('');
    appendChatMessage({ role: 'user', text });
    setSending(true);

    try {
      const avg =
        state.readings.length > 0
          ? Math.round(
              state.readings.reduce((acc, r) => acc + r.value, 0) / state.readings.length,
            )
          : 124;
      const inRange = state.readings.filter(
        (r) => r.value >= state.targetLow && r.value <= state.targetHigh,
      ).length;
      const tir = state.readings.length
        ? Math.round((inRange / state.readings.length) * 100)
        : 82;
      const hba1c = `${((avg + 46.7) / 28.7).toFixed(1)}%`;

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          language: state.aiLanguage,
          history: state.chatMessages
            .filter((m) => !m.isError)
            .slice(-6)
            .map((m) => ({ role: m.role, text: m.text })),
          context: {
            name: state.patientName,
            diabetesType: state.diabetesType,
            doctorName: state.doctorName,
            latestGlucose: state.readings[0]?.value ?? 118,
            averageGlucose: avg,
            timeInRange: tir,
            estimatedHba1c: hba1c,
            recentReadings: state.readings.slice(0, 6).map((r) => ({
              value: r.value,
              context: r.context,
              timestamp: r.timestamp,
              symptoms: r.symptoms,
            })),
            recentMeals: state.meals.slice(0, 4).map((m) => ({
              name: m.type,
              calories: m.calories,
              carbs: m.carbs,
              glucoseDelta:
                m.glucoseBefore !== undefined && m.glucoseAfter !== undefined
                  ? `${m.glucoseBefore}→${m.glucoseAfter}`
                  : undefined,
            })),
            medications: state.medications.slice(0, 5).map((m) => ({
              name: m.name,
              dosage: m.dosage,
              status: m.status,
            })),
          },
        }),
      });

      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'تعذر الحصول على رد من المساعد الذكي.');
      }
      appendChatMessage({ role: 'assistant', text: data.reply });
    } catch (err) {
      appendChatMessage({
        role: 'assistant',
        text:
          err instanceof Error
            ? err.message
            : 'تعذر الاتصال بالمساعد الصحي الذكي حالياً. يرجى المحاولة لاحقاً.',
        isError: true,
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Title, Language Switcher & Disclaimer */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <h1 className="font-headline text-xl font-bold text-on-surface">
            المساعد الصحي الذكي
          </h1>
          <div className="flex items-center gap-1" role="group" aria-label="لغة المحادثة">
            {([
              { id: 'ar', label: 'العربية' },
              { id: 'en', label: 'EN' },
              { id: 'fr', label: 'FR' },
            ] as const).map((lang) => (
              <button
                key={lang.id}
                type="button"
                onClick={() => setAiLanguage(lang.id)}
                aria-pressed={state.aiLanguage === lang.id}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  state.aiLanguage === lang.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-lowest text-on-surface border border-outline-variant hover:border-primary'
                }`}
              >
                {lang.label}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 flex-wrap text-xs">
          <span className="font-semibold text-primary">
            مخصص لملفك: {state.diabetesType}
          </span>
          <span className="text-on-surface-variant">توجيه استرشادي — لا يغني عن الطبيب</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Pattern Analysis + Smart Tools */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* AI Pattern Detection Card */}
          <article className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-xs flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-primary-container text-on-primary-container flex items-center justify-center shrink-0">
                  <Sparkles className="w-4.5 h-4.5" />
                </div>
                <h2 className="font-title text-lg font-bold text-on-surface">
                  تحليل الأنماط والتوقعات
                </h2>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container text-xs font-semibold shrink-0">
                نمط متكرر
              </span>
            </header>

            <div className="flex flex-col gap-1.5 bg-surface-container-low rounded-xl p-3.5">
              <p className="text-sm text-on-surface leading-relaxed">
                <strong>ملاحظة الذكاء الاصطناعي:</strong> تكرر ارتفاع السكر بعد الغداء (180–205 mg/dL)
                خلال آخر 4 أيام عند تناول الأرز الأبيض.
              </p>
              <p className="text-xs text-on-surface-variant leading-relaxed">
                <strong>توقع استرشادي (غير تشخيصي):</strong> احتمال ارتفاع تدريجي خلال ساعتين بعد
                الوجبة القادمة ما لم يتم تقليل الكربوهيدرات.
              </p>
            </div>

            <div className="bg-error-container text-on-error-container rounded-xl p-3.5 flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold">مؤشر يستدعي الانتباه</p>
                <p className="text-xs mt-0.5 leading-relaxed">
                  رُصد هبوط ليلي متكرر (62 mg/dL). يُنصح بمشاركة هذا التقرير مع{' '}
                  {state.doctorName} لمراجعة الجرعة الليلية.
                </p>
              </div>
            </div>
          </article>

          {/* Specialized AI Tools Grid */}
          <section className="flex flex-col gap-3" aria-labelledby="ai-tools-heading">
            <h2 id="ai-tools-heading" className="font-headline text-lg font-bold text-on-surface">
              أدوات المساعدة الذكية
            </h2>
            <div className="grid grid-cols-2 gap-2.5 items-stretch">
              <button
                type="button"
                onClick={() => sendMessage('اشرح لي نتيجة HbA1c 6.1%')}
                className="min-h-[58px] p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant flex items-center gap-2.5 text-start text-xs font-semibold text-on-surface hover:border-primary transition-colors"
              >
                <FlaskConical className="w-5 h-5 text-primary shrink-0" />
                <span>شرح التحاليل الطبية</span>
              </button>
              <button
                type="button"
                onClick={() => sendMessage('لخّص حالتي هذا الأسبوع للطبيب')}
                className="min-h-[58px] p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant flex items-center gap-2.5 text-start text-xs font-semibold text-on-surface hover:border-primary transition-colors"
              >
                <FileText className="w-5 h-5 text-primary shrink-0" />
                <span>ملخص ذكي للطبيب</span>
              </button>
              <button
                type="button"
                onClick={() => sendMessage('ما هي مواعيد أدويتي اليوم؟')}
                className="min-h-[58px] p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant flex items-center gap-2.5 text-start text-xs font-semibold text-on-surface hover:border-primary transition-colors"
              >
                <AlarmClock className="w-5 h-5 text-primary shrink-0" />
                <span>التذكير الذكي</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveScreen('nutrition')}
                className="min-h-[58px] p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant flex items-center gap-2.5 text-start text-xs font-semibold text-on-surface hover:border-primary transition-colors"
              >
                <Utensils className="w-5 h-5 text-primary shrink-0" />
                <span>تحليل صورة الوجبة</span>
              </button>
            </div>
          </section>
        </div>

        {/* Smart Conversation Box */}
        <section
          className="lg:col-span-7 bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 lg:p-5 flex flex-col gap-4 lg:min-h-[540px]"
          aria-label="المحادثة الذكية"
        >
          <div className="flex-1 flex flex-col gap-3 max-h-[420px] lg:max-h-[460px] overflow-y-auto px-1">
            {state.chatMessages.map((msg) =>
              msg.role === 'user' ? (
                <div
                  key={msg.id}
                  className="self-start max-w-[85%] rounded-2xl rounded-tr-sm bg-primary text-on-primary px-4 py-2.5"
                >
                  <p className="text-sm leading-relaxed">{msg.text}</p>
                </div>
              ) : (
                <div
                  key={msg.id}
                  className={`self-end max-w-[90%] rounded-2xl rounded-tl-sm border px-4 py-3 flex flex-col gap-1.5 ${
                    msg.isError
                      ? 'bg-error-container/70 border-error/40 text-on-error-container'
                      : 'bg-surface-container-low border-outline-variant text-on-surface'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-primary">
                    <Bot className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-xs font-semibold">مساعد GlucoSafe</span>
                  </div>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                </div>
              ),
            )}

            {sending && (
              <div className="self-end rounded-2xl bg-surface-container-low border border-outline-variant px-4 py-3 inline-flex items-center gap-2 text-xs text-primary font-semibold">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>جاري تحليل بياناتك وإعداد الإجابة...</span>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Specialized Prompts */}
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q.label}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(q.prompt)}
                className="px-3 py-1.5 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold hover:bg-secondary-container disabled:opacity-50 transition-colors whitespace-nowrap"
              >
                {q.label}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="flex items-center gap-2 pt-3 border-t border-outline-variant/60"
          >
            <button
              type="button"
              onClick={() => setActiveScreen('nutrition')}
              aria-label="تحليل وجبة بالصورة"
              className="w-10 h-10 rounded-xl bg-surface-container-low text-primary flex items-center justify-center shrink-0 hover:bg-primary-container transition-colors"
            >
              <Camera className="w-4.5 h-4.5" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={PLACEHOLDERS[state.aiLanguage]}
              dir={state.aiLanguage === 'ar' ? 'rtl' : 'ltr'}
              className="flex-1 min-w-0 rounded-xl border border-outline-variant bg-surface-container-low px-3.5 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="إرسال"
              className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0 hover:bg-primary-vivid disabled:opacity-50 transition-colors"
            >
              <Send className="w-4.5 h-4.5" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
