import React, { useState } from 'react';
import {
  Activity,
  Bot,
  Droplet,
  Loader2,
  ShieldCheck,
  Stethoscope,
  Syringe,
  User,
  Users,
} from 'lucide-react';
import { useAuth, type UserRole } from '../context/AuthContext';

const DIABETES_TYPES = [
  'السكري النوع الثاني',
  'السكري النوع الأول',
  'سكري الحمل',
];

const SPECIALTIES = [
  'استشارية الغدد الصماء',
  'طب باطني وسكري',
  'تغذية علاجية للسكري',
];

export const LoginScreen: React.FC = () => {
  const {
    user,
    authError,
    signingIn,
    signInWithGoogle,
    signInWithEmail,
    registerWithEmail,
    resetPassword,
    createMissingProfile,
    signOutUser,
    clearAuthError,
  } = useAuth();

  const [role, setRole] = useState<UserRole>('patient');
  const [diabetesType, setDiabetesType] = useState(DIABETES_TYPES[0]);
  const [specialty, setSpecialty] = useState(SPECIALTIES[0]);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailMode, setEmailMode] = useState<'login' | 'register'>('login');

  const isCompletingProfile = Boolean(user);

  const handleContinue = async () => {
    clearAuthError();
    if (isCompletingProfile) {
      await createMissingProfile(role, {
        diabetesType: role === 'patient' ? diabetesType : undefined,
        specialty: role === 'doctor' ? specialty : undefined,
      });
    } else {
      await signInWithGoogle(role, {
        diabetesType: role === 'patient' ? diabetesType : undefined,
        specialty: role === 'doctor' ? specialty : undefined,
      });
    }
  };

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col lg:grid lg:grid-cols-12">
      {/* Right Column (Primary Auth Card in RTL) */}
      <div className="lg:col-span-7 flex flex-col justify-center items-center px-4 py-8 sm:px-8 lg:px-14">
        <div className="w-full max-w-md flex flex-col gap-6">
          {/* Brand Lockup */}
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary text-on-primary flex items-center justify-center shrink-0 shadow-xs">
              <Droplet className="w-6 h-6 fill-current" />
            </div>
            <div>
              <p className="font-headline text-2xl font-bold text-on-surface leading-tight">
                GlucoSafe
              </p>
              <p className="text-xs text-on-surface-variant">
                بوابة الدخول الموحدة للمرضى والأطباء
              </p>
            </div>
          </div>

          {/* Main Login Card */}
          <div className="bg-surface-container-lowest rounded-2xl border border-outline-variant p-6 shadow-xs flex flex-col gap-5">
            <div className="flex flex-col gap-1">
              <h1 className="font-headline text-xl font-bold text-on-surface">
                {isCompletingProfile ? 'إكمال إعداد حسابك' : 'تسجيل الدخول إلى GlucoSafe'}
              </h1>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                {isCompletingProfile
                  ? `أهلاً ${user?.displayName || ''}، اختر نوع الحساب للمتابعة.`
                  : 'اختر نوع حسابك ثم سجّل الدخول بالبريد أو بحساب Google للوصول إلى لوحتك المخصصة.'}
              </p>
            </div>

            {/* Unified Role Selector (Patient / Doctor) */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-on-surface">نوع الحساب</span>
              <div
                className="grid grid-cols-2 gap-1.5 p-1 bg-surface-container-low rounded-xl border border-outline-variant/60"
                role="tablist"
                aria-label="اختيار نوع المستخدم"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'patient'}
                  onClick={() => setRole('patient')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    role === 'patient'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <User className="w-4 h-4 shrink-0" />
                  <span>مريض</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={role === 'doctor'}
                  onClick={() => setRole('doctor')}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                    role === 'doctor'
                      ? 'bg-primary text-on-primary shadow-xs'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Stethoscope className="w-4 h-4 shrink-0" />
                  <span>طبيب</span>
                </button>
              </div>
            </div>

            {/* Contextual Setup Field */}
            {role === 'patient' ? (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="diabetes-type-select"
                  className="text-xs font-semibold text-on-surface"
                >
                  نوع السكري (للحسابات الجديدة)
                </label>
                <div className="flex flex-wrap gap-1.5" id="diabetes-type-select">
                  {DIABETES_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setDiabetesType(type)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                        diabetesType === type
                          ? 'bg-primary-container text-on-primary-container border border-primary'
                          : 'bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="specialty-select"
                  className="text-xs font-semibold text-on-surface"
                >
                  التخصص الطبي (للحسابات الجديدة)
                </label>
                <div className="flex flex-wrap gap-1.5" id="specialty-select">
                  {SPECIALTIES.map((spec) => (
                    <button
                      key={spec}
                      type="button"
                      onClick={() => setSpecialty(spec)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                        specialty === spec
                          ? 'bg-primary-container text-on-primary-container border border-primary'
                          : 'bg-surface-container-low text-on-surface border border-outline-variant hover:border-primary'
                      }`}
                    >
                      {spec}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Inline Error Alert */}
            {authError && (
              <div
                role="alert"
                className="rounded-xl bg-error-container text-on-error-container px-3.5 py-2.5 text-xs font-semibold leading-relaxed"
              >
                {authError}
              </div>
            )}


            {!isCompletingProfile && (
              <form
                className="flex flex-col gap-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  clearAuthError();
                  const meta = {
                    diabetesType: role === 'patient' ? diabetesType : undefined,
                    specialty: role === 'doctor' ? specialty : undefined,
                  };
                  if (emailMode === 'register') void registerWithEmail(email, password, role, meta);
                  else void signInWithEmail(email, password, role, meta);
                }}
              >
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-surface-container-low rounded-xl border border-outline-variant/60">
                  <button type="button" onClick={() => setEmailMode('login')} className={`min-h-[40px] rounded-lg text-sm font-semibold ${emailMode === 'login' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}`}>دخول بالبريد</button>
                  <button type="button" onClick={() => setEmailMode('register')} className={`min-h-[40px] rounded-lg text-sm font-semibold ${emailMode === 'register' ? 'bg-primary text-on-primary' : 'text-on-surface-variant'}`}>إنشاء حساب</button>
                </div>
                <label className="flex flex-col gap-1.5 text-xs font-semibold">
                  البريد الإلكتروني
                  <input type="email" required dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="min-h-[48px] rounded-xl border border-outline-variant bg-surface px-3 text-sm font-normal" />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-semibold">
                  كلمة المرور
                  <span className="relative">
                    <input type={showPassword ? 'text' : 'password'} required minLength={6} dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className="w-full min-h-[48px] rounded-xl border border-outline-variant bg-surface px-3 text-sm font-normal" />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute inset-y-0 left-2 text-xs font-semibold text-primary">{showPassword ? 'إخفاء' : 'إظهار'}</button>
                  </span>
                </label>
                <button type="submit" disabled={signingIn} className="w-full min-h-[48px] rounded-xl bg-primary text-on-primary text-sm font-semibold disabled:opacity-60">
                  {signingIn ? 'جاري المعالجة...' : emailMode === 'register' ? `إنشاء حساب ${role === 'doctor' ? 'طبيب' : 'مريض'} بالبريد` : `تسجيل الدخول كـ${role === 'doctor' ? 'طبيب' : 'مريض'}`}
                </button>
                {emailMode === 'login' && (
                  <button type="button" disabled={!email} onClick={() => void resetPassword(email)} className="text-xs font-semibold text-on-surface-variant hover:text-primary disabled:opacity-50">نسيت كلمة المرور؟</button>
                )}
                <p className="text-center text-xs text-on-surface-variant">أو</p>
              </form>
            )}
            {/* Google Sign-In Button */}
            <button
              type="button"
              disabled={signingIn}
              onClick={handleContinue}
              className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-primary text-on-primary text-sm font-semibold inline-flex items-center justify-center gap-2.5 hover:bg-primary-vivid disabled:opacity-60 transition-colors whitespace-nowrap"
            >
              {signingIn ? (
                <>
                  <Loader2 className="w-4.5 h-4.5 animate-spin shrink-0" />
                  <span>جاري تسجيل الدخول...</span>
                </>
              ) : isCompletingProfile ? (
                <span>متابعة إلى {role === 'doctor' ? 'لوحة الطبيب' : 'بوابة المريض'}</span>
              ) : (
                <>
                  <span
                    className="w-5 h-5 rounded-full bg-white text-[#006194] font-mono text-xs font-bold inline-flex items-center justify-center shrink-0"
                    aria-hidden="true"
                  >
                    G
                  </span>
                  <span>
                    الدخول بحساب Google كـ {role === 'doctor' ? 'طبيب' : 'مريض'}
                  </span>
                </>
              )}
            </button>

            {isCompletingProfile && (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signOutUser()}
                className="w-full py-2 text-xs font-semibold text-on-surface-variant hover:text-primary transition-colors disabled:opacity-60"
              >
                تسجيل الدخول بحساب Google آخر
              </button>
            )}

            <div className="flex items-start gap-2 pt-3 border-t border-outline-variant/60 text-xs text-on-surface-variant leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <span>
                يُحفظ كل حساب بشكل منفصل ومشفر في السحابة، مع عزل تام لبيانات الاتصال الشخصية.
              </span>
            </div>
          </div>

          <p className="text-center text-xs text-on-surface-variant">
            الحسابات المسجّلة مسبقاً تُحوّل تلقائياً إلى لوحتها المعتمدة عند تسجيل الدخول.
          </p>
        </div>
      </div>

      {/* Left Column (Calm Clinical Feature Overview on Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 bg-primary-container border-r border-outline-variant/80 p-12 flex-col justify-between">
        <div className="flex flex-col gap-3">
          <p className="text-xs font-semibold text-primary">منصة الرعاية المتكاملة للسكري</p>
          <h2 className="font-headline text-3xl font-bold text-on-primary-container leading-snug text-balance">
            تجربة واحدة تجمع المريض والطبيب لمتابعة أدق وأسرع
          </h2>
          <p className="text-sm text-on-primary-container/80 leading-relaxed max-w-md mt-1">
            تواصل مباشر بين سجل قراءات السكر والأدوية والوجبات للمريض وبين لوحة الفرز والتوجيهات
            الطبية للطبيب.
          </p>
        </div>

        <div className="flex flex-col gap-4 my-8">
          <div className="bg-surface-container-lowest/90 rounded-2xl border border-outline-variant/60 p-4 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-on-surface">بوابة المريض المتكاملة</h3>
              <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                قياس السكر، حاسبة الأنسولين والكربوهيدرات، متابعة الوجبات، وربط أجهزة Bluetooth وCGM.
              </p>
            </div>
          </div>

          <div className="bg-surface-container-lowest/90 rounded-2xl border border-outline-variant/60 p-4 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-on-surface">لوحة تحكم الطبيب</h3>
              <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                فرز الحالات الحرجة والمرتفعة والمستقرة، ربط المرضى برمز QR، وإرسال التوجيهات العاجلة.
              </p>
            </div>
          </div>

          <div className="bg-surface-container-lowest/90 rounded-2xl border border-outline-variant/60 p-4 flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-primary-container text-primary flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-on-surface">مساعد صحي ذكي متعدد اللغات</h3>
              <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">
                تحليل صور الوجبات وتفسير أنماط السكر باللغات العربية والإنجليزية والفرنسية.
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-on-primary-container/75">
          <Syringe className="w-4 h-4 shrink-0" />
          <span>GlucoSafe — إرشادات مساندة لمتابعة السكري لا تغني عن استشارة الطبيب</span>
        </div>
      </aside>
    </div>
  );
};
