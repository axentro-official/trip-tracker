"use client";

/**
 * نموذج إضافة / تعديل / إكمال مشوار — درج سفلي مناسب للموبايل.
 * المشوار بيتحفظ على مرحلتين: أول مرة ببداية العداد وصورتها (مشوار مفتوح)،
 * وبعد ما يخلص يكتب نهاية العداد ويصورها ويحفظ تاني فيتقفل المشوار.
 * الكيلومترات تُحسب تلقائيًا بالأرقام العشرية.
 * الشفت (الحضور/الانصراف) بيتسجل مرة واحدة في اليوم بس:
 * أول مشوار في اليوم هو اللي بيسجّل الشفت، وباقي مشاوير اليوم بتاخده تلقائي،
 * والساعات الإضافية بتتحسب مرة واحدة لليوم كله (مش لكل مشوار).
 * فيه زر «رجوع» في الرأس لإغلاق الدرج في أي وقت.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArabicCalendar } from "./arabic-calendar";
import { OdometerInput } from "./odometer-input";
import { uid, type TripRecord } from "@/lib/types";
import {
  dayOvertimeOf,
  dayShiftOf,
  formatFullDate,
  formatNum,
  formatTime12,
  nowHM,
  overtimeHours,
  todayStr,
} from "@/lib/dates";
import {
  ArrowRight,
  CalendarDays,
  Camera,
  ChevronDown,
  Clock3,
  Gauge,
  MapPin,
  NotebookPen,
  Pencil,
  TimerReset,
  X,
} from "lucide-react";
import { cn, releaseFocus } from "@/lib/utils";
import { compressImage } from "@/lib/photos";
import { useToast } from "@/hooks/use-toast";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** السجل الجاري تعديله (null = إضافة جديد) */
  editing: TripRecord | null;
  /** التاريخ الافتراضي للسجل الجديد */
  initialDate: string;
  /** مشاوير اليوم نفسه — تُستخدم للتعبئة الذكية وشفت اليوم */
  dayTrips: TripRecord[];
  /** آخر قراءة عداد مسجلة على الإطلاق */
  lastOdo: number | null;
  /** ساعات العمل الرسمية من الإعدادات */
  standardHours: number;
  /** بداية الشفت الرسمي (15:00 = 3 م) */
  shiftStart: string;
  /** نهاية الشفت الرسمي (23:00 = 11 م) */
  shiftEnd: string;
  onSave: (rec: TripRecord) => void | Promise<void>;
  /** فتح نافذة تعديل شفت اليوم (لما الشفت يكون متسجل خلاص) */
  onEditDayShift: () => void;
}

