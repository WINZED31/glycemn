import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { INITIAL_GLUCO_STATE } from '../data/seed';
import {
  db,
  handleFirestoreError,
  isOfflineError,
  OperationType,
  withFirestoreRetry,
} from '../lib/firebase';
import type {
  ChatMessage,
  GlucoState,
  GlucoseContextTag,
  GlucoseReading,
  HungerLevel,
  MealEntry,
  MedicationItem,
  ScreenId,
} from '../types/gluco';
import { useAuth } from './AuthContext';

const STORAGE_PREFIX = 'glucosafe_state_v2_';

function loadUserLocalState(uid: string): GlucoState {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${uid}`);
    if (!raw) return INITIAL_GLUCO_STATE;
    const parsed = JSON.parse(raw) as Partial<GlucoState>;
    return {
      ...INITIAL_GLUCO_STATE,
      ...parsed,
      toastMessage: null,
    };
  } catch {
    return INITIAL_GLUCO_STATE;
  }
}

export function getGlucoseSeverity(value: number, low = 70, high = 140) {
  if (value < low) return 'low' as const;
  if (value > high) return 'high' as const;
  return 'in-range' as const;
}

export function getSeverityLabelAr(severity: 'low' | 'high' | 'in-range') {
  if (severity === 'low') return 'منخفض';
  if (severity === 'high') return 'مرتفع';
  return 'ضمن النطاق';
}

function formatTimeNowAr(): string {
  try {
    const now = new Date();
    const hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const period = hours >= 12 ? 'م' : 'ص';
    const h12 = hours % 12 || 12;
    return `اليوم ${h12}:${minutes} ${period}`;
  } catch {
    return 'الآن';
  }
}

function formatShortTimeAr(): string {
  try {
    const now = new Date();
    const hours = now.getHours();
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const period = hours >= 12 ? 'م' : 'ص';
    const h12 = hours % 12 || 12;
    return `${h12}:${minutes} ${period}`;
  } catch {
    return 'الآن';
  }
}

interface GlucoContextValue {
  state: GlucoState;
  activeScreen: ScreenId;
  setActiveScreen: (screen: ScreenId) => void;
  showToast: (msg: string) => void;
  clearToast: () => void;
  addGlucoseReading: (
    value: number,
    context: GlucoseContextTag,
    symptoms?: string[],
    source?: 'جهاز Bluetooth' | 'إدخال يدوي' | 'مزامنة آلية',
  ) => void;
  confirmMedication: (medId: string) => void;
  logInsulinDose: (units: number) => void;
  setInjectionSite: (site: string) => void;
  addMeal: (meal: {
    type: string;
    description: string;
    calories: number;
    carbs: number;
    protein: number;
    fat: number;
    hungerLevel?: HungerLevel;
    patientNote?: string;
    alternativeTip?: string;
  }) => void;
  addWaterCup: () => void;
  toggleShoppingItem: (id: string) => void;
  addShoppingItem: (label: string) => void;
  pairNearbyDevice: (id: string) => void;
  rescanDevices: () => void;
  syncSavedDevice: (id: string) => void;
  toggleSavedDeviceConnection: (id: string) => void;
  classifyAutoReading: (id: string, label: string) => void;
  importCgmDevice: (id: string) => void;
  sendDoctorDirective: (patientId: string, text: string) => void;
  linkNewPatient: (code: string) => void;
  setAiLanguage: (lang: 'ar' | 'en' | 'fr') => void;
  appendChatMessage: (msg: Omit<ChatMessage, 'id' | 'time'>) => void;
  markAllNotificationsRead: () => void;
  resetDemoData: () => void;
}

const GlucoContext = createContext<GlucoContextValue | null>(null);

export const GlucoProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile } = useAuth();
  const uid = user?.uid ?? 'guest';

  const [state, setState] = useState<GlucoState>(() => {
    const base = loadUserLocalState(uid);
    if (!profile) return base;
    return {
      ...base,
      patientName: profile.role === 'patient' ? profile.displayName : base.patientName,
      diabetesType: profile.diabetesType || base.diabetesType,
      doctorName: profile.role === 'doctor' ? profile.displayName : base.doctorName,
      doctorSpecialty: profile.specialty || base.doctorSpecialty,
    };
  });

  const [activeScreen, setActiveScreen] = useState<ScreenId>(
    profile?.role === 'doctor' ? 'doctor' : 'home',
  );
  const toastTimerRef = useRef<number | null>(null);

  // Sync identity metadata and load bounded Firestore collections once per signed-in user
  useEffect(() => {
    if (!user || !profile) return;
    let cancelled = false;

    const loadCloudData = async () => {
      try {
        const stateRef = doc(db, 'users', user.uid, 'state', 'current');
        const stateSnap = await withFirestoreRetry(() => getDoc(stateRef));
        const readingsQ = query(
          collection(db, 'users', user.uid, 'readings'),
          where('ownerId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(50),
        );
        const mealsQ = query(
          collection(db, 'users', user.uid, 'meals'),
          where('ownerId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(50),
        );
        const medsQ = query(
          collection(db, 'users', user.uid, 'medications'),
          where('ownerId', '==', user.uid),
          orderBy('createdAt', 'desc'),
          limit(50),
        );

        const [readingsSnap, mealsSnap, medsSnap] = await withFirestoreRetry(() =>
          Promise.all([getDocs(readingsQ), getDocs(mealsQ), getDocs(medsQ)]),
        );

        let extraClinicPatients: GlucoState['doctorPatients'] = [];
        if (profile.role === 'doctor') {
          const linksQ = query(
            collection(db, 'clinicLinks'),
            where('doctorId', '==', user.uid),
            limit(50),
          );
          const linksSnap = await withFirestoreRetry(() => getDocs(linksQ));
          extraClinicPatients = linksSnap.docs.map((d) => {
            const ld = d.data();
            return {
              id: d.id,
              name: String(ld.patientName || `مريض مرتبط (${ld.linkCode})`),
              diabetesType: 'النوع الثاني',
              lastReadingAgo: 'مرتبط بالحساب',
              glucose: 122,
              severity: 'stable' as const,
              detailLine: `رمز الربط: ${String(ld.linkCode || '')}`,
              hba1c: '6.4%',
              tirPercent: 80,
              recentNotes: [`تم ربط الحساب برمز ${String(ld.linkCode || '')}.`],
            };
          });
        }

        if (cancelled) return;

        setState((prev) => {
          const cloudState = stateSnap.exists() ? stateSnap.data() : null;
          const cloudReadings: GlucoseReading[] = readingsSnap.docs.map((d) => {
            const rd = d.data();
            return {
              id: d.id,
              value: Number(rd.value) || 120,
              context: (rd.context as GlucoseContextTag) || 'قبل الأكل',
              timestamp: String(rd.timestamp || 'الآن'),
              source: (rd.source as GlucoseReading['source']) || 'إدخال يدوي',
              symptoms: Array.isArray(rd.symptoms) ? rd.symptoms.map(String) : [],
              note: rd.note ? String(rd.note) : undefined,
              createdAt: Date.now(),
            };
          });
          const cloudMeals: MealEntry[] = mealsSnap.docs.map((d) => {
            const md = d.data();
            return {
              id: d.id,
              type: String(md.type || 'وجبة'),
              time: String(md.time || 'الآن'),
              description: String(md.description || ''),
              calories: Number(md.calories) || 0,
              carbs: Number(md.carbs) || 0,
              protein: Number(md.protein) || 0,
              fat: Number(md.fat) || 0,
              patientNote: md.patientNote ? String(md.patientNote) : undefined,
              alternativeTip: md.alternativeTip ? String(md.alternativeTip) : undefined,
            };
          });
          const cloudMeds: MedicationItem[] = medsSnap.docs.map((d) => {
            const md = d.data();
            return {
              id: d.id,
              name: String(md.name || ''),
              subtitle: String(md.subtitle || ''),
              dosage: String(md.dosage || ''),
              time: String(md.time || ''),
              kind: (md.kind as MedicationItem['kind']) || 'oral',
              status: (md.status as MedicationItem['status']) || 'scheduled',
              siteNote: md.siteNote ? String(md.siteNote) : undefined,
            };
          });

          const existingIds = new Set(prev.doctorPatients.map((p) => p.id));
          const mergedPatients = [
            ...extraClinicPatients.filter((p) => !existingIds.has(p.id)),
            ...prev.doctorPatients,
          ];

          return {
            ...prev,
            patientName: profile.role === 'patient' ? profile.displayName : prev.patientName,
            diabetesType: profile.diabetesType || prev.diabetesType,
            doctorName: profile.role === 'doctor' ? profile.displayName : prev.doctorName,
            doctorSpecialty: profile.specialty || prev.doctorSpecialty,
            targetLow: cloudState?.targetLow ? Number(cloudState.targetLow) : prev.targetLow,
            targetHigh: cloudState?.targetHigh ? Number(cloudState.targetHigh) : prev.targetHigh,
            carbRatio: cloudState?.carbRatio ? Number(cloudState.carbRatio) : prev.carbRatio,
            correctionFactor: cloudState?.correctionFactor
              ? Number(cloudState.correctionFactor)
              : prev.correctionFactor,
            targetBgForCalc: cloudState?.targetBgForCalc
              ? Number(cloudState.targetBgForCalc)
              : prev.targetBgForCalc,
            activeInsulinIob:
              typeof cloudState?.activeInsulinIob === 'number'
                ? cloudState.activeInsulinIob
                : prev.activeInsulinIob,
            injectionSite: cloudState?.injectionSite
              ? String(cloudState.injectionSite)
              : prev.injectionSite,
            waterCups:
              typeof cloudState?.waterCups === 'number' ? cloudState.waterCups : prev.waterCups,
            doctorDirective: cloudState?.doctorDirective
              ? String(cloudState.doctorDirective)
              : prev.doctorDirective,
            doctorDirectiveTime: cloudState?.doctorDirectiveTime
              ? String(cloudState.doctorDirectiveTime)
              : prev.doctorDirectiveTime,
            aiLanguage:
              cloudState?.aiLanguage === 'en' || cloudState?.aiLanguage === 'fr'
                ? cloudState.aiLanguage
                : prev.aiLanguage,
            readings: cloudReadings.length > 0 ? cloudReadings : prev.readings,
            meals: cloudMeals.length > 0 ? cloudMeals : prev.meals,
            medications: cloudMeds.length > 0 ? cloudMeds : prev.medications,
            doctorPatients: mergedPatients,
          };
        });
      } catch (error) {
        if (isOfflineError(error)) {
          console.warn('Firestore temporarily offline; continuing with local data.');
          return;
        }
        handleFirestoreError(error, OperationType.GET, `users/${user.uid}`);
      }
    };

    void loadCloudData();
    return () => {
      cancelled = true;
    };
  }, [user?.uid, profile?.uid]);

  // Persist local mirror per user
  useEffect(() => {
    try {
      const toPersist = { ...state, toastMessage: null };
      localStorage.setItem(`${STORAGE_PREFIX}${uid}`, JSON.stringify(toPersist));
    } catch {
      // Ignore storage quota errors
    }
  }, [state, uid]);

  const showToast = (msg: string) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setState((prev) => ({ ...prev, toastMessage: msg }));
    toastTimerRef.current = window.setTimeout(() => {
      setState((prev) => ({ ...prev, toastMessage: null }));
    }, 3200);
  };

  const clearToast = () => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setState((prev) => ({ ...prev, toastMessage: null }));
  };

  const patchCloudWorkspace = (patch: Record<string, unknown>) => {
    if (!user) return;
    const statePath = `users/${user.uid}/state/current`;
    void updateDoc(doc(db, 'users', user.uid, 'state', 'current'), {
      ...patch,
      updatedAt: serverTimestamp(),
    }).catch((err) => {
      console.error('Failed syncing workspace state:', err, statePath);
    });
  };

  const value = useMemo<GlucoContextValue>(
    () => ({
      state,
      activeScreen,
      setActiveScreen,
      showToast,
      clearToast,
      addGlucoseReading: (readingVal, context, symptoms = [], source = 'إدخال يدوي') => {
        const clamped = Math.max(20, Math.min(600, Math.round(readingVal)));
        const id = `r-${Date.now()}`;
        const ts = formatTimeNowAr();
        const safeSymptoms = symptoms.slice(0, 10);
        const newReading: GlucoseReading = {
          id,
          value: clamped,
          context,
          timestamp: ts,
          source,
          symptoms: safeSymptoms,
          createdAt: Date.now(),
        };
        setState((prev) => {
          const isLow = clamped < prev.targetLow;
          const isHigh = clamped > prev.targetHigh;
          const nextNotifs = isLow
            ? [
                {
                  id: `n-${Date.now()}`,
                  title: 'تنبيه انخفاض سكر',
                  body: `تم تسجيل قراءة منخفضة (${clamped} mg/dL). يرجى التحقق وإعادة القياس بعد 15 دقيقة.`,
                  time: 'الآن',
                  severity: 'error' as const,
                  read: false,
                },
                ...prev.notifications,
              ]
            : prev.notifications;

          const nextPatients = prev.doctorPatients.map((p) =>
            p.isCurrentPatient
              ? {
                  ...p,
                  glucose: clamped,
                  lastReadingAgo: 'الآن',
                  severity: isLow ? 'critical' : isHigh ? 'high' : 'stable',
                  detailLine: `${context} • HbA1c: 6.1%`,
                }
              : p,
          );

          return {
            ...prev,
            readings: [newReading, ...prev.readings],
            notifications: nextNotifs,
            doctorPatients: nextPatients as GlucoState['doctorPatients'],
          };
        });

        if (user) {
          const path = `users/${user.uid}/readings/${id}`;
          void setDoc(doc(db, 'users', user.uid, 'readings', id), {
            ownerId: user.uid,
            value: clamped,
            context: context.slice(0, 40),
            timestamp: ts.slice(0, 60),
            source,
            symptoms: safeSymptoms,
            createdAt: serverTimestamp(),
          }).catch((err) => {
            handleFirestoreError(err, OperationType.CREATE, path);
          });
        }
        showToast(`تم حفظ قراءة السكر: ${clamped} mg/dL`);
      },
      confirmMedication: (medId) => {
        const confirmedSub = `تم التأكيد ${formatShortTimeAr()}`;
        setState((prev) => ({
          ...prev,
          medications: prev.medications.map((m) =>
            m.id === medId
              ? {
                  ...m,
                  status: 'taken',
                  subtitle: `${m.dosage} • ${confirmedSub}`,
                }
              : m,
          ),
        }));
        if (user && medId.startsWith('m-')) {
          const target = state.medications.find((m) => m.id === medId);
          if (target && target.status !== 'taken') {
            const path = `users/${user.uid}/medications/${medId}`;
            void setDoc(doc(db, 'users', user.uid, 'medications', medId), {
              ownerId: user.uid,
              name: target.name.slice(0, 100),
              subtitle: `${target.dosage} • ${confirmedSub}`.slice(0, 140),
              dosage: target.dosage.slice(0, 40),
              time: target.time.slice(0, 40),
              kind: target.kind,
              status: 'taken',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }).catch((err) => {
              console.error('Failed syncing medication:', err, path);
            });
          }
        }
        showToast('تم تأكيد أخذ الجرعة بنجاح');
      },
      logInsulinDose: (units) => {
        const rounded = Math.round(units * 2) / 2;
        const nextIob = Number((state.activeInsulinIob + rounded * 0.5).toFixed(1));
        const id = `m-${Date.now()}`;
        const timeNow = formatShortTimeAr();
        const subtitle = `${rounded.toFixed(1)} وحدة • ${state.injectionSite} • ${timeNow}`;
        setState((prev) => ({
          ...prev,
          activeInsulinIob: nextIob,
          medications: [
            {
              id,
              name: 'نوفورابيد (جرعة محسوبة)',
              subtitle,
              dosage: `${rounded.toFixed(1)} وحدة`,
              time: timeNow,
              kind: 'insulin-rapid',
              status: 'taken',
            },
            ...prev.medications,
          ],
        }));

        if (user) {
          patchCloudWorkspace({ activeInsulinIob: Math.min(50, nextIob) });
          void setDoc(doc(db, 'users', user.uid, 'medications', id), {
            ownerId: user.uid,
            name: 'نوفورابيد (جرعة محسوبة)',
            subtitle: subtitle.slice(0, 140),
            dosage: `${rounded.toFixed(1)} وحدة`,
            time: timeNow,
            kind: 'insulin-rapid',
            status: 'taken',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            console.error('Failed saving insulin dose:', err);
          });
        }
        showToast(`تم تسجيل ${rounded.toFixed(1)} وحدة أنسولين وحفظ موضع الحقن`);
      },
      setInjectionSite: (site) => {
        setState((prev) => ({ ...prev, injectionSite: site }));
        patchCloudWorkspace({ injectionSite: site.slice(0, 60) });
      },
      addMeal: (mealInput) => {
        const id = `meal-${Date.now()}`;
        const timeNow = formatShortTimeAr();
        const entry: MealEntry = {
          id,
          type: (mealInput.type || 'وجبة').slice(0, 60),
          time: timeNow,
          description: mealInput.description.slice(0, 300),
          calories: Math.max(0, Math.min(5000, Math.round(mealInput.calories))),
          carbs: Math.max(0, Math.min(500, Math.round(mealInput.carbs))),
          protein: Math.max(0, Math.min(400, Math.round(mealInput.protein))),
          fat: Math.max(0, Math.min(400, Math.round(mealInput.fat))),
          hungerLevel: mealInput.hungerLevel,
          patientNote: mealInput.patientNote?.slice(0, 240),
          alternativeTip: mealInput.alternativeTip?.slice(0, 240),
        };
        setState((prev) => ({
          ...prev,
          meals: [entry, ...prev.meals],
        }));

        if (user) {
          const payload: Record<string, unknown> = {
            ownerId: user.uid,
            type: entry.type,
            time: entry.time,
            description: entry.description,
            calories: entry.calories,
            carbs: entry.carbs,
            protein: entry.protein,
            fat: entry.fat,
            createdAt: serverTimestamp(),
          };
          if (entry.patientNote) payload.patientNote = entry.patientNote;
          if (entry.alternativeTip) payload.alternativeTip = entry.alternativeTip;

          void setDoc(doc(db, 'users', user.uid, 'meals', id), payload).catch((err) => {
            handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/meals/${id}`);
          });
        }
        showToast(`تمت إضافة الوجبة (${entry.calories} kcal)`);
      },
      addWaterCup: () => {
        const next = Math.min(14, state.waterCups + 1);
        setState((prev) => ({ ...prev, waterCups: next }));
        patchCloudWorkspace({ waterCups: next });
      },
      toggleShoppingItem: (id) => {
        setState((prev) => ({
          ...prev,
          shoppingList: prev.shoppingList.map((item) =>
            item.id === id ? { ...item, checked: !item.checked } : item,
          ),
        }));
      },
      addShoppingItem: (label) => {
        const trimmed = label.trim();
        if (!trimmed) return;
        setState((prev) => ({
          ...prev,
          shoppingList: [
            ...prev.shoppingList,
            { id: `s-${Date.now()}`, label: trimmed, checked: false },
          ],
        }));
        showToast('تمت إضافة العنصر لقائمة التسوق');
      },
      pairNearbyDevice: (id) => {
        setState((prev) => {
          const target = prev.nearbyDevices.find((d) => d.id === id);
          if (!target || target.paired) return prev;
          return {
            ...prev,
            nearbyDevices: prev.nearbyDevices.map((d) =>
              d.id === id ? { ...d, paired: true, signal: 'تم الربط والحفظ' } : d,
            ),
            savedDevices: [
              {
                id: `sd-${Date.now()}`,
                name: target.name,
                connected: true,
                lastSync: 'متصل الآن • دون تكرار',
                importedCount: 0,
                linkedSince: 'اليوم',
              },
              ...prev.savedDevices,
            ],
          };
        });
        showToast('تم ربط الجهاز وحفظه في حسابك');
      },
      rescanDevices: () => {
        setState((prev) => ({
          ...prev,
          nearbyDevices: prev.nearbyDevices.map((d) =>
            d.paired ? d : { ...d, signal: 'تم التحديث الآن • جاهز للربط' },
          ),
        }));
        showToast('تم تحديث قائمة الأجهزة القريبة');
      },
      syncSavedDevice: (id) => {
        setState((prev) => ({
          ...prev,
          savedDevices: prev.savedDevices.map((d) =>
            d.id === id
              ? {
                  ...d,
                  connected: true,
                  lastSync: 'تمت المزامنة الآن (0 مكرر)',
                  importedCount: d.importedCount + 1,
                }
              : d,
          ),
        }));
        showToast('تمت مزامنة القراءات بنجاح دون تكرار');
      },
      toggleSavedDeviceConnection: (id) => {
        setState((prev) => ({
          ...prev,
          savedDevices: prev.savedDevices.map((d) =>
            d.id === id
              ? {
                  ...d,
                  connected: !d.connected,
                  lastSync: !d.connected
                    ? 'تمت إعادة الاتصال بنجاح'
                    : 'تنبيه: انقطع الاتصال بالجهاز',
                }
              : d,
          ),
        }));
      },
      classifyAutoReading: (id, label) => {
        setState((prev) => ({
          ...prev,
          autoReadings: prev.autoReadings.map((r) =>
            r.id === id ? { ...r, classification: label } : r,
          ),
        }));
        showToast(`تم تصنيف القراءة: ${label}`);
      },
      importCgmDevice: (id) => {
        setState((prev) => ({
          ...prev,
          cgmDevices: prev.cgmDevices.map((d) =>
            d.id === id ? { ...d, connected: true, lastImport: 'اليوم' } : d,
          ),
        }));
        showToast('تم ربط خدمة الاستيراد الرسمي بنجاح');
      },
      sendDoctorDirective: (patientId, text) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        const directiveTime = `آخر تحديث: ${formatTimeNowAr()}`;
        setState((prev) => {
          const patient = prev.doctorPatients.find((p) => p.id === patientId);
          const isCurrent = patient?.isCurrentPatient;
          return {
            ...prev,
            doctorDirective: isCurrent ? `«${trimmed}»` : prev.doctorDirective,
            doctorDirectiveTime: isCurrent ? directiveTime : prev.doctorDirectiveTime,
            doctorPatients: prev.doctorPatients.map((p) =>
              p.id === patientId
                ? { ...p, recentNotes: [trimmed, ...p.recentNotes] }
                : p,
            ),
            notifications: isCurrent
              ? [
                  {
                    id: `n-${Date.now()}`,
                    title: `توجيه من ${prev.doctorName}`,
                    body: trimmed,
                    time: 'الآن',
                    severity: 'success',
                    read: false,
                  },
                  ...prev.notifications,
                ]
              : prev.notifications,
          };
        });
        patchCloudWorkspace({
          doctorDirective: `«${trimmed.slice(0, 490)}»`,
          doctorDirectiveTime: directiveTime.slice(0, 60),
        });
        showToast('تم إرسال التوجيه الطبي للمريض');
      },
      linkNewPatient: (code) => {
        const trimmed = code.trim().toUpperCase().replace(/[^A-Z0-9\-]/g, '').slice(0, 20);
        if (trimmed.length < 4) {
          showToast('يرجى إدخال رمز ربط صالح (4 أحرف على الأقل)');
          return;
        }
        const id = `link-${Date.now()}`;
        const patientName = `مريض مرتبط (${trimmed})`;
        setState((prev) => ({
          ...prev,
          doctorPatients: [
            {
              id,
              name: patientName,
              diabetesType: 'النوع الثاني',
              lastReadingAgo: 'تم الربط الآن',
              glucose: 122,
              severity: 'stable',
              detailLine: 'بانتظار مزامنة القراءات الأولى',
              hba1c: '6.4%',
              tirPercent: 80,
              recentNotes: [`تم ربط الحساب برمز ${trimmed}.`],
            },
            ...prev.doctorPatients,
          ],
        }));

        if (user && profile?.role === 'doctor') {
          void setDoc(doc(db, 'clinicLinks', id), {
            doctorId: user.uid,
            patientName,
            linkCode: trimmed,
            status: 'active',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          }).catch((err) => {
            handleFirestoreError(err, OperationType.CREATE, `clinicLinks/${id}`);
          });
        }
        showToast(`تم ربط حساب المريض بنجاح (${trimmed})`);
      },
      setAiLanguage: (lang) => {
        setState((prev) => ({ ...prev, aiLanguage: lang }));
        patchCloudWorkspace({ aiLanguage: lang });
      },
      appendChatMessage: (msg) => {
        setState((prev) => ({
          ...prev,
          chatMessages: [
            ...prev.chatMessages,
            { ...msg, id: `cm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, time: formatShortTimeAr() },
          ],
        }));
      },
      markAllNotificationsRead: () => {
        setState((prev) => ({
          ...prev,
          notifications: prev.notifications.map((n) => ({ ...n, read: true })),
        }));
      },
      resetDemoData: () => {
        localStorage.removeItem(`${STORAGE_PREFIX}${uid}`);
        setState({
          ...INITIAL_GLUCO_STATE,
          patientName: profile?.role === 'patient' ? profile.displayName : INITIAL_GLUCO_STATE.patientName,
          doctorName: profile?.role === 'doctor' ? profile.displayName : INITIAL_GLUCO_STATE.doctorName,
        });
        showToast('تمت استعادة البيانات الافتراضية');
      },
    }),
    [state, activeScreen, uid, user, profile],
  );

  return <GlucoContext.Provider value={value}>{children}</GlucoContext.Provider>;
};

export function useGluco(): GlucoContextValue {
  const ctx = useContext(GlucoContext);
  if (!ctx) throw new Error('useGluco must be used within GlucoProvider');
  return ctx;
}
