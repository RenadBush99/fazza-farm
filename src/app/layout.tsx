import type { Metadata, Viewport } from "next";
import "./globals.css";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const description = "فرص عطاء حقيقية من جمعية فزعة: سقيا الماء، وصدقة الوالدين، وكفالة المتطوع وغيرها. اختر ثمرة، وأكمل تبرعك أو إهداءك في متجر الجمعية.";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "مزرعة فزعة · ازرع أثرًا وأهدِه لمن تحب", template: "%s · مزرعة فزعة" },
  description,
  openGraph: { title: "مزرعة فزعة", description, locale: "ar_SA", type: "website", siteName: "مزرعة فزعة", images: [{ url: "/share.jpg", width: 1200, height: 630, alt: "شجرة مزهرة ونخيل وبيت طيني عند ساقية وقت الشروق" }] },
  twitter: { card: "summary_large_image", images: ["/share.jpg"] },
  appleWebApp: { title: "مزرعة فزعة", statusBarStyle: "default" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#f6dfc3" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preload" href="/fonts/aref-ruqaa-arabic-700-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/ibm-plex-sans-arabic-arabic-400-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>
        <svg width="0" height="0" className="absolute" aria-hidden>
          <clipPath id="arch" clipPathUnits="objectBoundingBox"><path d="M0 1V.34C0 .17 .3 .13 .5 0C.7 .13 1 .17 1 .34V1Z" /></clipPath>
        </svg>
        {children}
      </body>
    </html>
  );
}
