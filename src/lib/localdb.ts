/**
 * قاعدة بيانات محلية 100% على جهاز المستخدم.
 * المحرك الأساسي: IndexedDB (سريع ويدعم آلاف السجلات).
 * احتياطي تلقائي: localStorage لو IndexedDB غير متاح (وضع التصفح الخاص قديمًا... إلخ).
 * لا يتم إرسال أي بيانات لأي سيرفر.
 */

import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type BackupFile,
  type ClosedMonth,
  type TripRecord,
} from "./types";

const DB_NAME = "scooter-log-db";
const DB_VERSION = 2;
const TRIPS = "trips";
const SETTINGS = "settings";
const CLOSED = "closed";
const LS_KEY = "scooter-log-fallback-data";
const LS_CLOSED_KEY = "scooter-log-fallback-closed";

let idbPromise: Promise<IDBDatabase> | null = null;
let forceFallback = false;

function hasIDB(): boolean {
  return typeof window !== "undefined" && "indexedDB" in window && window.indexedDB !== null;
}

function openIDB(): Promise<IDBDatabase> {
  if (!idbPromise) {
    idbPromise = new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(TRIPS)) {
          const store = db.createObjectStore(TRIPS, { keyPath: "id" });
          store.createIndex("date", "date", { unique: false });
        }
        if (!db.objectStoreNames.contains(SETTINGS)) {
          db.createObjectStore(SETTINGS, { keyPath: "key" });
        }
        if (!db.objectStoreNames.contains(CLOSED)) {
          db.createObjectStore(CLOSED, { keyPath: "month" });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("indexedDB open failed"));
    });
  }
  return idbPromise;
}

/* ---------- احتياطي localStorage ---------- */

interface FallbackData {
  trips: TripRecord[];
  settings: AppSettings;
}

function lsRead(): FallbackData {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FallbackData>;
      return {
        trips: Array.isArray(parsed.trips) ? parsed.trips : [],
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      };
    }
  } catch {
    /* تجاهل */
  }
  return { trips: [], settings: DEFAULT_SETTINGS };
}

function closedRead(): ClosedMonth[] {
  try {
    const raw = localStorage.getItem(LS_CLOSED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (Array.isArray(parsed)) return parsed as ClosedMonth[];
    }
  } catch {
    /* تجاهل */
  }
  return [];
}

function closedWrite(list: ClosedMonth[]): void {
  try {
    localStorage.setItem(LS_CLOSED_KEY, JSON.stringify(list));
  } catch {
    /* التخزين ممتلئ — تجاهل */
  }
}

function lsWrite(data: FallbackData): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  } catch {
    /* التخزين ممتلئ — تجاهل */
  }
}

/* ---------- أدوات مساعدة ---------- */

function sortTrips(list: TripRecord[]): TripRecord[] {
  return [...list].sort((a, b) =>
    a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? 1 : -1
  );
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("indexedDB request failed"));
  });
}

/** ترتيب تصاعدي داخل اليوم (حسب وقت الإضافة) */
function sortAsc(list: TripRecord[]): TripRecord[] {
  return [...list].sort((a, b) =>
    a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1
  );
}

/* ---------- الواجهة العامة ---------- */

export async function getAllTrips(): Promise<TripRecord[]> {
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction(TRIPS, "readonly");
      const all = await reqToPromise(tx.objectStore(TRIPS).getAll() as IDBRequest<TripRecord[]>);
      return sortTrips(all);
    } catch {
      forceFallback = true;
    }
  }
  return sortTrips(lsRead().trips);
}

/** مشاوير شهر معيّن (شامل الحدود) */
export async function getTripsInRange(start: string, end: string): Promise<TripRecord[]> {
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction(TRIPS, "readonly");
      const index = tx.objectStore(TRIPS).index("date");
      const range = IDBKeyRange.bound(start, end);
      const result = await reqToPromise(index.getAll(range) as IDBRequest<TripRecord[]>);
      return sortTrips(result);
    } catch {
      forceFallback = true;
    }
  }
  const data = lsRead();
  return sortTrips(data.trips.filter((t) => t.date >= start && t.date <= end));
}

