import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { RegistrationForm } from "@/components/RegistrationForm";
import { getCafeSettings } from "@/lib/sheets";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const settings = await getCafeSettings();

  return (
    <div className="min-h-screen bg-cream-50 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-coffee-600 hover:text-coffee-900"
          >
            <ArrowLeft size={16} />
            Back
          </Link>
          <BrandLogo name={settings.cafeName} logoUrl={settings.cafeLogo} size="sm" />
        </div>

        <div className="text-center space-y-2">
          <span className="inline-flex items-center rounded-full bg-coffee-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-coffee-800">
            SCAN &amp; GET {settings.discountPercentage}% OFF
          </span>
          <h1 className="font-serif text-3xl font-bold text-coffee-900">
            Welcome to {settings.cafeName}
          </h1>
          <p className="text-sm text-coffee-500">
            Complete this quick form to unlock your instant welcome coupon and annual birthday reward.
          </p>
        </div>

        <RegistrationForm
          cafeName={settings.cafeName}
          discountPercentage={settings.discountPercentage}
          defaultCountryCode={settings.defaultCountryCode}
        />
      </div>
    </div>
  );
}
