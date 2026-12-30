import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Bluetooth,
  Check,
  CheckCircle2,
  Info,
  MessageSquare,
  Pill,
  PlusCircle,
  QrCode,
  Stethoscope,
  Syringe,
  TriangleAlert,
} from 'lucide-react';
import { GlucoseChart } from '../components/GlucoseChart';
import { QuickLogModal, ReportQrModal } from '../components/SharedModals';
import { getGlucoseSeverity, getSeverityLabelAr, useGluco } from '../context/GlucoContext';
import { RANGE_STATS_MAP, WEEKLY_CHART_POINTS_DEFAULT } from '../data/seed';

export const PatientHomeScreen: React.FC = () => {
  const { state, confirmMedication, setActiveScreen } = useGluco();
  const [range, setRange] = useState<'7' | '30' | '90'>('7');
  const [logOpen, setLogOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);

  const latest = state.readings[0];
  const latestVal = latest?.value ?? 118;
  const severity = getGlucoseSeverity(latestVal, state.targetLow, state.targetHigh);
  const connectedDevice = state.savedDevices.find((d) => d.connected);

  const stats = useMemo(() => {
    const base = RANGE_STATS_MAP[range];
    if (range === '7' && state.readings.length > 0) {
      const sum = state.readings.reduce((acc, r) => acc + r.value, 0);
      const avg = Math.round(sum / state.readings.length);
      const inRange = state.readings.filter(
        (r) => r.value >= state.targetLow && r.value <= state.targetHigh,
      ).length;
      const high = state.readings.filter((r) => r.value > state.targetHigh).length;
      const low = state.readings.filter((r) => r.value < state.targetLow).length;
      const total = state.readings.length;
      const inPct = Math.round((inRange / total) * 100);
      const highPct = Math.round((high / total) * 100);
      const lowPct = Math.max(0, 100 - inPct - highPct);
      const hba1c = ((avg + 46.7) / 28.7).toFixed(1) + '%';
      return {
        avg,
        tir: inPct,
        high: highPct,
        low: lowPct,
        hba1c,
        count: total + (base.count - 7),
      };
    }
    return base;
  }, [range, state.readings, state.targetLow, state.targetHigh]);

  const weeklyPoints = useMemo(() => {
    const pts = [...WEEKLY_CHART_POINTS_DEFAULT];
    if (latest) {
      pts[pts.length - 1] = { ...pts[pts.length - 1], value: latest.value };
    }
    return pts;
  }, [latest]);

  // Calculate marker position along the 3-band target bar (40–220 mg/dL)
  const markerPct = Math.max(4, Math.min(96, ((latestVal - 40) / 180) * 100));

  const badgeStyle =
    severity === 'low'
      ? 'bg-error-container text-on-error-container'
      : severity === 'high'
        ? 'bg-warning-container text-on-warning-container'
        : 'bg-success-container text-on-success-container';

  const heroValColor =
    severity === 'low'
      ? 'text-error'
      : severity === 'high'
        ? 'text-warning'
        : 'text-primary';

  const todayMeds = state.medications.slice(0, 2);

  return (
    <div className="flex flex-col gap-5">
      {/* Bluetooth & Offline Sync Status Row */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <button
          type="button"
          onClick={() => setActiveScreen('devices')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold hover:bg-secondary-container transition-colors whitespace-nowrap"
        >
          <Bluetooth className="w-3.5 h-3.5" />
          <span>{connectedDevice ? `${connectedDevice.name.split(' ')[0]} متصل` : 'ربط جهاز قياس'}</span>
        </button>

        <span className="inline-flex items-center gap-2 text-xs text-on-surface-variant">
          <span className="w-2 h-2 rounded-full bg-success shrink-0" aria-hidden="true" />
          <span>محفوظ محلياً • يعمل دون إنترنت</span>
        </span>
      </div>

      {/* Main Responsive Grid: Single column on mobile, balanced 2-column on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Right Column (Primary Focus in RTL): Hero Latest Reading + Weekly Chart */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Hero Card: Latest Glucose & Quick Log */}
          <article className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 shadow-xs flex flex-col gap-4">
            <header className="flex items-center justify-between gap-3">
              <div>
                <h1 className="font-headline text-xl font-bold text-on-surface">
                  آخر قراءة سكر
                </h1>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  {latest ? `${latest.context} • ${latest.timestamp}` : 'لا توجد قراءات بعد'}
                </p>
              </div>
              <span
                role="status"
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold shrink-0 ${badgeStyle}`}
              >
                {severity === 'low' ? (
                  <AlertCircle className="w-3.5 h-3.5" />
                ) : severity === 'high' ? (
                  <TriangleAlert className="w-3.5 h-3.5" />
                ) : (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                )}
                <span>{getSeverityLabelAr(severity)}</span>
              </span>
            </header>

            <div className="flex items-center justify-between gap-4 bg-surface-container-low rounded-xl p-4">
              <div className="flex items-baseline gap-2" dir="ltr">
                <span className={`font-mono text-4xl font-bold tabular-nums leading-none ${heroValColor}`}>
                  {latestVal}
                </span>
                <span className="font-mono text-xs font-medium text-on-surface-variant">
                  mg/dL
                </span>
              </div>
              <div className="text-end">
                <p className="text-xs font-semibold text-on-surface-variant">النطاق المستهدف</p>
                <p className="font-mono text-sm font-semibold text-on-surface tabular-nums mt-0.5" dir="ltr">
                  {state.targetLow} – {state.targetHigh}
                </p>
              </div>
            </div>

            {/* Target Range Visual Bar with Dynamic Indicator */}
            <div className="flex flex-col gap-1.5">
              <div className="relative h-2.5 w-full rounded-full bg-surface-container flex overflow-visible">
                <div className="w-1/5 bg-error-container rounded-s-full" />
                <div className="w-3/5 bg-success" />
                <div className="w-1/5 bg-warning-container rounded-e-full" />
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-on-surface border-2 border-surface-container-lowest shadow-sm transition-all duration-200"
                  style={{ left: `${markerPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-on-surface-variant tabular-nums">
                <span>منخفض &lt;{state.targetLow}</span>
                <span>مستهدف {state.targetLow}–{state.targetHigh}</span>
                <span>مرتفع &gt;180</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setLogOpen(true)}
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-vivid focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary transition-colors"
            >
              <PlusCircle className="w-4.5 h-4.5" />
              <span>تسجيل قراءة جديدة</span>
            </button>
          </article>

          {/* Weekly Glucose Chart */}
          <article className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 flex flex-col gap-4">
            <header className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-title text-lg font-bold text-on-surface">
                  تغير السكر الأسبوعي
                </h2>
                <p className="text-xs text-on-surface-variant">مرّر أو انقر على أي نقطة لعرض القيمة</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveScreen('glucose')}
                className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
              >
                التفاصيل ←
              </button>
            </header>
            <GlucoseChart
              points={weeklyPoints}
              targetLow={state.targetLow}
              targetHigh={state.targetHigh}
            />
          </article>
        </div>

        {/* Left Column (Secondary Focus in RTL): Averages, Meds, Doctor Note */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Averages, Time-in-Range & Estimated HbA1c */}
          <section className="flex flex-col gap-3" aria-labelledby="stats-heading">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 id="stats-heading" className="font-headline text-lg font-bold text-on-surface">
                ملخص المتوسطات
              </h2>
              <div className="flex items-center gap-1" role="group" aria-label="الفترة الزمنية">
                {(['7', '30', '90'] as const).map((days) => (
                  <button
                    key={days}
                    type="button"
                    onClick={() => setRange(days)}
                    aria-pressed={range === days}
                    className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                      range === days
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container-lowest text-on-surface border border-outline-variant hover:border-primary'
                    }`}
                  >
                    {days === '7' ? '7 أيام' : days === '30' ? '30 يوماً' : '90 يوماً'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 items-stretch">
              <article className="h-full bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 flex flex-col justify-between gap-1.5">
                <span className="text-xs text-on-surface-variant">متوسط السكر</span>
                <div className="flex items-baseline gap-1" dir="ltr">
                  <span className="font-mono text-2xl font-bold text-on-surface tabular-nums">
                    {stats.avg}
                  </span>
                  <span className="font-mono text-xs text-on-surface-variant">mg/dL</span>
                </div>
                <span className="text-xs font-semibold text-success tabular-nums">
                  {stats.tir}% ضمن النطاق
                </span>
              </article>

              <article className="h-full bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 flex flex-col justify-between gap-1.5">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs text-on-surface-variant">HbA1c (تقديري)</span>
                  <Info className="w-3.5 h-3.5 text-primary shrink-0" />
                </div>
                <div className="flex items-baseline gap-1" dir="ltr">
                  <span className="font-mono text-2xl font-bold text-primary tabular-nums">
                    {stats.hba1c}
                  </span>
                </div>
                <span className="text-xs text-on-surface-variant">بناءً على متوسط القراءات</span>
              </article>
            </div>

            {/* Range Distribution Bar */}
            <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-on-surface">توزيع القراءات</span>
                <span className="text-xs text-on-surface-variant tabular-nums">
                  {stats.count} قراءة
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full overflow-hidden flex gap-1">
                <div className="bg-success rounded-full transition-all duration-300" style={{ width: `${stats.tir}%` }} />
                <div className="bg-warning rounded-full transition-all duration-300" style={{ width: `${stats.high}%` }} />
                <div className="bg-error rounded-full transition-all duration-300" style={{ width: `${stats.low}%` }} />
              </div>
              <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant tabular-nums">
                <span>مستهدف {stats.tir}%</span>
                <span>مرتفع {stats.high}%</span>
                <span>منخفض {stats.low}%</span>
              </div>
            </div>
          </section>

          {/* Today's Insulin & Medications */}
          <section className="flex flex-col gap-3" aria-labelledby="meds-heading">
            <div className="flex items-center justify-between gap-2">
              <h2 id="meds-heading" className="font-headline text-lg font-bold text-on-surface">
                الأنسولين والأدوية اليوم
              </h2>
              <button
                type="button"
                onClick={() => setActiveScreen('meds')}
                className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
              >
                حاسبة الأنسولين
              </button>
            </div>

            <div className="flex flex-col gap-2.5">
              {todayMeds.map((med) => {
                const isTaken = med.status === 'taken';
                return (
                  <div
                    key={med.id}
                    className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                            isTaken
                              ? 'bg-success-container text-on-success-container'
                              : 'bg-primary-container text-on-primary-container'
                          }`}
                        >
                          {med.kind === 'insulin-rapid' ? (
                            <Syringe className="w-4.5 h-4.5" />
                          ) : (
                            <Pill className="w-4.5 h-4.5" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-on-surface truncate">
                            {med.name}
                          </p>
                          <p className="text-xs text-on-surface-variant truncate">
                            {med.subtitle}
                          </p>
                        </div>
                      </div>

                      {isTaken ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-success-container text-on-success-container text-xs font-semibold shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          <span>تم الأخذ</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => confirmMedication(med.id)}
                          className="px-3 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-semibold hover:bg-primary-vivid transition-colors shrink-0 whitespace-nowrap"
                        >
                          تأكيد الجرعة
                        </button>
                      )}
                    </div>

                    {med.siteNote && !isTaken && (
                      <p className="text-xs text-on-surface-variant bg-surface-container-low rounded-lg px-3 py-2">
                        {med.siteNote}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Doctor Note Card */}
          <article className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-5 flex flex-col gap-3.5">
            <header className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-title text-lg font-bold text-on-surface">توجيهات الطبيب</h2>
                <p className="text-xs text-on-surface-variant">
                  {state.doctorName} • {state.doctorSpecialty}
                </p>
              </div>
              <Stethoscope className="w-6 h-6 text-primary shrink-0" />
            </header>

            <p className="text-sm text-on-surface leading-relaxed">{state.doctorDirective}</p>

            <footer className="flex items-center gap-2.5 pt-3 border-t border-outline-variant/60 flex-wrap">
              <button
                type="button"
                onClick={() => setActiveScreen('ai')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-semibold hover:bg-secondary-container transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>مراسلة المساعد / الطبيب</span>
              </button>
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container transition-colors whitespace-nowrap"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>رمز QR للتقرير</span>
              </button>
            </footer>
          </article>
        </div>
      </div>

      <QuickLogModal open={logOpen} onClose={() => setLogOpen(false)} />
      <ReportQrModal open={qrOpen} onClose={() => setQrOpen(false)} />
    </div>
  );
};
