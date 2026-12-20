import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, getSafeErrorMessage } from "@/lib/security";
import { registerCustomerAndIssueCoupon } from "@/lib/sheets";
import { registrationSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`register:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again in a minute." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = registrationSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Please check your details.";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const result = await registerCustomerAndIssueCoupon(parsed.data);

    return NextResponse.json(
      {
        ok: true,
        customer: {
          customerId: result.customer.customerId,
          fullName: result.customer.fullName,
          mobileNumber: result.customer.mobileNumber,
          registrationDate: result.customer.registrationDate,
        },
        coupon: {
          couponCode: result.coupon.couponCode,
          couponType: result.coupon.couponType,
          discountPercentage: result.coupon.discountPercentage,
          createdDate: result.coupon.createdDate,
          expiryDate: result.coupon.expiryDate,
          couponStatus: result.coupon.couponStatus,
        },
        cafeName: result.cafeName,
      },
      { status: 201 }
    );
  } catch (error) {
    const message = getSafeErrorMessage(error, "Unable to complete registration.");
    const isDuplicate = message.toLowerCase().includes("already registered");
    const isInvalidInput = message.toLowerCase().includes("valid mobile");
    return NextResponse.json(
      { error: message },
      { status: isDuplicate ? 409 : isInvalidInput ? 400 : 500 }
    );
  }
}
