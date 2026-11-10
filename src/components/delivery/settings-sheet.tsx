"use client";

/**
 * شيت الإعدادات: بيانات الكشف المطبوع، الشفت الرسمي وساعات العمل،
 * النسخ الاحتياطي (تصدير/استيراد بتحقق نجاح)، ومسح البيانات.
 */

import { useEffect, useRef, useState } from "react";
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { downloadBackup, restoreBackupFile, peekBackupFile } from "@/lib/backup";
import type { AppSettings } from "@/lib/types";
import {
  ArrowRight,
  Clock3,
  DatabaseBackup,
  Download,
  Save,
  TimerReset,
  Trash2,
  Upload,
} from "lucide-react";
import { releaseFocus } from "@/lib/utils";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  settings: AppSettings;
  onSaved: (s: AppSettings) => void | Promise<void>;
  onImported: () => void | Promise<void>;
  /** تنزيل نسخة احتياطية — نفس منطق زر الهيدر (مع التحقق) */
  onBackup: () => void | Promise<void>;
}

export function SettingsSheet({
  open,
  onOpenChange,
  settings,
  onSaved,
  onImported,
  onBackup,
}: Props) {
  const { toast } = useToast();
  const [driverName, setDriverName] = useState(settings.driverName);
  const [company, setCompany] = useState(settings.company);
  const [standardHours, setStandardHours] = useState(String(settings.standardHours));
  const [shiftStart, setShiftStart] = useState(settings.shiftStart);
  const [shiftEnd, setShiftEnd] = useState(settings.shiftEnd);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setDriverName(settings.driverName);
      setCompany(settings.company);
      setStandardHours(String(settings.standardHours));
      setShiftStart(settings.shiftStart);
      setShiftEnd(settings.shiftEnd);
    }
  }, [open, settings]);

  async function handleSave() {
    const sh = parseFloat(standardHours);
    const next: AppSettings = {
      driverName: driverName.trim(),
      company: company.trim(),
      standardHours: Number.isFinite(sh) && sh > 0 && sh <= 24 ? sh : 8,
      shiftStart: /^\d{2}:\d{2}$/.test(shiftStart) ? shiftStart : "15:00",
      shiftEnd: /^\d{2}:\d{2}$/.test(shiftEnd) ? shiftEnd : "23:00",
    };
    await onSaved(next);
    toast({
      title: "تم حفظ الإعدادات",
      description: "هتظهر البيانات دي في الكشف المطبوع والساعات الإضافية هتحسب على أساسها.",
      variant: "success",
    });
    onOpenChange(false);
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const peek = await peekBackupFile(file);
      if (
        !window.confirm(
          `هتستبدل كل البيانات الحالية بمحتوى النسخة الاحتياطية:\n` +
            `• ${peek.trips} مشوار\n` +
            `• ${peek.closed} شهر مقفل\n\nمتابعة؟`
        )
      ) {
        return;
      }
      const res = await restoreBackupFile(file);
      await onImported();
      toast({
        title: "تمت الاستعادة والتحقق بنجاح",
        description: `الملف اللي اترفع اترجع كامل: ${res.trips} مشوار + ${res.closed} شهر مقفل.`,
        variant: "success",
      });
      onOpenChange(false);
    } catch {
      toast({
        title: "ملف غير صالح أو فشل الاستيراد",
        description: "اتأكد إنك اخترت ملف نسخة احتياطية تم تنزيله من التطبيق ده.",
        variant: "destructive",
      });
    }
  }

  return (
    <Drawer open={open} onOpenChange={onOpenChange} handleOnly>
      <DrawerContent>
        {/* ارتفاع محدد بـ calc — بيخلي منطقة المحتوى الوسطى تتقيد وتعمل سكرول صح على الموبايل */}
        <div className="mx-auto flex max-h-[calc(92dvh-2.25rem)] w-full max-w-lg flex-col overflow-hidden">
          <DrawerHeader className="shrink-0 pb-1 text-right">
            <div className="flex items-center justify-between gap-2">
              <DrawerTitle className="text-lg font-extrabold">الإعدادات</DrawerTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 shrink-0 gap-1.5 rounded-lg px-3 font-extrabold"
                aria-label="رجوع وإغلاق الإعدادات"
                onClick={() => {
                  releaseFocus();
                  onOpenChange(false);
                }}
              >
                <ArrowRight className="size-4" aria-hidden />
                رجوع
              </Button>
            </div>
            <DrawerDescription className="sr-only">إعدادات النظام</DrawerDescription>
          </DrawerHeader>

          <div className="flex-1 min-h-0 space-y-5 overflow-y-auto overscroll-contain px-4 pb-4">
            <section className="space-y-3" aria-label="بيانات الكشف">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-teal-700">
                <Save className="size-4" aria-hidden />
                بيانات الكشف المطبوع
              </h3>
              <div className="space-y-1.5">
                <Label htmlFor="set-driver">اسم المندوب</Label>
                <Input
                  id="set-driver"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="مثال: أحمد محمد"
                  autoComplete="name"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="set-company">الشركة / الفرع</Label>
                <Input
                  id="set-company"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="مثال: شركة التوصيل السريع — فرع مدينة نصر"
                  autoComplete="organization"
                />
              </div>
              <Button
                className="h-11 w-full rounded-xl font-extrabold"
                onClick={handleSave}
              >
                حفظ الإعدادات
              </Button>
            </section>

            <section className="space-y-3" aria-label="الشفت وساعات العمل">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-teal-700">
                <Clock3 className="size-4" aria-hidden />
                الشفت والساعات الإضافية
              </h3>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="set-shift-start">بداية الشفت</Label>
                  <Input
                    id="set-shift-start"
                    type="time"
                    dir="ltr"
                    value={shiftStart}
                    onChange={(e) => setShiftStart(e.target.value)}
                    className="text-center"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-shift-end">نهاية الشفت</Label>
                  <Input
                    id="set-shift-end"
                    type="time"
                    dir="ltr"
                    value={shiftEnd}
                    onChange={(e) => setShiftEnd(e.target.value)}
                    className="text-center"
                  />
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 w-full gap-1.5 rounded-lg border-teal-200 text-xs font-bold text-teal-700 hover:bg-teal-50"
                onClick={() => {
                  setShiftStart("15:00");
                  setShiftEnd("23:00");
                }}
              >
                <TimerReset className="size-3" aria-hidden />
                رجوع للشف الرسمي 3 م – 11 م
              </Button>
              <div className="space-y-1.5">
                <Label htmlFor="set-hours">ساعات العمل الرسمية</Label>
                <Input
                  id="set-hours"
                  type="number"
                  inputMode="decimal"
                  min={1}
                  max={24}
                  step="0.5"
                  dir="ltr"
                  value={standardHours}
                  onChange={(e) => setStandardHours(e.target.value)}
                  className="w-28 text-center font-bold tabular-nums"
                />
              </div>
              <Button
                className="h-11 w-full rounded-xl font-extrabold"
                onClick={handleSave}
              >
                حفظ الإعدادات
              </Button>
            </section>

            <section className="space-y-3" aria-label="النسخة الاحتياطية">
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold text-teal-700">
                <DatabaseBackup className="size-4" aria-hidden />
                النسخة الاحتياطية
              </h3>
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  className="h-11 gap-2 rounded-xl font-bold"
                  onClick={() => void onBackup()}
                >
                  <Download className="size-4" aria-hidden />
                  تنزيل نسخة
                </Button>
                <Button
                  variant="outline"
                  className="h-11 gap-2 rounded-xl font-bold"
                  onClick={() => fileRef.current?.click()}
                >
                  <Upload className="size-4" aria-hidden />
                  استعادة نسخة
                </Button>
              </div>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                aria-label="اختيار ملف النسخة الاحتياطية"
                onChange={handleImportFile}
              />
            </section>

            <section className="space-y-2" aria-label="منطقة الخطر">
              <h3 className="text-sm font-extrabold text-red-600">منطقة الخطر</h3>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-11 w-full gap-2 rounded-xl border-red-200 font-bold text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="size-4" aria-hidden />
                    مسح جميع المشاوير
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent dir="rtl">
                  <AlertDialogHeader className="text-right">
                    <AlertDialogTitle>متأكد من مسح كل المشاوير؟</AlertDialogTitle>
                    <AlertDialogDescription>
                      هتتمسح كل السجلات المفتوحة على الجهاز نهائيًا ولا يمكن التراجع (الشهور
                      المقفولة بتفضل محفوظة). لو عندك نسخة احتياطية تقدر تستعيدها بعدها.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter className="flex-row-reverse gap-2">
                    <AlertDialogAction
                      className="bg-red-600 text-white hover:bg-red-700"
                      onClick={async () => {
                        const { clearTrips } = await import("@/lib/localdb");
                        await clearTrips();
                        await onImported();
                        toast({ title: "تم مسح جميع المشاوير" });
                      }}
                    >
                      نعم، امسح الكل
                    </AlertDialogAction>
                    <AlertDialogCancel>إلغاء</AlertDialogCancel>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </section>
          </div>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
