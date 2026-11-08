"use client";

/**
 * تاب الشهور المقفولة — كل شهر مقفل يظهر هنا ككارت محفوظ:
 * عرض التفاصيل (قراءة فقط)، طباعة PDF، وإعادة فتح الشهر.
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { tripKm, type ClosedMonth, type TripRecord } from "@/lib/types";
import {
  formatFullDate,
  formatNum,
  formatTime12,
  monthLabelFromKey,
} from "@/lib/dates";
import {
  FolderLock,
  ChevronDown,
  ChevronUp,
  FileDown,
  Lock,
  Unlock,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  months: ClosedMonth[];
  onPrint: (cm: ClosedMonth) => void;
  onReopen: (cm: ClosedMonth) => void;
}

function closedStats(trips: TripRecord[]) {
  return {
    count: trips.length,
    km: trips.reduce((s, t) => s + (tripKm(t) ?? 0), 0),
    overtime: trips.reduce((s, t) => s + (t.overtime ?? 0), 0),
    days: new Set(trips.map((t) => t.date)).size,
  };
}

/** طابع زمني → YYYY-MM-DD بالتوقيت المحلي (مش UTC) */
function tsToDateStr(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function ClosedMonths({ months, onPrint, onReopen }: Props) {
  if (months.length === 0) {
    return (
      <div className="rounded-xl border border-dashed bg-white/60 px-6 py-14 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-slate-200/60 text-slate-500">
          <FolderLock className="size-7" aria-hidden />
        </span>
        <p className="mt-3 font-extrabold">مفيش شهور مقفولة لسه</p>
      </div>
    );
  }

  return (
    <section aria-label="الشهور المقفولة" className="space-y-3">
      {months.map((cm) => (
        <ClosedMonthCard key={cm.month} cm={cm} onPrint={onPrint} onReopen={onReopen} />
      ))}
    </section>
  );
}

function ClosedMonthCard({
  cm,
  onPrint,
  onReopen,
}: {
  cm: ClosedMonth;
  onPrint: (cm: ClosedMonth) => void;
  onReopen: (cm: ClosedMonth) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const stats = closedStats(cm.trips);

  return (
    <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
      {/* رأس الكارت */}
      <div className="flex items-center justify-between gap-2 border-b bg-slate-50 px-4 py-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-700 text-white">
              <Lock className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold">
                {monthLabelFromKey(cm.month)}
              </div>
              <div className="text-[11px] text-muted-foreground">
                اتقفل: {formatFullDate(tsToDateStr(cm.closedAt))}
              </div>
            </div>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-slate-700/10 px-2.5 py-1 text-[11px] font-extrabold text-slate-700">
          مقفل
        </span>
      </div>

      {/* إحصائيات محفوظة */}
      <div className="grid grid-cols-3 divide-x divide-x-reverse border-b text-center">
        <div className="p-2.5">
          <div className="text-[11px] text-muted-foreground">المشاوير</div>
          <div className="text-base font-extrabold tabular-nums" dir="ltr">
            {stats.count}
          </div>
        </div>
        <div className="p-2.5">
          <div className="text-[11px] text-muted-foreground">الكيلومترات</div>
          <div className="text-base font-extrabold tabular-nums text-teal-700" dir="ltr">
            {formatNum(stats.km)}
          </div>
        </div>
        <div className="p-2.5">
          <div className="text-[11px] text-muted-foreground">ساعات إضافية</div>
          <div className="text-base font-extrabold tabular-nums text-amber-700" dir="ltr">
            {formatNum(stats.overtime)}
          </div>
        </div>
      </div>

      {/* الأزرار */}
      <div className="flex gap-2 p-3">
        <Button
          variant="outline"
          className="h-10 flex-1 gap-1.5 rounded-lg font-bold"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
        >
          {expanded ? (
            <ChevronUp className="size-4" aria-hidden />
          ) : (
            <ChevronDown className="size-4" aria-hidden />
          )}
          {expanded ? "إخفاء التفاصيل" : "عرض التفاصيل"}
        </Button>
        <Button
          variant="outline"
          className="h-10 flex-1 gap-1.5 rounded-lg border-teal-200 font-bold text-teal-700 hover:bg-teal-50"
          onClick={() => onPrint(cm)}
        >
          <FileDown className="size-4" aria-hidden />
          PDF
        </Button>
        <Button
          variant="outline"
          className="h-10 flex-1 gap-1.5 rounded-lg border-amber-200 font-bold text-amber-700 hover:bg-amber-50"
          onClick={() => onReopen(cm)}
        >
          <Unlock className="size-4" aria-hidden />
          إعادة فتح
        </Button>
      </div>

      {/* جدول التفاصيل — قراءة فقط */}
      {expanded && (
        <div className="border-t bg-slate-50/50 p-3">
          {cm.trips.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              الشهر ده اتقفل من غير مشاوير مسجلة.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border bg-white">
              <table className="w-full min-w-[560px] border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-100 text-[11px]">
                    <th className="border px-2 py-1.5 font-extrabold">اليوم</th>
                    <th className="border px-2 py-1.5 font-extrabold">الحضور</th>
                    <th className="border px-2 py-1.5 font-extrabold">الانصراف</th>
                    <th className="border px-2 py-1.5 font-extrabold">المشوار</th>
                    <th className="border px-2 py-1.5 font-extrabold">وصف المشوار</th>
                    <th className="border px-2 py-1.5 font-extrabold">بداية العداد</th>
                    <th className="border px-2 py-1.5 font-extrabold">نهاية العداد</th>
                    <th className="border px-2 py-1.5 font-extrabold">كم</th>
                    <th className="border px-2 py-1.5 font-extrabold">إضافي</th>
                  </tr>
                </thead>
                <tbody>
                  {cm.trips.map((t) => {
                    const km = tripKm(t);
                    return (
                      <tr key={t.id} className="odd:bg-slate-50/40">
                        <td className="border px-2 py-1.5 whitespace-nowrap font-semibold">
                          {formatFullDate(t.date)}
                        </td>
                        <td className="border px-2 py-1.5 text-center tabular-nums whitespace-nowrap">
                          {formatTime12(t.attendance)}
                        </td>
                        <td className="border px-2 py-1.5 text-center tabular-nums whitespace-nowrap">
                          {formatTime12(t.checkout)}
                        </td>
                        <td className="border px-2 py-1.5 font-bold">{t.destination}</td>
                        <td className="border px-2 py-1.5 text-muted-foreground">
                          {t.description || "—"}
                        </td>
                        <td className="border px-2 py-1.5 text-center tabular-nums">
                          {t.odoStart != null ? formatNum(t.odoStart) : "—"}
                        </td>
                        <td className="border px-2 py-1.5 text-center tabular-nums">
                          {t.odoEnd != null ? formatNum(t.odoEnd) : "—"}
                        </td>
                        <td
                          className={cn(
                            "border px-2 py-1.5 text-center font-extrabold tabular-nums text-teal-700"
                          )}
                        >
                          {km != null ? formatNum(km) : "—"}
                        </td>
                        <td className="border px-2 py-1.5 text-center tabular-nums text-amber-700">
                          {t.overtime ? formatNum(t.overtime) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
