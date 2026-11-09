"use client";

/**
 * كارت اليوم — يعرض شفت اليوم (الحضور/الانصراف مرة واحدة في اليوم)
 * والساعات الإضافية لليوم كله (مش لكل مشوار)
 * ومشاوير اليوم بالتفصيل مع صور العداد وأزرار التعديل والحذف.
 * المشوار اللي ناقصه نهاية العداد بيظهر بعلامة «مشوار مفتوح».
 */

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ArrowRight,
  LogIn,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { tripKm, type TripRecord } from "@/lib/types";
import { dayOvertimeOf, dayShiftOf, formatFullDate, formatNum, formatTime12 } from "@/lib/dates";
import { releaseFocus } from "@/lib/utils";

interface Props {
  date: string;
  trips: TripRecord[];
  /** ساعات العمل الرسمية — لحساب إضافي اليوم مرة واحدة */
  standardHours: number;
  onEdit: (trip: TripRecord) => void;
  onDelete: (trip: TripRecord) => void;
  onAddForDate: (date: string) => void;
  /** فتح نافذة تعديل شفت اليوم (الحضور/الانصراف مرة واحدة في اليوم) */
  onEditShift: (date: string) => void;
}

export function DayCard({ date, trips, standardHours, onEdit, onDelete, onAddForDate, onEditShift }: Props) {
  const [viewing, setViewing] = useState<string | null>(null);
  const dayKm = trips.reduce((sum, t) => sum + (tripKm(t) ?? 0), 0);
  // شفت اليوم مرة واحدة + الساعات الإضافية لليوم كله (مش مجموع كل المشاوير)
  const shift = dayShiftOf(trips);
  const dayOvertime = dayOvertimeOf(trips, standardHours) ?? 0;
  const checkoutMissing = Boolean(shift?.attendance) && !shift?.checkout;

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex items-center justify-between gap-2 border-b bg-slate-50 px-4 py-2.5">
        <div className="min-w-0">
          <div className="text-sm font-extrabold">{formatFullDate(date)}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <LogIn className="size-3 text-teal-600" aria-hidden />
              حضور: <b className="tabular-nums">{formatTime12(shift?.attendance)}</b>
            </span>
            <span className="inline-flex items-center gap-1">
              <LogOut className="size-3 text-rose-500" aria-hidden />
              انصراف: <b className="tabular-nums">{formatTime12(shift?.checkout)}</b>
            </span>
            {checkoutMissing && (
              <span className="font-bold text-amber-700">الانصراف لسه متسجلش</span>
            )}
            {dayOvertime > 0 && (
              <span className="font-bold text-amber-700 tabular-nums">
                إضافي اليوم: {formatNum(dayOvertime)} س
              </span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {dayKm > 0 && (
            <span className="rounded-full bg-teal-600/10 px-2.5 py-1 text-xs font-extrabold text-teal-700 tabular-nums">
              {formatNum(dayKm)} كم
            </span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            aria-label="تعديل شفت اليوم (الحضور والانصراف)"
            title="تعديل شفت اليوم"
            onClick={() => onEditShift(date)}
          >
            <Pencil className="size-4" aria-hidden />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-teal-600 hover:bg-teal-50 hover:text-teal-700"
            aria-label="إضافة مشوار في نفس اليوم"
            onClick={() => onAddForDate(date)}
          >
            <Plus className="size-4" aria-hidden />
          </Button>
        </div>
      </div>

      <CardContent className="px-0 py-0">
        <ul className="divide-y">
          {trips.map((t) => {
            const km = tripKm(t);
            const open = t.odoEnd == null;
            return (
              <li key={t.id} className="flex items-start justify-between gap-2 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-sm font-bold">
                    <MapPin className="size-3.5 shrink-0 text-teal-600" aria-hidden />
                    <span className="truncate">{t.destination}</span>
                  </div>
                  {t.description && (
                    <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                      {t.description}
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
                    {t.odoStart != null && (
                      <span className="rounded-md bg-muted px-1.5 py-0.5 font-semibold tabular-nums">
                        بداية العداد: {formatNum(t.odoStart)}
                      </span>
                    )}
                    {t.odoEnd != null && (
                      <span className="rounded-md bg-muted px-1.5 py-0.5 font-semibold tabular-nums">
                        نهاية العداد: {formatNum(t.odoEnd)}
                      </span>
                    )}
                    {km != null && (
                      <span className="rounded-md bg-teal-600/10 px-1.5 py-0.5 font-extrabold text-teal-700 tabular-nums">
                        {formatNum(km)} كم
                      </span>
                    )}
                    {open && (
                      <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 font-extrabold text-amber-700">
                        مشوار مفتوح — ناقص نهاية العداد
                      </span>
                    )}
                  </div>
                  {(t.odoStartPhoto || t.odoEndPhoto) && (
                    <div className="mt-2 flex gap-2">
                      {t.odoStartPhoto && (
                        <ThumbChip
                          src={t.odoStartPhoto}
                          label="بداية"
                          alt="صورة بداية العداد"
                          onOpen={() => setViewing(t.odoStartPhoto ?? null)}
                        />
                      )}
                      {t.odoEndPhoto && (
                        <ThumbChip
                          src={t.odoEndPhoto}
                          label="نهاية"
                          alt="صورة نهاية العداد"
                          onOpen={() => setViewing(t.odoEndPhoto ?? null)}
                        />
                      )}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 items-start gap-1.5">
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-lg border-teal-200 text-teal-700 shadow-xs hover:bg-teal-50 hover:text-teal-800"
                    aria-label={`تعديل مشوار ${t.destination}`}
                    title="تعديل"
                    onClick={() => onEdit(t)}
                  >
                    <Pencil className="size-3.5" aria-hidden />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="size-8 rounded-lg border-red-200 text-red-500 shadow-xs hover:bg-red-50 hover:text-red-700"
                    aria-label={`حذف مشوار ${t.destination}`}
                    title="حذف"
                    onClick={() => onDelete(t)}
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      </CardContent>

      {/* عرض صورة العداد بالحجم الكامل */}
      <Dialog open={viewing != null} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-sm p-3 sm:max-w-md">
          <DialogHeader className="sr-only">
            <DialogTitle>صورة العداد</DialogTitle>
          </DialogHeader>
          {viewing && (
            <div className="space-y-3">
              <img src={viewing} alt="صورة العداد" className="w-full rounded-lg" />
              <Button
                variant="outline"
                className="mx-auto flex h-10 gap-1.5 rounded-lg px-5 font-extrabold"
                aria-label="رجوع وإغلاق الصورة"
                onClick={() => setViewing(null)}
              >
                <ArrowRight className="size-4" aria-hidden />
                رجوع
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

/** صورة مصغرة لعداد — الضغط عليها يفتحها بالحجم الكامل */
function ThumbChip({
  src,
  label,
  alt,
  onOpen,
}: {
  src: string;
  label: string;
  alt: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={() => {
        releaseFocus();
        onOpen();
      }}
      aria-label={`عرض ${alt}`}
      className="relative overflow-hidden rounded-lg border shadow-xs transition-transform active:scale-95"
    >
      <img src={src} alt={alt} className="h-14 w-20 object-cover" />
      <span className="absolute bottom-0 end-0 rounded-ss-lg bg-black/60 px-1 py-0.5 text-[9px] font-bold text-white">
        {label}
      </span>
    </button>
  );
}
