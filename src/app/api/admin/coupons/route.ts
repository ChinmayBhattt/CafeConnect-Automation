import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getSafeErrorMessage } from "@/lib/security";
import { getCoupons } from "@/lib/sheets";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();
    const status = (searchParams.get("status") || "all").trim();

    let coupons = await getCoupons();

    if (status && status !== "all") {
      coupons = coupons.filter((c) => c.couponStatus.toLowerCase() === status.toLowerCase());
    }
    if (q) {
      coupons = coupons.filter(
        (c) =>
          c.couponCode.toLowerCase().includes(q) ||
          c.customerName.toLowerCase().includes(q) ||
          c.mobileNumber.toLowerCase().includes(q)
      );
    }

    return NextResponse.json({ ok: true, coupons: coupons.slice().reverse() });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to load coupons.") },
      { status: 500 }
    );
  }
}
