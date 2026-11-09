"use client";

/**
 * كشف المشاوير الشهري للطباعة / الحفظ PDF.
 * مخفي على الشاشة ويظهر فقط عند الطباعة (A4 عرضي).
 * الأعمدة التسعة: اليوم - الحضور - الانصراف - المشوار - وصف المشوار -
 * بداية العداد - نهاية العداد - الكيلومترات - ساعات إضافية.
 * الحضور والانصراف والساعات الإضافية أعمدة بتظهر مرة واحدة لليوم (rowSpan)
 * لأن الشفت بيتسجل مرة واحدة في اليوم والساعات الإضافية بتتحسب لليوم كله.
 * الفوتر (QR Axentro + الحقوق) ثابت في كل صفحة مطبوعة.
 */

import type { AppSettings, TripRecord } from "@/lib/types";
import { tripKm } from "@/lib/types";
import {
  dayOvertimeOf,
  dayShiftOf,
  formatFullDate,
  formatNum,
  formatTime12,
  monthLabel,
  todayStr,
} from "@/lib/dates";
import type { MonthStats } from "./stats-cards";
import { AXENTRO_LINK } from "./axentro-footer";

interface Props {
  year: number;
  month: number; // 0-11
  /** مشاوير الشهر مجمعة حسب اليوم (مرتبة تنازليًا) */
  groups: [string, TripRecord[]][];
  settings: AppSettings;
  stats: MonthStats;
  /** لو الكشف ده لشهر مقفل */
  closedAt?: number | null;
}

export function PrintReport({ year, month, groups, settings, stats, closedAt }: Props) {
  return (
    <div className="print-only print-report" dir="rtl">
      <header className="prt-header">
        <h1>
          كشف مشاوير مندوب توصيل — {monthLabel(year, month)}
          {closedAt ? <span className="prt-closed-badge"> (شهر مقفل)</span> : null}
        </h1>
        <div className="prt-meta">
          <span>
            اسم المندوب: <b>{settings.driverName || "........................"}</b>
          </span>
          <span>
            الشركة / الفرع: <b>{settings.company || "........................"}</b>
          </span>
          <span>
            عدد المشاوير: <b>{stats.count}</b>
          </span>
          <span>
            تاريخ الطباعة: <b>{formatFullDate(todayStr())}</b>
          </span>
        </div>
      </header>

      <table className="prt-table">
        <thead>
          <tr>
            <th>اليوم</th>
            <th>الحضور</th>
            <th>الانصراف</th>
            <th>المشوار</th>
            <th>وصف المشوار</th>
            <th>بداية العداد</th>
            <th>نهاية العداد</th>
            <th>الكيلومترات</th>
            <th>ساعات إضافية</th>
          </tr>
        </thead>
        <tbody>
          {groups.length === 0 && (
            <tr>
              <td colSpan={9} style={{ textAlign: "center", padding: "8mm" }}>
                لا توجد مشاوير مسجلة في هذا الشهر
              </td>
            </tr>
          )}
          {groups.map(([date, trips]) => {
            const n = trips.length;
            const shift = dayShiftOf(trips);
            const dayOt = dayOvertimeOf(trips, settings.standardHours);
            return trips.map((t, i) => {
              const km = tripKm(t);
              return (
                <tr key={t.id}>
                  {i === 0 && (
                    <td rowSpan={n} className="prt-day">
                      {formatFullDate(date)}
                    </td>
                  )}
                  {i === 0 && (
                    <td rowSpan={n} className="prt-time">
                      {formatTime12(shift?.attendance)}
                    </td>
                  )}
                  {i === 0 && (
                    <td rowSpan={n} className="prt-time">
                      {formatTime12(shift?.checkout)}
                    </td>
                  )}
                  <td>{t.destination}</td>
                  <td>{t.description || "—"}</td>
                  <td className="prt-num">{t.odoStart != null ? formatNum(t.odoStart) : "—"}</td>
                  <td className="prt-num">{t.odoEnd != null ? formatNum(t.odoEnd) : "—"}</td>
                  <td className="prt-num prt-km">{km != null ? formatNum(km) : "—"}</td>
                  {i === 0 && (
                    <td rowSpan={n} className="prt-num">
                      {dayOt != null && dayOt > 0 ? formatNum(dayOt) : "—"}
                    </td>
                  )}
                </tr>
              );
            });
          })}
        </tbody>
        {groups.length > 0 && (
          <tfoot>
            <tr>
              <td colSpan={7}>
                الإجمالي — عدد المشاوير: <b>{stats.count}</b> مشوار · أيام العمل:{" "}
                <b>{stats.days}</b> يوم
              </td>
              <td className="prt-num">{formatNum(stats.km)}</td>
              <td className="prt-num">{stats.overtime !== 0 ? formatNum(stats.overtime) : "—"}</td>
            </tr>
          </tfoot>
        )}
      </table>

      <div className="prt-sign">
        <div>
          توقيع المندوب
          <br />
          ..............................
        </div>
        <div>
          توقيع المسؤول
          <br />
          ..............................
        </div>
      </div>

      {/* فوتر Axentro — ثابت يتكرر في كل صفحة مطبوعة */}
      <div className="prt-footer">
        <a href={AXENTRO_LINK} target="_blank" rel="noopener noreferrer">
          <img src="/axentro-qr.png" alt="Axentro QR" className="prt-footer-qr" />
        </a>
        <div className="prt-footer-txt">
          <span className="prt-scan">Scan Me &gt; Click On Me</span>
          <span className="prt-copy" dir="ltr">
            © 2024 Axentro – All Rights Reserved
          </span>
          <span className="prt-powered">
            النظام · <b>Powered By Axentro</b>
          </span>
        </div>
      </div>
    </div>
  );
}
