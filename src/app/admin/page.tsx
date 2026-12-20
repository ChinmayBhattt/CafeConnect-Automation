import Link from "next/link";
import {
  AlertTriangle,
  Cake,
  CalendarClock,
  MessageSquare,
  Repeat,
  Ticket,
  TicketCheck,
  Users,
} from "lucide-react";
import { requireAdminPage } from "@/lib/auth";
import { getCafeSettings, getDashboardData, isSheetsConfigured } from "@/lib/sheets";
import { AdminShell } from "@/components/AdminShell";
import { StatusBadge } from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await requireAdminPage("/admin/login?next=/admin");
  const settings = await getCafeSettings();
  const configured = isSheetsConfigured();

  let dashboardData: Awaited<ReturnType<typeof getDashboardData>> | null = null;
  let loadError: string | null = null;

  if (configured) {
    try {
      dashboardData = await getDashboardData();
    } catch (err) {
      loadError = err instanceof Error ? err.message : "Failed to load Google Sheets data.";
    }
  }

  const stats = dashboardData?.stats;

  const statCards = [
    { label: "Total Customers", value: stats?.totalCustomers ?? 0, icon: Users },
    { label: "Today's Birthdays", value: stats?.todaysBirthdays ?? 0, icon: Cake },
    { label: "Upcoming Birthdays (30d)", value: stats?.upcomingBirthdays ?? 0, icon: CalendarClock },
    { label: "Birthday Messages Sent", value: stats?.birthdayMessagesSent ?? 0, icon: MessageSquare },
    { label: "Active Coupons", value: stats?.activeCoupons ?? 0, icon: Ticket },
    { label: "Redeemed Coupons", value: stats?.redeemedCoupons ?? 0, icon: TicketCheck },
    { label: "Recorded Returning Customers", value: stats?.returningCustomers ?? 0, icon: Repeat },
  ];

  return (
    <AdminShell
      cafeName={settings.cafeName}
      cafeLogo={settings.cafeLogo}
      adminEmail={session.email}
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-bold text-coffee-900">
              Dashboard
            </h1>
            <p className="text-sm text-coffee-500">
              Overview of customer retention, coupons, and birthday automation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/verify" className="btn-secondary py-2 px-3.5 text-xs sm:text-sm">
              Verify Coupon
            </Link>
            <Link href="/admin/automation" className="btn-primary py-2 px-4 text-xs sm:text-sm">
              Run Automation
            </Link>
          </div>
        </div>

        {!configured && (
          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Google Sheets is not connected yet.</p>
              <p className="mt-1 text-xs text-amber-800">
                Add <code className="rounded bg-amber-100 px-1 py-0.5">GOOGLE_SHEET_ID</code>,{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5">GOOGLE_SERVICE_ACCOUNT_EMAIL</code>, and{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5">GOOGLE_PRIVATE_KEY</code> to your{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5">.env</code> file, then run{" "}
                <code className="rounded bg-amber-100 px-1 py-0.5">npm run setup:sheets</code>.
              </p>
            </div>
          </div>
        )}

        {loadError && (
          <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertTriangle size={18} className="mt-0.5 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Stats grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="card p-5 flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-medium text-coffee-500">{card.label}</p>
                  <p className="mt-1.5 font-serif text-3xl font-bold text-coffee-900">
                    {card.value}
                  </p>
                </div>
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream-100 text-coffee-700">
                  <Icon size={20} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Today's birthdays */}
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-cream-200 px-5 py-4">
              <h2 className="font-semibold text-coffee-900">Today&apos;s Birthdays</h2>
              <Link href="/admin/automation" className="text-xs font-semibold text-coffee-600 hover:text-coffee-900">
                Manage →
              </Link>
            </div>
            <div className="divide-y divide-cream-100">
              {dashboardData?.todaysBirthdayCustomers.length ? (
                dashboardData.todaysBirthdayCustomers.map((c) => (
                  <div key={c.customerId} className="flex items-center justify-between px-5 py-3.5 text-sm">
                    <div>
                      <p className="font-semibold text-coffee-900">{c.fullName}</p>
                      <p className="text-xs text-coffee-400">{c.mobileNumber}</p>
                    </div>
                    <StatusBadge
                      status={
                        c.lastBirthdayMessageYear === new Date().getFullYear().toString()
                          ? "Sent"
                          : c.marketingConsent === "Yes"
                            ? "Pending"
                            : "No"
                      }
                    />
                  </div>
                ))
              ) : (
                <p className="px-5 py-8 text-center text-sm text-coffee-400">
                  No customer birthdays today.
                </p>
              )}
            </div>
          </section>

          {/* Upcoming birthdays */}
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-cream-200 px-5 py-4">
              <h2 className="font-semibold text-coffee-900">Upcoming Birthdays (Next 30 Days)</h2>
              <Link href="/admin/customers" className="text-xs font-semibold text-coffee-600 hover:text-coffee-900">
                All Customers →
              </Link>
            </div>
            <div className="divide-y divide-cream-100">
              {dashboardData?.upcomingBirthdayCustomers.length ? (
                dashboardData.upcomingBirthdayCustomers.slice(0, 5).map((c) => (
                  <div key={c.customerId} className="flex items-center justify-between px-5 py-3.5 text-sm">
                    <div>
                      <p className="font-semibold text-coffee-900">{c.fullName}</p>
                      <p className="text-xs text-coffee-400">{c.dateOfBirth}</p>
                    </div>
                    <span className="rounded-full bg-cream-100 px-2.5 py-0.5 text-xs font-semibold text-coffee-700">
                      in {c.daysUntil} {c.daysUntil === 1 ? "day" : "days"}
                    </span>
                  </div>
                ))
              ) : (
                <p className="px-5 py-8 text-center text-sm text-coffee-400">
                  No upcoming birthdays in the next 30 days.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Recent coupons */}
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-cream-200 px-5 py-4">
            <h2 className="font-semibold text-coffee-900">Recent Coupons</h2>
            <Link href="/admin/coupons" className="text-xs font-semibold text-coffee-600 hover:text-coffee-900">
              View All →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-cream-50 text-xs uppercase tracking-wider text-coffee-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Code</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Type</th>
                  <th className="px-5 py-3 font-semibold">Discount</th>
                  <th className="px-5 py-3 font-semibold">Expiry</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-100">
                {dashboardData?.recentCoupons.length ? (
                  dashboardData.recentCoupons.map((cpn) => (
                    <tr key={cpn.couponId} className="hover:bg-cream-50/50">
                      <td className="px-5 py-3 font-mono font-semibold text-coffee-900">
                        {cpn.couponCode}
                      </td>
                      <td className="px-5 py-3 text-coffee-700">{cpn.customerName}</td>
                      <td className="px-5 py-3 text-coffee-500">{cpn.couponType}</td>
                      <td className="px-5 py-3 text-coffee-700">{cpn.discountPercentage}%</td>
                      <td className="px-5 py-3 text-coffee-500">{cpn.expiryDate}</td>
                      <td className="px-5 py-3">
                        <StatusBadge status={cpn.couponStatus} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-sm text-coffee-400">
                      No coupons generated yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
