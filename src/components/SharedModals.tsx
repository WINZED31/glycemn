import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Bluetooth,
  Bot,
  CheckCheck,
  Download,
  Home,
  LineChart,
  LogOut,
  Phone,
  Pill,
  Printer,
  Stethoscope,
  Utensils,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGluco } from '../context/GlucoContext';
import { READING_CONTEXTS } from '../data/seed';
import type { GlucoseContextTag, ScreenId } from '../types/gluco';
import { QrMatrixSvg } from './QrMatrixSvg';

interface ModalWrapperProps {
  open: boolean;
  onClose: () => void;
  variant?: 'center' | 'sheet';
  borderClass?: string;
  children: React.ReactNode;
}

export const ModalWrapper: React.FC<ModalWrapperProps> = ({
  open,
  onClose,
  variant = 'sheet',
  borderClass = 'border-outline-variant',
  children,
}) => {
  if (!open) return null;
  const isSheet = variant === 'sheet';

  return (
    <div
      className={`fixed inset-0 z-50 bg-on-surface/40 backdrop-blur-[2px] flex ${
        isSheet ? 'items-end lg:items-center' : 'items-center'
      } justify-center p-0 lg:p-4`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`w-full ${
          isSheet
            ? 'max-w-md rounded-t-[20px] lg:rounded-2xl border-t lg:border animate-sheet-up lg:animate-modal-in'
            : 'max-w-sm mx-4 rounded-2xl border animate-modal-in'
        } bg-surface-container-lowest ${borderClass} p-5 flex flex-col gap-4 max-h-[88vh] overflow-y-auto shadow-lg`}
      >
        {isSheet && (
          <div className="w-10 h-1 rounded-full bg-outline-variant/60 mx-auto -mt-1 lg:hidden" />
        )}
        {children}
      </div>
    </div>
  );
};

export const QuickLogModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { addGlucoseReading } = useGluco();
  const [val, setVal] = useState('126');
  const [context, setContext] = useState<GlucoseContextTag>('قبل الأكل');

  const handleSave = () => {
    const parsed = Number(val);
    if (!Number.isFinite(parsed) || parsed < 20 || parsed > 600) return;
    addGlucoseReading(parsed, context, [], 'إدخال يدوي');
    onClose();
  };

  return (
    <ModalWrapper open={open} onClose={onClose} variant="sheet">
      <div className="flex items-center justify-between">
        <h2 className="font-headline text-lg font-bold text-on-surface">
          تسجيل قراءة السكر يدوياً
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="quick-glucose-input" className="text-sm font-semibold text-on-surface">
          القراءة (mg/dL)
        </label>
        <input
          id="quick-glucose-input"
          type="number"
          min={20}
          max={600}
          value={val}
          onChange={(e) => setVal(e.target.value)}
          dir="ltr"
          className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-4 py-3 font-mono text-2xl font-bold text-primary text-center tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {READING_CONTEXTS.map((ctx) => {
          const active = context === ctx;
          return (
            <button
              key={ctx}
              type="button"
              onClick={() => setContext(ctx)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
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

      <button
        type="button"
        onClick={handleSave}
        className="w-full min-h-[44px] py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-vivid transition-colors"
      >
        حفظ القراءة
      </button>
    </ModalWrapper>
  );
};

export const EmergencySosModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { state, showToast } = useGluco();
  const latest = state.readings[0];

  return (
    <ModalWrapper open={open} onClose={onClose} variant="center" borderClass="border-error">
      <div className="flex items-center gap-2.5 text-error">
        <AlertTriangle className="w-6 h-6 shrink-0" />
        <h2 className="font-headline text-lg font-bold">اتصال طوارئ سريع</h2>
      </div>
      <p className="text-sm text-on-surface-variant leading-relaxed">
        سيتم الاتصال برقم الطوارئ المحدد (122) وإرسال آخر قراءة سكر (
        <span className="font-mono font-semibold text-on-surface" dir="ltr">
          {latest ? `${latest.value} mg/dL` : '--'}
        </span>
        ) وموقعك لجهة الاتصال الموثوقة.
      </p>
      <div className="flex items-center gap-2.5">
        <a
          href="tel:122"
          onClick={() => {
            showToast('جاري تحضير اتصال الطوارئ (122)...');
            onClose();
          }}
          className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-error text-on-error text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
        >
          <Phone className="w-4 h-4" />
          <span>اتصال الآن</span>
        </a>
        <button
          type="button"
          onClick={onClose}
          className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-surface-container-low text-on-surface text-sm font-semibold hover:bg-surface-container transition-colors"
        >
          إلغاء
        </button>
      </div>
    </ModalWrapper>
  );
};

export const MoreDrawerModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { activeScreen, setActiveScreen } = useGluco();
  const { profile, signOutUser } = useAuth();

  const items: Array<{ id: ScreenId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'nutrition', label: 'النظام الغذائي', icon: Utensils },
    { id: 'devices', label: 'الأجهزة والربط', icon: Bluetooth },
    { id: 'ai', label: 'المساعد الذكي AI', icon: Bot },
    { id: 'doctor', label: 'لوحة الطبيب', icon: Stethoscope },
    { id: 'home', label: 'الرئيسية', icon: Home },
    { id: 'glucose', label: 'قياس السكر', icon: LineChart },
    { id: 'meds', label: 'الأدوية والأنسولين', icon: Pill },
  ];

  return (
    <ModalWrapper open={open} onClose={onClose} variant="sheet">
      <div className="flex items-center justify-between">
        <h2 className="font-headline text-lg font-bold text-on-surface">أقسام GlucoSafe</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        {items.map((item) => {
          const Icon = item.icon;
          const isCurrent = activeScreen === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveScreen(item.id);
                onClose();
              }}
              className={`min-h-[48px] p-3 rounded-xl text-sm font-semibold flex items-center gap-2.5 transition-colors text-start ${
                isCurrent
                  ? 'bg-primary-container text-on-primary-container'
                  : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
              }`}
            >
              <Icon className="w-5 h-5 text-primary shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {profile && (
        <div className="pt-3 border-t border-outline-variant/60 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-on-surface truncate">{profile.displayName}</p>
            <p className="text-xs text-on-surface-variant">
              {profile.role === 'doctor' ? 'حساب طبيب' : 'حساب مريض'} ·{' '}
              <span className="font-mono tabular-nums" dir="ltr">
                {profile.linkCode}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              void signOutUser();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-error-container text-on-error-container text-xs font-semibold hover:opacity-90 transition-opacity shrink-0 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      )}
    </ModalWrapper>
  );
};

