"use client";

/**
 * خانة العداد — كتابة يدوية عادية:
 *   - على الموبايل: الضغط على الخانة يفتح كيبورد الأرقام
 *   - على اللابتوب: اكتب الرقم مباشرة من الكيبورد
 * الأرقام فقط — أي حرف بتتكتب بتترفض تلقائيًا.
 */

import { Input } from "@/components/ui/input";

interface Props {
  id: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  ariaLabel?: string;
}

export function OdometerInput({ id, value, onChange, placeholder, ariaLabel }: Props) {
  return (
    <Input
      id={id}
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      dir="ltr"
      maxLength={7}
      value={value}
      placeholder={placeholder}
      aria-label={ariaLabel}
      autoComplete="off"
      onChange={(e) => onChange(e.target.value.replace(/[^\d]/g, ""))}
      className="text-center text-base font-bold tabular-nums"
    />
  );
}
