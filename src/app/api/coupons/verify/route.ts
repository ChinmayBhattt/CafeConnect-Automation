import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { checkRateLimit, getClientIp, getSafeErrorMessage } from "@/lib/security";
import { findCouponByCode } from "@/lib/sheets";
import { couponCodeSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized. Please log in first." }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`verify:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many verification requests." }, { status: 429 });
  }

  try {
    const body = await request.json();
    const parsed = couponCodeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid coupon code." },
        { status: 400 }
      );
    }

    const coupon = await findCouponByCode(parsed.data.couponCode);
    if (!coupon) {
      return NextResponse.json(
        { error: "Coupon code not found. Please check and try again." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      valid: coupon.couponStatus === "Active",
      coupon: {
        couponId: coupon.couponId,
        customerName: coupon.customerName,
        mobileNumber: coupon.mobileNumber,
        couponCode: coupon.couponCode,
        couponType: coupon.couponType,
        discountPercentage: coupon.discountPercentage,
        createdDate: coupon.createdDate,
        expiryDate: coupon.expiryDate,
        couponStatus: coupon.couponStatus,
        redeemedDate: coupon.redeemedDate,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Unable to verify coupon.") },
      { status: 500 }
    );
  }
}
