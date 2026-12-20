import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, getSafeErrorMessage } from "@/lib/security";
import { optOutByMobile } from "@/lib/sheets";
import { optOutSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`opt-out:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = optOutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid mobile number." },
        { status: 400 }
      );
    }

    await optOutByMobile(parsed.data.mobileNumber);

    return NextResponse.json({
      ok: true,
      message: "You have been unsubscribed from birthday and promotional messages.",
    });
  } catch (error) {
    const msg = getSafeErrorMessage(error, "Could not update messaging preferences.");
    return NextResponse.json({ error: msg }, { status: 404 });
  }
}
