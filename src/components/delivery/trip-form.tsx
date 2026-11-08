"use client";

/**
 * نموذج إضافة / تعديل مشوار — درج سفلي مناسب للموبايل.
 * الكيلومترات تُحسب تلقائيًا من بداية ونهاية العداد،
 * والساعات الإضافية تُحسب تلقائيًا بعد 8 ساعات مهما كان وقت الحضور والانصراف.
 * خانات العداد كتابة يدوية عادية (كيبورد أرقام على الموبايل).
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
  formatFullDate,
  formatNum,
  formatTime12,
  nowHM,
  overtimeHours,
  todayStr,
} from "@/lib/dates";
import {
  CalendarDays,
  ChevronDown,
  Clock3,
  Gauge,
  MapPin,
  NotebookPen,
  TimerReset,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** السجل الجاري تعديله (null = إضافة جديد) */
  editing: TripRecord | null;
  /** التاريخ الافتراضي للسجل الجديد */
  initialDate: string;
  /** مشاوير اليوم نفسه — تُستخدم للتعبئة الذكية */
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
}: Props) {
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

  // نحفظ آخر قيم للخصائص في ref حتى لا تُعاد تعبئة الفورم أثناء الكتابة
  const propsRef = useRef({ initialDate, dayTrips, lastOdo, shiftStart, shiftEnd });
  propsRef.current = { initialDate, dayTrips, lastOdo, shiftStart, shiftEnd };

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setDate(editing.date);
      setAttendance(editing.attendance);
      setCheckout(editing.checkout);
      setDestination(editing.destination);
      setDescription(editing.description);
      setOdoStart(editing.odoStart != null ? String(editing.odoStart) : "");
      setOdoEnd(editing.odoEnd != null ? String(editing.odoEnd) : "");
    } else {
      const { initialDate: id, dayTrips: dt, lastOdo: lo, shiftStart: ss, shiftEnd: se } =
        propsRef.current;
      setDate(id);
      const first = dt[0];
      // تعبئة ذكية: من مشاوير اليوم، أو الشفت الرسمي (3 م – 11 م)
      setAttendance(first?.attendance ?? ss);
      setCheckout(first?.checkout ?? se);
      const lastEndToday = [...dt].reverse().find((t) => t.odoEnd != null)?.odoEnd;
      setOdoStart(
        lastEndToday != null ? String(lastEndToday) : lo != null ? String(lo) : ""
      );
      setOdoEnd("");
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

  // الساعات الإضافية تلقائي: أي وقت بعد 8 ساعات مهما كان وقت الحضور والانصراف
  const autoOvertime = useMemo(
    () => overtimeHours(attendance, checkout, standardHours),
    [attendance, checkout, standardHours]
  );

  async function handleSave() {
    const dest = destination.trim();
    const errs: { destination?: string; odometer?: string } = {};
    if (!dest) errs.destination = "اكتب منطقة أو مكان المشوار";
    if (odoInvalid) errs.odometer = "نهاية العداد لازم تكون أكبر من أو تساوي البداية";
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setSaving(true);
    const s = parseFloat(odoStart);
    const e = parseFloat(odoEnd);
    const rec: TripRecord = {
      id: editing?.id ?? uid(),
      date,
      attendance,
      checkout,
      destination: dest,
      description: description.trim(),
      odoStart: Number.isFinite(s) ? s : null,
      odoEnd: Number.isFinite(e) ? e : null,
      // الساعات الإضافية بتنحفظ محسوبة تلقائي
      overtime: autoOvertime,
      createdAt: editing?.createdAt ?? Date.now(),
      updatedAt: Date.now(),
    };
    try {
      await onSave(rec);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} handleOnly>
      <DrawerContent className="max-h-[94vh] data-[vaul-drawer-direction=bottom]:max-h-[94vh]">
        <div className="mx-auto flex h-full max-h-full w-full max-w-lg flex-col overflow-hidden">
          <DrawerHeader className="pb-1 text-right">
            <DrawerTitle className="text-lg font-extrabold">
              {editing ? "تعديل المشوار" : "إضافة مشوار جديد"}
            </DrawerTitle>
            <DrawerDescription className="sr-only">
              نموذج تسجيل بيانات المشوار
            </DrawerDescription>
          </DrawerHeader>

          <div className="flex-1 min-h-0 space-y-4 overflow-y-auto px-4 pb-2">
            {/* التاريخ + التقويم */}
            <div className="space-y-1.5">
              <Label htmlFor="trip-date" className="font-bold">
                اليوم
              </Label>
              <button
                type="button"
                id="trip-date"
                aria-label={`تغيير اليوم، المحدد حاليًا ${formatFullDate(date)}`}
                onClick={() => setCalOpen(true)}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-3 py-2.5 text-right shadow-xs transition-colors hover:bg-accent/50"
              >
                <span className="text-sm font-bold">{formatFullDate(date)}</span>
                <span className="flex items-center gap-1 text-teal-600">
                  <CalendarDays className="size-4" aria-hidden />
                  <ChevronDown className="size-4" aria-hidden />
                </span>
              </button>
            </div>

            {/* الحضور والانصراف */}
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
            </div>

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

            {/* العداد — كتابة يدوية عادية */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="trip-odo-start" className="font-bold">
                  بداية العداد
                </Label>
                <OdometerInput
                  id="trip-odo-start"
                  value={odoStart}
                  onChange={setOdoStart}
                  placeholder="0"
                  ariaLabel="بداية العداد"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="trip-odo-end" className="font-bold">
                  نهاية العداد
                </Label>
                <OdometerInput
                  id="trip-odo-end"
                  value={odoEnd}
                  onChange={setOdoEnd}
                  placeholder="0"
                  ariaLabel="نهاية العداد"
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
                  ساعات إضافية (تلقائي)
                </span>
                <span className="text-xl font-extrabold tabular-nums text-amber-700">
                  {autoOvertime != null ? `${formatNum(autoOvertime)} ساعة` : "—"}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t p-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Button
              className="h-12 w-full rounded-xl text-base font-extrabold"
              onClick={handleSave}
              disabled={saving}
            >
              {editing ? "حفظ التعديلات" : "حفظ المشوار"}
            </Button>
          </div>
        </div>
      </DrawerContent>
      <ArabicCalendar open={calOpen} onOpenChange={setCalOpen} value={date} onChange={setDate} />
    </Drawer>
  );
}
