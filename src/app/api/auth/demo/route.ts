import { NextResponse } from "next/server";
import { createSessionToken, setSessionCookie } from "@/lib/auth";
import { checkRateLimit, getClientIp, getSafeErrorMessage } from "@/lib/security";

export async function POST(request: Request) {
  if (process.env.ENABLE_DEMO_LOGIN === "false") {
    return NextResponse.json(
      { error: "Demo login is disabled." },
      { status: 403 }
    );
  }

  const ip = getClientIp(request);
  const rl = checkRateLimit(`demo-login:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const demoEmail = "demo@cafeconnect.local";
    const token = createSessionToken(demoEmail);
    const response = NextResponse.json({ ok: true, email: demoEmail, demo: true });
    response.cookies.set(setSessionCookie(token));
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Unable to start demo session.") },
      { status: 500 }
    );
  }
}