export function TripForm({
  open,
  onOpenChange,
  editing,
  initialDate,
  dayTrips,
  lastOdo,
  standardHours,
  shiftStart,
  shiftEnd,
  onSave,
  onEditDayShift,
}: Props) {
  const { toast } = useToast();
  const [calOpen, setCalOpen] = useState(false);
  const [date, setDate] = useState(todayStr());
  const [attendance, setAttendance] = useState("");
  const [checkout, setCheckout] = useState("");
  const [destination, setDestination] = useState("");
  const [description, setDescription] = useState("");
  const [odoStart, setOdoStart] = useState("");
  const [odoEnd, setOdoEnd] = useState("");
  const [errors, setErrors] = useState<{ destination?: string; odometer?: string }>({});
  const [saving, setSaving] = useState(false);
  // صور العداد (data URLs مضغوطة) + حالة المعالجة + مدخلات الملفات المخفية
  const [startPhoto, setStartPhoto] = useState<string | null>(null);
  const [endPhoto, setEndPhoto] = useState<string | null>(null);
  const [photoBusy, setPhotoBusy] = useState<"start" | "end" | null>(null);
  const startPhotoInput = useRef<HTMLInputElement>(null);
  const endPhotoInput = useRef<HTMLInputElement>(null);

  // نحفظ آخر قيم للخصائص في ref حتى لا تُعاد تعبئة الفورم أثناء الكتابة
  const propsRef = useRef({ initialDate, dayTrips, lastOdo, shiftStart });
  propsRef.current = { initialDate, dayTrips, lastOdo, shiftStart };

  // شفت اليوم (لو متسجل) — بيتقرأ من مشاوير اليوم نفسه
  const dayShift = useMemo(() => dayShiftOf(dayTrips), [dayTrips]);
  // الساعات الإضافية لليوم كله (مش لكل مشوار)
  const dayOvertime = useMemo(
    () => dayOvertimeOf(dayTrips, standardHours),
    [dayTrips, standardHours]
  );

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setDate(editing.date);
      // لو الشفت متسجل في اليوم بنستخدم قيم اليوم (مرة واحدة في اليوم)
      const ds = dayShiftOf(propsRef.current.dayTrips);
      setAttendance(ds?.attendance ?? editing.attendance);
      setCheckout(ds?.checkout ?? editing.checkout);
      setDestination(editing.destination);
      setDescription(editing.description);
      setOdoStart(editing.odoStart != null ? String(editing.odoStart) : "");
      setOdoEnd(editing.odoEnd != null ? String(editing.odoEnd) : "");
      setStartPhoto(editing.odoStartPhoto ?? null);
      setEndPhoto(editing.odoEndPhoto ?? null);
    } else {
      const { initialDate: id, dayTrips: dt, lastOdo: lo, shiftStart: ss } = propsRef.current;
      setDate(id);
      const ds = dayShiftOf(dt);
      // لو الشفت متسجل لليوم بنثبّت قيمه؛ لو لسه أول مشوار نبدأ بالشفت الرسمي
      setAttendance(ds?.attendance ?? ss);
      setCheckout(ds?.checkout ?? "");
      const rev = [...dt].reverse();
      const lastEndToday = rev.find((t) => t.odoEnd != null)?.odoEnd;
      const lastOpenStart = rev.find((t) => t.odoEnd == null && t.odoStart != null)?.odoStart;
      const prefill = lastEndToday ?? lastOpenStart ?? lo;
      setOdoStart(prefill != null ? String(prefill) : "");
      setOdoEnd("");
      setStartPhoto(null);
      setEndPhoto(null);
      setDestination("");
      setDescription("");
    }
    setErrors({});
  }, [open, editing]);

  const km = useMemo(() => {
    const s = parseFloat(odoStart);
    const e = parseFloat(odoEnd);
    if (!Number.isFinite(s) || !Number.isFinite(e)) return null;
    return e - s;
  }, [odoStart, odoEnd]);
  const odoInvalid = km != null && km < 0;

  // معاينة الساعات الإضافية لليوم — تظهر بس لما بنسجّل الشفت (أول مشوار في اليوم)
  const shiftPreviewOvertime = useMemo(
    () => overtimeHours(attendance, checkout, standardHours),
    [attendance, checkout, standardHours]
  );

  function close() {
    releaseFocus();
    onOpenChange(false);
  }

  async function handleSave() {
    const dest = destination.trim();
    const s = parseFloat(odoStart);
    const e = odoEnd.trim() !== "" ? parseFloat(odoEnd) : NaN;
    const errs: { destination?: string; odometer?: string } = {};
    if (!dest) errs.destination = "اكتب منطقة أو مكان المشوار";
    if (!Number.isFinite(s)) errs.odometer = "اكتب قراءة بداية العداد";
    else if (Number.isFinite(e) && e < s)
      errs.odometer = "نهاية العداد لازم تكون أكبر من أو تساوي البداية";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setSaving(true);
    // الشفت مرة واحدة في اليوم: لو متسجل بنورّثه للمشوار الجديد زي ما هو
    const ds = dayShiftOf(propsRef.current.dayTrips);
    const rec: TripRecord = {
      id: editing?.id ?? uid(),
      date,
      attendance: ds?.attendance ?? attendance,
      checkout: ds?.checkout ?? checkout,
      destination: dest,
      description: description.trim(),
      odoStart: s,
      odoEnd: Number.isFinite(e) ? e : null,
      odoStartPhoto: startPhoto ?? undefined,
      odoEndPhoto: endPhoto ?? undefined,
      // الساعات الإضافية بتتحسب لليوم كله وقت العرض — مش مخزنة مع كل مشوار
      overtime: null,
      createdAt: editing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
    };
    try {
      await onSave(rec);
    } finally {
      setSaving(false);
    }
  }

  /** اختيار صورة العداد من الكاميرا أو الملفات ثم ضغطها محليًا */
  async function handlePhoto(which: "start" | "end", file: File | undefined | null) {
    if (!file) return;
    setPhotoBusy(which);
    try {
      const dataUrl = await compressImage(file);
      if (which === "start") setStartPhoto(dataUrl);
      else setEndPhoto(dataUrl);
    } catch {
      toast({
        title: "مقدرناش نستخدم الصورة دي",
        description: "جرب تصور تاني أو تختار صورة مختلفة.",
        variant: "destructive",
      });
    } finally {
      setPhotoBusy(null);
    }
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} handleOnly>
      <DrawerContent>
        {/* ارتفاع محدد بـ calc — بيخلي منطقة المحتوى الوسطى تتقيد وتعمل سكرول صح على الموبايل */}
        <div className="mx-auto flex max-h-[calc(92dvh-2.25rem)] w-full max-w-lg flex-col overflow-hidden">
          <DrawerHeader className="shrink-0 pb-1 text-right">
            <div className="flex items-center justify-between gap-2">
              <DrawerTitle className="text-lg font-extrabold">
                {!editing
                  ? "إضافة مشوار جديد"
                  : editing.odoEnd == null
                    ? "إكمال المشوار"
                    : "تعديل المشوار"}
              </DrawerTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 shrink-0 gap-1.5 rounded-lg px-3 font-extrabold"
                aria-label="رجوع وإغلاق النموذج"
                onClick={close}
              >
                <ArrowRight className="size-4" aria-hidden />
                رجوع
              </Button>
            </div>
            <DrawerDescription className="sr-only">
              نموذج تسجيل بيانات المشوار
            </DrawerDescription>
          </DrawerHeader>

          <div className="flex-1 min-h-0 space-y-4 overflow-y-auto overscroll-contain px-4 pb-2">
            {/* التاريخ + التقويم */}
            <div className="space-y-1.5">
              <Label htmlFor="trip-date" className="font-bold">
                اليوم
              </Label>
              <button
                type="button"
                id="trip-date"
                aria-label={`تغيير اليوم، المحدد حاليًا ${formatFullDate(date)}`}
                onClick={() => {
                  releaseFocus();
                  setCalOpen(true);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-3 py-2.5 text-right shadow-xs transition-colors hover:bg-accent/50"
              >
                <span className="text-sm font-bold">{formatFullDate(date)}</span>
                <span className="flex items-center gap-1 text-teal-600">
                  <CalendarDays className="size-4" aria-hidden />
                  <ChevronDown className="size-4" aria-hidden />
                </span>
              </button>
            </div>

            {/* الشفت — مرة واحدة في اليوم بس.
                لو الشفت متسجل لليوم يظهر ملخص ثابت وزر تعديل،
                ولو لسه متسجلش (أول مشوار) تظهر حقول الحضور والانصراف. */}
            {dayShift ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50 p-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-extrabold text-teal-800">
                      <Clock3 className="size-4 shrink-0 text-teal-600" aria-hidden />
                      شفت اليوم متسجل
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-teal-700 tabular-nums">
                      {formatTime12(dayShift.attendance)} – {formatTime12(dayShift.checkout)}
                      {dayOvertime != null && dayOvertime > 0 && (
                        <span className="text-amber-700">
                          {" · "}إضافي اليوم: {formatNum(dayOvertime)} ساعة
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-teal-700/80">
                      الشفت بيتسجل مرة واحدة في اليوم والساعات الإضافية بتتحسب لليوم كله —
                      مش مع كل مشوار.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 shrink-0 gap-1.5 rounded-lg border-teal-300 bg-white px-3 text-xs font-extrabold text-teal-700 hover:bg-teal-50"
                    onClick={() => {
                      releaseFocus();
                      onEditDayShift();
                    }}
                  >
                    <Pencil className="size-3.5" aria-hidden />
                    تعديل الشفت
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="trip-attendance" className="font-bold">
                      الحضور
                    </Label>
                    <div className="flex gap-1.5">
                      <Input
                        id="trip-attendance"
                        type="time"
                        dir="ltr"
                        value={attendance}
                        onChange={(e) => setAttendance(e.target.value)}
                        className="text-center"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-10 shrink-0"
                        aria-label="ضبط وقت الحضور الآن"
                        title="الآن"
                        onClick={() => setAttendance(nowHM())}
                      >
                        <Clock3 className="size-4" aria-hidden />
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="trip-checkout" className="font-bold">
                      الانصراف
                    </Label>
                    <div className="flex gap-1.5">
                      <Input
                        id="trip-checkout"
                        type="time"
                        dir="ltr"
                        value={checkout}
                        onChange={(e) => setCheckout(e.target.value)}
                        className="text-center"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="size-10 shrink-0"
                        aria-label="ضبط وقت الانصراف الآن"
                        title="الآن"
                        onClick={() => setCheckout(nowHM())}
                      >
                        <Clock3 className="size-4" aria-hidden />
                      </Button>
                    </div>
                  </div>
                </div>
                {/* زر رجوع سريع للشفت الرسمي 3 م – 11 م */}
                <button
                  type="button"
                  onClick={() => {
                    setAttendance(shiftStart);
                    setCheckout(shiftEnd);
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-teal-300 bg-teal-50/60 px-3 py-1.5 text-xs font-bold text-teal-800 transition-colors hover:bg-teal-50"
                >
                  <TimerReset className="size-3.5" aria-hidden />
                  الشفت الرسمي {formatTime12(shiftStart)} – {formatTime12(shiftEnd)}
                </button>
                <p className="text-[11px] leading-relaxed text-muted-foreground">
                  ده شفت يومك كله — بيتسجل مرة واحدة في اليوم، ومشاوير اليوم ده كلها هتاخده.
                </p>
              </div>
            )}

            {/* المشوار */}
            <div className="space-y-1.5">
              <Label htmlFor="trip-destination" className="font-bold">
                المشوار
              </Label>
              <div className="relative">
                <MapPin
                  className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-teal-600"
                  aria-hidden
                />
                <Input
                  id="trip-destination"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="مثال: مدينة نصر — العبور"
                  className="ps-9"
                  autoComplete="off"
                />
              </div>
              {errors.destination && (
                <p className="text-xs font-medium text-red-600">{errors.destination}</p>
              )}
            </div>

            {/* وصف المشوار */}
            <div className="space-y-1.5">
              <Label htmlFor="trip-description" className="font-bold">
                وصف المشوار
              </Label>
              <div className="relative">
                <NotebookPen
                  className="absolute start-3 top-3 size-4 text-teal-600"
                  aria-hidden
                />
                <Textarea
                  id="trip-description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="مثال: 12 طلب توصيل — 2 مرتجع"
                  className="min-h-16 ps-9"
                  rows={2}
                />
              </div>
            </div>

            {/* العداد — كتابة يدوية بالأرقام العشرية + صورة العداد */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="trip-odo-start" className="font-bold">
                  بداية العداد
                </Label>
                <div className="flex gap-1.5">
                  <OdometerInput
                    id="trip-odo-start"
                    value={odoStart}
                    onChange={setOdoStart}
                    placeholder="0.0"
                    ariaLabel="بداية العداد"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-10 shrink-0 border-teal-200 text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                    aria-label="تصوير بداية العداد أو اختيار صورة من الملفات"
                    title="كاميرا / صورة"
                    disabled={photoBusy === "start"}
                    onClick={() => startPhotoInput.current?.click()}
                  >
                    <Camera
                      className={cn("size-4", photoBusy === "start" && "animate-pulse")}
                      aria-hidden
                    />
                  </Button>
                </div>
                {startPhoto && (
                  <div className="relative w-fit">
                    <img
                      src={startPhoto}
                      alt="صورة بداية العداد"
                      className="h-16 w-24 rounded-lg border object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setStartPhoto(null)}
                      aria-label="إزالة صورة بداية العداد"
                      className="absolute -top-1.5 -start-1.5 grid size-5 place-items-center rounded-full bg-red-600 text-white shadow"
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                  </div>
                )}
                <input
                  ref={startPhotoInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  aria-label="اختيار صورة بداية العداد"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    void handlePhoto("start", f);
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="trip-odo-end" className="font-bold">
                  نهاية العداد
                </Label>
                <div className="flex gap-1.5">
                  <OdometerInput
                    id="trip-odo-end"
                    value={odoEnd}
                    onChange={setOdoEnd}
                    placeholder="0.0"
                    ariaLabel="نهاية العداد"
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="size-10 shrink-0 border-teal-200 text-teal-700 hover:bg-teal-50 hover:text-teal-800"
                    aria-label="تصوير نهاية العداد أو اختيار صورة من الملفات"
                    title="كاميرا / صورة"
                    disabled={photoBusy === "end"}
                    onClick={() => endPhotoInput.current?.click()}
                  >
                    <Camera
                      className={cn("size-4", photoBusy === "end" && "animate-pulse")}
                      aria-hidden
                    />
                  </Button>
                </div>
                {endPhoto && (
                  <div className="relative w-fit">
                    <img
                      src={endPhoto}
                      alt="صورة نهاية العداد"
                      className="h-16 w-24 rounded-lg border object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setEndPhoto(null)}
                      aria-label="إزالة صورة نهاية العداد"
                      className="absolute -top-1.5 -start-1.5 grid size-5 place-items-center rounded-full bg-red-600 text-white shadow"
                    >
                      <X className="size-3" aria-hidden />
                    </button>
                  </div>
                )}
                <input
                  ref={endPhotoInput}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  aria-label="اختيار صورة نهاية العداد"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = "";
                    void handlePhoto("end", f);
                  }}
                />
              </div>
            </div>

            {/* الكيلومترات + الساعات الإضافية — محسوبة تلقائي */}
            <div className="grid grid-cols-1 gap-2">
              <div
                className={cn(
                  "flex items-center justify-between rounded-xl border p-3",
                  odoInvalid ? "border-red-200 bg-red-50" : "border-teal-200 bg-teal-50"
                )}
              >
                <span className="flex items-center gap-2 text-sm font-bold">
                  <Gauge className="size-4 text-teal-600" aria-hidden />
                  الكيلومترات (تلقائي)
                </span>
                <span
                  className={cn(
                    "text-xl font-extrabold tabular-nums",
                    odoInvalid ? "text-red-600" : "text-teal-700"
                  )}
                >
                  {odoInvalid
                    ? "قيمة غير صحيحة"
                    : km != null
                      ? `${formatNum(km)} كم`
                      : "—"}
                </span>
              </div>
              {errors.odometer && (
                <p className="-mt-1 text-xs font-medium text-red-600">{errors.odometer}</p>
              )}

              <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3">
                <span className="flex items-center gap-2 text-sm font-bold">
                  <Clock3 className="size-4 text-amber-600" aria-hidden />
                  ساعات إضافية (تلقائي — لليوم كله)
                </span>
                <span className="text-xl font-extrabold tabular-nums text-amber-700">
                  {dayShift
                    ? dayOvertime != null
                      ? `${formatNum(dayOvertime)} ساعة`
                      : "—"
                    : shiftPreviewOvertime != null
                      ? `${formatNum(shiftPreviewOvertime)} ساعة`
                      : "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="shrink-0 border-t p-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Button
              className="h-12 w-full rounded-xl text-base font-extrabold"
              onClick={handleSave}
              disabled={saving}
            >
              {!editing
                ? odoEnd.trim() !== ""
                  ? "حفظ المشوار"
                  : "حفظ بداية المشوار"
                : editing.odoEnd == null && odoEnd.trim() !== ""
                  ? "إقفال المشوار"
                  : "حفظ التعديلات"}
            </Button>
          </div>
        </div>
      </DrawerContent>
      <ArabicCalendar open={calOpen} onOpenChange={setCalOpen} value={date} onChange={setDate} />
    </Drawer>
  );
}
