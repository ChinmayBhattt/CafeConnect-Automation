import type { Metadata } from "next";
import "./globals.css";

const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "https://cafe-connect-automation.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: "CafeConnect — Cafe Customer Retention & Birthday Automation",
    template: "%s | CafeConnect",
  },
  description:
    "Lightweight Next.js cafe retention system with table QR registration, instant 20% welcome coupons, Google Sheets database, and automated daily WhatsApp birthday wishes via Google Apps Script.",
  keywords: [
    "cafe customer retention",
    "birthday automation",
    "WhatsApp Cloud API",
    "QR code coupons",
    "Google Sheets database",
    "Google Apps Script",
    "Next.js",
    "CafeConnect",
    "restaurant loyalty",
  ],
  authors: [{ name: "CafeConnect" }],
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: APP_URL,
    siteName: "CafeConnect",
    title: "CafeConnect — Cafe Customer Retention & Birthday Automation",
    description:
      "Turn first-time cafe visitors into regulars with QR welcome coupons, Google Sheets storage, and automated WhatsApp birthday offers.",
  },
  twitter: {
    card: "summary_large_image",
    title: "CafeConnect — Cafe Customer Retention & Birthday Automation",
    description:
      "Table QR registration, instant 20% welcome coupons, Google Sheets database & automated WhatsApp birthday wishes.",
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
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
