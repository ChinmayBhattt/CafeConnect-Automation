import { NextResponse } from "next/server";
import { safeEqual } from "@/lib/security";
import { updateMessageDeliveryStatus } from "@/lib/sheets";

/**
 * Meta WhatsApp Cloud API Webhook Verification (GET).
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token") || "";
  const challenge = searchParams.get("hub.challenge") || "";
  const expectedToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN || "";

  if (mode === "subscribe" && expectedToken && safeEqual(token, expectedToken)) {
    return new NextResponse(challenge, { status: 200 });
  }

  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

interface WhatsAppWebhookPayload {
  entry?: Array<{
    changes?: Array<{
      value?: {
        statuses?: Array<{
          id?: string;
          status?: string;
          errors?: Array<{ message?: string; title?: string }>;
        }>;
      };
    }>;
  }>;
}

/**
 * Meta WhatsApp Cloud API Delivery Status Webhook (POST).
 * Updates Message Logs in Google Sheets with sent / delivered / read / failed status.
 */
export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as WhatsAppWebhookPayload;
    const entries = payload.entry || [];

    let updated = 0;

    for (const entry of entries) {
      for (const change of entry.changes || []) {
        const statuses = change.value?.statuses || [];
        for (const s of statuses) {
          if (!s.id || !s.status) continue;
          const normalizedStatus =
            s.status.charAt(0).toUpperCase() + s.status.slice(1).toLowerCase();
          const errMsg = s.errors?.map((e) => e.message || e.title).filter(Boolean).join("; ");
          const ok = await updateMessageDeliveryStatus(s.id, normalizedStatus, errMsg);
          if (ok) updated += 1;
        }
      }
    }

    return NextResponse.json({ ok: true, updated });
  } catch {
    return NextResponse.json({ ok: true, updated: 0 });
  }
}
