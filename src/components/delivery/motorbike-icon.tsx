"use client";

/**
 * لوجو الموتوسيكل (دراجة بخارية — اسكوتر بمحرك) — مش دراجة عادية.
 * رسم SVG بخطوط نظيفة يظهر كويس في كل المقاسات.
 */

interface Props {
  className?: string;
}

export function MotorbikeIcon({ className }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      {/* العجل الخلفي */}
      <circle cx="5.5" cy="16.8" r="2.9" />
      {/* العجل الأمامي */}
      <circle cx="18.5" cy="16.8" r="2.9" />
      {/* قاعدة الوقوف (الدوسة) */}
      <path d="M8.6 16.8h6" />
      {/* الدرع الأمامي — بينحني من الدوسة لحد المقود */}
      <path d="M14.6 16.8c.5-3.6 1-6.6 2-9.4" />
      {/* عمود المقود + الدركسيون */}
      <path d="M16.6 7.4l.5-1.9" />
      <path d="M14.6 5.5h4.6" />
      {/* كتاف المحرك الخلفي + الكرسي */}
      <path d="M8.6 16.8c-.5-2.4-1.8-3.7-4-4.1" />
      <path d="M2.6 12.7h4.6" />
    </svg>
  );
}
