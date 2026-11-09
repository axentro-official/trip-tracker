"use client";

/**
 * نافذة تعديل شفت اليوم — الحضور والانصراف مرة واحدة في اليوم مش مع كل مشوار.
 * الحفظ بيحدّث شفت كل مشاوير اليوم مع بعض، والساعات الإضافية بتتحسب
 * مرة واحدة لليوم كله من الشفت ده.
 * النافذة متوسّطة في نص الشاشة على أي مقاس (موبايل/تابلت/لابتوب).
 */

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatFullDate, formatTime12, nowHM } from "@/lib/dates";
import { releaseFocus } from "@/lib/utils";
import { Clock3, LogIn, LogOut, TimerReset } from "lucide-react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** تاريخ اليوم اللي بيتعدل شفته */
  date: string;
  /** الشفت الحالي لليوم (القيم المبدئية) */
  initialAttendance: string;
  initialCheckout: string;
  /** الشفت الرسمي من الإعدادات */
  shiftStart: string;
  shiftEnd: string;
  onSave: (attendance: string, checkout: string) => void | Promise<void>;
}

export function DayShiftDialog({
  open,
  onOpenChange,
  date,
  initialAttendance,
  initialCheckout,
  shiftStart,
  shiftEnd,
  onSave,
}: Props) {
  const [attendance, setAttendance] = useState(initialAttendance);
  const [checkout, setCheckout] = useState(initialCheckout);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setAttendance(initialAttendance);
      setCheckout(initialCheckout);
    }
  }, [open, initialAttendance, initialCheckout]);

  function close() {
    releaseFocus();
    onOpenChange(false);
  }

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(attendance, checkout);
      close();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (o ? undefined : close())}>
      <DialogContent dir="rtl" className="max-w-sm gap-4 rounded-2xl">
        <DialogHeader className="space-y-0 text-right">
          <DialogTitle className="flex items-center gap-2 text-base font-extrabold">
            <Clock3 className="size-4 text-teal-600" aria-hidden />
            شفت يوم {formatFullDate(date)}
          </DialogTitle>
          <DialogDescription>
            الشفت بيتسجل مرة واحدة في اليوم — والساعات الإضافية بتتحسب لليوم كله مرة واحدة.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="shift-attendance" className="font-bold">
                الحضور
              </Label>
              <div className="flex gap-1.5">
                <Input
                  id="shift-attendance"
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
                  <LogIn className="size-4" aria-hidden />
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="shift-checkout" className="font-bold">
                الانصراف
              </Label>
              <div className="flex gap-1.5">
                <Input
                  id="shift-checkout"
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
                  <LogOut className="size-4" aria-hidden />
                </Button>
              </div>
            </div>
          </div>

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

        <div className="flex flex-row-reverse gap-2">
          <Button
            className="h-11 flex-1 rounded-xl font-extrabold"
            onClick={handleSave}
            disabled={saving}
          >
            حفظ الشفت
          </Button>
          <Button
            type="button"
            variant="outline"
            className="h-11 flex-1 rounded-xl font-extrabold"
            onClick={close}
          >
            رجوع
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
