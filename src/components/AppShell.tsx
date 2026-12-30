import React, { useState } from 'react';
import {
  Bell,
  Bluetooth,
  Bot,
  Droplet,
  Grid,
  Home,
  LayoutDashboard,
  LineChart,
  LogOut,
  MessageSquare,
  Pill,
  Plus,
  QrCode,
  RotateCcw,
  ShieldAlert,
  Stethoscope,
  UserPlus,
  Users,
  Utensils,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGluco } from '../context/GlucoContext';
import type { ScreenId } from '../types/gluco';
import {
  EmergencySosModal,
  MoreDrawerModal,
  NotificationsModal,
  QuickLogModal,
} from './SharedModals';

interface AppShellProps {
  children: React.ReactNode;
  onOpenDoctorLinkModal?: () => void;
}

const DESKTOP_NAV_ITEMS: Array<{
  id: ScreenId;
  label: string;
  group: 'patient' | 'clinic';
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'الرئيسية', group: 'patient', icon: Home },
  { id: 'glucose', label: 'قياس السكر', group: 'patient', icon: LineChart },
  { id: 'meds', label: 'الأدوية والأنسولين', group: 'patient', icon: Pill },
  { id: 'nutrition', label: 'النظام الغذائي', group: 'patient', icon: Utensils },
  { id: 'devices', label: 'الأجهزة والربط', group: 'patient', icon: Bluetooth },
  { id: 'ai', label: 'المساعد الذكي AI', group: 'patient', icon: Bot },
  { id: 'doctor', label: 'لوحة تحكم الطبيب', group: 'clinic', icon: Stethoscope },
];

