import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  isOfflineError,
  OperationType,
  withFirestoreRetry,
} from '../lib/firebase';

export type UserRole = 'patient' | 'doctor';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  diabetesType?: string;
  specialty?: string;
  linkCode: string;
}

interface AuthContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  authError: string | null;
  signingIn: boolean;
  signInWithGoogle: (
    role: UserRole,
    meta?: { diabetesType?: string; specialty?: string },
  ) => Promise<void>;
  signInWithEmail: (
    email: string,
    password: string,
    role: UserRole,
    meta?: { diabetesType?: string; specialty?: string },
  ) => Promise<void>;
  registerWithEmail: (
    email: string,
    password: string,
    role: UserRole,
    meta?: { diabetesType?: string; specialty?: string },
  ) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  createMissingProfile: (
    role: UserRole,
    meta?: { diabetesType?: string; specialty?: string },
  ) => Promise<void>;
  signOutUser: () => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function generateLinkCode(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4) || '1024';
  const rand = Math.floor(100 + Math.random() * 900);
  return `GS-${clean}-${rand}`;
}

interface LocalAccount { email: string; passHash: string; role: UserRole; diabetesType?: string; specialty?: string; }
async function hashPassword(email: string, password: string): Promise<string> {
  const data = new TextEncoder().encode(`${email.trim().toLowerCase()}:${password}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}
function readLocalAccounts(): LocalAccount[] {
  try { return JSON.parse(localStorage.getItem('glucosafe-local-accounts') || '[]') as LocalAccount[]; } catch { return []; }
}
function localProfileFor(account: LocalAccount): UserProfile {
  return { uid: `local-${account.email}`, displayName: account.email.split('@')[0], role: account.role, diabetesType: account.diabetesType, specialty: account.specialty, linkCode: generateLinkCode(account.email) };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const [localProfile, setLocalProfile] = useState<UserProfile | null>(() => {
    try { const raw = localStorage.getItem('glucosafe-local-session'); return raw ? (JSON.parse(raw) as UserProfile) : null; } catch { return null; }
  });

  const pendingRegistrationRef = useRef<{
    role: UserRole;
    diabetesType?: string;
    specialty?: string;
  } | null>(null);
  const inFlightProfileRef = useRef<Map<string, Promise<UserProfile | null>>>(new Map());

  const loadOrCreateProfileInternal = async (
    currentUser: User,
    registrationMeta?: { role: UserRole; diabetesType?: string; specialty?: string },
  ): Promise<UserProfile | null> => {
    const profilePath = `users/${currentUser.uid}`;
    let snap;
    try {
      snap = await withFirestoreRetry(() => getDoc(doc(db, 'users', currentUser.uid)));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, profilePath);
    }

    if (snap.exists()) {
      const data = snap.data();
      return {
        uid: String(data.uid || currentUser.uid),
        displayName: String(data.displayName || currentUser.displayName || 'مستخدم GlucoSafe'),
        role: data.role === 'doctor' ? 'doctor' : 'patient',
        diabetesType: data.diabetesType ? String(data.diabetesType) : undefined,
        specialty: data.specialty ? String(data.specialty) : undefined,
        linkCode: String(data.linkCode || generateLinkCode(currentUser.uid)),
      };
    }

    if (!registrationMeta) {
      return null;
    }

    const displayName = (
      currentUser.displayName ||
      currentUser.email?.split('@')[0] ||
      (registrationMeta.role === 'doctor' ? 'طبيب' : 'مريض')
    ).slice(0, 80);

    const linkCode = generateLinkCode(currentUser.uid);

    const profilePayload: Record<string, unknown> = {
      uid: currentUser.uid,
      displayName,
      role: registrationMeta.role,
      linkCode,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (registrationMeta.role === 'patient' && registrationMeta.diabetesType) {
      profilePayload.diabetesType = registrationMeta.diabetesType.slice(0, 60);
    }
    if (registrationMeta.role === 'doctor' && registrationMeta.specialty) {
      profilePayload.specialty = registrationMeta.specialty.slice(0, 80);
    }

    try {
      await withFirestoreRetry(() => setDoc(doc(db, 'users', currentUser.uid), profilePayload));
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, profilePath);
    }

    const privatePath = `users/${currentUser.uid}/private/info`;
    try {
      await withFirestoreRetry(() =>
        setDoc(doc(db, 'users', currentUser.uid, 'private', 'info'), {
          uid: currentUser.uid,
          email: (currentUser.email || 'user@glucosafe.local').slice(0, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, privatePath);
    }

    const statePath = `users/${currentUser.uid}/state/current`;
    try {
      await withFirestoreRetry(() =>
        setDoc(doc(db, 'users', currentUser.uid, 'state', 'current'), {
          ownerId: currentUser.uid,
          targetLow: 70,
          targetHigh: 140,
          carbRatio: 10,
          correctionFactor: 40,
          targetBgForCalc: 110,
          activeInsulinIob: 1.5,
          injectionSite: 'الفخذ الأيسر (مقترح)',
          waterCups: 6,
          doctorDirective:
            '«قراءات الصائم ممتازة هذا الأسبوع. استمر على جرعة اللانتوس الحالية وراقب الكربوهيدرات بعد العشاء.»',
          doctorDirectiveTime: 'آخر تحديث: اليوم',
          aiLanguage: 'ar',
          updatedAt: serverTimestamp(),
        }),
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, statePath);
    }

    return {
      uid: currentUser.uid,
      displayName,
      role: registrationMeta.role,
      diabetesType: registrationMeta.diabetesType,
      specialty: registrationMeta.specialty,
      linkCode,
    };
  };

  const loadOrCreateProfile = (
    currentUser: User,
    registrationMeta?: { role: UserRole; diabetesType?: string; specialty?: string },
  ): Promise<UserProfile | null> => {
    const existing = inFlightProfileRef.current.get(currentUser.uid);
    if (existing) return existing;

    const promise = loadOrCreateProfileInternal(currentUser, registrationMeta).finally(() => {
      inFlightProfileRef.current.delete(currentUser.uid);
    });
    inFlightProfileRef.current.set(currentUser.uid, promise);
    return promise;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setAuthReady(true);
        return;
      }

      try {
        const regMeta = pendingRegistrationRef.current ?? undefined;
        pendingRegistrationRef.current = null;
        const loaded = await loadOrCreateProfile(nextUser, regMeta);
        setProfile(loaded);
      } catch (err) {
        console.error('Failed loading profile:', err);
        setAuthError(
          isOfflineError(err)
            ? 'تعذر الاتصال بقاعدة البيانات حالياً. يرجى التحقق من اتصال الإنترنت أو تعطيل مانع الإعلانات ثم الضغط للمتابعة.'
            : 'تعذر تحميل ملف الحساب من الخادم. يرجى المحاولة مرة أخرى.',
        );
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      authReady,
      user: localProfile ? ({ uid: localProfile.uid, email: localProfile.uid.replace('local-', ''), displayName: localProfile.displayName } as User) : user,
      profile: localProfile ?? profile,
      authError,
      signingIn,
      clearAuthError: () => setAuthError(null),
      signInWithGoogle: async (role, meta) => {
        setAuthError(null);
        setSigningIn(true);
        pendingRegistrationRef.current = {
          role,
          diabetesType: meta?.diabetesType,
          specialty: meta?.specialty,
        };
        try {
          const result = await signInWithPopup(auth, googleProvider);
          const loaded = await loadOrCreateProfile(result.user, {
            role,
            diabetesType: meta?.diabetesType,
            specialty: meta?.specialty,
          });
          setProfile(loaded);
        } catch (error) {
          pendingRegistrationRef.current = null;
          const code = (error as { code?: string })?.code || '';
          if (code === 'auth/popup-closed-by-user') {
            setAuthError('تم إغلاق نافذة تسجيل الدخول قبل الإكمال.');
          } else if (code === 'auth/popup-blocked') {
            setAuthError('حظر المتصفح نافذة تسجيل الدخول. يرجى السماح بالنوافذ المنبثقة.');
          } else if (isOfflineError(error)) {
            setAuthError(
              'تعذر الاتصال بقاعدة البيانات حالياً. يرجى التحقق من الإنترنت أو تعطيل مانع الإعلانات ثم إعادة المحاولة.',
            );
          } else {
            setAuthError('تعذر تسجيل الدخول بحساب Google حالياً. يرجى المحاولة مجدداً.');
          }
        } finally {
          setSigningIn(false);
        }
      },

      signInWithEmail: async (email, password) => {
        setAuthError(null); setSigningIn(true);
        try {
          const accounts = readLocalAccounts();
          const account = accounts.find((a) => a.email === email.trim().toLowerCase());
          if (!account) { setAuthError('هذا البريد غير مسجل. أنشئ حساباً جديداً أولاً.'); return; }
          if (account.passHash !== (await hashPassword(email, password))) { setAuthError('كلمة المرور غير صحيحة.'); return; }
          const prof = localProfileFor(account);
          localStorage.setItem('glucosafe-local-session', JSON.stringify(prof));
          setLocalProfile(prof);
        } finally { setSigningIn(false); }
      },
      registerWithEmail: async (email, password, role, meta) => {
        setAuthError(null); setSigningIn(true);
        try {
          const normalized = email.trim().toLowerCase();
          const accounts = readLocalAccounts();
          if (accounts.some((a) => a.email === normalized)) { setAuthError('هذا البريد مسجل مسبقاً. سجّل الدخول.'); return; }
          const account: LocalAccount = { email: normalized, passHash: await hashPassword(email, password), role, diabetesType: meta?.diabetesType, specialty: meta?.specialty };
          accounts.push(account);
          localStorage.setItem('glucosafe-local-accounts', JSON.stringify(accounts));
          const prof = localProfileFor(account);
          localStorage.setItem('glucosafe-local-session', JSON.stringify(prof));
          setLocalProfile(prof);
        } finally { setSigningIn(false); }
      },
      resetPassword: async () => {
        setAuthError('الحسابات المحلية لا تستعيد كلمة المرور بالبريد بعد. أنشئ حساباً جديداً ببريد آخر أو ادخل بحساب Google.');
      },
      createMissingProfile: async (role, meta) => {
        if (!user) return;
        setAuthError(null);
        setSigningIn(true);
        try {
          const created = await loadOrCreateProfile(user, {
            role,
            diabetesType: meta?.diabetesType,
            specialty: meta?.specialty,
          });
          setProfile(created);
        } catch (err) {
          setAuthError(
            isOfflineError(err)
              ? 'تعذر الاتصال بقاعدة البيانات حالياً. يرجى التحقق من الإنترنت ثم المحاولة مرة أخرى.'
              : 'تعذر إنشاء ملف المستخدم. يرجى المحاولة مرة أخرى.',
          );
        } finally {
          setSigningIn(false);
        }
      },
      signOutUser: async () => {
        setAuthError(null);
        localStorage.removeItem('glucosafe-local-session');
        setLocalProfile(null);
        await signOut(auth);
        setProfile(null);
        setUser(null);
      },
    }),
    [authReady, user, profile, authError, signingIn, localProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
