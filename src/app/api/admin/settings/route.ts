import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getSafeErrorMessage } from "@/lib/security";
import { getCafeSettings, saveCafeSettings } from "@/lib/sheets";
import { settingsSchema } from "@/lib/validation";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const settings = await getCafeSettings();
    return NextResponse.json({ ok: true, settings });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to load settings.") },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = settingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid settings values." },
        { status: 400 }
      );
    }

    const saved = await saveCafeSettings(parsed.data);
    return NextResponse.json({ ok: true, settings: saved });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to save settings.") },
      { status: 500 }
    );
  }
}
