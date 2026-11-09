"use client";

/**
 * خانة العداد — كتابة يدوية عادية بأرقام عشرية (مثال: 45231.6):
 *   - على الموبايل: الضغط على الخانة يفتح كيبورد الأرقام العشرية
 *   - على اللابتوب: اكتب الرقم مباشرة من الكيبورد
 * أرقام وفاصلة عشرية واحدة فقط (بعد الفاصلة منزلتان كأقصى حد) —
 * أي حرف أو فاصلة تانية بتترفض تلقائيًا.
 */

import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/** تنظيف مدخلات العداد: أرقام عربية → لاتينية، فاصلة واحدة، حد الأرقام */
function sanitizeOdo(raw: string): string {
  const arabic = "٠١٢٣٤٥٦٧٨٩";
  const persian = "۰۱۲۳۴۵۶۷۸۹";
  let s = raw
    .replace(/[\u0660-\u0669]/g, (d) => String(arabic.indexOf(d)))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(persian.indexOf(d)))
    // الفاصلة العشرية بأي شكل (نقطة / فاصلة عادية / فاصلة عربية) → نقطة واحدة
    .replace(/[.,،٫]/g, ".")
    .replace(/[^\d.]/g, "");
  if (s.includes(".")) {
    const [int, ...rest] = s.split(".");
    s = int.slice(0, 7) + "." + rest.join("").slice(0, 2);
  } else {
    s = s.slice(0, 7);
  }
  return s;
}

interface Props {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
}

export function OdometerInput({ id, value, onChange, placeholder, ariaLabel, className }: Props) {
  return (
    <Input
      id={id}
      type="text"
      inputMode="decimal"
      pattern="[0-9]*([.][0-9]{0,2})?"
      dir="ltr"
      maxLength={10}
      value={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      autoComplete="off"
      onChange={(e) => onChange(sanitizeOdo(e.target.value))}
      className={cn("text-center text-base font-bold tabular-nums", className)}
    />
  );
}
