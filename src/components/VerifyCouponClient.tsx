"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogOut,
  Search,
  TicketCheck,
  XCircle,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { BrandLogo } from "@/components/BrandLogo";
import { StatusBadge } from "@/components/StatusBadge";

interface VerifiedCoupon {
  couponId: string;
  customerName: string;
  mobileNumber: string;
  couponCode: string;
  couponType: string;
  discountPercentage: number;
  createdDate: string;
  expiryDate: string;
  couponStatus: "Active" | "Redeemed" | "Expired";
  redeemedDate: string;
}

export function VerifyCouponClient() {
  const router = useRouter();
  const [couponCode, setCouponCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [redeeming, setRedeeming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [coupon, setCoupon] = useState<VerifiedCoupon | null>(null);

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setCoupon(null);
    setLoading(true);

    try {
      const res = await fetch("/api/coupons/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ couponCode: couponCode.trim().toUpperCase() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not verify coupon.");
        return;
      }
      setCoupon(data.coupon);
    } catch {
      setError("Network error while verifying coupon.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRedeem() {
    if (!coupon) return;
    setError(null);
    setSuccessMsg(null);
    setRedeeming(true);

    try {
      const res = await fetch("/api/coupons/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ couponCode: coupon.couponCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not redeem coupon.");
        return;
      }
      setCoupon(data.coupon);
      setSuccessMsg("Coupon redeemed and recorded in Google Sheets.");
    } catch {
      setError("Network error while redeeming coupon.");
    } finally {
      setRedeeming(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-cream-50">
      <header className="border-b border-cream-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/admin">
            <BrandLogo name="CafeConnect" subtitle="Staff Verification" size="sm" />
          </Link>
          <div className="flex items-center gap-2">
            <Link href="/admin" className="btn-secondary py-2 px-3 text-xs">
              Dashboard
            </Link>
            <button onClick={handleLogout} className="btn-secondary py-2 px-3 text-xs">
              <LogOut size={14} />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 py-10 sm:py-14 space-y-6">
        <div className="text-center space-y-1.5">
          <h1 className="font-serif text-3xl font-bold text-coffee-900">
            Verify Customer Coupon
          </h1>
          <p className="text-sm text-coffee-500">
            Enter the coupon code shown by the guest to check validity and redeem.
          </p>
        </div>

        <form onSubmit={handleVerify} className="card p-5 sm:p-6 space-y-4">
          <label htmlFor="couponCode" className="block text-sm font-semibold text-coffee-900">
            Coupon Code
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="couponCode"
              type="text"
              required
              placeholder="e.g. CC-WEL-7K2M9Q"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              className="input-field font-mono uppercase tracking-wider text-base"
            />
            <button type="submit" disabled={loading} className="btn-primary shrink-0 px-6">
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Checking...
                </>
              ) : (
                <>
                  <Search size={16} />
                  Verify Coupon
                </>
              )}
            </button>
          </div>
        </form>

        {error && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 px-4 py-3.5 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-sm text-emerald-700">
            <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {coupon && (
          <div className="card overflow-hidden border-2 border-cream-200">
            <div className="flex items-center justify-between border-b border-cream-200 bg-cream-50 px-6 py-4">
              <div>
                <p className="text-xs font-medium text-coffee-500">Coupon Details</p>
                <p className="font-mono text-xl font-bold text-coffee-900">{coupon.couponCode}</p>
              </div>
              <StatusBadge status={coupon.couponStatus} />
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs text-coffee-400">Customer Name</p>
                  <p className="font-semibold text-coffee-900">{coupon.customerName}</p>
                </div>
                <div>
                  <p className="text-xs text-coffee-400">Discount</p>
                  <p className="font-semibold text-coffee-900">{coupon.discountPercentage}% OFF</p>
                </div>
                <div>
                  <p className="text-xs text-coffee-400">Coupon Type</p>
                  <p className="font-medium text-coffee-800">{coupon.couponType}</p>
                </div>
                <div>
                  <p className="text-xs text-coffee-400">Expiry Date</p>
                  <p className="font-medium text-coffee-800">{coupon.expiryDate}</p>
                </div>
                {coupon.redeemedDate && (
                  <div className="col-span-2">
                    <p className="text-xs text-coffee-400">Redeemed On</p>
                    <p className="font-medium text-coffee-800">
                      {coupon.redeemedDate.replace("T", " ").slice(0, 19)} UTC
                    </p>
                  </div>
                )}
              </div>

              {coupon.couponStatus === "Active" ? (
                <button
                  onClick={handleRedeem}
                  disabled={redeeming}
                  className="btn-primary w-full py-3.5 text-base bg-emerald-700 hover:bg-emerald-800 focus:ring-emerald-400"
                >
                  {redeeming ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Redeeming...
                    </>
                  ) : (
                    <>
                      <TicketCheck size={18} />
                      Redeem Coupon ({coupon.discountPercentage}% OFF)
                    </>
                  )}
                </button>
              ) : (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-cream-200 bg-cream-50 px-4 py-3 text-sm font-medium text-coffee-600">
                  <XCircle size={16} className="text-red-500" />
                  {coupon.couponStatus === "Redeemed"
                    ? "This coupon has already been redeemed and cannot be used again."
                    : "This coupon has expired and cannot be redeemed."}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
