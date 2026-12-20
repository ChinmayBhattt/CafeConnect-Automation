import QRCode from "qrcode";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") || "png";
  const baseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    new URL(request.url).origin;
  const registrationUrl = `${baseUrl}/register`;

  if (format === "json") {
    const dataUrl = await QRCode.toDataURL(registrationUrl, {
      errorCorrectionLevel: "H",
      width: 512,
      margin: 2,
      color: {
        dark: "#3E2618",
        light: "#FFFFFF",
      },
    });
    return NextResponse.json({ ok: true, registrationUrl, dataUrl });
  }

  const pngBuffer = await QRCode.toBuffer(registrationUrl, {
    type: "png",
    errorCorrectionLevel: "H",
    width: 600,
    margin: 2,
    color: {
      dark: "#3E2618",
      light: "#FFFFFF",
    },
  });

  return new NextResponse(new Uint8Array(pngBuffer), {
    status: 200,
    headers: {
      "Content-Type": "image/png",
      "Content-Disposition": 'inline; filename="cafeconnect-qr-code.png"',
      "Cache-Control": "public, max-age=3600",
    },
  });
}
