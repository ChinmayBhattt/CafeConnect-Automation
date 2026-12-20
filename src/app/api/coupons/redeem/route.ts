import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { checkRateLimit, getClientIp, getSafeErrorMessage } from "@/lib/security";
import { redeemCouponByCode } from "@/lib/sheets";
import { couponCodeSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized. Please log in first." }, { status: 401 });
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`redeem:${ip}`, 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many redemption requests." }, { status: 429 });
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

    const coupon = await redeemCouponByCode(parsed.data.couponCode);

    return NextResponse.json({
      ok: true,
      message: "Coupon redeemed successfully.",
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
    const msg = getSafeErrorMessage(error, "Unable to redeem coupon.");
    const isConflict =
      msg.toLowerCase().includes("already redeemed") || msg.toLowerCase().includes("expired");
    const isNotFound = msg.toLowerCase().includes("not found");
    return NextResponse.json(
      { error: msg },
      { status: isNotFound ? 404 : isConflict ? 409 : 500 }
    );
  }
}
