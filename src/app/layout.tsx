import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-montserrat",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ArisanKuy — Pencatatan Arisan Digital Transparan & Praktis",
  description:
    "Web app pencatatan arisan online tanpa transaksi. Kelola multi-grup, kocok undian Spin Wheel, pengingat WhatsApp, verifikasi bukti transfer, dan link publik transparan.",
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
