"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, Copy, Printer, Ticket } from "lucide-react";

interface CouponSuccessCardProps {
  couponCode: string;
  customerName: string;
  discountPercentage: string;
  expiryDate: string;
  cafeName: string;
}

export function CouponSuccessCard({
  couponCode,
  customerName,
  discountPercentage,
  expiryDate,
  cafeName,
}: CouponSuccessCardProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(couponCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored on restricted clipboards
    }
  }

  return (
    <div className="space-y-5">
      <div className="card print-card overflow-hidden border-2 border-coffee-200 bg-white">
        <div className="bg-coffee-700 px-6 py-5 text-center text-cream-50">
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-white/15">
            <CheckCircle2 size={28} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cream-200">
            {cafeName}
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold">
            Your {discountPercentage}% Coupon Is Ready!
          </h1>
          <p className="mt-1 text-sm text-cream-100">
            Thank you for joining, {customerName}.
          </p>
        </div>

        <div className="p-6 text-center space-y-5">
          <div className="rounded-2xl border-2 border-dashed border-coffee-300 bg-cream-50 px-5 py-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-coffee-500">
              Show this code to cafe staff
            </p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-wider text-coffee-900 select-all">
              {couponCode}
            </p>
            <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Ticket size={14} />
              {discountPercentage}% OFF · Valid Today Only ({expiryDate})
            </div>
          </div>

          <div className="no-print grid grid-cols-2 gap-3">
            <button onClick={handleCopy} className="btn-primary py-2.5 text-sm">
              {copied ? <Check size={16} /> : <Copy size={16} />}
              {copied ? "Copied!" : "Copy Code"}
            </button>
            <button onClick={() => window.print()} className="btn-secondary py-2.5 text-sm">
              <Printer size={16} />
              Save / Print
            </button>
          </div>

          <div className="border-t border-cream-200 pt-4 text-xs leading-relaxed text-coffee-500">
            Please keep this screen open or take a screenshot to redeem your discount at the
            counter. Valid only on your registration day ({expiryDate}).
          </div>
        </div>
      </div>

      <div className="no-print text-center">
        <Link href="/" className="text-sm font-medium text-coffee-600 hover:text-coffee-900">
          Back to {cafeName}
        </Link>
      </div>
    </div>
  );
}
