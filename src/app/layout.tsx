import type { Metadata, Viewport } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://arisankuy.vercel.app";

export const viewport: Viewport = {
  themeColor: "#059669",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ArisanKuy — Pencatatan Arisan Digital Transparan & Praktis",
    template: "%s | ArisanKuy",
  },
  description:
    "Web app pencatatan arisan online tanpa transaksi. Kelola multi-grup, kocok undian Spin Wheel adil, pengingat WhatsApp, verifikasi bukti transfer, link publik tanpa login, dan export PDF/Excel.",
  keywords: [
    "arisan online",
    "pencatatan arisan",
    "aplikasi arisan",
    "kocok arisan",
    "spin wheel arisan",
    "buku kas arisan",
    "ArisanKuy",
  ],
  authors: [{ name: "ArisanKuy" }],
  creator: "ArisanKuy",
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: "ArisanKuy",
    title: "ArisanKuy — Pencatatan Arisan Digital Transparan & Praktis",
    description:
      "Catat arisan lebih rapi, transparan, dan seru. Multi-grup, Spin Wheel adil, pengingat WA, link publik tanpa login, dan export laporan PDF/Excel.",
  },
  twitter: {
    card: "summary_large_image",
    title: "ArisanKuy — Pencatatan Arisan Digital Transparan & Praktis",
    description:
      "Catat arisan lebih rapi, transparan, dan seru tanpa fitur transaksi.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={montserrat.variable}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}
