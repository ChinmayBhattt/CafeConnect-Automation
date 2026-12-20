import { toWhatsAppRecipient } from "./security";
import type { CafeSettings } from "./types";

export interface WhatsAppSendResult {
  success: boolean;
  testMode: boolean;
  deliveryStatus: "Accepted" | "Test Logged" | "Failed";
  providerMessageId?: string;
  errorMessage?: string;
  renderedMessage: string;
}

export function renderBirthdayMessage(
  template: string,
  params: {
    customerName: string;
    cafeName: string;
    couponCode: string;
    cafeAddress: string;
    discountPercentage: number;
  }
): string {
  return template
    .replaceAll("{{customer_name}}", params.customerName)
    .replaceAll("{{cafe_name}}", params.cafeName)
    .replaceAll("{{coupon_code}}", params.couponCode)
    .replaceAll("{{cafe_address}}", params.cafeAddress)
    .replaceAll("{{discount_percentage}}", String(params.discountPercentage));
}

export async function sendWhatsAppBirthdayMessage(params: {
  mobileNumber: string;
  customerName: string;
  couponCode: string;
  settings: CafeSettings;
  forceLive?: boolean;
}): Promise<WhatsAppSendResult> {
  const renderedMessage = renderBirthdayMessage(params.settings.birthdayMessageTemplate, {
    customerName: params.customerName,
    cafeName: params.settings.cafeName,
    couponCode: params.couponCode,
    cafeAddress: params.settings.cafeAddress,
    discountPercentage: params.settings.discountPercentage,
  });

  const isTestMode = params.forceLive ? false : params.settings.testMode;

  if (isTestMode) {
    return {
      success: true,
      testMode: true,
      deliveryStatus: "Test Logged",
      renderedMessage,
    };
  }

  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME || "cafeconnect_birthday_offer";

  if (!accessToken || !phoneNumberId) {
    return {
      success: false,
      testMode: false,
      deliveryStatus: "Failed",
      errorMessage:
        "WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID is not configured in environment variables.",
      renderedMessage,
    };
  }

  const recipient = toWhatsAppRecipient(params.mobileNumber);
  const endpoint = `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`;

  const payload = {
    messaging_product: "whatsapp",
    to: recipient,
    type: "template",
    template: {
      name: templateName,
      language: { code: "en" },
      components: [
        {
          type: "body",
          parameters: [
            { type: "text", text: params.customerName },
            { type: "text", text: params.settings.cafeName },
            { type: "text", text: params.couponCode },
            { type: "text", text: params.settings.cafeAddress },
            { type: "text", text: params.settings.cafeName },
          ],
        },
      ],
    },
  };

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    const data = (await response.json()) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string; code?: number };
    };

    if (!response.ok) {
      return {
        success: false,
        testMode: false,
        deliveryStatus: "Failed",
        errorMessage:
          data.error?.message || `WhatsApp Cloud API error (HTTP ${response.status})`,
        renderedMessage,
      };
    }

    const providerMessageId = data.messages?.[0]?.id;

    return {
      success: true,
      testMode: false,
      deliveryStatus: "Accepted",
      providerMessageId,
      renderedMessage,
    };
  } catch (error) {
    return {
      success: false,
      testMode: false,
      deliveryStatus: "Failed",
      errorMessage:
        error instanceof Error ? error.message : "Network error calling WhatsApp Cloud API.",
      renderedMessage,
    };
  }
}

export function isWhatsAppConfigured(): boolean {
  return Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN &&
      process.env.WHATSAPP_PHONE_NUMBER_ID &&
      process.env.WHATSAPP_TEMPLATE_NAME
  );
}
