"use client";

import { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import type { CafeSettings } from "@/lib/types";

export function SettingsClient({ initialSettings }: { initialSettings: CafeSettings }) {
  const [form, setForm] = useState<CafeSettings>(initialSettings);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function updateField<K extends keyof CafeSettings>(key: K, value: CafeSettings[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save settings.");
        return;
      }
      setForm(data.settings);
      setSaved(true);
    } catch {
      setError("Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-coffee-900">
          Cafe Settings
        </h1>
        <p className="text-sm text-coffee-500">
          Saved directly to the Settings tab in your connected Google Spreadsheet.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {saved && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <span>Settings saved to Google Sheets.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="card p-6 sm:p-7 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-semibold text-coffee-900 mb-1.5">
              Cafe Name
            </label>
            <input
              type="text"
              required
              value={form.cafeName}
              onChange={(e) => updateField("cafeName", e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-coffee-900 mb-1.5">
              Cafe Contact Number
            </label>
            <input
              type="text"
              required
              value={form.cafeContactNumber}
              onChange={(e) => updateField("cafeContactNumber", e.target.value)}
              className="input-field"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-coffee-900 mb-1.5">
            Cafe Logo URL (optional)
          </label>
          <input
            type="text"
            placeholder="https://example.com/logo.png"
            value={form.cafeLogo}
            onChange={(e) => updateField("cafeLogo", e.target.value)}
            className="input-field"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-coffee-900 mb-1.5">
            Cafe Address
          </label>
          <input
            type="text"
            required
            value={form.cafeAddress}
            onChange={(e) => updateField("cafeAddress", e.target.value)}
            className="input-field"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-semibold text-coffee-900 mb-1.5">
              Discount Percentage (%)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              required
              value={form.discountPercentage}
              onChange={(e) =>
                updateField("discountPercentage", Number.parseInt(e.target.value || "20", 10))
              }
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-coffee-900 mb-1.5">
              Default Country Code
            </label>
            <input
              type="text"
              value={form.defaultCountryCode}
              onChange={(e) => updateField("defaultCountryCode", e.target.value)}
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-coffee-900 mb-1.5">
              Google Spreadsheet ID
            </label>
            <input
              type="text"
              value={form.googleSheetId}
              onChange={(e) => updateField("googleSheetId", e.target.value)}
              placeholder="From sheet URL"
              className="input-field font-mono text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-coffee-900 mb-1.5">
            Birthday Message Template
          </label>
          <textarea
            rows={10}
            required
            value={form.birthdayMessageTemplate}
            onChange={(e) => updateField("birthdayMessageTemplate", e.target.value)}
            className="input-field font-mono text-xs leading-relaxed"
          />
          <p className="mt-1.5 text-xs text-coffee-400">
            Supported placeholders:{" "}
            <code className="rounded bg-cream-100 px-1 py-0.5">{"{{customer_name}}"}</code>,{" "}
            <code className="rounded bg-cream-100 px-1 py-0.5">{"{{cafe_name}}"}</code>,{" "}
            <code className="rounded bg-cream-100 px-1 py-0.5">{"{{coupon_code}}"}</code>,{" "}
            <code className="rounded bg-cream-100 px-1 py-0.5">{"{{cafe_address}}"}</code>.
          </p>
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-cream-200 bg-cream-50 p-4 cursor-pointer">
          <input
            type="checkbox"
            checked={form.testMode}
            onChange={(e) => updateField("testMode", e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-coffee-300 text-coffee-700 focus:ring-coffee-500"
          />
          <div>
            <span className="block text-sm font-semibold text-coffee-900">
              Enable WhatsApp Test Mode
            </span>
            <span className="block text-xs text-coffee-500 mt-0.5">
              When enabled, birthday and test messages are logged to Message Logs in Google Sheets without sending live WhatsApp messages.
            </span>
          </div>
        </label>

        <div className="pt-1">
          <button type="submit" disabled={saving} className="btn-primary px-6 py-3">
            {saving ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={16} />
                Save Settings
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
