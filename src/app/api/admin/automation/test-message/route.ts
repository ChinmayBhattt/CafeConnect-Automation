import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  generateId,
  getSafeErrorMessage,
  normalizeMobile,
} from "@/lib/security";
import { appendMessageLog, getCafeSettings } from "@/lib/sheets";
import { testMessageSchema } from "@/lib/validation";
import { sendWhatsAppBirthdayMessage } from "@/lib/whatsapp";

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = testMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid test message request." },
        { status: 400 }
      );
    }

    const settings = await getCafeSettings();
    const normalizedMobile = normalizeMobile(
      parsed.data.mobileNumber,
      settings.defaultCountryCode
    );
    const couponCode = "CC-BDY-TEST99";

    const sendResult = await sendWhatsAppBirthdayMessage({
      mobileNumber: normalizedMobile,
      customerName: parsed.data.customerName,
      couponCode,
      settings,
      forceLive: parsed.data.forceSend,
    });

    await appendMessageLog({
      messageId: sendResult.providerMessageId || generateId("TEST"),
      customerId: "TEST",
      customerName: parsed.data.customerName,
      mobileNumber: normalizedMobile,
      couponCode,
      messageType: "Test Message",
      deliveryStatus: sendResult.deliveryStatus,
      errorMessage: sendResult.errorMessage || "",
    });

    return NextResponse.json({
      ok: sendResult.success,
      deliveryStatus: sendResult.deliveryStatus,
      testMode: sendResult.testMode,
      renderedMessage: sendResult.renderedMessage,
      errorMessage: sendResult.errorMessage,
    });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to send test message.") },
      { status: 400 }
    );
  }
}
