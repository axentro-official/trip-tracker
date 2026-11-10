"use client";

/**
 * دفتر المشاوير — الصفحة الرئيسية.
 * تطبيق يسجل فيه مندوب التوصيل مشاويره وعداد الاسكوتر يوميًا،
 * مع حساب الكيلومترات والساعات الإضافية تلقائيًا وكشف شهري جاهز للطباعة PDF.
 * كل البيانات محفوظة محليًا على جهازه (IndexedDB).
 * تابات: الشهر الحالي + الشهور المقفولة (تقفيل الشهر).
 * فوتر Axentro في كل الصفحات وفي الـ PDF.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { ArrowRight, FileDown, Lock, Play, Plus, Settings2, TriangleAlert, Upload, Download, FolderLock } from "lucide-react";
import {
  DEFAULT_SETTINGS,
  tripKm,
  type AppSettings,
  type ClosedMonth,
  type TripRecord,
} from "@/lib/types";
import {
  deleteClosedMonth,
  deleteTrip,
  getAllTrips,
  getClosedMonths,
  getSettings,
  getTripsInRange,
  putClosedMonth,
  putTrip,
  saveSettings,
} from "@/lib/localdb";
import { downloadBackup, restoreBackupFile, peekBackupFile } from "@/lib/backup";
import {
  dayOvertimeOf,
  dayShiftOf,
  monthKey,
  monthLabel,
  monthRange,
  todayStr,
  formatNum,
  formatShortDate,
} from "@/lib/dates";
import { releaseFocus } from "@/lib/utils";
import { MonthNav } from "@/components/delivery/month-nav";
import { StatsCards, type MonthStats } from "@/components/delivery/stats-cards";
import { DayCard } from "@/components/delivery/day-card";
import { TripForm } from "@/components/delivery/trip-form";
import { DayShiftDialog } from "@/components/delivery/day-shift-dialog";
import { PrintReport } from "@/components/delivery/print-report";
import { SettingsSheet } from "@/components/delivery/settings-sheet";
import { SWRegister } from "@/components/delivery/sw-register";
import { MotorbikeIcon } from "@/components/delivery/motorbike-icon";
import { AxentroFooter } from "@/components/delivery/axentro-footer";
import { ClosedMonths } from "@/components/delivery/closed-months";
import { InstallBanner } from "@/components/delivery/install-banner";
import { cn } from "@/lib/utils";

type TabKey = "current" | "closed";

function groupByDateDesc(list: TripRecord[]): [string, TripRecord[]][] {
  const sorted = [...list].sort((a, b) =>
    a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? 1 : -1
  );
  const map = new Map<string, TripRecord[]>();
  for (const t of sorted) {
    const arr = map.get(t.date);
    if (arr) arr.push(t);
    else map.set(t.date, [t]);
  }
  return [...map.entries()];
}

/** إحصائيات الشهر — الساعات الإضافية بتتحسب مرة واحدة لليوم كله (مش لكل مشوار) */
function statsOf(trips: TripRecord[], standardHours: number): MonthStats {
  const groups = new Map<string, TripRecord[]>();
  for (const t of trips) {
    const arr = groups.get(t.date);
    if (arr) arr.push(t);
    else groups.set(t.date, [t]);
  }
  const overtime = [...groups.values()].reduce(
    (s, dayTrips) => s + (dayOvertimeOf(dayTrips, standardHours) ?? 0),
    0
  );
  return {
    count: trips.length,
    km: trips.reduce((s, t) => s + (tripKm(t) ?? 0), 0),
    overtime,
    days: groups.size,
  };
}

