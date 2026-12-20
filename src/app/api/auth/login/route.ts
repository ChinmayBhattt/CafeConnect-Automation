import { NextResponse } from "next/server";
import {
  createSessionToken,
  setSessionCookie,
  verifyAdminCredentials,
} from "@/lib/auth";
import { checkRateLimit, getClientIp, getSafeErrorMessage } from "@/lib/security";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`login:${ip}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a minute and try again." },
      { status: 429 }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email or password." },
        { status: 400 }
      );
    }

    const valid = verifyAdminCredentials(parsed.data.email, parsed.data.password);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = createSessionToken(parsed.data.email);
    const response = NextResponse.json({ ok: true, email: parsed.data.email.toLowerCase() });
    response.cookies.set(setSessionCookie(token));
    return response;
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Unable to sign in.") },
      { status: 500 }
    );
  }
}