export async function putTrip(trip: TripRecord): Promise<void> {
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction(TRIPS, "readwrite");
      await reqToPromise(tx.objectStore(TRIPS).put(trip));
      return;
    } catch {
      forceFallback = true;
    }
  }
  const data = lsRead();
  const idx = data.trips.findIndex((t) => t.id === trip.id);
  if (idx >= 0) data.trips[idx] = trip;
  else data.trips.push(trip);
  lsWrite(data);
}

export async function deleteTrip(id: string): Promise<void> {
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction(TRIPS, "readwrite");
      await reqToPromise(tx.objectStore(TRIPS).delete(id));
      return;
    } catch {
      forceFallback = true;
    }
  }
  const data = lsRead();
  data.trips = data.trips.filter((t) => t.id !== id);
  lsWrite(data);
}

export async function clearTrips(): Promise<void> {
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction(TRIPS, "readwrite");
      await reqToPromise(tx.objectStore(TRIPS).clear());
      return;
    } catch {
      forceFallback = true;
    }
  }
  lsWrite({ ...lsRead(), trips: [] });
}

export async function getSettings(): Promise<AppSettings> {
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction(SETTINGS, "readonly");
      const rec = await reqToPromise(
        tx.objectStore(SETTINGS).get("app") as IDBRequest<{ key: string } & AppSettings | undefined>
      );
      if (rec) {
        return {
          driverName: rec.driverName ?? "",
          company: rec.company ?? "",
          standardHours: rec.standardHours ?? 8,
          shiftStart: hmOrDefault(rec.shiftStart, DEFAULT_SETTINGS.shiftStart),
          shiftEnd: hmOrDefault(rec.shiftEnd, DEFAULT_SETTINGS.shiftEnd),
        };
      }
      return DEFAULT_SETTINGS;
    } catch {
      forceFallback = true;
    }
  }
  return { ...DEFAULT_SETTINGS, ...lsRead().settings };
}

function hmOrDefault(v: unknown, fallback: string): string {
  return typeof v === "string" && /^\d{2}:\d{2}$/.test(v) ? v : fallback;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction(SETTINGS, "readwrite");
      await reqToPromise(tx.objectStore(SETTINGS).put({ key: "app", ...settings }));
      return;
    } catch {
      forceFallback = true;
    }
  }
  lsWrite({ ...lsRead(), settings });
}

/* ---------- الشهور المقفولة ---------- */

function sortClosedDesc(list: ClosedMonth[]): ClosedMonth[] {
  return [...list].sort((a, b) => (a.month < b.month ? 1 : a.month > b.month ? -1 : 0));
}

/** كل الشهور المقفولة — الأحدث أولًا */
export async function getClosedMonths(): Promise<ClosedMonth[]> {
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction(CLOSED, "readonly");
      const all = await reqToPromise(tx.objectStore(CLOSED).getAll() as IDBRequest<ClosedMonth[]>);
      return sortClosedDesc(all);
    } catch {
      forceFallback = true;
    }
  }
  return sortClosedDesc(closedRead());
}

export async function getClosedMonth(month: string): Promise<ClosedMonth | null> {
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction(CLOSED, "readonly");
      const rec = await reqToPromise(
        tx.objectStore(CLOSED).get(month) as IDBRequest<ClosedMonth | undefined>
      );
      return rec ?? null;
    } catch {
      forceFallback = true;
    }
  }
  return closedRead().find((c) => c.month === month) ?? null;
}

export async function putClosedMonth(cm: ClosedMonth): Promise<void> {
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction(CLOSED, "readwrite");
      await reqToPromise(tx.objectStore(CLOSED).put(cm));
      return;
    } catch {
      forceFallback = true;
    }
  }
  const list = closedRead().filter((c) => c.month !== cm.month);
  list.push(cm);
  closedWrite(list);
}

export async function deleteClosedMonth(month: string): Promise<void> {
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction(CLOSED, "readwrite");
      await reqToPromise(tx.objectStore(CLOSED).delete(month));
      return;
    } catch {
      forceFallback = true;
    }
  }
  closedWrite(closedRead().filter((c) => c.month !== month));
}

/** تصدير كل البيانات كنسخة احتياطية (شاملة الشهور المقفولة) */
export async function exportData(): Promise<BackupFile> {
  const [trips, closed, settings] = await Promise.all([
    getAllTrips(),
    getClosedMonths(),
    getSettings(),
  ]);
  return {
    app: "scooter-log",
    version: 2,
    exportedAt: new Date().toISOString(),
    trips: sortAsc(trips),
    closedMonths: closed.map((c) => ({ ...c, trips: sortAsc(c.trips) })),
    settings,
  };
}

