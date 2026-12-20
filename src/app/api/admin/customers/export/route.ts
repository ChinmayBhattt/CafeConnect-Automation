import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { CUSTOMER_HEADERS } from "@/lib/constants";
import { escapeCsvCell, getSafeErrorMessage } from "@/lib/security";
import { getCustomers } from "@/lib/sheets";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const customers = await getCustomers();
    const headerRow = CUSTOMER_HEADERS.map((h) => escapeCsvCell(h)).join(",");
    const dataRows = customers.map((c) =>
      [
        c.customerId,
        c.fullName,
        c.mobileNumber,
        c.dateOfBirth,
        c.marketingConsent,
        c.registrationDate,
        c.lastBirthdayMessageYear,
        c.totalCouponsRedeemed,
      ]
        .map((v) => escapeCsvCell(v))
        .join(",")
    );

    const csv = [headerRow, ...dataRows].join("\r\n");

    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="cafeconnect-customers-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to export customers CSV.") },
      { status: 500 }
    );
  }
}
