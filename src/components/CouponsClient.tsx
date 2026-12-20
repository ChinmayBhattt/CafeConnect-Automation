"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Search, TicketCheck } from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import type { CouponRecord } from "@/lib/types";

export function CouponsClient() {
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadCoupons = useCallback(async (q = "", status = "all") => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (status) params.set("status", status);
      const res = await fetch(`/api/admin/coupons?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load coupons.");
        return;
      }
      setCoupons(data.coupons || []);
    } catch {
      setError("Network error while loading coupons.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons("", statusFilter);
  }, [loadCoupons, statusFilter]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    await loadCoupons(query, statusFilter);
  }

  async function handleRedeem(code: string) {
    if (!window.confirm(`Redeem coupon ${code}? This cannot be undone.`)) return;
    setBusyCode(code);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/coupons/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ couponCode: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not redeem coupon.");
        return;
      }
      setNotice(`Coupon ${code} redeemed successfully.`);
      setCoupons((prev) =>
        prev.map((c) => (c.couponCode === code ? { ...c, ...data.coupon } : c))
      );
    } catch {
      setError("Network error while redeeming coupon.");
    } finally {
      setBusyCode(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-coffee-900">
          Coupons
        </h1>
        <p className="text-sm text-coffee-500">
          Search, verify, redeem, and monitor welcome and birthday discount coupons.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleSearch} className="flex flex-1 gap-2 max-w-md">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-coffee-400" />
            <input
              type="text"
              placeholder="Search coupon code or customer..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input-field pl-10 py-2.5"
            />
          </div>
          <button type="submit" className="btn-secondary py-2.5">
            Search
          </button>
        </form>

        <div className="flex flex-wrap gap-1.5">
          {["all", "Active", "Redeemed", "Expired"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === tab
                  ? "bg-coffee-700 text-cream-50"
                  : "border border-cream-200 bg-white text-coffee-600 hover:bg-cream-100"
              }`}
            >
              {tab === "all" ? "All" : tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-50 text-xs uppercase tracking-wider text-coffee-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Coupon Code</th>
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Discount</th>
                <th className="px-5 py-3 font-semibold">Expiry</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-coffee-400">
                    <Loader2 size={18} className="mx-auto animate-spin mb-2" />
                    Loading coupons...
                  </td>
                </tr>
              ) : coupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-coffee-400">
                    No coupons match your filter.
                  </td>
                </tr>
              ) : (
                coupons.map((cpn) => (
                  <tr key={cpn.couponId} className="hover:bg-cream-50/50">
                    <td className="px-5 py-3.5 font-mono font-semibold text-coffee-900 whitespace-nowrap">
                      {cpn.couponCode}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-coffee-900">{cpn.customerName}</p>
                      <p className="text-xs text-coffee-400">{cpn.mobileNumber}</p>
                    </td>
                    <td className="px-5 py-3.5 text-coffee-600 whitespace-nowrap">{cpn.couponType}</td>
                    <td className="px-5 py-3.5 text-coffee-800 font-semibold">{cpn.discountPercentage}%</td>
                    <td className="px-5 py-3.5 text-coffee-500 whitespace-nowrap">{cpn.expiryDate}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={cpn.couponStatus} />
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      {cpn.couponStatus === "Active" ? (
                        <button
                          type="button"
                          onClick={() => handleRedeem(cpn.couponCode)}
                          disabled={busyCode === cpn.couponCode}
                          className="btn-primary py-1.5 px-3 text-xs"
                        >
                          <TicketCheck size={14} />
                          {busyCode === cpn.couponCode ? "Redeeming..." : "Redeem"}
                        </button>
                      ) : (
                        <span className="text-xs text-coffee-400">
                          {cpn.redeemedDate ? cpn.redeemedDate.slice(0, 10) : "—"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