export default function Home() {
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<TabKey>("current");
  const [view, setView] = useState(() => {
    const now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() };
  });
  const [trips, setTrips] = useState<TripRecord[]>([]);
  const [closedMonths, setClosedMonths] = useState<ClosedMonth[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  // كل المشاوير — لاستنتاج آخر قراءة عداد والمشاوير المفتوحة
  const [allTrips, setAllTrips] = useState<TripRecord[]>([]);

  // النموذج
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TripRecord | null>(null);
  const [formDate, setFormDate] = useState(todayStr());

  // الإعدادات والحذف والتقفيل والطباعة
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [deleting, setDeleting] = useState<TripRecord | null>(null);
  const [closingMonth, setClosingMonth] = useState(false);
  const [reopening, setReopening] = useState<ClosedMonth | null>(null);
  const [printClosed, setPrintClosed] = useState<ClosedMonth | null>(null);

  // تعديل شفت اليوم (الحضور/الانصراف مرة واحدة في اليوم)
  const [shiftEditDate, setShiftEditDate] = useState<string | null>(null);

  const restoreInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const range = useMemo(() => monthRange(view.y, view.m), [view]);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [monthTrips, closed, s] = await Promise.all([
        getTripsInRange(range.start, range.end),
        getClosedMonths(),
        getSettings(),
      ]);
      setTrips(monthTrips);
      setClosedMonths(closed);
      setSettings(s);
      const all = await getAllTrips();
      setAllTrips(all);
    } catch {
      toast({
        title: "حصلت مشكلة في قراءة البيانات",
        description: "جرب تحدّث الصفحة.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [range.start, range.end, toast]);

  useEffect(() => {
    if (mounted) void reload();
  }, [mounted, reload]);

  const groups = useMemo(() => groupByDateDesc(trips), [trips]);
  const stats = useMemo(() => statsOf(trips, settings.standardHours), [trips, settings.standardHours]);

  // آخر قراءة عداد معروفة: نهاية آخر مشوار، ولو لسه مفتوح يبقى بدايته
  const lastOdo = useMemo(() => {
    const sorted = [...allTrips].sort((a, b) =>
      a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1
    );
    const last = sorted[sorted.length - 1];
    if (!last) return null;
    return last.odoEnd ?? last.odoStart;
  }, [allTrips]);

  // المشاوير المفتوحة (ناقصها نهاية العداد) — من كل الشهور، الأحدث الأول
  const openTrips = useMemo(
    () =>
      [...allTrips]
        .filter((t) => t.odoEnd == null)
        .sort((a, b) =>
          a.date === b.date ? b.createdAt - a.createdAt : a.date < b.date ? 1 : -1
        ),
    [allTrips]
  );

  const now = new Date();
  const isCurrentMonth = view.y === now.getFullYear() && view.m === now.getMonth();
  const currentMonthKey = monthKey(view.y, view.m);
  const isMonthClosed = closedMonths.some((c) => c.month === currentMonthKey);

  function openAdd(forDate?: string) {
    releaseFocus();
    const target = forDate ?? (isCurrentMonth ? todayStr() : range.start);
    setEditing(null);
    setFormDate(target);
    setFormOpen(true);
  }

  function openEdit(trip: TripRecord) {
    releaseFocus();
    setEditing(trip);
    // نثبت تاريخ النموذج على يوم المشوار عشان شفت اليوم يتقرأ صح
    setFormDate(trip.date);
    setFormOpen(true);
  }

  function askDelete(trip: TripRecord) {
    releaseFocus();
    setDeleting(trip);
  }

  function askCloseMonth() {
    releaseFocus();
    setClosingMonth(true);
  }

  function openSettings() {
    releaseFocus();
    setSettingsOpen(true);
  }

  function openShiftEdit(date: string) {
    releaseFocus();
    setShiftEditDate(date);
  }

  /** حفظ شفت اليوم — بيحدّث الحضور والانصراف في كل مشاوير اليوم مرة واحدة */
  async function handleSaveDayShift(dayDate: string, attendance: string, checkout: string) {
    const dayTrips = trips.filter((t) => t.date === dayDate);
    if (dayTrips.length === 0) return;
    const now = Date.now();
    for (const t of dayTrips) {
      await putTrip({ ...t, attendance, checkout, overtime: null, updatedAt: now });
    }
    await reload();
    toast({
      title: "تم حفظ شفت اليوم",
      description: `الحضور والانصراف اتحطوا مرة واحدة لكل مشاوير ${dayDate} — والساعات الإضافية بتتحسب لليوم كله.`,
      variant: "success",
    });
  }

  async function handleSave(rec: TripRecord) {
    const wasOpen = editing?.odoEnd == null;
    await putTrip(rec);
    setFormOpen(false);
    await reload();
    const km = tripKm(rec);
    toast({
      title: wasOpen && rec.odoEnd != null ? "تم إقفال المشوار" : editing ? "تم حفظ التعديلات" : "تم تسجيل المشوار",
      description:
        wasOpen && rec.odoEnd != null && km != null
          ? `${rec.destination} — ${formatNum(km)} كم`
          : `${rec.destination} — ${rec.date}`,
      variant: "success",
    });
  }

  async function handleDelete() {
    if (!deleting) return;
    await deleteTrip(deleting.id);
    setDeleting(null);
    await reload();
    toast({ title: "تم حذف المشوار" });
  }

  /* ---------- تقفيل الشهر ---------- */

  async function handleCloseMonth() {
    const key = currentMonthKey;
    if (isMonthClosed) {
      toast({
        title: "الشهر ده مقفل بالفعل",
        description: "اعمل «إعادة فتح» من تاب الشهور المقفولة الأول.",
        variant: "destructive",
      });
      setClosingMonth(false);
      return;
    }
    if (trips.length === 0) {
      toast({
        title: "مفيش مشاوير في الشهر ده",
        description: "سجّل مشاوير الأول قبل التقفيل.",
        variant: "destructive",
      });
      setClosingMonth(false);
      return;
    }
    const openCount = trips.filter((t) => t.odoEnd == null).length;
    if (openCount > 0) {
      toast({
        title: "فيه مشاوير مفتوحة في الشهر ده",
        description:
          openCount === 1
            ? "فيه مشوار لسه ناقصه نهاية العداد — كمّله الأول وبعدين اقفل الشهر."
            : `فيه ${openCount} مشاوير لسه ناقصها نهاية العداد — كمّلهم الأول وبعدين اقفل الشهر.`,
        variant: "destructive",
      });
      setClosingMonth(false);
      return;
    }
    const cm: ClosedMonth = {
      month: key,
      closedAt: Date.now(),
      trips: [...trips].sort((a, b) =>
        a.date === b.date ? a.createdAt - b.createdAt : a.date < b.date ? -1 : 1
      ),
    };
    await putClosedMonth(cm);
    for (const t of trips) await deleteTrip(t.id);
    setClosingMonth(false);
    await reload();
    toast({
      title: `تم تقفيل ${monthLabel(view.y, view.m)}`,
      description: `${cm.trips.length} مشوار اتحفظوا في تاب «الشهور المقفولة».`,
      variant: "success",
    });
  }

  async function handleReopen() {
    if (!reopening) return;
    const cm = reopening;
    for (const t of cm.trips) await putTrip(t);
    await deleteClosedMonth(cm.month);
    setReopening(null);
    const [y, m] = cm.month.split("-").map(Number);
    setView({ y, m: m - 1 });
    setTab("current");
    await reload();
    toast({
      title: `تم إعادة فتح ${monthLabel(y, m - 1)}`,
      description: "المشاوير رجعت تاني قابلة للتعديل.",
      variant: "success",
    });
  }

  /* ---------- الطباعة (الشهر الحالي أو شهر مقفل) ---------- */

  function handlePrint() {
    setPrintClosed(null);
    // نسيب React يرندر الكشف العادي ثم نطبع
    setTimeout(() => window.print(), 50);
  }

  function handlePrintClosed(cm: ClosedMonth) {
    setPrintClosed(cm);
  }
  useEffect(() => {
    if (!printClosed) return;
    const t = setTimeout(() => window.print(), 80);
    const after = () => setPrintClosed(null);
    window.addEventListener("afterprint", after);
    return () => {
      clearTimeout(t);
      window.removeEventListener("afterprint", after);
    };
  }, [printClosed]);

  /* ---------- النسخة الاحتياطية (مع تحقق النجاح) ---------- */

  async function handleBackup() {
    try {
      const res = await downloadBackup();
      toast({
        title: "تم عمل النسخة الاحتياطية بنجاح",
        description: `اتنزلت كملف JSON: ${res.trips} مشوار + ${res.closed} شهر مقفل. احفظه في مكان آمن.`,
        variant: "success",
      });
    } catch {
      toast({
        title: "فشل عمل النسخة الاحتياطية",
        description: "جرب تاني، ولو المشكلة فضلت يبقى في مشكلة في التخزين.",
        variant: "destructive",
      });
    }
  }

  async function handleRestoreFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const peek = await peekBackupFile(file);
      // نسأل قبل الاستبدال
      if (
        !window.confirm(
          `هتستبدل كل البيانات الحالية بمحتوى النسخة الاحتياطية:\n` +
            `• ${peek.trips} مشوار\n` +
            `• ${peek.closed} شهر مقفل\n\n` +
            `متابعة؟`
        )
      ) {
        return;
      }
      const res = await restoreBackupFile(file);
      await reload();
      toast({
        title: "تمت الاستعادة والتحقق بنجاح",
        description: `اترفع الملف واتأكدنا من البيانات: ${res.trips} مشوار + ${res.closed} شهر مقفل على الجهاز.`,
        variant: "success",
      });
    } catch {
      toast({
        title: "ملف غير صالح أو فشل الاستيراد",
        description: "اتأكد إنك اخترت ملف نسخة احتياطية تم تنزيله من التطبيق ده.",
        variant: "destructive",
      });
    }
  }

  if (!mounted) {
    return (
      <div className="min-h-screen bg-slate-100 p-4">
        <div className="mx-auto max-w-2xl space-y-3">
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-14 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      </div>
    );
  }

  const closedPrintStats = printClosed ? statsOf(printClosed.trips, settings.standardHours) : null;
  const closedPrintGroups = printClosed ? groupByDateDesc(printClosed.trips) : null;

  return (
    <div className="app-root min-h-screen bg-slate-100">
      <SWRegister />

      {/* الشاشة الرئيسية — تختفي عند الطباعة */}
      <div className="screen-only">
        <header className="sticky top-0 z-40 border-b bg-white/90 backdrop-blur">
          <div className="mx-auto flex min-h-14 max-w-2xl flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-2 sm:min-h-16 sm:flex-nowrap sm:px-4 sm:py-0">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-teal-600 text-white shadow-sm">
                <MotorbikeIcon className="size-5" />
              </span>
              <div>
                <h1 className="text-lg font-extrabold leading-tight">دفتر المشاوير</h1>
              </div>
            </div>
            {/* كل أزرار البرنامج فوق جنب بعض: إضافة مشوار + طباعة PDF + النسخة الاحتياطية + الإعدادات */}
            <div className="order-last flex w-full flex-wrap items-center gap-1.5 sm:order-none sm:w-auto sm:flex-nowrap">
              {tab === "current" ? (
                <>
                  <Button
                    className="h-10 min-w-20 flex-1 gap-1.5 rounded-xl px-2.5 text-sm font-extrabold shadow-sm"
                    aria-label="إضافة مشوار جديد"
                    onClick={() => openAdd()}
                  >
                    <Plus className="size-4.5" aria-hidden />
                    إضافة مشوار
                  </Button>
                  <Button
                    variant="outline"
                    className="h-10 shrink-0 gap-1.5 rounded-xl border-teal-200 bg-white px-2.5 text-sm font-extrabold text-teal-700 shadow-sm hover:bg-teal-50 sm:px-3"
                    aria-label="طباعة كشف الشهر PDF"
                    title="طباعة كشف الشهر PDF"
                    onClick={handlePrint}
                  >
                    <FileDown className="size-4.5" aria-hidden />
                    <span className="hidden sm:inline">PDF الشهر</span>
                  </Button>
                </>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-10 shrink-0 rounded-xl text-slate-700 hover:bg-slate-100 hover:text-slate-900"
                  aria-label="رجوع للشهر الحالي"
                  title="رجوع للشهر الحالي"
                  onClick={() => {
                    releaseFocus();
                    setTab("current");
                  }}
                >
                  <ArrowRight className="size-5" aria-hidden />
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="size-10 shrink-0 rounded-xl text-slate-600 hover:bg-teal-50 hover:text-teal-700"
                aria-label="تنزيل نسخة احتياطية"
                title="تنزيل نسخة احتياطية (ملف JSON)"
                onClick={handleBackup}
              >
                <Download className="size-5" aria-hidden />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-10 shrink-0 rounded-xl text-slate-600 hover:bg-teal-50 hover:text-teal-700"
                aria-label="استعادة نسخة احتياطية"
                title="استعادة نسخة احتياطية من ملف"
                onClick={() => restoreInputRef.current?.click()}
              >
                <Upload className="size-5" aria-hidden />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-10 shrink-0 rounded-xl text-slate-600 hover:bg-teal-50 hover:text-teal-700"
                aria-label="الإعدادات"
                title="الإعدادات"
                onClick={openSettings}
              >
                <Settings2 className="size-5" aria-hidden />
              </Button>
            </div>
          </div>
        </header>

        {/* إدخال ملف الاستعادة — مخفي */}
        <input
          ref={restoreInputRef}
          type="file"
          accept=".json,application/json"
          className="hidden"
          aria-label="اختيار ملف النسخة الاحتياطية"
          onChange={handleRestoreFile}
        />

        <main className="mx-auto max-w-2xl space-y-3 px-3 pb-16 pt-3 sm:px-4">
          {/* تنبيه تنزيل التطبيق — بيرجع يفكر كل 3 أيام، وبختفي نهائيًا أول ما ينزّل التطبيق */}
          <InstallBanner />

          {/* التابات: الشهر الحالي / الشهور المقفولة */}
          <div
            role="tablist"
            aria-label="تابات النظام"
            className="grid grid-cols-2 gap-1 rounded-xl border bg-white p-1 shadow-sm"
          >
            <button
              role="tab"
              type="button"
              aria-selected={tab === "current"}
              onClick={() => setTab("current")}
              className={cn(
                "flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-extrabold transition-colors",
                tab === "current"
                  ? "bg-teal-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-teal-50 hover:text-teal-700"
              )}
            >
              الشهر الحالي
            </button>
            <button
              role="tab"
              type="button"
              aria-selected={tab === "closed"}
              onClick={() => setTab("closed")}
              className={cn(
                "flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-extrabold transition-colors",
                tab === "closed"
                  ? "bg-slate-700 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-800"
              )}
            >
              <FolderLock className="size-4" aria-hidden />
              الشهور المقفولة
              {closedMonths.length > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[11px] tabular-nums",
                    tab === "closed" ? "bg-white/20" : "bg-slate-200 text-slate-700"
                  )}
                >
                  {closedMonths.length}
                </span>
              )}
            </button>
          </div>

          {tab === "current" ? (
            <>
              {/* المشاوير المفتوحة — ناقصها نهاية العداد (من كل الشهور) */}
              {openTrips.length > 0 && (
                <section
                  aria-label="مشاوير مفتوحة"
                  className="rounded-xl border border-amber-300 bg-amber-50 p-3 shadow-sm"
                >
                  <div className="flex items-center gap-2 text-sm font-extrabold text-amber-900">
                    <TriangleAlert className="size-4 shrink-0" aria-hidden />
                    مشاوير مفتوحة — ناقصها نهاية العداد
                    <span className="rounded-full bg-amber-200 px-1.5 text-[11px] tabular-nums">
                      {openTrips.length}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1.5">
                    {openTrips.map((t) => (
                      <li
                        key={t.id}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold">{t.destination}</div>
                          <div className="text-xs text-muted-foreground">
                            {formatShortDate(t.date)}
                            {t.odoStart != null && (
                              <>
                                {" · "}بداية العداد:{" "}
                                <b className="tabular-nums" dir="ltr">
                                  {formatNum(t.odoStart)}
                                </b>
                              </>
                            )}
                          </div>
                        </div>
                        <Button
                          size="sm"
                          className="h-9 shrink-0 gap-1.5 rounded-lg bg-amber-600 px-3 font-extrabold hover:bg-amber-700"
                          onClick={() => openEdit(t)}
                        >
                          <Play className="size-4" aria-hidden />
                          إكمال
                        </Button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <MonthNav
                year={view.y}
                month={view.m}
                isCurrentMonth={isCurrentMonth}
                onPrev={() =>
                  setView((v) => (v.m === 0 ? { y: v.y - 1, m: 11 } : { ...v, m: v.m - 1 }))
                }
                onNext={() =>
                  setView((v) => (v.m === 11 ? { y: v.y + 1, m: 0 } : { ...v, m: v.m + 1 }))
                }
                onToday={() => {
                  const n = new Date();
                  setView({ y: n.getFullYear(), m: n.getMonth() });
                }}
              />

              {/* زر تقفيل الشهر */}
              <button
                type="button"
                onClick={askCloseMonth}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm font-extrabold text-amber-800 shadow-sm transition-colors hover:bg-amber-100"
              >
                <Lock className="size-4" aria-hidden />
                تقفيل {monthLabel(view.y, view.m)} وحفظه في الشهور المقفولة
              </button>

              <StatsCards stats={stats} />

              {loading ? (
                <div className="space-y-3">
                  <Skeleton className="h-36 w-full rounded-xl" />
                  <Skeleton className="h-36 w-full rounded-xl" />
                </div>
              ) : groups.length === 0 ? (
                <div className="rounded-xl border border-dashed bg-white/60 px-6 py-14 text-center">
                  <span className="mx-auto grid size-14 place-items-center rounded-full bg-teal-600/10 text-teal-600">
                    <MotorbikeIcon className="size-7" />
                  </span>
                  <p className="mt-3 font-extrabold">
                    لا توجد مشاوير مسجلة في {monthLabel(view.y, view.m)}
                  </p>
                  <Button
                    className="mt-4 h-11 gap-2 rounded-xl px-6 font-extrabold"
                    onClick={() => openAdd()}
                  >
                    <Plus className="size-4" aria-hidden />
                    إضافة مشوار
                  </Button>
                </div>
              ) : (
                <section aria-label="سجل المشاوير" className="space-y-3">
                  {groups.map(([date, dayTrips]) => (
                    <DayCard
                      key={date}
                      date={date}
                      trips={dayTrips}
                      standardHours={settings.standardHours}
                      onEdit={openEdit}
                      onDelete={askDelete}
                      onAddForDate={openAdd}
                      onEditShift={openShiftEdit}
                    />
                  ))}
                </section>
              )}
            </>
          ) : (
            <div className="space-y-3">
              {/* زر رجوع — موجود في أي تاب تفتحه */}
              <Button
                variant="outline"
                className="h-11 w-full gap-2 rounded-xl border-teal-200 bg-white font-extrabold text-teal-700 shadow-sm hover:bg-teal-50"
                aria-label="رجوع للشهر الحالي"
                onClick={() => {
                  releaseFocus();
                  setTab("current");
                }}
              >
                <ArrowRight className="size-4" aria-hidden />
                رجوع للشهر الحالي
              </Button>
              <ClosedMonths
                months={closedMonths}
                standardHours={settings.standardHours}
                onPrint={handlePrintClosed}
                onReopen={(cm) => {
                  releaseFocus();
                  setReopening(cm);
                }}
              />
            </div>
          )}

          <AxentroFooter />
        </main>
      </div>

      {/* الكشف المطبوع — يظهر فقط عند الطباعة */}
      {printClosed && closedPrintGroups && closedPrintStats ? (
        <PrintReport
          year={Number(printClosed.month.split("-")[0])}
          month={Number(printClosed.month.split("-")[1]) - 1}
          groups={closedPrintGroups}
          settings={settings}
          stats={closedPrintStats}
          closedAt={printClosed.closedAt}
        />
      ) : (
        <PrintReport
          year={view.y}
          month={view.m}
          groups={groups}
          settings={settings}
          stats={stats}
        />
      )}

      {/* النماذج */}
      <TripForm
        open={formOpen}
        onOpenChange={setFormOpen}
        editing={editing}
        initialDate={formDate}
        dayTrips={groups.find(([d]) => d === formDate)?.[1] ?? []}
        lastOdo={lastOdo}
        standardHours={settings.standardHours}
        shiftStart={settings.shiftStart}
        shiftEnd={settings.shiftEnd}
        onSave={handleSave}
        onEditDayShift={() => openShiftEdit(formDate)}
      />

      {/* تعديل شفت اليوم — مرة واحدة في اليوم لكل مشاوير اليوم */}
      {shiftEditDate &&
        (() => {
          const dayTrips = groups.find(([d]) => d === shiftEditDate)?.[1] ?? [];
          const ds = dayShiftOf(dayTrips);
          return (
            <DayShiftDialog
              open={shiftEditDate != null}
              onOpenChange={(o) => !o && setShiftEditDate(null)}
              date={shiftEditDate}
              initialAttendance={ds?.attendance ?? ""}
              initialCheckout={ds?.checkout ?? ""}
              shiftStart={settings.shiftStart}
              shiftEnd={settings.shiftEnd}
              onSave={(att, co) => handleSaveDayShift(shiftEditDate, att, co)}
            />
          );
        })()}

      <SettingsSheet
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onSaved={async (s) => {
          await saveSettings(s);
          setSettings(s);
        }}
        onImported={reload}
        onBackup={handleBackup}
      />

      {/* تأكيد الحذف */}
      <AlertDialog open={deleting !== null} onOpenChange={(o) => !o && setDeleting(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle>تحب تحذف المشوار ده؟</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting?.destination} — بتاريخ {deleting?.date}. مش هتقدر ترجعه بعد الحذف.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogAction className="bg-red-600 hover:bg-red-700" onClick={handleDelete}>
              حذف
            </AlertDialogAction>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* تأكيد تقفيل الشهر */}
      <AlertDialog open={closingMonth} onOpenChange={setClosingMonth}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle>تقفيل {monthLabel(view.y, view.m)}؟</AlertDialogTitle>
            <AlertDialogDescription>
              هيتم حفظ <b>{trips.length}</b> مشوار ({formatNumSafe(stats.km)} كم —{" "}
              {formatNumSafe(stats.overtime)} ساعة إضافية) في تاب «الشهور المقفولة»، وهيتشالوا
              من الشهر الحالي. مش هتقدر تعدل فيهم غير لما تعيد فتح الشهر من التاب.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogAction
              className="bg-amber-600 hover:bg-amber-700"
              onClick={handleCloseMonth}
            >
              <Lock className="size-4" aria-hidden />
              تقفيل الشهر
            </AlertDialogAction>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* تأكيد إعادة فتح الشهر */}
      <AlertDialog open={reopening !== null} onOpenChange={(o) => !o && setReopening(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle>إعادة فتح الشهر؟</AlertDialogTitle>
            <AlertDialogDescription>
              {reopening &&
                `${monthLabel(
                  Number(reopening.month.split("-")[0]),
                  Number(reopening.month.split("-")[1]) - 1
                )} — هيرجع ${reopening.trips.length} مشوار للشهر الحالي وتقدر تعدل فيهم عادي.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogAction
              className="bg-teal-600 hover:bg-teal-700"
              onClick={handleReopen}
            >
              إعادة فتح
            </AlertDialogAction>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/** تنسيق آمن للأرقام في نصوص التأكيد */
function formatNumSafe(n: number): string {
  return (Math.round(n * 10) / 10).toLocaleString("en-US", { maximumFractionDigits: 1 });
}
