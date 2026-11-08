"use client";

/**
 * شريط التنقل بين الشهور مع زر "العودة لليوم".
 * ملاحظة: في واجهة RTL السهم لليمين = الشهر السابق، ولليسار = الشهر التالي.
 */

import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, Undo2 } from "lucide-react";
import { monthLabel } from "@/lib/dates";

interface Props {
  year: number;
  month: number; // 0-11
  isCurrentMonth: boolean;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
}

export function MonthNav({ year, month, isCurrentMonth, onPrev, onNext, onToday }: Props) {
  return (
    <div className="flex items-center justify-between gap-1 rounded-xl border bg-white p-1.5 shadow-sm">
      <Button
        variant="ghost"
        size="icon"
        className="size-10 shrink-0"
        aria-label="الشهر السابق"
        onClick={onPrev}
      >
        <ChevronRight className="size-5" aria-hidden />
      </Button>

      <div className="flex min-w-0 items-center gap-2">
        <h2 className="truncate text-base font-extrabold">{monthLabel(year, month)}</h2>
        {!isCurrentMonth && (
          <Button
            variant="outline"
            size="sm"
            className="h-7 shrink-0 gap-1 rounded-full border-teal-200 px-2.5 text-xs font-bold text-teal-700 hover:bg-teal-50"
            onClick={onToday}
          >
            <Undo2 className="size-3" aria-hidden />
            اليوم
          </Button>
        )}
      </div>

      <Button
        variant="ghost"
        size="icon"
        className="size-10 shrink-0"
        aria-label="الشهر التالي"
        onClick={onNext}
      >
        <ChevronLeft className="size-5" aria-hidden />
      </Button>
    </div>
  );
}
