import React, { useMemo, useState } from 'react';
import { Check, CheckCircle2, RefreshCw, Shield, ShieldCheck, Syringe } from 'lucide-react';
import { useGluco } from '../context/GlucoContext';
import { COMMON_MEAL_PRESETS, INJECTION_SITES } from '../data/seed';

export const InsulinMedicationsScreen: React.FC = () => {
  const { state, confirmMedication, logInsulinDose, setInjectionSite } = useGluco();
  const [carbs, setCarbs] = useState('45');
  const [currentBg, setCurrentBg] = useState(String(state.readings[0]?.value ?? 190));
  const [justLoggedDose, setJustLoggedDose] = useState<string | null>(null);

  const calculation = useMemo(() => {
    const c = Math.max(0, Number(carbs) || 0);
    const bg = Math.max(40, Number(currentBg) || state.targetBgForCalc);
    const mealDose = c / state.carbRatio;
    const corrDose = Math.max(0, (bg - state.targetBgForCalc) / state.correctionFactor);
    const net = Math.max(0, mealDose + corrDose - state.activeInsulinIob);
    const rounded = Math.round(net * 2) / 2;
    return {
      mealDose,
      corrDose,
      rounded,
    };
  }, [carbs, currentBg, state.carbRatio, state.correctionFactor, state.targetBgForCalc, state.activeInsulinIob]);

  const handleLogDose = () => {
    logInsulinDose(calculation.rounded);
    setJustLoggedDose(calculation.rounded.toFixed(1));
    window.setTimeout(() => setJustLoggedDose(null), 2600);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Page Title & Doctor Plan Verification */}
      <div className="flex flex-col gap-1">
        <h1 className="font-headline text-xl font-bold text-on-surface">
          الأدوية وحاسبة الأنسولين
        </h1>
        <div className="inline-flex items-center gap-1.5 text-primary text-xs font-semibold">
          <ShieldCheck className="w-4 h-4 shrink-0" />
          <span>إعدادات الجرعات معتمدة من {state.doctorName}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Calculator Column */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <article className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-xs flex flex-col gap-4">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-title text-lg font-bold text-on-surface">
                حاسبة الأنسولين والكربوهيدرات
              </h2>
              <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold">
                نوفورابيد
              </span>
            </header>

            {/* Doctor Fixed Ratios Info Strip */}
            <div className="grid grid-cols-3 gap-2 bg-surface-container-low rounded-xl p-3 text-center">
              <div>
                <p className="text-xs text-on-surface-variant">معامل الكارب</p>
                <p className="font-mono text-sm font-bold text-on-surface tabular-nums mt-0.5" dir="ltr">
                  1 : {state.carbRatio}g
                </p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant">معامل التصحيح</p>
                <p className="font-mono text-sm font-bold text-on-surface tabular-nums mt-0.5" dir="ltr">
                  1 : {state.correctionFactor}
                </p>
              </div>
              <div>
                <p className="text-xs text-on-surface-variant">السكر المستهدف</p>
                <p className="font-mono text-sm font-bold text-on-surface tabular-nums mt-0.5" dir="ltr">
                  {state.targetBgForCalc}
                </p>
              </div>
            </div>

            {/* Calculator Inputs */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="carbs-input" className="text-xs font-semibold text-on-surface">
                  الكربوهيدرات (غرام)
                </label>
                <input
                  id="carbs-input"
                  type="number"
                  min={0}
                  max={300}
                  value={carbs}
                  onChange={(e) => setCarbs(e.target.value)}
                  dir="ltr"
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-mono text-xl font-bold text-on-surface text-center tabular-nums focus:outline-none focus:border-primary"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="curr-bg-input" className="text-xs font-semibold text-on-surface">
                  السكر الحالي (mg/dL)
                </label>
                <input
                  id="curr-bg-input"
                  type="number"
                  min={40}
                  max={500}
                  value={currentBg}
                  onChange={(e) => setCurrentBg(e.target.value)}
                  dir="ltr"
                  className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-3 py-2.5 font-mono text-xl font-bold text-on-surface text-center tabular-nums focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            {/* Quick Iraqi / Arab Meal Presets */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-on-surface-variant">إضافة سريعة من الأكلات الشائعة:</span>
              <div className="flex flex-wrap gap-2">
                {COMMON_MEAL_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setCarbs(String(preset.carbs))}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors whitespace-nowrap ${
                      Number(carbs) === preset.carbs
                        ? 'bg-primary-container text-on-primary-container border-primary'
                        : 'bg-surface-container-low text-on-surface border-outline-variant hover:border-primary'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Insulin (IOB) Safety Guard */}
            <div className="bg-warning-container text-on-warning-container rounded-xl p-3.5 flex items-start gap-2.5">
              <Shield className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="flex flex-col gap-0.5">
                <p className="text-xs font-bold">حماية الأنسولين النشط (IOB)</p>
                <p className="text-xs leading-relaxed">
                  يوجد {state.activeInsulinIob.toFixed(1)} وحدة أنسولين نشط من جرعة سابقة — تم
                  خصمها تلقائياً لمنع التصحيح المتكرر غير الآمن.
                </p>
              </div>
            </div>

            {/* Calculated Result Box */}
            <div className="bg-primary-container text-on-primary-container rounded-xl p-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-bold">الجرعة المقترحة</p>
                <p className="text-xs mt-0.5 opacity-90 tabular-nums">
                  الوجبة {calculation.mealDose.toFixed(1)} + تصحيح {calculation.corrDose.toFixed(1)} − نشط{' '}
                  {state.activeInsulinIob.toFixed(1)}
                </p>
              </div>
              <div className="flex items-baseline gap-1.5" dir="ltr">
                <span className="font-mono text-4xl font-bold tabular-nums leading-none">
                  {calculation.rounded.toFixed(1)}
                </span>
                <span className="text-xs font-semibold">وحدة</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogDose}
              className={`w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-semibold transition-colors ${
                justLoggedDose
                  ? 'bg-success text-on-success'
                  : 'bg-primary text-on-primary hover:bg-primary-vivid'
              }`}
            >
              {justLoggedDose ? (
                <>
                  <CheckCircle2 className="w-4.5 h-4.5" />
                  <span>تم تسجيل {justLoggedDose} وحدة بنجاح</span>
                </>
              ) : (
                <>
                  <Syringe className="w-4.5 h-4.5" />
                  <span>تسجيل الجرعة الآن</span>
                </>
              )}
            </button>
          </article>
        </div>

        {/* Site Rotation + Schedule Column */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Injection Site Rotation Card */}
          <article className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 flex flex-col gap-3.5">
            <header className="flex items-center justify-between gap-2">
              <h2 className="font-title text-lg font-bold text-on-surface">
                تذكير وتدوير موضع الحقن
              </h2>
              <RefreshCw className="w-5 h-5 text-primary shrink-0" />
            </header>
            <p className="text-xs text-on-surface-variant">
              الموضع الموصى به للجرعة القادمة (لتجنب تليف الجلد):
            </p>
            <div className="grid grid-cols-2 gap-2">
              {INJECTION_SITES.map((site) => {
                const active = state.injectionSite === site;
                return (
                  <button
                    key={site}
                    type="button"
                    onClick={() => setInjectionSite(site)}
                    aria-pressed={active}
                    className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary'
                    }`}
                  >
                    {site}
                  </button>
                );
              })}
            </div>
          </article>

          {/* Patient Medications & Reminders List */}
          <section className="flex flex-col gap-3" aria-labelledby="medlist-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="medlist-heading" className="font-headline text-lg font-bold text-on-surface">
                جدول الأدوية والأنسولين
              </h2>
              <span className="text-xs font-semibold text-primary">التنبيهات مفعّلة</span>
            </div>

            <div className="flex flex-col gap-2.5">
              {state.medications.map((med) => (
                <div
                  key={med.id}
                  className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-on-surface truncate">{med.name}</p>
                    <p className="text-xs text-on-surface-variant truncate mt-0.5">
                      {med.subtitle}
                    </p>
                  </div>

                  {med.status === 'taken' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-xs font-semibold shrink-0">
                      <Check className="w-3.5 h-3.5" />
                      <span>تم الأخذ</span>
                    </span>
                  ) : med.status === 'upcoming' ? (
                    <button
                      type="button"
                      onClick={() => confirmMedication(med.id)}
                      className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary-container text-xs font-semibold hover:bg-secondary-container transition-colors shrink-0"
                    >
                      تسجيل
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => confirmMedication(med.id)}
                      className="px-2.5 py-1 rounded-full bg-surface-container-low text-on-surface-variant text-xs font-semibold hover:bg-primary-container hover:text-on-primary-container transition-colors shrink-0"
                    >
                      مجدول
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
