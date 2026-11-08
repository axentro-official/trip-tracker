"use client";

/**
 * فوتر Axentro — يظهر في كل صفحات البرنامج:
 * صورة QR قابلة للضغط تفتح https://axentro.site/links.html
 * وتحتها "Scan Me > Click On Me" + الحقوق + Powered By Axentro.
 */

export const AXENTRO_LINK = "https://axentro.site/links.html";

export function AxentroFooter() {
  return (
    <footer className="screen-only mt-6 overflow-hidden rounded-2xl border bg-white shadow-sm">
      <div className="h-1 bg-gradient-to-l from-green-600 via-teal-600 to-green-600" aria-hidden />
      <div className="flex flex-col items-center gap-2 p-4 text-center">
        <a
          href={AXENTRO_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="group inline-flex flex-col items-center gap-1"
          aria-label="افتح صفحة Axentro"
        >
          <img
            src="/axentro-qr.png"
            alt="Axentro QR Code"
            width={96}
            height={96}
            className="size-24 rounded-xl ring-1 ring-slate-200 transition-transform group-hover:scale-105 group-active:scale-95"
          />
          <span className="text-xs font-extrabold text-green-600 group-hover:underline">
            Scan Me &gt; Click On Me
          </span>
        </a>
        <div className="mt-1 space-y-0.5 text-xs leading-relaxed text-muted-foreground">
          <p className="font-bold text-slate-700" dir="ltr">
            © 2024 Axentro – All Rights Reserved
          </p>
          <p>
            النظام · <span className="font-extrabold text-teal-700">Powered By Axentro</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
