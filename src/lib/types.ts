/**
 * أنواع البيانات المشتركة لسيستم "دفتر المشاوير"
 * كل البيانات تُخزَّن محليًا على جهاز المستخدم (IndexedDB) — لا يوجد سيرفر.
 */

export interface TripRecord {
  id: string;
  /** التاريخ بصيغة YYYY-MM-DD */
  date: string;
  /** الحضور بصيغة HH:mm (24 ساعة) */
  attendance: string;
  /** الانصراف بصيغة HH:mm (24 ساعة) */
  checkout: string;
  /** المشوار (المنطقة / الوجهة) */
  destination: string;
  /** وصف المشوار */
  description: string;
  /** بداية العداد */
  odoStart: number | null;
  /** نهاية العداد */
  odoEnd: number | null;
  /** صورة بداية العداد (data URL مضغوطة) — اختيارية */
  odoStartPhoto?: string;
  /** صورة نهاية العداد (data URL مضغوطة) — اختيارية */
  odoEndPhoto?: string;
  /** ساعات إضافية */
  overtime: number | null;
  /** طابع زمني للإنشاء (ميلي ثانية) */
  createdAt: number;
  /** طابع زمني لآخر تعديل (ميلي ثانية) */
  updatedAt: number;
}

export interface AppSettings {
  driverName: string;
  company: string;
  /** ساعات العمل الرسمية — الساعات الإضافية تُحسب تلقائيًا بعدها */
  standardHours: number;
  /** بداية الشفت الرسمي بصيغة HH:mm (الافتراضي 15:00 = 3 م) */
  shiftStart: string;
  /** نهاية الشفت الرسمي بصيغة HH:mm (الافتراضي 23:00 = 11 م) */
  shiftEnd: string;
}

export const DEFAULT_SETTINGS: AppSettings = {
  driverName: "",
  company: "",
  standardHours: 8,
  shiftStart: "15:00",
  shiftEnd: "23:00",
};

/** شهر مقفل — مشاويره محفوظة زي ما هي ومش قابلة للتعديل غير بعد إعادة الفتح */
export interface ClosedMonth {
  /** بصيغة YYYY-MM */
  month: string;
  /** طابع زمني لوقت التقفيل */
  closedAt: number;
  trips: TripRecord[];
}

/** شكل ملف النسخة الاحتياطية (الإصدار 2 — شامل الشهور المقفولة) */
export interface BackupFile {
  app: "scooter-log";
  version: 1 | 2;
  exportedAt: string;
  trips: TripRecord[];
  /** موجود في الإصدار 2 فقط — ملفات الإصدار 1 القديمة لسه بتشتغل */
  closedMonths?: ClosedMonth[];
  settings: AppSettings;
}

/** حساب الكيلومترات تلقائيًا من العداد */
export function tripKm(t: Pick<TripRecord, "odoStart" | "odoEnd">): number | null {
  if (t.odoStart == null || t.odoEnd == null) return null;
  const km = t.odoEnd - t.odoStart;
  return km >= 0 ? km : null;
}

/** معرّف فريد — يعمل في كل المتصفحات الحديثة */
export function uid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
