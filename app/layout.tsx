import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";
import "./three.css";
import "./cabinet.css";
import "./door.css";
import "./counter.css";
import "./rails.css";
import "./materials.css";
import "./kessapp.css";
import "./cutting.css";
import "./shortcut.css";
import "./store.css";
import "./sales.css";
import "./verification.css";
import "./report.css";
import "./room.css";
import "./room-v2.css";
import "./sketch-room.css";
import "./design.css";
import "./pricing.css";
import "./membership.css";
import "./offer-pricing.css";
import "./customer.css";
import "./language.css";
import "./mobile-fixes.css";
import "./legal-consent.css";
import "./design-mobile-fix.css";
import "./design-storage.css";
import "./legal.css";
import FloatingQuickLinks from "../components/floating-quick-links";
import LegalFooter from "../components/legal-footer";
import HayaletHomeShowcase from "../components/hayalet-home-showcase";

export const metadata: Metadata = {
  title: "Furnecto — Kolay Mobilya ve Raf Tasarımı",
  description: "Ölçünü gir; 2D ve 3D görünümü, kesim listesini ve toplam malzemeyi anında hesapla.",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="antialiased"><FloatingQuickLinks/>{children}<HayaletHomeShowcase/><LegalFooter/><Script src="/gunluk-kesif/home.js" strategy="afterInteractive"/></body>
    </html>
  );
}
