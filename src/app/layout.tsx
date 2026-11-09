import type { Metadata, Viewport } from "next";
import { Cairo } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "دفتر المشاوير | سجل عداد الاسكوتر",
  description:
    "سجّل مشاويرك وعداد الاسكوتر يوميًا، واحسب الكيلومترات تلقائيًا، واطبع كشف شهري PDF — كل البيانات محفوظة على جهازك.",
  applicationName: "دفتر المشاوير",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/icon-180.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "دفتر المشاوير",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#0f766e",
  // على أندرويد: لما الكيبورد يفتح الشاشة كلها بتتظبط
  // فالنوافذ والأدراج بتفضل ظاهرة وفوق الكيبورد (iOS بيتعامل معاها تلقائيًا)
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body className={`${cairo.variable} antialiased bg-background text-foreground`}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
