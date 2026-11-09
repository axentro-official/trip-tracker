import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * تحرير التركيز من العنصر النشط قبل فتح أي نافذة (درج/مودال).
 * بيمنع تحذير الكونسول: "Blocked aria-hidden on an element because
 * its descendant retained focus" — لأن المتصفح بيحصل على عنصر لسه
 * عليه فوكس جوه شجرة اتحط عليها aria-hidden.
 */
export function releaseFocus(): void {
  if (typeof document === "undefined") return;
  const el = document.activeElement;
  if (el instanceof HTMLElement && el !== document.body) {
    el.blur();
  }
}
