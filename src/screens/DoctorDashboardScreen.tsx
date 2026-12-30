import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  TriangleAlert,
  X,
} from 'lucide-react';
import { ModalWrapper } from '../components/SharedModals';
import { useGluco } from '../context/GlucoContext';
import type { DoctorPatient } from '../types/gluco';

interface DoctorDashboardScreenProps {
  linkModalOpen: boolean;
  onCloseLinkModal: () => void;
}

export const DoctorDashboardScreen: React.FC<DoctorDashboardScreenProps> = ({
  linkModalOpen,
  onCloseLinkModal,
}) => {
  const { state, sendDoctorDirective, linkNewPatient, showToast } = useGluco();
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'high' | 'stable'>('all');
  const [msgTarget, setMsgTarget] = useState<DoctorPatient | null>(null);
  const [msgText, setMsgText] = useState('');
  const [selectedPatient, setSelectedPatient] = useState<DoctorPatient | null>(null);
  const [linkCode, setLinkCode] = useState('GS-4920-IQ');
  const [permsOpen, setPermsOpen] = useState(false);

  const filteredPatients = useMemo(() => {
    const q = search.trim();
    return state.doctorPatients.filter((p) => {
      const matchSev = severityFilter === 'all' || p.severity === severityFilter;
      const matchQ = !q || p.name.includes(q) || p.diabetesType.includes(q);
      return matchSev && matchQ;
    });
  }, [state.doctorPatients, search, severityFilter]);

  const counts = useMemo(() => {
    const extraCrit = state.doctorPatients.filter((p) => p.severity === 'critical').length;
    const extraHigh = state.doctorPatients.filter((p) => p.severity === 'high').length;
    const extraStable = state.doctorPatients.filter((p) => p.severity === 'stable').length;
    return {
      total: 24 + state.doctorPatients.length,
      critical: 1 + extraCrit,
      high: 3 + extraHigh,
      stable: 20 + extraStable,
    };
  }, [state.doctorPatients]);

  const handleSendDirective = () => {
    if (!msgTarget || !msgText.trim()) return;
    sendDoctorDirective(msgTarget.id, msgText);
    setMsgText('');
    setMsgTarget(null);
  };

  const handleLinkPatient = () => {
    if (!linkCode.trim()) return;
    linkNewPatient(linkCode);
    setLinkCode('');
    onCloseLinkModal();
  };

  const handleBatchExport = () => {
    const header = 'الاسم,النوع,آخر قراءة (mg/dL),الحالة,HbA1c,ضمن النطاق %\n';
    const rows = state.doctorPatients
      .map(
        (p) =>
          `"${p.name}","${p.diabetesType}",${p.glucose},"${p.severity}","${p.hba1c}",${p.tirPercent}`,
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GlucoSafe-Clinic-Patients-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تصدير تقارير المرضى (CSV)');
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Page Title & Triage Summary Strip */}
      <section className="flex flex-col gap-3.5" aria-labelledby="clinic-title">
        <div className="flex items-center justify-between gap-3">
          <h1 id="clinic-title" className="font-headline text-xl font-bold text-on-surface">
            لوحة متابعة المرضى
          </h1>
          <span className="font-mono text-xs font-semibold text-on-surface-variant tabular-nums">
            {counts.total} مريضاً
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3 items-stretch">
          <button
            type="button"
            onClick={() => setSeverityFilter(severityFilter === 'critical' ? 'all' : 'critical')}
            className="h-full rounded-2xl bg-error-container text-on-error-container p-4 flex flex-col gap-1 text-start hover:opacity-90 transition-opacity"
          >
            <span className="text-xs font-semibold">حرج / منخفض</span>
            <span className="font-mono text-2xl font-bold tabular-nums">{counts.critical}</span>
          </button>
          <button
            type="button"
            onClick={() => setSeverityFilter(severityFilter === 'high' ? 'all' : 'high')}
            className="h-full rounded-2xl bg-warning-container text-on-warning-container p-4 flex flex-col gap-1 text-start hover:opacity-90 transition-opacity"
          >
            <span className="text-xs font-semibold">مرتفع</span>
            <span className="font-mono text-2xl font-bold tabular-nums">{counts.high}</span>
          </button>
          <button
            type="button"
            onClick={() => setSeverityFilter(severityFilter === 'stable' ? 'all' : 'stable')}
            className="h-full rounded-2xl bg-success-container text-on-success-container p-4 flex flex-col gap-1 text-start hover:opacity-90 transition-opacity"
          >
            <span className="text-xs font-semibold">مستقر</span>
            <span className="font-mono text-2xl font-bold tabular-nums">{counts.stable}</span>
          </button>
        </div>
      </section>

      {/* Search & Severity Filter Chips */}
      <section className="flex flex-col sm:flex-row sm:items-center gap-3" aria-label="تصفية المرضى">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-on-surface-variant absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث باسم المريض أو نوع السكري..."
            className="w-full rounded-xl border border-outline-variant bg-surface-container-lowest ps-10 pe-4 py-2.5 text-sm text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:border-primary"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap" role="group" aria-label="تصنيف الحالة">
          {([
            { id: 'all', label: `الكل (${state.doctorPatients.length})` },
            { id: 'critical', label: 'حرج' },
            { id: 'high', label: 'مرتفع' },
            { id: 'stable', label: 'مستقر' },
          ] as const).map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => setSeverityFilter(chip.id)}
              aria-pressed={severityFilter === chip.id}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                severityFilter === chip.id
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface-container-lowest text-on-surface border border-outline-variant hover:border-primary'
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </section>

      {/* Patient Cards Grid */}
      <section
        id="patient-list"
        className="grid grid-cols-1 md:grid-cols-2 gap-4"
        aria-label="قائمة المرضى المسجلين"
      >
        {filteredPatients.map((patient) => {
          const isCrit = patient.severity === 'critical';
          const isHigh = patient.severity === 'high';
          const badgeCls = isCrit
            ? 'bg-error-container text-on-error-container'
            : isHigh
              ? 'bg-warning-container text-on-warning-container'
              : 'bg-success-container text-on-success-container';
          const valColor = isCrit ? 'text-error' : isHigh ? 'text-warning' : 'text-success';
          const badgeLabel = isCrit ? 'انخفاض حرج' : isHigh ? 'مرتفع' : 'ضمن النطاق';

          return (
            <article
              key={patient.id}
              className={`bg-surface-container-lowest rounded-2xl border p-5 flex flex-col gap-4 ${
                isCrit ? 'border-error' : 'border-outline-variant'
              }`}
            >
              <header className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-title text-base font-bold text-on-surface truncate">
                    {patient.name}
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {patient.diabetesType} • {patient.lastReadingAgo}
                  </p>
                </div>
                <span
                  role="status"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold shrink-0 whitespace-nowrap ${badgeCls}`}
                >
                  {isCrit ? (
                    <AlertCircle className="w-3.5 h-3.5" />
                  ) : isHigh ? (
                    <TriangleAlert className="w-3.5 h-3.5" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  )}
                  <span>{badgeLabel}</span>
                </span>
              </header>

              <div className="flex items-center justify-between gap-3 bg-surface-container-low rounded-xl p-3.5">
                <div className="flex items-baseline gap-1.5" dir="ltr">
                  <span className={`font-mono text-xl font-bold tabular-nums ${valColor}`}>
                    {patient.glucose}
                  </span>
                  <span className="font-mono text-xs text-on-surface-variant">mg/dL</span>
                </div>
                <p className="text-xs text-on-surface-variant text-end">{patient.detailLine}</p>
              </div>

              <footer className="flex items-center gap-2 pt-3 border-t border-outline-variant/60 flex-wrap">
                <button
                  type="button"
                  onClick={() => setMsgTarget(patient)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                    isCrit
                      ? 'bg-error text-on-error hover:opacity-90'
                      : 'bg-primary-container text-on-primary-container hover:bg-secondary-container'
                  }`}
                >
                  {isCrit ? (
                    <Send className="w-3.5 h-3.5" />
                  ) : (
                    <MessageSquare className="w-3.5 h-3.5" />
                  )}
                  <span>{isCrit ? 'إرسال توجيه عاجل' : 'إرسال ملاحظة'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedPatient(patient)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold hover:bg-surface-container transition-colors whitespace-nowrap"
                >
                  <span>عرض الملف الطبي</span>
                </button>
              </footer>
            </article>
          );
        })}

        {filteredPatients.length === 0 && (
          <div className="md:col-span-2 bg-surface-container-lowest rounded-2xl border border-outline-variant p-8 text-center text-sm text-on-surface-variant">
            لا يوجد مرضى مطابقون لعبارة البحث أو التصنيف المختار.
          </div>
        )}
      </section>

      {/* Clinic Actions Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-stretch">
        <button
          type="button"
          onClick={handleBatchExport}
          className="min-h-[50px] p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant flex items-center justify-center gap-2 text-sm font-semibold text-on-surface hover:border-primary transition-colors"
        >
          <Download className="w-4.5 h-4.5 text-primary" />
          <span>تصدير تقارير المرضى (CSV)</span>
        </button>
        <button
          type="button"
          onClick={() => setPermsOpen(true)}
          className="min-h-[50px] p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant flex items-center justify-center gap-2 text-sm font-semibold text-on-surface hover:border-primary transition-colors"
        >
          <ShieldCheck className="w-4.5 h-4.5 text-primary" />
          <span>إدارة الصلاحيات</span>
        </button>
      </div>

      {/* Link Patient Code Modal */}
      <ModalWrapper open={linkModalOpen} onClose={onCloseLinkModal} variant="center">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            ربط حساب مريض جديد
          </h2>
          <button
            type="button"
            onClick={onCloseLinkModal}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-sm text-on-surface-variant">
          أدخل رمز الربط الخاص بالمريض أو امسح رمز QR لربطه بعيادتك.
        </p>
        <input
          type="text"
          value={linkCode}
          onChange={(e) => setLinkCode(e.target.value)}
          placeholder="مثال: GS-4920-IQ"
          dir="ltr"
          className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3 font-mono text-lg font-semibold text-center text-on-surface focus:outline-none focus:border-primary"
        />
        <button
          type="button"
          onClick={handleLinkPatient}
          className="w-full min-h-[44px] py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-vivid transition-colors"
        >
          تأكيد الربط
        </button>
      </ModalWrapper>

      {/* Send Directive Modal */}
      <ModalWrapper open={Boolean(msgTarget)} onClose={() => setMsgTarget(null)} variant="sheet">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-on-surface">
            {msgTarget ? `توجيه إلى: ${msgTarget.name}` : 'إرسال توجيه طبي'}
          </h2>
          <button
            type="button"
            onClick={() => setMsgTarget(null)}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <textarea
          rows={3}
          value={msgText}
          onChange={(e) => setMsgText(e.target.value)}
          placeholder="اكتب التوجيه الطبي أو تعديل الجرعة هنا..."
          className="w-full rounded-xl border border-outline-variant bg-surface-container-low p-3.5 text-sm text-on-surface focus:outline-none focus:border-primary"
        />
        <button
          type="button"
          onClick={handleSendDirective}
          className="w-full min-h-[44px] py-2.5 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-vivid transition-colors"
        >
          إرسال للمريض
        </button>
      </ModalWrapper>

      {/* Patient Medical Record Modal */}
      <ModalWrapper
        open={Boolean(selectedPatient)}
        onClose={() => setSelectedPatient(null)}
        variant="sheet"
      >
        {selectedPatient && (
          <>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-headline text-lg font-bold text-on-surface">
                  {selectedPatient.name}
                </h2>
                <p className="text-xs text-on-surface-variant">{selectedPatient.diabetesType}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPatient(null)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="p-3 rounded-xl bg-surface-container-low">
                <p className="text-xs text-on-surface-variant">آخر قراءة</p>
                <p className="font-mono text-lg font-bold text-primary tabular-nums" dir="ltr">
                  {selectedPatient.glucose}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low">
                <p className="text-xs text-on-surface-variant">HbA1c</p>
                <p className="font-mono text-lg font-bold text-on-surface tabular-nums" dir="ltr">
                  {selectedPatient.hba1c}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-surface-container-low">
                <p className="text-xs text-on-surface-variant">ضمن النطاق</p>
                <p className="font-mono text-lg font-bold text-success tabular-nums" dir="ltr">
                  {selectedPatient.tirPercent}%
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-semibold text-on-surface">آخر الملاحظات والتوجيهات</p>
              {selectedPatient.recentNotes.map((note, idx) => (
                <div
                  key={`${selectedPatient.id}-note-${idx}`}
                  className="p-3 rounded-xl bg-surface-container-low text-xs text-on-surface leading-relaxed"
                >
                  {note}
                </div>
              ))}
            </div>
          </>
        )}
      </ModalWrapper>

      {/* Clinic Permissions Modal */}
      <ModalWrapper open={permsOpen} onClose={() => setPermsOpen(false)} variant="sheet">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-lg font-bold text-on-surface">إدارة صلاحيات العيادة</h2>
          <button
            type="button"
            onClick={() => setPermsOpen(false)}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex flex-col gap-2.5 text-sm">
          {[
            'الاطلاع على سجل قراءات السكر والأعراض',
            'تعديل معامل الكارب ومعامل التصحيح',
            'إرسال تنبيهات وتوجيهات عاجلة للمرضى',
            'تصدير التقارير الشهرية بصيغة CSV',
          ].map((perm) => (
            <label
              key={perm}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-surface-container-low cursor-pointer"
            >
              <span className="text-xs font-semibold text-on-surface">{perm}</span>
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-primary rounded" />
            </label>
          ))}
        </div>
      </ModalWrapper>
    </div>
  );
};