function sanitizeTrip(raw: unknown): TripRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(r.date)) return null;
  const num = (v: unknown): number | null => {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
    return null;
  };
  const str = (v: unknown): string => (typeof v === "string" ? v : "");
  const hm = (v: unknown): string =>
    typeof v === "string" && /^\d{2}:\d{2}$/.test(v) ? v : "";
  // صور العداد — نقبل data URLs للصور فقط وبحد أقصى للحجم
  const photo = (v: unknown): string | undefined =>
    typeof v === "string" && v.startsWith("data:image/") && v.length <= 4_000_000
      ? v
      : undefined;
  return {
    id: typeof r.id === "string" && r.id ? r.id : `${Date.now()}-${Math.random()}`,
    date: r.date,
    attendance: hm(r.attendance),
    checkout: hm(r.checkout),
    destination: str(r.destination),
    description: str(r.description),
    odoStart: num(r.odoStart),
    odoEnd: num(r.odoEnd),
    odoStartPhoto: photo(r.odoStartPhoto),
    odoEndPhoto: photo(r.odoEndPhoto),
    overtime: num(r.overtime),
    createdAt: typeof r.createdAt === "number" ? r.createdAt : Date.now(),
    updatedAt: typeof r.updatedAt === "number" ? r.updatedAt : Date.now(),
  };
}

/** استيراد نسخة احتياطية — يستبدل كل البيانات الحالية (شاملة الشهور المقفولة) بعد التنظيف والتحقق */
export async function importData(
  raw: unknown
): Promise<{ imported: number; closedImported: number; settings: AppSettings }> {
  if (!raw || typeof raw !== "object" || !Array.isArray((raw as Record<string, unknown>).trips)) {
    throw new Error("invalid-backup");
  }
  const obj = raw as Record<string, unknown>;
  const trips = (obj.trips as unknown[]).map(sanitizeTrip).filter((t): t is TripRecord => t !== null);
  const s = (obj.settings ?? {}) as Record<string, unknown>;
  const settings: AppSettings = {
    driverName: typeof s.driverName === "string" ? s.driverName : "",
    company: typeof s.company === "string" ? s.company : "",
    standardHours: Number(s.standardHours) > 0 && Number(s.standardHours) <= 24
      ? Number(s.standardHours)
      : 8,
    shiftStart: hmOrDefault(s.shiftStart, DEFAULT_SETTINGS.shiftStart),
    shiftEnd: hmOrDefault(s.shiftEnd, DEFAULT_SETTINGS.shiftEnd),
  };
  const closedMonths: ClosedMonth[] = Array.isArray(obj.closedMonths)
    ? (obj.closedMonths as unknown[])
        .map(sanitizeClosedMonth)
        .filter((c): c is ClosedMonth => c !== null)
    : [];
  if (!forceFallback && hasIDB()) {
    try {
      const db = await openIDB();
      const tx = db.transaction([TRIPS, SETTINGS, CLOSED], "readwrite");
      tx.objectStore(TRIPS).clear();
      for (const t of trips) tx.objectStore(TRIPS).put(t);
      tx.objectStore(SETTINGS).put({ key: "app", ...settings });
      tx.objectStore(CLOSED).clear();
      for (const c of closedMonths) tx.objectStore(CLOSED).put(c);
      await new Promise<void>((resolve, reject) => {
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error ?? new Error("import failed"));
      });
      return { imported: trips.length, closedImported: closedMonths.length, settings };
    } catch {
      forceFallback = true;
    }
  }
  lsWrite({ trips, settings });
  closedWrite(closedMonths);
  return { imported: trips.length, closedImported: closedMonths.length, settings };
}

function sanitizeClosedMonth(raw: unknown): ClosedMonth | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(r.month)) return null;
  if (!Array.isArray(r.trips)) return null;
  const trips = (r.trips as unknown[]).map(sanitizeTrip).filter((t): t is TripRecord => t !== null);
  return {
    month: r.month,
    closedAt: typeof r.closedAt === "number" && Number.isFinite(r.closedAt) ? r.closedAt : Date.now(),
    trips,
  };
}
