"use client";

/**
 * تاب الشهور المقفولة — كل شهر مقفل يظهر هنا ككارت محفوظ:
 * عرض التفاصيل (قراءة فقط)، طباعة PDF، وإعادة فتح الشهر.
 * جدول التفاصيل بيجمع مشاوير اليوم تحت بعض:
 * الشفت (الحضور/الانصراف) والإضافي بيظهروا مرة واحدة لليوم — مش مع كل مشوار.
 */

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { tripKm, type ClosedMonth, type TripRecord } from "@/lib/types";
import {
  dayOvertimeOf,
  dayShiftOf,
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
  /** ساعات العمل الرسمية — لحساب إضافي اليوم مرة واحدة */
  standardHours: number;
  onPrint: (cm: ClosedMonth) => void;
  onReopen: (cm: ClosedMonth) => void;
}

/** تجميع المشاوير حسب اليوم (تصاعدي داخل الشهر حسب الترتيب المخزن) */
function groupByDateAsc(list: TripRecord[]): [string, TripRecord[]][] {
  const map = new Map<string, TripRecord[]>();
  for (const t of list) {
    const arr = map.get(t.date);
    if (arr) arr.push(t);
    else map.set(t.date, [t]);
  }
  return [...map.entries()];
}

function closedStats(trips: TripRecord[], standardHours: number) {
  const groups = groupByDateAsc(trips);
  return {
    count: trips.length,
    km: trips.reduce((s, t) => s + (tripKm(t) ?? 0), 0),
    // ساعات إضافية لليوم كله — مرة واحدة في اليوم
    overtime: groups.reduce((s, [, dt]) => s + (dayOvertimeOf(dt, standardHours) ?? 0), 0),
    days: groups.length,
  };
}

/** طابع زمني → YYYY-MM-DD بالتوقيت المحلي (مش UTC) */
function tsToDateStr(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function ClosedMonths({ months, standardHours, onPrint, onReopen }: Props) {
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
        <ClosedMonthCard
          key={cm.month}
          cm={cm}
          standardHours={standardHours}
          onPrint={onPrint}
          onReopen={onReopen}
        />
      ))}
    </section>
  );
}

function ClosedMonthCard({
  cm,
  standardHours,
  onPrint,
  onReopen,
}: {
  cm: ClosedMonth;
  standardHours: number;
  onPrint: (cm: ClosedMonth) => void;
  onReopen: (cm: ClosedMonth) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const stats = closedStats(cm.trips, standardHours);
  const groups = groupByDateAsc(cm.trips);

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
          className="h-10 flex-1 gap-1.5 rounded-xl font-extrabold"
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
          className="h-10 flex-1 gap-1.5 rounded-xl border-teal-200 font-extrabold text-teal-700 hover:bg-teal-50"
          onClick={() => onPrint(cm)}
        >
          <FileDown className="size-4" aria-hidden />
          PDF
        </Button>
        <Button
          variant="outline"
          className="h-10 flex-1 gap-1.5 rounded-xl border-amber-200 font-extrabold text-amber-700 hover:bg-amber-50"
          onClick={() => onReopen(cm)}
        >
          <Unlock className="size-4" aria-hidden />
          إعادة فتح
        </Button>
      </div>

      {/* جدول التفاصيل — قراءة فقط، مشاوير اليوم مجتمعة والشفت والإضافي مرة واحدة لليوم */}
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
                  {groups.map(([date, trips]) => {
                    const n = trips.length;
                    const shift = dayShiftOf(trips);
                    const dayOt = dayOvertimeOf(trips, standardHours);
                    return trips.map((t, i) => {
                      const km = tripKm(t);
                      return (
                        <tr key={t.id} className="odd:bg-slate-50/40">
                          {i === 0 && (
                            <td
                              rowSpan={n}
                              className="border px-2 py-1.5 whitespace-nowrap font-semibold"
                            >
                              {formatFullDate(date)}
                            </td>
                          )}
                          {i === 0 && (
                            <td className="border px-2 py-1.5 text-center tabular-nums whitespace-nowrap" rowSpan={n}>
                              {formatTime12(shift?.attendance)}
                            </td>
                          )}
                          {i === 0 && (
                            <td className="border px-2 py-1.5 text-center tabular-nums whitespace-nowrap" rowSpan={n}>
                              {formatTime12(shift?.checkout)}
                            </td>
                          )}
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
                          {i === 0 && (
                            <td
                              className="border px-2 py-1.5 text-center tabular-nums text-amber-700"
                              rowSpan={n}
                            >
                              {dayOt != null && dayOt > 0 ? formatNum(dayOt) : "—"}
                            </td>
                          )}
                        </tr>
                      );
                    });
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
