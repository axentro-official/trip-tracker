"use client";

/**
 * كارت اليوم — يعرض بيانات اليوم (الحضور/الانصراف/إجمالي الكيلومترات)
 * ومشاوير اليوم بالتفصيل مع أزرار التعديل والحذف.
 */

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  LogIn,
  LogOut,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { tripKm, type TripRecord } from "@/lib/types";
import { formatFullDate, formatNum, formatTime12 } from "@/lib/dates";

interface Props {
  date: string;
  trips: TripRecord[];
  onEdit: (trip: TripRecord) => void;
  onDelete: (trip: TripRecord) => void;
  onAddForDate: (date: string) => void;
}

export function DayCard({ date, trips, onEdit, onDelete, onAddForDate }: Props) {
  const dayKm = trips.reduce((sum, t) => sum + (tripKm(t) ?? 0), 0);
  const dayOvertime = trips.reduce((sum, t) => sum + (t.overtime ?? 0), 0);
  const first = trips[0];

  return (
    <Card className="gap-0 overflow-hidden py-0">
      <div className="flex items-center justify-between gap-2 border-b bg-slate-50 px-4 py-2.5">
        <div className="min-w-0">
          <div className="text-sm font-extrabold">{formatFullDate(date)}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <LogIn className="size-3 text-teal-600" aria-hidden />
              حضور: <b className="tabular-nums">{formatTime12(first?.attendance)}</b>
            </span>
            <span className="inline-flex items-center gap-1">
              <LogOut className="size-3 text-rose-500" aria-hidden />
              انصراف: <b className="tabular-nums">{formatTime12(first?.checkout)}</b>
            </span>
            {dayOvertime > 0 && (
              <span className="font-bold text-amber-700 tabular-nums">
                إضافي: {formatNum(dayOvertime)} س
              </span>
            )}
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {dayKm > 0 && (
            <span className="rounded-full bg-teal-600/10 px-2.5 py-1 text-xs font-extrabold text-teal-700 tabular-nums">
              {formatNum(dayKm)} كم
            </span>
          )}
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
                    {t.overtime != null && t.overtime > 0 && (
                      <span className="rounded-md bg-amber-500/10 px-1.5 py-0.5 font-extrabold text-amber-700 tabular-nums">
                        إضافي: {formatNum(t.overtime)} س
                      </span>
                    )}
                  </div>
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
    </Card>
  );
}
