import Link from "next/link";
import { ArrowRight, Cake, CheckCircle2, QrCode, ShieldCheck, Ticket } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { getCafeSettings } from "@/lib/sheets";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const settings = await getCafeSettings();

  return (
    <div className="min-h-screen bg-cream-50">
      {/* Header */}
      <header className="border-b border-cream-200 bg-white/80 backdrop-blur-sm sticky top-0 z-20">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/">
            <BrandLogo name={settings.cafeName} logoUrl={settings.cafeLogo} size="md" />
          </Link>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/verify" className="btn-secondary text-xs sm:text-sm py-2 px-3">
              Staff Verify
            </Link>
            <Link href="/admin" className="btn-primary text-xs sm:text-sm py-2 px-3.5">
              Admin
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <main>
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-coffee-200 bg-white px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wider text-coffee-700">
                <Ticket size={14} />
                Instant Welcome Reward
              </div>

              <h1 className="font-serif text-4xl font-bold tracking-tight text-coffee-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.1]">
                SCAN &amp; GET{" "}
                <span className="text-coffee-600">{settings.discountPercentage}% OFF</span>
                <span className="block text-coffee-900 mt-1">
                  on your visit today.
                </span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-coffee-600 sm:text-lg">
                Join the {settings.cafeName} club in under 60 seconds. Claim your instant{" "}
                {settings.discountPercentage}% welcome coupon right now, and receive a special
                birthday surprise on WhatsApp every year.
              </p>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center pt-1">
                <Link href="/register" className="btn-primary px-7 py-3.5 text-base shadow-soft">
                  Claim {settings.discountPercentage}% Discount
                  <ArrowRight size={18} />
                </Link>
                <Link href="/admin/qr-code" className="btn-secondary px-5 py-3.5 text-sm">
                  <QrCode size={16} />
                  Print Table QR Card
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-sm text-coffee-500">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  No account or password needed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  Takes under 1 minute
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 size={16} className="text-emerald-600" />
                  Valid today at checkout
                </span>
              </div>
            </div>

            {/* Table Tent Card Preview */}
            <div className="lg:col-span-5">
              <div className="mx-auto max-w-sm rounded-3xl border border-cream-200 bg-white p-7 text-center shadow-card">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-coffee-500">
                  {settings.cafeName}
                </p>
                <h2 className="mt-2 font-serif text-2xl font-bold text-coffee-900">
                  SCAN &amp; GET {settings.discountPercentage}% OFF
                </h2>
                <p className="mt-1 text-xs text-coffee-400">
                  Point your phone camera below to claim your coupon
                </p>

                <div className="mx-auto my-5 flex h-52 w-52 items-center justify-center rounded-2xl border-2 border-dashed border-coffee-200 bg-cream-50 p-3">
                  <img
                    src="/api/qr"
                    alt="Scan to claim 20% off"
                    className="h-full w-full rounded-lg object-contain"
                  />
                </div>

                <Link href="/register" className="btn-primary w-full py-3">
                  Register Without Scanning
                  <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-t border-cream-200 bg-white py-14 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="text-center max-w-xl mx-auto mb-10">
              <h2 className="font-serif text-2xl font-bold text-coffee-900 sm:text-3xl">
                Three simple steps to save
              </h2>
              <p className="mt-2 text-sm text-coffee-500">
                Built for speed on mobile — no app downloads, no logins.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-cream-200 bg-cream-50 p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-coffee-700 text-cream-50">
                  <QrCode size={20} />
                </div>
                <h3 className="font-semibold text-coffee-900">1. Scan at your table</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-coffee-500">
                  Enter your name, mobile number, and birthday in less than a minute.
                </p>
              </div>

              <div className="rounded-2xl border border-cream-200 bg-cream-50 p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-coffee-700 text-cream-50">
                  <Ticket size={20} />
                </div>
                <h3 className="font-semibold text-coffee-900">
                  2. Show your {settings.discountPercentage}% coupon
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-coffee-500">
                  Get a unique welcome code immediately on screen. Show it to our staff when ordering.
                </p>
              </div>

              <div className="rounded-2xl border border-cream-200 bg-cream-50 p-6">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-coffee-700 text-cream-50">
                  <Cake size={20} />
                </div>
                <h3 className="font-semibold text-coffee-900">3. Celebrate your birthday</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-coffee-500">
                  On your birthday morning, we send you an exclusive WhatsApp discount code automatically.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-cream-200 bg-cream-50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-coffee-500 sm:flex-row sm:px-6">
          <div className="flex items-center gap-2">
            <ShieldCheck size={15} className="text-coffee-600" />
            <span>
              {settings.cafeName} · {settings.cafeAddress}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/register#opt-out" className="hover:text-coffee-800 underline-offset-2 hover:underline">
              Unsubscribe from messages
            </Link>
            <span>Powered by CafeConnect</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
