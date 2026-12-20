"use client";

import { useEffect, useState } from "react";
import { Coffee, Copy, Check, Download, Printer } from "lucide-react";

interface QrCodeClientProps {
  cafeName: string;
  cafeAddress: string;
  discountPercentage: number;
}

export function QrCodeClient({
  cafeName,
  cafeAddress,
  discountPercentage,
}: QrCodeClientProps) {
  const [dataUrl, setDataUrl] = useState<string>("");
  const [registrationUrl, setRegistrationUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch("/api/qr?format=json")
      .then((res) => res.json())
      .then((data) => {
        if (data.ok) {
          setDataUrl(data.dataUrl);
          setRegistrationUrl(data.registrationUrl);
        }
      })
      .catch(() => {});
  }, []);

  async function copyUrl() {
    if (!registrationUrl) return;
    try {
      await navigator.clipboard.writeText(registrationUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-coffee-900">
            Table QR Code
          </h1>
          <p className="text-sm text-coffee-500">
            Download the QR image or print table cards to collect customer registrations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/qr"
            download="cafeconnect-qr-code.png"
            className="btn-secondary py-2 px-4 text-xs sm:text-sm"
          >
            <Download size={16} />
            Download PNG
          </a>
          <button onClick={() => window.print()} className="btn-primary py-2 px-4 text-xs sm:text-sm">
            <Printer size={16} />
            Print Table Card
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Printable Table Card */}
        <div className="lg:col-span-6 flex justify-center">
          <div className="print-card w-full max-w-sm rounded-3xl border-2 border-coffee-700 bg-white p-8 text-center shadow-card">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-coffee-700 text-cream-50">
              <Coffee size={24} />
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-coffee-500">
              {cafeName}
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-coffee-900">
              SCAN &amp; GET {discountPercentage}% OFF
            </h2>
            <p className="mt-1.5 text-sm text-coffee-500">
              Plus receive an exclusive birthday gift on WhatsApp every year!
            </p>

            <div className="mx-auto my-6 flex h-56 w-56 items-center justify-center rounded-2xl border-2 border-dashed border-coffee-300 bg-cream-50 p-3">
              {dataUrl ? (
                <img
                  src={dataUrl}
                  alt="Cafe registration QR code"
                  className="h-full w-full rounded-lg object-contain"
                />
              ) : (
                <span className="text-xs text-coffee-400">Generating QR...</span>
              )}
            </div>

            <div className="rounded-xl bg-cream-100 px-4 py-2.5 text-xs font-semibold text-coffee-800">
              No app required · Takes under 1 minute · Valid today
            </div>
            <p className="mt-4 text-[11px] text-coffee-400">{cafeAddress}</p>
          </div>
        </div>

        {/* Details & Instructions */}
        <div className="no-print lg:col-span-6 space-y-4">
          <div className="card p-6 space-y-4">
            <h3 className="font-semibold text-coffee-900">Registration Link</h3>
            <div className="flex gap-2">
              <input
                type="text"
                readOnly
                value={registrationUrl || "Loading..."}
                className="input-field bg-cream-50 font-mono text-xs"
              />
              <button onClick={copyUrl} className="btn-secondary shrink-0 px-3.5">
                {copied ? <Check size={16} /> : <Copy size={16} />}
              </button>
            </div>
            <p className="text-xs text-coffee-500">
              Tip: Set <code className="rounded bg-cream-100 px-1 py-0.5">NEXT_PUBLIC_APP_URL</code>{" "}
              to your live domain before printing table cards so the QR code always points to the
              production URL.
            </p>
          </div>

          <div className="card p-6 space-y-2.5 text-sm text-coffee-600">
            <h3 className="font-semibold text-coffee-900">Best practices for table cards</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-xs leading-relaxed">
              <li>Print in A5 or A6 size on matte cardstock to reduce glare from cafe lighting.</li>
              <li>Place one card on every table and next to the billing counter.</li>
              <li>Use the Download PNG button if you want to embed the QR code inside your printed menu.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
