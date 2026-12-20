"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Download,
  ExternalLink,
  Loader2,
  Search,
  Trash2,
} from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import type { CustomerRecord } from "@/lib/types";

export function CustomersClient() {
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [spreadsheetUrl, setSpreadsheetUrl] = useState("");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadCustomers = useCallback(async (search = "") => {
    setLoading(true);
    setError(null);
    try {
      const url = search
        ? `/api/admin/customers?q=${encodeURIComponent(search)}`
        : "/api/admin/customers";
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load customers.");
        return;
      }
      setCustomers(data.customers || []);
      setSpreadsheetUrl(data.spreadsheetUrl || "");
    } catch {
      setError("Network error while loading customers.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    await loadCustomers(query);
  }

  async function toggleConsent(customer: CustomerRecord) {
    const next = customer.marketingConsent === "Yes" ? "No" : "Yes";
    setBusyId(customer.customerId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/customers/${encodeURIComponent(customer.customerId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ marketingConsent: next }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not update consent.");
        return;
      }
      setCustomers((prev) =>
        prev.map((c) =>
          c.customerId === customer.customerId ? { ...c, marketingConsent: next } : c
        )
      );
    } catch {
      setError("Network error while updating consent.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(customer: CustomerRecord) {
    if (!window.confirm(`Delete customer "${customer.fullName}" from Google Sheets?`)) return;
    setBusyId(customer.customerId);
    setError(null);
    try {
      const res = await fetch(`/api/admin/customers/${encodeURIComponent(customer.customerId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not delete customer.");
        return;
      }
      setCustomers((prev) => prev.filter((c) => c.customerId !== customer.customerId));
    } catch {
      setError("Network error while deleting customer.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-coffee-900">
            Customers
          </h1>
          <p className="text-sm text-coffee-500">
            Manage registered guests, birthdays, and WhatsApp messaging consent.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a href="/api/admin/customers/export" className="btn-secondary py-2 px-3.5 text-xs sm:text-sm">
            <Download size={16} />
            Export CSV
          </a>
          {spreadsheetUrl && (
            <a
              href={spreadsheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary py-2 px-3.5 text-xs sm:text-sm"
            >
              <ExternalLink size={16} />
              Open Google Sheet
            </a>
          )}
        </div>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-coffee-400" />
          <input
            type="text"
            placeholder="Search by name, mobile, or ID..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="input-field pl-10 py-2.5"
          />
        </div>
        <button type="submit" className="btn-secondary py-2.5">
          Search
        </button>
      </form>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-50 text-xs uppercase tracking-wider text-coffee-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Name</th>
                <th className="px-5 py-3 font-semibold">Mobile</th>
                <th className="px-5 py-3 font-semibold">Birthday</th>
                <th className="px-5 py-3 font-semibold">Registered</th>
                <th className="px-5 py-3 font-semibold">Redeemed</th>
                <th className="px-5 py-3 font-semibold">Consent</th>
                <th className="px-5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-100">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-coffee-400">
                    <Loader2 size={18} className="mx-auto animate-spin mb-2" />
                    Loading customers...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-sm text-coffee-400">
                    No customers found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.customerId} className="hover:bg-cream-50/50">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-coffee-900">{c.fullName}</p>
                      <p className="text-[11px] font-mono text-coffee-400">{c.customerId}</p>
                    </td>
                    <td className="px-5 py-3.5 text-coffee-700 whitespace-nowrap">{c.mobileNumber}</td>
                    <td className="px-5 py-3.5 text-coffee-700 whitespace-nowrap">{c.dateOfBirth}</td>
                    <td className="px-5 py-3.5 text-coffee-500 whitespace-nowrap">{c.registrationDate}</td>
                    <td className="px-5 py-3.5 text-coffee-700 font-medium">{c.totalCouponsRedeemed}</td>
                    <td className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => toggleConsent(c)}
                        disabled={busyId === c.customerId}
                        title="Click to toggle WhatsApp messaging consent"
                        className="cursor-pointer disabled:opacity-50"
                      >
                        <StatusBadge status={c.marketingConsent} />
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        disabled={busyId === c.customerId}
                        className="inline-flex items-center justify-center rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50 disabled:opacity-50"
                        title="Delete customer"
                      >
                        <Trash2 size={14} />
                      </button>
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
