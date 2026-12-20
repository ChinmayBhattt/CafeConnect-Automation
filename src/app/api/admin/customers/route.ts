import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getSafeErrorMessage } from "@/lib/security";
import { getCustomers } from "@/lib/sheets";

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") || "").trim().toLowerCase();

    let customers = await getCustomers();
    if (q) {
      customers = customers.filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.mobileNumber.toLowerCase().includes(q) ||
          c.customerId.toLowerCase().includes(q)
      );
    }

    return NextResponse.json({
      ok: true,
      customers: customers.slice().reverse(),
      spreadsheetUrl: process.env.GOOGLE_SHEET_ID
        ? `https://docs.google.com/spreadsheets/d/${process.env.GOOGLE_SHEET_ID}/edit`
        : "",
    });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to load customers.") },
      { status: 500 }
    );
  }
}
