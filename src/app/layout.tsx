import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CafeConnect — Customer Retention & Birthday Automation",
  description:
    "Scan & get 20% off today, plus automated WhatsApp birthday rewards for cafe guests.",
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
