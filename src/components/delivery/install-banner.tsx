"use client";

/**
 * تنبيه تنزيل التطبيق على الموبايل (PWA Install Banner).
 *
 * الفكرة:
 * - تنبيه احترافي بيظهر أول الصفحة يدعو المستخدم ينزّل التطبيق على موبايله
 *   (بيفتح أسرع وبيشتغل أوفلاين — أسهل للاستخدام اليومي).
 * - فيه زر X للإغلاق الفوري لو المستخدم مش مهتم حاليًا.
 * - لو المستخدم قفله، التنبيه بيرجع يظهر تلقائيًا بعد 3 أيام كتذكير لطيف.
 * - أول ما المستخدم ينزّل التطبيق فعليًا ويفتحه من أيقونة الشاشة الرئيسية
 *   (وضع standalone) — التنبيه بيختفي نهائيًا ومش هيظهر تاني أبدًا.
 *
 * - أندرويد/كروم: بيستخدم حدث beforeinstallprompt الأصلي (نافذة تنزيل رسمية).
 * - آيفون/سفاري: بيفتح خطوات «إضافة إلى الشاشة الرئيسية» لأن آبل مبتسمحش
 *   بالتنزيل المباشر من المتصفح.
 */

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Download, Share, Smartphone, X } from "lucide-react";

const STORE_KEY = "axentro_install_reminder_v1";
/** كل قد إيه التنبيه بيرجع يفكر المستخدم: 3 أيام */
const REMIND_AFTER_MS = 3 * 24 * 60 * 60 * 1000;

type SavedState = {
  /** نزّل المستخدم التطبيق؟ أول ما يتنزّل بيتسجل هنا ولن يظهر التنبيه مجددًا */
  installed?: boolean;
  /** آخر مرة قفل المستخدم التنبيه بزر X */
  dismissedAt?: number;
};

function readState(): SavedState {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") as SavedState;
  } catch {
    return {};
  }
}

function writeState(s: SavedState) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
  } catch {
    /* التخزين غير متاح — نتجاهل */
  }
}

export function InstallBanner() {
  const [ready, setReady] = useState(false);
  const [visible, setVisible] = useState(false);
  const [installed, setInstalled] = useState(false);
  /** هل ده تذكير متكرر (المستخدم قفله قبل كده)؟ — بنغير العنوان بناءً عليه */
  const [isReminder, setIsReminder] = useState(false);
  const [iosHelp, setIosHelp] = useState(false);
  const deferredPrompt = useRef<{ prompt: () => void; userChoice: Promise<{ outcome: string }> } | null>(null);

  useEffect(() => {
    // التطبيق مفتوح كتطبيق منزّل (من أيقونة الشاشة الرئيسية)؟
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;

    const s = readState();
    if (isStandalone && !s.installed) writeState({ ...s, installed: true });
    if (isStandalone || s.installed) {
      setInstalled(true);
      setReady(true);
      return;
    }

    // لسه مش منزّل: نظهر التنبيه لو المستخدم ماقفلهوش قبل كده،
    // أو فاتت عليه 3 أيام من آخر مرة قفل فيها
    if (s.dismissedAt) setIsReminder(true);
    setReady(true);
    setVisible(!s.dismissedAt || Date.now() - s.dismissedAt >= REMIND_AFTER_MS);

    const onBip = (e: Event) => {
      // بنمنع نافذة كروم الافتراضية ونخزن الحدث لزر «تنزيل التطبيق» بتاعنا
      e.preventDefault();
      deferredPrompt.current = e as unknown as { prompt: () => void; userChoice: Promise<{ outcome: string }> };
    };
    const onInstalled = () => {
      writeState({ ...readState(), installed: true });
      setInstalled(true);
      setVisible(false);
    };
    window.addEventListener("beforeinstallprompt", onBip);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBip);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  /** زر X — يقفل التنبيه دلوقتي ويرجع يظهر بعد 3 أيام */
  function dismiss() {
    writeState({ ...readState(), dismissedAt: Date.now() });
    setVisible(false);
  }

  /** زر التنزيل — نافذة التنزيل الرسمية على أندرويد، وخطوات الإضافة على الآيفون */
  async function install() {
    const p = deferredPrompt.current;
    if (p) {
      p.prompt();
      try {
        const { outcome } = await p.userChoice;
        if (outcome === "accepted") {
          writeState({ ...readState(), installed: true });
          setInstalled(true);
          setVisible(false);
        }
      } finally {
        deferredPrompt.current = null;
      }
    } else {
      setIosHelp(true);
    }
  }

  if (!ready || installed || !visible) return null;

  return (
    <>
      <section
        aria-label="تنبيه تنزيل التطبيق"
        className="relative overflow-hidden rounded-xl border border-teal-600/30 bg-gradient-to-l from-teal-700 to-teal-600 text-white shadow-md"
      >
        {/* زر الإغلاق X — ظاهر دايمًا وبيقفل التنبيه فورًا */}
        <button
          type="button"
          onClick={dismiss}
          aria-label="إغلاق تنبيه التنزيل"
          className="absolute left-1 top-1 z-10 grid size-9 place-items-center rounded-lg text-white/70 transition-colors hover:bg-white/15 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/50"
        >
          <X className="size-4.5" aria-hidden />
        </button>

        <div className="flex items-start gap-3 p-3.5 pe-12">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/15 backdrop-blur-sm">
            <Smartphone className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-extrabold leading-snug sm:text-base">
              {isReminder ? "تذكير: نزّل التطبيق على موبايلك" : "نزّل التطبيق على موبايلك"}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-white/85 sm:text-sm">
              بيفتح أسرع وبيشتغل حتى من غير إنترنت — وده بيخلّي تسجيل مشاويرك أسهل بكتير.
            </p>
            <Button
              className="mt-2.5 h-10 gap-2 rounded-lg bg-white px-4 text-sm font-extrabold text-teal-700 shadow-sm hover:bg-teal-50"
              onClick={install}
            >
              <Download className="size-4" aria-hidden />
              تنزيل التطبيق
            </Button>
          </div>
        </div>
      </section>

      {/* خطوات التنزيل على الآيفون (سفاري مبتدعمش نافذة التنزيل المباشرة) */}
      <AlertDialog open={iosHelp} onOpenChange={setIosHelp}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader className="text-right">
            <AlertDialogTitle className="flex items-center justify-end gap-2 text-right">
              <Smartphone className="size-5 text-teal-700" aria-hidden />
              خطوات تنزيل التطبيق (آيفون)
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <ol className="list-decimal space-y-2 pe-1 text-right text-sm leading-relaxed text-foreground">
                <li>
                  افتح التطبيق في سفاري واضغط زر <b>المشاركة</b> (المربع اللي فيه سهم لفوق) تحت أو فوق الشاشة.
                </li>
                <li>
                  انزل تحت واختار <b>«إضافة إلى الشاشة الرئيسية»</b>.
                </li>
                <li>
                  اضغط <b>«إضافة»</b> — وهتلاقي أيقونة «دفتر المشاوير» جنب باقي تطبيقاتك.
                </li>
              </ol>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2">
            <AlertDialogAction
              className="gap-2 bg-teal-600 hover:bg-teal-700"
              onClick={() => setIosHelp(false)}
            >
              <Share className="size-4" aria-hidden />
              تمام، فهمت
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
