import { NextResponse } from "next/server";
import { getCafeSettings } from "@/lib/sheets";

export async function GET() {
  const settings = await getCafeSettings();
  return NextResponse.json({
    cafeName: settings.cafeName,
    cafeLogo: settings.cafeLogo,
    cafeAddress: settings.cafeAddress,
    cafeContactNumber: settings.cafeContactNumber,
    discountPercentage: settings.discountPercentage,
  });
}
