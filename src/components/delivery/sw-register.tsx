"use client";

/**
 * تسجيل Service Worker لجعل التطبيق يعمل أوفلاين بعد أول زيارة
 * (مناسب لمناطق التغطية الضعيفة — البيانات كلها محلية أصلًا).
 */

import { useEffect } from "react";

export function SWRegister() {
  useEffect(() => {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        /* التطبيق يعمل بدونه */
      });
    }
  }, []);
  return null;
}
