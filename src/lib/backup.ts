"use client";

/**
 * النسخة الاحتياطية: تنزيل ملف JSON واستعادة ملف — مع تحقق فعلي
 * من إن النسخة اتعملت صح وإن الاستعادة وصلت لقاعدة البيانات بالكامل.
 */

import { exportData, getAllTrips, getClosedMonths, importData } from "./localdb";
import type { BackupFile } from "./types";

export interface BackupResult {
  trips: number;
  closed: number;
}

/** تنزيل نسخة احتياطية كملف — مع التحقق من سلامة الملف قبل التنزيل */
export async function downloadBackup(): Promise<BackupResult> {
  const data = await exportData();
  const json = JSON.stringify(data, null, 2);

  // تحقق 1: نقرأ النص من جديد ونتأكد إنه JSON سليم وشكل الملف صحيح
  const parsed = JSON.parse(json) as BackupFile;
  if (parsed.app !== "scooter-log" || !Array.isArray(parsed.trips) || !Array.isArray(parsed.closedMonths)) {
    throw new Error("verify-failed");
  }

  const blob = new Blob([json], { type: "application/json" });
  // تحقق 2: الملف مش فاضي
  if (blob.size < 10) throw new Error("empty-backup");

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `scooter-log-backup-${data.exportedAt.slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  // نسيب الـ URL شوية عشان المتصفح يكمل التنزيل قبل السحب
  setTimeout(() => URL.revokeObjectURL(url), 10_000);

  return { trips: data.trips.length, closed: data.closedMonths?.length ?? 0 };
}

/** استعادة ملف نسخة احتياطية — مع التحقق إن البيانات نزلت فعلًا لقاعدة البيانات */
export async function restoreBackupFile(file: File): Promise<BackupResult> {
  const text = await file.text();
  const parsed = JSON.parse(text) as unknown;
  const result = await importData(parsed);

  // تحقق نهائي: نقرأ من قاعدة البيانات نفسها ونتأكد إن العدد مطابق
  const [trips, closed] = await Promise.all([getAllTrips(), getClosedMonths()]);
  if (trips.length !== result.imported || closed.length !== result.closedImported) {
    throw new Error("verify-failed");
  }
  return { trips: trips.length, closed: closed.length };
}

/** قراءة ملف نسخة احتياطية للمعاينة قبل الاستعادة (عدد المشاوير والشهور المقفولة) */
export async function peekBackupFile(file: File): Promise<BackupResult & { exportedAt: string }> {
  const text = await file.text();
  const parsed = JSON.parse(text) as BackupFile;
  if (parsed.app !== "scooter-log" || !Array.isArray(parsed.trips)) {
    throw new Error("invalid-backup");
  }
  return {
    trips: parsed.trips.length,
    closed: Array.isArray(parsed.closedMonths) ? parsed.closedMonths.length : 0,
    exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : "",
  };
}
