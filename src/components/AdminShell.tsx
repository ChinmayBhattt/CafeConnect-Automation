"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Cake,
  LayoutDashboard,
  LogOut,
  Menu,
  QrCode,
  Settings,
  Ticket,
  TicketCheck,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/coupons", label: "Coupons", icon: Ticket },
  { href: "/verify", label: "Verify Coupon", icon: TicketCheck },
  { href: "/admin/qr-code", label: "QR Code", icon: QrCode },
  { href: "/admin/automation", label: "Automation", icon: Cake },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({
  children,
  cafeName = "CafeConnect",
  cafeLogo = "",
  adminEmail = "",
}: {
  children: React.ReactNode;
  cafeName?: string;
  cafeLogo?: string;
  adminEmail?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  function isActive(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname.startsWith(href);
  }

  const sidebarContent = (
    <div className="flex h-full flex-col">
      <div className="px-5 py-5 border-b border-cream-200">
        <Link href="/admin" onClick={() => setMobileOpen(false)}>
          <BrandLogo name={cafeName} logoUrl={cafeLogo} subtitle="Admin Panel" size="sm" />
        </Link>
      </div>

      <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-coffee-700 text-cream-50 shadow-sm"
                  : "text-coffee-700 hover:bg-cream-100 hover:text-coffee-900"
              }`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-cream-200 p-4 space-y-3">
        {adminEmail && (
          <p className="truncate px-1 text-xs font-medium text-coffee-400">{adminEmail}</p>
        )}
        <button onClick={handleLogout} className="btn-secondary w-full py-2 text-xs">
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream-50 flex">
      {/* Desktop sidebar */}
      <aside className="no-print hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-cream-200 bg-white">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div
            className="fixed inset-0 bg-coffee-900/40 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-xl">
            <button
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-coffee-500 hover:bg-cream-100"
            >
              <X size={20} />
            </button>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile topbar */}
        <header className="no-print sticky top-0 z-20 flex items-center justify-between border-b border-cream-200 bg-white px-4 py-3 lg:hidden">
          <BrandLogo name={cafeName} logoUrl={cafeLogo} size="sm" />
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="rounded-lg border border-cream-200 p-2 text-coffee-700 hover:bg-cream-100"
          >
            <Menu size={20} />
          </button>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
