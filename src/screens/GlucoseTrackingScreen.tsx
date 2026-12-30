import React, { useMemo, useState } from 'react';
import { Bluetooth, Save, TriangleAlert, X } from 'lucide-react';
import { GlucoseChart } from '../components/GlucoseChart';
import { ModalWrapper } from '../components/SharedModals';
import { getGlucoseSeverity, getSeverityLabelAr, useGluco } from '../context/GlucoContext';
import {
  MONTHLY_CHART_POINTS_DEFAULT,
  READING_CONTEXTS,
  SYMPTOM_OPTIONS,
  WEEKLY_CHART_POINTS_DEFAULT,
} from '../data/seed';
import type { GlucoseContextTag } from '../types/gluco';

export const GlucoseTrackingScreen: React.FC = () => {
  const { state, addGlucoseReading, setActiveScreen } = useGluco();
  const [valueInput, setValueInput] = useState('132');
  const [context, setContext] = useState<GlucoseContextTag>('قبل الأكل');
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [chartMode, setChartMode] = useState<'weekly' | 'monthly'>('weekly');
  const [hypoModalOpen, setHypoModalOpen] = useState(false);

  const hypoReadings = useMemo(
    () => state.readings.filter((r) => r.value < state.targetLow),
    [state.readings, state.targetLow],
  );

  const chartPoints = useMemo(() => {
    if (chartMode === 'monthly') return MONTHLY_CHART_POINTS_DEFAULT;
    const pts = [...WEEKLY_CHART_POINTS_DEFAULT];
    if (state.readings[0]) {
      pts[pts.length - 1] = { ...pts[pts.length - 1], value: state.readings[0].value };
    }
    return pts;
  }, [chartMode, state.readings]);

  const toggleSymptom = (sym: string) => {
    setSymptoms((prev) =>
      prev.includes(sym) ? prev.filter((item) => item !== sym) : [...prev, sym],
    );
  };

  const handleSave = () => {
    const parsed = Number(valueInput);
    if (!Number.isFinite(parsed) || parsed < 20 || parsed > 600) return;
    addGlucoseReading(parsed, context, symptoms, 'إدخال يدوي');
    setSymptoms([]);
  };

  const latestHypo = hypoReadings[0];

  return (
    <div className="flex flex-col gap-5">
      {/* Page Title & Bluetooth Trigger */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <h1 className="font-headline text-xl font-bold text-on-surface">
          قياس السكر التفصيلي
        </h1>
        <button
          type="button"
          onClick={() => setActiveScreen('devices')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold hover:bg-secondary-container transition-colors whitespace-nowrap"
        >
          <Bluetooth className="w-3.5 h-3.5" />
          <span>مزامنة Bluetooth</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Manual Entry + Alert Column */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Manual Entry & Symptom Logging Card */}
          <article className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-xs flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-title text-lg font-bold text-on-surface">
                تسجيل قراءة جديدة
              </h2>
              <span className="text-xs text-on-surface-variant">تلقائي: الآن</span>
            </header>

            <div className="flex items-center gap-3 bg-surface-container-low rounded-xl p-3.5">
              <label htmlFor="manual-glucose" className="text-sm font-semibold text-on-surface shrink-0">
                القيمة
              </label>
              <input
                id="manual-glucose"
                type="number"
                min={20}
                max={600}
                value={valueInput}
                onChange={(e) => setValueInput(e.target.value)}
                dir="ltr"
                className="flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-2 font-mono text-xl font-bold text-primary text-center tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
              <span className="font-mono text-xs text-on-surface-variant shrink-0">mg/dL</span>
            </div>

            {/* Context Selector */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-on-surface">تصنيف القراءة</span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="تصنيف القراءة">
                {READING_CONTEXTS.map((ctx) => {
                  const active = context === ctx;
                  return (
                    <button
                      key={ctx}
                      type="button"
                      onClick={() => setContext(ctx)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      {ctx}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Symptoms Selector */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-on-surface">
                الأعراض المصاحبة (اختياري)
              </span>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="الأعراض المصاحبة">
                {SYMPTOM_OPTIONS.map((sym) => {
                  const active = symptoms.includes(sym);
                  return (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => toggleSymptom(sym)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-secondary-container text-on-secondary-container'
                          : 'bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary'
                      }`}
                    >
                      {sym}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleSave}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-vivid transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>حفظ القراءة وتصنيفها</span>
            </button>
          </article>

          {/* Unusual Reading & Hypoglycemia Log Alert */}
          {latestHypo && (
            <article className="bg-error-container text-on-error-container rounded-2xl border border-error p-4 flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <TriangleAlert className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-bold">
                    تنبيه قراءة غير معتادة ونوبة انخفاض
                  </h2>
                  <p className="text-xs mt-1 leading-relaxed">
                    تم رصد هبوط حاد{' '}
                    <span className="font-mono font-bold tabular-nums" dir="ltr">
                      {latestHypo.value} mg/dL
                    </span>{' '}
                    ({latestHypo.timestamp}) — يرجى التحقق.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 flex-wrap">
                <button
                  type="button"
                  onClick={() => setHypoModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-error text-on-error text-xs font-semibold hover:opacity-90 transition-opacity"
                >
                  سجل نوبات الانخفاض ({hypoReadings.length})
                </button>
                <span className="text-xs opacity-90">تم التحقق: إعادة القياس مطلوبة</span>
              </div>
            </article>
          )}
        </div>

        {/* Chart + Detailed Readings Log Column */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Weekly & Monthly Chart */}
          <article className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-3">
              <h2 className="font-title text-lg font-bold text-on-surface">
                الرسم البياني للسكر
              </h2>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setChartMode('weekly')}
                  aria-pressed={chartMode === 'weekly'}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    chartMode === 'weekly'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                  }`}
                >
                  أسبوعي
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('monthly')}
                  aria-pressed={chartMode === 'monthly'}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                    chartMode === 'monthly'
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                  }`}
                >
                  شهري
                </button>
              </div>
            </header>

            <GlucoseChart
              points={chartPoints}
              targetLow={state.targetLow}
              targetHigh={state.targetHigh}
              heightClass="h-40"
            />
          </article>

          {/* Detailed Readings Log */}
          <section className="flex flex-col gap-3" aria-labelledby="log-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="log-heading" className="font-headline text-lg font-bold text-on-surface">
                سجل القراءات ({state.readings.length})
              </h2>
              <span className="text-xs text-on-surface-variant">مصنفة حسب خطة الطبيب</span>
            </div>

            <div className="flex flex-col gap-2.5">
              {state.readings.map((r) => {
                const sev = getGlucoseSeverity(r.value, state.targetLow, state.targetHigh);
                const badgeCls =
                  sev === 'low'
                    ? 'bg-error-container text-on-error-container'
                    : sev === 'high'
                      ? 'bg-warning-container text-on-warning-container'
                      : 'bg-success-container text-on-success-container';

                return (
                  <div
                    key={r.id}
                    className={`bg-surface-container-lowest rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                      sev === 'low' ? 'border-error' : 'border-outline-variant'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`min-w-[60px] text-center px-3 py-1.5 rounded-xl font-mono text-lg font-bold tabular-nums shrink-0 ${badgeCls}`}
                        dir="ltr"
                      >
                        {r.value}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-on-surface truncate">
                          {r.note && r.context !== 'فجراً (نوبة انخفاض)' ? r.note : r.context}
                        </p>
                        <p className="text-xs text-on-surface-variant truncate">
                          {r.timestamp} • {r.source}
                          {r.symptoms.length > 0 ? ` • أعراض: ${r.symptoms.join('، ')}` : ''}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${badgeCls}`}
                    >
                      {getSeverityLabelAr(sev)}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Hypoglycemia Episodes Modal */}
      <ModalWrapper open={hypoModalOpen} onClose={() => setHypoModalOpen(false)} variant="sheet">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-error">
            سجل نوبات انخفاض السكر
          </h2>
          <button
            type="button"
            onClick={() => setHypoModalOpen(false)}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {hypoReadings.map((r, idx) => (
            <div
              key={r.id}
              className={`p-3.5 rounded-xl flex items-center justify-between gap-3 ${
                idx === 0
                  ? 'bg-error-container text-on-error-container'
                  : 'bg-surface-container-low text-on-surface'
              }`}
            >
              <div>
                <p className="text-sm font-semibold">{r.timestamp}</p>
                <p className="text-xs opacity-90 mt-0.5">
                  {r.symptoms.length > 0 ? `الأعراض: ${r.symptoms.join('، ')}` : r.context}
                  {r.note ? ` • ${r.note}` : ''}
                </p>
              </div>
              <span
                className={`font-mono text-lg font-bold tabular-nums shrink-0 ${
                  idx === 0 ? '' : 'text-error'
                }`}
                dir="ltr"
              >
                {r.value}
              </span>
            </div>
          ))}
        </div>
      </ModalWrapper>
    </div>
  );
};
