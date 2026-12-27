import type { Metadata, Viewport } from "next";
import "./globals.css";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const description = "ازرع أثرًا.. واترك هدية تنمو. مزرعة خاصة لك، يزرع فيها أحبابك أشجارًا تحمل أسماءهم وكلماتهم.";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "مزرعة فزعة", template: "%s · مزرعة فزعة" },
  description,
  openGraph: { title: "مزرعة فزعة", description, locale: "ar_SA", type: "website", siteName: "مزرعة فزعة", images: [{ url: "/share.jpg", width: 1200, height: 630, alt: "بستان من النخيل والأشجار المثمرة حول نافورة حجرية" }] },
  twitter: { card: "summary_large_image", images: ["/share.jpg"] },
  appleWebApp: { title: "مزرعة فزعة", statusBarStyle: "default" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#e9d9b0" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preload" href="/fonts/rakkas-arabic-400-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/fonts/ibm-plex-sans-arabic-arabic-500-normal.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body>{children}</body>
    </html>
  );
}
