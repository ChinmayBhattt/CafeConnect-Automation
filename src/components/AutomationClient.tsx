"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Cake,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  Send,
} from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import type {
  BirthdayAutomationResult,
  CustomerRecord,
  MessageLogRecord,
} from "@/lib/types";

interface AutomationStatus {
  today: string;
  scheduleTime: string;
  testMode: boolean;
  sheetsConfigured: boolean;
  appsScriptConfigured: boolean;
  whatsappConfigured: boolean;
}

export function AutomationClient() {
  const [status, setStatus] = useState<AutomationStatus | null>(null);
  const [todaysBirthdays, setTodaysBirthdays] = useState<CustomerRecord[]>([]);
  const [logs, setLogs] = useState<MessageLogRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [runResult, setRunResult] = useState<{
    runner: string;
    result: BirthdayAutomationResult;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Test message form
  const [testName, setTestName] = useState("Valued Guest");
  const [testMobile, setTestMobile] = useState("");
  const [sendingTest, setSendingTest] = useState(false);
  const [testNotice, setTestNotice] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/automation");
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load automation data.");
        return;
      }
      setStatus(data.status);
      setTodaysBirthdays(data.todaysBirthdays || []);
      setLogs(data.messageLogs || []);
    } catch {
      setError("Network error while loading automation data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleRunAutomation() {
    setRunning(true);
    setError(null);
    setRunResult(null);
    try {
      const res = await fetch("/api/admin/automation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to run birthday automation.");
        return;
      }
      setRunResult({ runner: data.runner, result: data.result });
      await loadData();
    } catch {
      setError("Network error while running birthday automation.");
    } finally {
      setRunning(false);
    }
  }

  async function handleSendTestMessage(e: React.FormEvent) {
    e.preventDefault();
    setSendingTest(true);
    setTestNotice(null);
    try {
      const res = await fetch("/api/admin/automation/test-message", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: testName,
          mobileNumber: testMobile,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setTestNotice({
          type: "err",
          text: data.error || data.errorMessage || "Failed to send test message.",
        });
      } else {
        setTestNotice({
          type: "ok",
          text: data.testMode
            ? "Test mode active: message was logged in Message Logs without calling WhatsApp API."
            : `Message status: ${data.deliveryStatus}`,
        });
        await loadData();
      }
    } catch {
      setTestNotice({ type: "err", text: "Network error while sending test message." });
    } finally {
      setSendingTest(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-coffee-900">
            Birthday Automation
          </h1>
          <p className="text-sm text-coffee-500">
            Runs daily at 9:00 AM IST via Google Apps Script to generate birthday coupons and send WhatsApp wishes.
          </p>
        </div>

        <button
          onClick={handleRunAutomation}
          disabled={running || loading}
          className="btn-primary py-2.5 px-5 text-sm shrink-0"
        >
          {running ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Running...
            </>
          ) : (
            <>
              <Play size={16} />
              Run Birthday Automation
            </>
          )}
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Status chips */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-xs font-medium text-coffee-500">Daily Schedule</p>
          <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-coffee-900">
            <Clock size={15} className="text-coffee-600" />
            {status?.scheduleTime || "9:00 AM IST daily"}
          </p>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-coffee-500">Delivery Mode</p>
          <div className="mt-1">
            <StatusBadge status={status?.testMode ? "Test Logged" : "Accepted"} />
            <span className="ml-2 text-xs text-coffee-500">
              {status?.testMode ? "Test mode (logs only)" : "Live WhatsApp API"}
            </span>
          </div>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-coffee-500">Apps Script Trigger</p>
          <div className="mt-1">
            <StatusBadge status={status?.appsScriptConfigured ? "Active" : "Pending"} />
            <span className="ml-2 text-xs text-coffee-500">
              {status?.appsScriptConfigured ? "Connected" : "Fallback server runner"}
            </span>
          </div>
        </div>
        <div className="card p-4">
          <p className="text-xs font-medium text-coffee-500">WhatsApp Cloud API</p>
          <div className="mt-1">
            <StatusBadge status={status?.whatsappConfigured ? "Active" : "Pending"} />
            <span className="ml-2 text-xs text-coffee-500">
              {status?.whatsappConfigured ? "Credentials set" : "Not configured"}
            </span>
          </div>
        </div>
      </div>

      {runResult && (
        <div className="card border-emerald-200 bg-emerald-50/70 p-5 space-y-2">
          <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
            <CheckCircle2 size={18} />
            Automation finished via {runResult.runner} ({runResult.result.date})
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1 text-emerald-900">
            <div>Birthdays found: <strong>{runResult.result.processedBirthdays}</strong></div>
            <div>Coupons generated: <strong>{runResult.result.couponsGenerated}</strong></div>
            <div>Sent / Test logged: <strong>{runResult.result.messagesSent + runResult.result.messagesLoggedTest}</strong></div>
            <div>Skipped: <strong>{runResult.result.skippedAlreadySent + runResult.result.skippedNoConsent}</strong></div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Today's birthdays */}
        <section className="card overflow-hidden">
          <div className="flex items-center gap-2 border-b border-cream-200 px-5 py-4">
            <Cake size={18} className="text-coffee-600" />
            <h2 className="font-semibold text-coffee-900">
              Today&apos;s Birthdays ({todaysBirthdays.length})
            </h2>
          </div>
          <div className="divide-y divide-cream-100">
            {todaysBirthdays.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-coffee-400">
                No customer birthdays match today ({status?.today || "today"}).
              </p>
            ) : (
              todaysBirthdays.map((c) => (
                <div key={c.customerId} className="flex items-center justify-between px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-semibold text-coffee-900">{c.fullName}</p>
                    <p className="text-xs text-coffee-400">{c.mobileNumber}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={c.marketingConsent === "Yes" ? "Yes" : "No"} />
                    {c.lastBirthdayMessageYear === (status?.today?.slice(0, 4) || "") && (
                      <StatusBadge status="Sent" />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Send Test Message */}
        <section className="card p-5 space-y-4">
          <h2 className="font-semibold text-coffee-900">Send Test Birthday Message</h2>
          <p className="text-xs text-coffee-500">
            Respects your Test Mode setting in Settings. When Test Mode is on, it logs the formatted message to Google Sheets without sending a WhatsApp message.
          </p>

          {testNotice && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs ${
                testNotice.type === "ok"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {testNotice.text}
            </div>
          )}

          <form onSubmit={handleSendTestMessage} className="space-y-3">
            <input
              type="text"
              required
              placeholder="Recipient Name"
              value={testName}
              onChange={(e) => setTestName(e.target.value)}
              className="input-field py-2.5"
            />
            <input
              type="tel"
              required
              placeholder="+91 98765 43210"
              value={testMobile}
              onChange={(e) => setTestMobile(e.target.value)}
              className="input-field py-2.5"
            />
            <button type="submit" disabled={sendingTest} className="btn-secondary w-full py-2.5">
              {sendingTest ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send size={16} />
                  Send Test Message
                </>
              )}
            </button>
          </form>
        </section>
      </div>

      {/* Message History */}
      <section className="card overflow-hidden">
        <div className="border-b border-cream-200 px-5 py-4">
          <h2 className="font-semibold text-coffee-900">Message History</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-cream-50 text-xs uppercase tracking-wider text-coffee-500">
              <tr>
                <th className="px-5 py-3 font-semibold">Date</th>
                <th className="px-5 py-3 font-semibold">Customer</th>
                <th className="px-5 py-3 font-semibold">Coupon</th>
                <th className="px-5 py-3 font-semibold">Type</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Notes / Error</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-sm text-coffee-400">
                    Loading logs...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-sm text-coffee-400">
                    No messages logged yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={`${log.messageId}-${log.rowIndex}`} className="hover:bg-cream-50/50">
                    <td className="px-5 py-3 text-xs text-coffee-500 whitespace-nowrap">
                      {log.messageDate.replace("T", " ").slice(0, 16)}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-coffee-900">{log.customerName}</p>
                      <p className="text-xs text-coffee-400">{log.mobileNumber}</p>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-coffee-800 whitespace-nowrap">
                      {log.couponCode || "—"}
                    </td>
                    <td className="px-5 py-3 text-xs text-coffee-600 whitespace-nowrap">
                      {log.messageType}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={log.deliveryStatus} />
                    </td>
                    <td className="px-5 py-3 text-xs text-coffee-500 max-w-xs truncate">
                      {log.errorMessage || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
