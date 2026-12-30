export type ScreenId =
  | 'home'
  | 'glucose'
  | 'meds'
  | 'nutrition'
  | 'devices'
  | 'ai'
  | 'doctor';

export type GlucoseContextTag =
  | 'قبل الأكل'
  | 'بعد الأكل'
  | 'صائم'
  | 'قبل النوم'
  | 'أثناء الرياضة'
  | 'فجراً (نوبة انخفاض)';

export type GlucoseSeverity = 'in-range' | 'high' | 'low';

export interface GlucoseReading {
  id: string;
  value: number;
  context: GlucoseContextTag;
  timestamp: string;
  source: 'جهاز Bluetooth' | 'إدخال يدوي' | 'مزامنة آلية';
  symptoms: string[];
  createdAt: number;
  note?: string;
}

export interface MedicationItem {
  id: string;
  name: string;
  subtitle: string;
  dosage: string;
  time: string;
  kind: 'insulin-rapid' | 'insulin-basal' | 'oral';
  status: 'taken' | 'upcoming' | 'scheduled';
  siteNote?: string;
}

export type HungerLevel = 'جائع جداً' | 'شبع مريح' | 'امتلاء زائد';

export interface MealEntry {
  id: string;
  type: string;
  time: string;
  description: string;
  calories: number;
  carbs: number;
  protein: number;
  fat: number;
  glucoseBefore?: number;
  glucoseAfter?: number;
  hungerLevel?: HungerLevel;
  patientNote?: string;
  alternativeTip?: string;
}

export interface NearbyDevice {
  id: string;
  name: string;
  signal: string;
  paired: boolean;
}

export interface SavedDevice {
  id: string;
  name: string;
  connected: boolean;
  lastSync: string;
  importedCount: number;
  linkedSince: string;
}

export interface AutoReading {
  id: string;
  value: number;
  time: string;
  deviceName: string;
  classification: string | null;
}

export interface CgmDevice {
  id: string;
  name: string;
  description: string;
  connected: boolean;
  lastImport?: string;
}

export interface DoctorPatient {
  id: string;
  name: string;
  diabetesType: string;
  lastReadingAgo: string;
  glucose: number;
  severity: 'critical' | 'high' | 'stable';
  detailLine: string;
  hba1c: string;
  tirPercent: number;
  recentNotes: string[];
  isCurrentPatient?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  time: string;
  isError?: boolean;
}

export interface ShoppingItem {
  id: string;
  label: string;
  checked: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  time: string;
  severity: 'info' | 'warning' | 'error' | 'success';
  read: boolean;
}

export interface GlucoState {
  patientName: string;
  diabetesType: string;
  doctorName: string;
  doctorSpecialty: string;
  doctorDirective: string;
  doctorDirectiveTime: string;
  targetLow: number;
  targetHigh: number;
  carbRatio: number;
  correctionFactor: number;
  targetBgForCalc: number;
  activeInsulinIob: number;
  injectionSite: string;
  readings: GlucoseReading[];
  medications: MedicationItem[];
  meals: MealEntry[];
  waterCups: number;
  shoppingList: ShoppingItem[];
  nearbyDevices: NearbyDevice[];
  savedDevices: SavedDevice[];
  autoReadings: AutoReading[];
  cgmDevices: CgmDevice[];
  doctorPatients: DoctorPatient[];
  chatMessages: ChatMessage[];
  aiLanguage: 'ar' | 'en' | 'fr';
  notifications: NotificationItem[];
  toastMessage: string | null;
}
