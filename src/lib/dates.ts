/**
 * أدوات التاريخ والوقت بالعربية — بدون أي مكتبات خارجية (Intl مدمج في المتصفح).
 * كل الأرقام تظهر بأرقام لاتينية (1، 2، 3) لسهولة القراءة في الكشوفات.
 */

import type { TripRecord } from "./types";

export const AR_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

/** مرتبة حسب getDay(): 0 = الأحد ... 6 = السبت */
export const AR_DAYS = [
  "الأحد",
  "الاثنين",
  "الثلاثاء",
  "الأربعاء",
  "الخميس",
  "الجمعة",
  "السبت",
];

/** أيام رأس التقويم — الأسبوع في مصر يبدأ من السبت */
export const AR_WEEKDAYS_CAL = ["سبت", "أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** تاريخ اليوم المحلي بصيغة YYYY-MM-DD (بدون مشاكل توقيت UTC) */
export function todayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** تحويل YYYY-MM-DD إلى Date محلي */
export function parseDate(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function dateToStr(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

/** اسم اليوم: "الأحد" */
export function dayName(s: string): string {
  return AR_DAYS[parseDate(s).getDay()];
}

/** "الأحد 9 نوفمبر 2025" */
export function formatFullDate(s: string): string {
  const d = parseDate(s);
  return `${AR_DAYS[d.getDay()]} ${d.getDate()} ${AR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "9 نوفمبر" */
export function formatShortDate(s: string): string {
  const d = parseDate(s);
  return `${d.getDate()} ${AR_MONTHS[d.getMonth()]}`;
}

/** "نوفمبر 2025" */
export function monthLabel(year: number, month0: number): string {
  return `${AR_MONTHS[month0]} ${year}`;
}

export function daysInMonth(year: number, month0: number): number {
  return new Date(year, month0 + 1, 0).getDate();
}

/** بداية ونهاية الشهر بصيغة YYYY-MM-DD — مفيدة لاستعلام قاعدة البيانات */
export function monthRange(year: number, month0: number): { start: string; end: string } {
  return {
    start: `${year}-${pad2(month0 + 1)}-01`,
    end: `${year}-${pad2(month0 + 1)}-${pad2(daysInMonth(year, month0))}`,
  };
}

/** تحويل الوقت المخزن "14:30" إلى "2:30 م" */
export function formatTime12(hhmm?: string | null): string {
  if (!hhmm) return "—";
  const parts = hhmm.split(":");
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return "—";
  const period = h < 12 ? "ص" : "م";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad2(m)} ${period}`;
}

/** الوقت الحالي بصيغة HH:mm */
export function nowHM(): string {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** التاريخ الهجري المقابل (تقويم أم القرى) — يُرجع نصًا فارغًا لو المتصفح لا يدعم */
export function hijriOf(dateStr: string): string {
  try {
    return new Intl.DateTimeFormat("ar-EG-u-ca-islamic-umalqura", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(parseDate(dateStr));
  } catch {
    return "";
  }
}

/** فرق الدقائق بين وقتين — لو الانصراف أقل من الحضور يعتبر شغال عبر منتصف الليل */
export function minutesBetween(start: string, end: string): number | null {
  if (!start || !end) return null;
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return null;
  let diff = eh * 60 + em - (sh * 60 + sm);
  if (diff < 0) diff += 24 * 60;
  return diff;
}

/**
 * الساعات الإضافية تُحسب تلقائيًا: أي وقت شغله بعد ساعات العمل الرسمية
 * مهما كان وقت الحضور والانصراف. بدقة عُشر ساعة (6 دقائق).
 */
export function overtimeHours(
  attendance: string | null | undefined,
  checkout: string | null | undefined,
  standardHours: number
): number | null {
  const m = minutesBetween(attendance ?? "", checkout ?? "");
  if (m == null) return null;
  const ot = Math.max(0, m / 60 - standardHours);
  return Math.round(ot * 10) / 10;
}

/**
 * شفت اليوم — الحضور والانصراف مرة واحدة في اليوم مش مع كل مشوار:
 * الحضور من أول مشوار سجّله، والانصراف من آخر مشوار عليه وقت انصراف.
 */
export function dayShiftOf(
  trips: Pick<TripRecord, "attendance" | "checkout" | "createdAt">[]
): { attendance: string; checkout: string } | null {
  const sorted = [...trips].sort((a, b) => a.createdAt - b.createdAt);
  const attendance = sorted.find((t) => t.attendance)?.attendance ?? "";
  const checkout = [...sorted].reverse().find((t) => t.checkout)?.checkout ?? "";
  if (!attendance && !checkout) return null;
  return { attendance, checkout };
}

/** ساعات إضافية اليوم كله — تُحسب مرة واحدة من شفت اليوم (مش من كل مشوار) */
export function dayOvertimeOf(
  trips: Pick<TripRecord, "attendance" | "checkout" | "createdAt">[],
  standardHours: number
): number | null {
  const ds = dayShiftOf(trips);
  if (!ds) return null;
  return overtimeHours(ds.attendance, ds.checkout, standardHours);
}

/** مفتاح شهر بصيغة YYYY-MM */
export function monthKey(year: number, month0: number): string {
  return `${year}-${pad2(month0 + 1)}`;
}

/** "2025-11" → "نوفمبر 2025" */
export function monthLabelFromKey(key: string): string {
  const [y, m] = key.split("-").map(Number);
  if (!y || !m || m < 1 || m > 12) return key;
  return monthLabel(y, m - 1);
}

/** تنسيق الأرقام: 12500 → "12,500" و 12.5 → "12.5" و 31.35 → "31.35" */
export function formatNum(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return rounded.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

/** عمود اليوم في التقويم (الأسبوع يبدأ السبت): السبت=0 ... الجمعة=6 */
export function calColumnIndex(d: Date): number {
  return (d.getDay() + 1) % 7;
}
