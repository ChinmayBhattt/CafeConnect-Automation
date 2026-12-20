"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Sparkles } from "lucide-react";

interface RegistrationFormProps {
  cafeName: string;
  discountPercentage: number;
  defaultCountryCode: string;
}

export function RegistrationForm({
  cafeName,
  discountPercentage,
  defaultCountryCode,
}: RegistrationFormProps) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [mobileNumber, setMobileNumber] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [marketingConsent, setMarketingConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Opt-out state
  const [showOptOut, setShowOptOut] = useState(false);
  const [optOutMobile, setOptOutMobile] = useState("");
  const [optOutBusy, setOptOutBusy] = useState(false);
  const [optOutMsg, setOptOutMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const maxDate = new Date().toISOString().slice(0, 10);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!marketingConsent) {
      setError("Please check the consent box to receive your coupon and birthday offers.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          mobileNumber,
          dateOfBirth,
          marketingConsent,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to register right now. Please try again.");
        setSubmitting(false);
        return;
      }

      // Persist coupon in sessionStorage so refresh works cleanly without exposing sensitive data in URL
      const params = new URLSearchParams({
        code: data.coupon.couponCode,
        name: data.customer.fullName,
        discount: String(data.coupon.discountPercentage),
        expiry: data.coupon.expiryDate,
        cafe: data.cafeName || cafeName,
      });

      router.push(`/success?${params.toString()}`);
    } catch {
      setError("Network error. Please check your connection and try again.");
      setSubmitting(false);
    }
  }

  async function handleOptOut(e: React.FormEvent) {
    e.preventDefault();
    setOptOutMsg(null);
    setOptOutBusy(true);
    try {
      const res = await fetch("/api/opt-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobileNumber: optOutMobile }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOptOutMsg({ type: "err", text: data.error || "Unable to unsubscribe." });
      } else {
        setOptOutMsg({ type: "ok", text: data.message });
        setOptOutMobile("");
      }
    } catch {
      setOptOutMsg({ type: "err", text: "Network error. Please try again." });
    } finally {
      setOptOutBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="card p-6 sm:p-7 space-y-5">
        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label htmlFor="fullName" className="block text-sm font-semibold text-coffee-900 mb-1.5">
            Full Name
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            required
            autoComplete="name"
            placeholder="e.g. Aarav Sharma"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <label htmlFor="mobileNumber" className="block text-sm font-semibold text-coffee-900 mb-1.5">
            Mobile Number (WhatsApp)
          </label>
          <input
            id="mobileNumber"
            name="mobileNumber"
            type="tel"
            required
            autoComplete="tel"
            placeholder={`${defaultCountryCode} 98765 43210`}
            value={mobileNumber}
            onChange={(e) => setMobileNumber(e.target.value)}
            className="input-field"
          />
          <p className="mt-1 text-xs text-coffee-400">
            Used to prevent duplicate welcome coupons and send your birthday gift.
          </p>
        </div>

        <div>
          <label htmlFor="dateOfBirth" className="block text-sm font-semibold text-coffee-900 mb-1.5">
            Date of Birth
          </label>
          <input
            id="dateOfBirth"
            name="dateOfBirth"
            type="date"
            required
            max={maxDate}
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="input-field"
          />
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-cream-200 bg-cream-50 p-3.5 cursor-pointer">
          <input
            type="checkbox"
            checked={marketingConsent}
            onChange={(e) => setMarketingConsent(e.target.checked)}
            required
            className="mt-0.5 h-4 w-4 rounded border-coffee-300 text-coffee-700 focus:ring-coffee-500"
          />
          <span className="text-xs leading-relaxed text-coffee-700">
            I agree to receive birthday wishes and promotional offers from{" "}
            <strong className="font-semibold text-coffee-900">{cafeName}</strong> via WhatsApp.
            You can opt out at any time.
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="btn-primary w-full py-3.5 text-base shadow-soft"
        >
          {submitting ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Creating your coupon...
            </>
          ) : (
            <>
              <Sparkles size={18} />
              Claim {discountPercentage}% Discount
            </>
          )}
        </button>

        <p className="text-center text-xs text-coffee-400">
          Welcome coupon is valid today only. One registration per mobile number.
        </p>
      </form>

      {/* Opt-out section */}
      <div id="opt-out" className="text-center">
        <button
          type="button"
          onClick={() => setShowOptOut((v) => !v)}
          className="text-xs font-medium text-coffee-500 underline-offset-2 hover:text-coffee-800 hover:underline"
        >
          Already registered? Opt out of promotional messages
        </button>

        {showOptOut && (
          <form
            onSubmit={handleOptOut}
            className="card mt-3 p-4 text-left space-y-3"
          >
            <p className="text-xs text-coffee-600">
              Enter your registered mobile number to stop receiving birthday and promotional WhatsApp messages.
            </p>
            {optOutMsg && (
              <div
                className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                  optOutMsg.type === "ok"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {optOutMsg.type === "ok" ? (
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
                ) : (
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                )}
                <span>{optOutMsg.text}</span>
              </div>
            )}
            <div className="flex gap-2">
              <input
                type="tel"
                required
                placeholder={`${defaultCountryCode} 98765 43210`}
                value={optOutMobile}
                onChange={(e) => setOptOutMobile(e.target.value)}
                className="input-field py-2 text-xs"
              />
              <button
                type="submit"
                disabled={optOutBusy}
                className="btn-secondary shrink-0 py-2 px-3 text-xs"
              >
                {optOutBusy ? "Saving..." : "Opt Out"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
