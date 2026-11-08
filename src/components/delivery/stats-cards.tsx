"use client";

/**
 * بطاقات إحصائيات الشهر: عدد المشاوير، الكيلومترات، الساعات الإضافية، أيام العمل.
 */

import { CalendarCheck2, Clock3, Gauge, Route } from "lucide-react";
import { formatNum } from "@/lib/dates";
import { cn } from "@/lib/utils";

export interface MonthStats {
  count: number;
  km: number;
  overtime: number;
  days: number;
}

export function StatsCards({ stats }: { stats: MonthStats }) {
  const items = [
    {
      label: "المشاوير",
      value: String(stats.count),
      icon: Route,
      tint: "bg-teal-600/10 text-teal-700",
    },
    {
      label: "الكيلومترات",
      value: `${formatNum(stats.km)} كم`,
      icon: Gauge,
      tint: "bg-emerald-500/10 text-emerald-700",
    },
    {
      label: "ساعات إضافية",
      value: `${formatNum(stats.overtime)} س`,
      icon: Clock3,
      tint: "bg-amber-500/10 text-amber-700",
    },
    {
      label: "أيام العمل",
      value: String(stats.days),
      icon: CalendarCheck2,
      tint: "bg-slate-500/10 text-slate-700",
    },
  ];

  return (
    <section aria-label="إحصائيات الشهر" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {items.map((it) => (
        <div key={it.label} className="rounded-xl border bg-white p-3 shadow-sm">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <span className={cn("grid size-6 place-items-center rounded-full", it.tint)}>
              <it.icon className="size-3.5" aria-hidden />
            </span>
            {it.label}
          </div>
          <div className="mt-1.5 text-xl font-extrabold tabular-nums" dir="ltr">
            {it.value}
          </div>
        </div>
      ))}
    </section>
  );
}