export const AppShell: React.FC<AppShellProps> = ({ children, onOpenDoctorLinkModal }) => {
  const { profile, signOutUser } = useAuth();
  const { state, activeScreen, setActiveScreen, clearToast, resetDemoData } = useGluco();
  const [sosOpen, setSosOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [notifsOpen, setNotifsOpen] = useState(false);

  const isDoctorMode = activeScreen === 'doctor';
  const unreadCount = state.notifications.filter((n) => !n.read).length;

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col lg:flex-row">
      {/* Desktop RTL Sidebar Rail */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 xl:w-72 shrink-0 bg-surface-container-lowest border-l border-outline-variant/80 sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-outline-variant/60 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0">
            {isDoctorMode ? (
              <Stethoscope className="w-5 h-5" />
            ) : (
              <Droplet className="w-5 h-5 fill-current" />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-headline text-base font-bold text-on-surface truncate">
              {isDoctorMode ? 'GlucoSafe عيادة' : 'GlucoSafe'}
            </p>
            <p className="text-xs text-on-surface-variant truncate">
              {profile?.displayName ||
                (isDoctorMode
                  ? `${state.doctorName} • الغدد الصماء`
                  : `أهلاً، ${state.patientName}`)}
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 flex flex-col gap-1 overflow-y-auto" aria-label="التنقل الرئيسي">
          <p className="px-3 pt-2 pb-1 text-xs font-semibold text-on-surface-variant">
            بوابة المريض
          </p>
          {DESKTOP_NAV_ITEMS.filter((item) => item.group === 'patient').map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveScreen(item.id)}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-primary' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="my-2 border-t border-outline-variant/60" />
          <p className="px-3 pt-1 pb-1 text-xs font-semibold text-on-surface-variant">
            واجهة الطبيب
          </p>
          {DESKTOP_NAV_ITEMS.filter((item) => item.group === 'clinic').map((item) => {
            const Icon = item.icon;
            const isActive = activeScreen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveScreen(item.id)}
                className={`w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-primary-container text-on-primary-container'
                    : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-primary' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-outline-variant/60 flex flex-col gap-2.5">
          {isDoctorMode ? (
            <button
              type="button"
              onClick={onOpenDoctorLinkModal}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-primary-vivid transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>ربط مريض جديد</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setQuickLogOpen(true)}
              className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-primary-vivid transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>تسجيل قراءة سريعة</span>
            </button>
          )}

          {profile && (
            <div className="rounded-xl bg-surface-container-low px-3 py-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-on-surface-variant">
                {profile.role === 'doctor' ? 'طبيب' : 'مريض'}
              </span>
              <span className="font-mono font-semibold text-primary tabular-nums" dir="ltr">
                {profile.linkCode}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between pt-0.5">
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-error hover:underline transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>تسجيل الخروج</span>
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex items-center gap-1 text-xs text-on-surface-variant hover:text-primary transition-colors whitespace-nowrap"
              title="استعادة البيانات الافتراضية"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة ضبط</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Clinical Header */}
        <header className="sticky top-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md border-b border-outline-variant/80 px-4 lg:px-8 py-3 flex items-center justify-between gap-3">
          {/* Mobile Brand Lockup */}
          <div className="flex items-center gap-2.5 lg:hidden min-w-0">
            <div className="w-10 h-10 rounded-xl bg-primary text-on-primary flex items-center justify-center shrink-0">
              {isDoctorMode ? (
                <Stethoscope className="w-5 h-5" />
              ) : (
                <Droplet className="w-5 h-5 fill-current" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-headline text-base font-bold text-on-surface truncate leading-tight">
                {isDoctorMode ? 'GlucoSafe عيادة' : 'GlucoSafe'}
              </p>
              <p className="text-xs text-on-surface-variant truncate">
                {profile?.displayName ||
                  (isDoctorMode
                    ? `${state.doctorName} • الغدد الصماء`
                    : `أهلاً، ${state.patientName}`)}
              </p>
            </div>
          </div>

          {/* Desktop Context Header */}
          <div className="hidden lg:flex items-center gap-2 text-sm text-on-surface-variant">
            <span className="font-semibold text-on-surface">
              {DESKTOP_NAV_ITEMS.find((i) => i.id === activeScreen)?.label}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {isDoctorMode
                ? `${state.doctorName} • ${state.doctorSpecialty}`
                : `${state.diabetesType} • إشراف ${state.doctorName}`}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isDoctorMode ? (
              <button
                type="button"
                onClick={onOpenDoctorLinkModal}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-primary-container text-on-primary-container text-xs font-semibold hover:bg-secondary-container transition-colors whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>ربط مريض</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSosOpen(true)}
                aria-label="اتصال طوارئ سريع"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-error-container text-on-error-container text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>طوارئ</span>
              </button>
            )}

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifsOpen(true)}
                aria-label={isDoctorMode ? 'تنبيهات المرضى' : 'الإشعارات والتنبيهات'}
                className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary transition-colors"
              >
                <Bell className="w-4.5 h-4.5" />
              </button>
              {(isDoctorMode ? 4 : unreadCount) > 0 && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -start-1 inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-error text-on-error font-mono text-[11px] font-bold tabular-nums"
                >
                  {isDoctorMode ? 4 : unreadCount}
                </span>
              )}
            </div>
          </div>
        </header>

        {/* Active Screen */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 lg:px-8 py-5 pb-24 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile 5-Item Bottom Navigation Bar */}
      <nav
        aria-label={isDoctorMode ? 'التنقل الرئيسي للطبيب' : 'التنقل الرئيسي للمريض'}
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface-container-lowest/95 backdrop-blur-md border-t border-outline-variant px-2 py-1.5 flex items-center justify-around"
      >
        {isDoctorMode ? (
          <>
            <button
              type="button"
              onClick={() => setActiveScreen('doctor')}
              aria-current="page"
              className="flex flex-col items-center gap-0.5 px-3 py-1 text-primary min-w-[56px]"
            >
              <LayoutDashboard className="w-5 h-5" />
              <span className="text-[11px] font-semibold whitespace-nowrap">لوحة التحكم</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('patient-list');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex flex-col items-center gap-0.5 px-3 py-1 text-on-surface-variant hover:text-primary min-w-[56px]"
            >
              <Users className="w-5 h-5" />
              <span className="text-[11px] font-semibold whitespace-nowrap">المرضى</span>
            </button>
            <button
              type="button"
              onClick={onOpenDoctorLinkModal}
              aria-label="ربط مريض جديد برمز"
              className="flex items-center justify-center w-12 h-12 -mt-5 rounded-full bg-primary text-on-primary shadow-md hover:bg-primary-vivid transition-colors"
            >
              <QrCode className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('ai')}
              className="flex flex-col items-center gap-0.5 px-3 py-1 text-on-surface-variant hover:text-primary min-w-[56px]"
            >
              <MessageSquare className="w-5 h-5" />
              <span className="text-[11px] font-semibold whitespace-nowrap">الرسائل</span>
            </button>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              className="flex flex-col items-center gap-0.5 px-3 py-1 text-on-surface-variant hover:text-primary min-w-[56px]"
            >
              <Grid className="w-5 h-5" />
              <span className="text-[11px] font-semibold whitespace-nowrap">المزيد</span>
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setActiveScreen('home')}
              aria-current={activeScreen === 'home' ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 min-w-[56px] transition-colors ${
                activeScreen === 'home'
                  ? 'text-primary'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <Home className="w-5 h-5" />
              <span className="text-[11px] font-semibold whitespace-nowrap">الرئيسية</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('glucose')}
              aria-current={activeScreen === 'glucose' ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 min-w-[56px] transition-colors ${
                activeScreen === 'glucose'
                  ? 'text-primary'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <LineChart className="w-5 h-5" />
              <span className="text-[11px] font-semibold whitespace-nowrap">قياس السكر</span>
            </button>
            <button
              type="button"
              onClick={() => setQuickLogOpen(true)}
              aria-label="تسجيل قراءة سريعة"
              className="flex items-center justify-center w-12 h-12 -mt-5 rounded-full bg-primary text-on-primary shadow-md hover:bg-primary-vivid transition-colors"
            >
              <Plus className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('meds')}
              aria-current={activeScreen === 'meds' ? 'page' : undefined}
              className={`flex flex-col items-center gap-0.5 px-3 py-1 min-w-[56px] transition-colors ${
                activeScreen === 'meds'
                  ? 'text-primary'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <Pill className="w-5 h-5" />
              <span className="text-[11px] font-semibold whitespace-nowrap">الأدوية</span>
            </button>
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-current={
                activeScreen === 'nutrition' ||
                activeScreen === 'devices' ||
                activeScreen === 'ai'
                  ? 'page'
                  : undefined
              }
              className={`flex flex-col items-center gap-0.5 px-3 py-1 min-w-[56px] transition-colors ${
                activeScreen === 'nutrition' ||
                activeScreen === 'devices' ||
                activeScreen === 'ai'
                  ? 'text-primary'
                  : 'text-on-surface-variant hover:text-primary'
              }`}
            >
              <Grid className="w-5 h-5" />
              <span className="text-[11px] font-semibold whitespace-nowrap">المزيد</span>
            </button>
          </>
        )}
      </nav>

      {/* Shared Toast Feedback */}
      {state.toastMessage && (
        <div className="fixed bottom-20 lg:bottom-6 start-1/2 -translate-x-1/2 lg:translate-x-0 lg:start-6 z-50 max-w-sm">
          <button
            type="button"
            onClick={clearToast}
            className="px-4 py-2.5 rounded-xl bg-on-surface text-surface-container-lowest text-sm font-semibold shadow-lg whitespace-nowrap animate-modal-in"
          >
            {state.toastMessage}
          </button>
        </div>
      )}

      {/* Global Shell Modals */}
      <QuickLogModal open={quickLogOpen} onClose={() => setQuickLogOpen(false)} />
      <EmergencySosModal open={sosOpen} onClose={() => setSosOpen(false)} />
      <MoreDrawerModal open={moreOpen} onClose={() => setMoreOpen(false)} />
      <NotificationsModal open={notifsOpen} onClose={() => setNotifsOpen(false)} />
    </div>
  );
};
