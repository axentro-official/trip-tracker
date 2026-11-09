"use client";

/**
 * تقويم عربي احترافي (RTL) — الأسبوع يبدأ من السبت،
 * يعرض التاريخ الهجري، يميّز اليوم الحالي والمحدد، ويميّز أيام الجمعة.
 */

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ArrowRight, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn, releaseFocus } from "@/lib/utils";
import {
  AR_MONTHS,
  AR_WEEKDAYS_CAL,
  calColumnIndex,
  dateToStr,
  parseDate,
  todayStr,
} from "@/lib/dates";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  value: string;
  onChange: (dateStr: string) => void;
}

interface Cell {
  key: number;
  dateStr: string;
  label: number;
  inMonth: boolean;
  isFriday: boolean;
  isToday: boolean;
  isSelected: boolean;
}

export function ArabicCalendar({ open, onOpenChange, value, onChange }: Props) {
  const today = todayStr();

  const pick = (dateStr: string) => {
    onChange(dateStr);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent dir="rtl" className="max-w-[22rem] gap-3 rounded-2xl p-4">
        <DialogHeader className="space-y-0 text-right">
          <DialogTitle className="flex items-center gap-2 text-base font-extrabold">
            <CalendarDays className="size-4 text-teal-600" aria-hidden />
            اختر التاريخ
          </DialogTitle>
          <DialogDescription className="sr-only">تقويم اختيار اليوم</DialogDescription>
        </DialogHeader>
        {open && (
          <CalendarBody
            value={value}
            today={today}
            onPick={pick}
            onClose={() => {
              releaseFocus();
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

/** جسم التقويم — يُعاد تركيبه عند كل فتح ليبدأ من شهر التاريخ المحدد */
function CalendarBody({
  value,
  today,
  onPick,
  onClose,
}: {
  value: string;
  today: string;
  onPick: (dateStr: string) => void;
  onClose: () => void;
}) {
  const initial = parseDate(value || today);
  const [viewYear, setViewYear] = useState(initial.getFullYear());
  const [viewMonth, setViewMonth] = useState(initial.getMonth());

  const cells: Cell[] = [];
  const firstDay = new Date(viewYear, viewMonth, 1);
  const firstDow = calColumnIndex(firstDay);
  const daysCount = new Date(viewYear, viewMonth + 1, 0).getDate();
  const prevDaysCount = new Date(viewYear, viewMonth, 0).getDate();
  for (let i = 0; i < 42; i++) {
    const dayNum = i - firstDow + 1;
    let d: Date;
    let inMonth = true;
    if (dayNum < 1) {
      inMonth = false;
      d = new Date(viewYear, viewMonth - 1, prevDaysCount + dayNum);
    } else if (dayNum > daysCount) {
      inMonth = false;
      d = new Date(viewYear, viewMonth + 1, dayNum - daysCount);
    } else {
      d = new Date(viewYear, viewMonth, dayNum);
    }
    const dateStr = dateToStr(d);
    cells.push({
      key: i,
      dateStr,
      label: d.getDate(),
      inMonth,
      isFriday: d.getDay() === 5,
      isToday: dateStr === today,
      isSelected: dateStr === value,
    });
  }

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };
  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label="الشهر السابق"
            onClick={prevMonth}
          >
            <ChevronRight className="size-5" aria-hidden />
          </Button>
          <div className="text-base font-extrabold">
            {AR_MONTHS[viewMonth]} <span className="tabular-nums">{viewYear}</span>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            aria-label="الشهر التالي"
            onClick={nextMonth}
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-muted-foreground">
          {AR_WEEKDAYS_CAL.map((day, i) => (
            <div key={day} className={cn("py-1", i === 6 && "text-rose-600")}>
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1" role="grid" aria-label="أيام الشهر">
          {cells.map((c) => (
            <button
              key={c.key}
              type="button"
              role="gridcell"
              aria-selected={c.isSelected}
              aria-label={c.dateStr}
              onClick={() => onPick(c.dateStr)}
              className={cn(
                "h-9 rounded-lg text-sm font-semibold transition-colors",
                !c.inMonth && "text-muted-foreground/35",
                c.inMonth && c.isFriday && "text-rose-600",
                c.inMonth && !c.isFriday && "text-slate-700",
                c.isToday && !c.isSelected && "ring-2 ring-teal-600/50",
                c.isSelected
                  ? "bg-teal-600 text-white shadow hover:bg-teal-600"
                  : "hover:bg-teal-50"
              )}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 gap-1 rounded-lg font-bold text-slate-600 hover:bg-slate-100"
            aria-label="رجوع وإغلاق التقويم"
            onClick={onClose}
          >
            <ArrowRight className="size-4" aria-hidden />
            رجوع
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 rounded-lg border-teal-200 font-bold text-teal-700 hover:bg-teal-50"
            onClick={() => onPick(today)}
          >
            اليوم
          </Button>
        </div>
      </div>
  );
}
