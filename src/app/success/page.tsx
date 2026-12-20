import Link from "next/link";
import { Ticket } from "lucide-react";
import { CouponSuccessCard } from "@/components/CouponSuccessCard";
import { getTodayInCafeTimezone } from "@/lib/security";

export const dynamic = "force-dynamic";

export default async function SuccessPage({
  searchParams,
}: {
  searchParams: Promise<{
    code?: string;
    name?: string;
    discount?: string;
    expiry?: string;
    cafe?: string;
  }>;
}) {
  const params = await searchParams;
  const couponCode = params.code || "";
  const customerName = params.name || "Valued Guest";
  const discountPercentage = params.discount || "20";
  const expiryDate = params.expiry || getTodayInCafeTimezone();
  const cafeName = params.cafe || "CafeConnect";

  return (
    <div className="min-h-screen bg-cream-50 px-4 py-10 sm:py-14">
      <div className="mx-auto max-w-md">
        {couponCode ? (
          <CouponSuccessCard
            couponCode={couponCode}
            customerName={customerName}
            discountPercentage={discountPercentage}
            expiryDate={expiryDate}
            cafeName={cafeName}
          />
        ) : (
          <div className="card p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-cream-100 text-coffee-700">
              <Ticket size={24} />
            </div>
            <h1 className="font-serif text-2xl font-bold text-coffee-900">
              No coupon found
            </h1>
            <p className="text-sm text-coffee-500">
              Register with your name, mobile number, and birthday to claim your instant 20% welcome coupon.
            </p>
            <Link href="/register" className="btn-primary w-full">
              Go to Registration
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