export const NotificationsModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { state, markAllNotificationsRead } = useGluco();
  const unread = state.notifications.filter((n) => !n.read).length;

  return (
    <ModalWrapper open={open} onClose={onClose} variant="sheet">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-primary" />
          <h2 className="font-headline text-lg font-bold text-on-surface">
            الإشعارات والتنبيهات
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {unread > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline px-2 py-1"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              <span>تحديد الكل كمقروء</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5">
        {state.notifications.map((n) => {
          const styleMap = {
            error: 'bg-error-container text-on-error-container border-error/20',
            warning: 'bg-warning-container text-on-warning-container border-warning/20',
            success: 'bg-success-container text-on-success-container border-success/20',
            info: 'bg-surface-container-low text-on-surface border-outline-variant/60',
          };
          return (
            <div key={n.id} className={`rounded-xl border p-3.5 ${styleMap[n.severity]}`}>
              <div className="flex items-center justify-between gap-2 mb-1">
                <p className="text-sm font-semibold">{n.title}</p>
                <span className="text-xs opacity-75 whitespace-nowrap">{n.time}</span>
              </div>
              <p className="text-xs leading-relaxed opacity-90">{n.body}</p>
            </div>
          );
        })}
      </div>
    </ModalWrapper>
  );
};

export const ReportQrModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { state, showToast } = useGluco();
  const reportCode = `GS-RPT-${state.readings.length}-IQ`;

  const handleDownloadCsv = () => {
    const header = 'القيمة (mg/dL),التصنيف,الوقت,المصدر,الأعراض\n';
    const rows = state.readings
      .map(
        (r) =>
          `${r.value},"${r.context}","${r.timestamp}","${r.source}","${r.symptoms.join(' / ')}"`,
      )
      .join('\n');
    const blob = new Blob(['\uFEFF' + header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GlucoSafe-Report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('تم تنزيل تقرير القراءات (CSV)');
  };

  return (
    <ModalWrapper open={open} onClose={onClose} variant="center">
      <div className="flex items-center justify-between">
        <h2 className="font-headline text-lg font-bold text-on-surface">
          رمز QR للتقرير الطبي
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex flex-col items-center gap-3 py-2">
        <QrMatrixSvg value={reportCode} size={156} />
        <p className="font-mono text-sm font-semibold text-primary tabular-nums" dir="ltr">
          {reportCode}
        </p>
        <p className="text-xs text-on-surface-variant text-center leading-relaxed">
          اعرض هذا الرمز لـ {state.doctorName} لفتح ملخص القراءات (
          {state.readings.length} قراءة) وملف الأدوية والوجبات.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={handleDownloadCsv}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-primary text-on-primary text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-primary-vivid transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>تصدير CSV</span>
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[42px] px-3 py-2 rounded-xl bg-surface-container-low text-on-surface text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-surface-container transition-colors"
        >
          <Printer className="w-4 h-4" />
          <span>طباعة التقرير</span>
        </button>
      </div>
    </ModalWrapper>
  );
};
