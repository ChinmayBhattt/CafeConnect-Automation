import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getSafeErrorMessage } from "@/lib/security";
import { getDashboardData, isSheetsConfigured } from "@/lib/sheets";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isSheetsConfigured()) {
    return NextResponse.json(
      { error: "Google Sheets credentials are not configured yet." },
      { status: 503 }
    );
  }

  try {
    const data = await getDashboardData();
    return NextResponse.json({ ok: true, ...data });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to load dashboard data.") },
      { status: 500 }
    );
  }
}
