import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import {
  isAppsScriptConfigured,
  triggerAppsScriptBirthdayAutomation,
} from "@/lib/apps-script";
import {
  getSafeErrorMessage,
  getTodayInCafeTimezone,
  isBirthdayToday,
} from "@/lib/security";
import {
  getCafeSettings,
  getCustomers,
  getMessageLogs,
  isSheetsConfigured,
  runBirthdayAutomationServer,
} from "@/lib/sheets";
import { isWhatsAppConfigured } from "@/lib/whatsapp";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [settings, customers, logs] = await Promise.all([
      getCafeSettings(),
      getCustomers(),
      getMessageLogs(),
    ]);
    const today = getTodayInCafeTimezone();
    const todaysBirthdays = customers.filter((c) => isBirthdayToday(c.dateOfBirth, today));

    return NextResponse.json({
      ok: true,
      status: {
        today,
        scheduleTime: "9:00 AM IST daily",
        testMode: settings.testMode,
        sheetsConfigured: isSheetsConfigured(),
        appsScriptConfigured: isAppsScriptConfigured(),
        whatsappConfigured: isWhatsAppConfigured(),
      },
      todaysBirthdays,
      messageLogs: logs.slice(0, 100),
    });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to load automation status.") },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    let body: { testMode?: boolean; useAppsScript?: boolean } = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const useAppsScript = body.useAppsScript !== false && isAppsScriptConfigured();
    const result = useAppsScript
      ? await triggerAppsScriptBirthdayAutomation({ testMode: body.testMode })
      : await runBirthdayAutomationServer({ forceTestMode: body.testMode });

    return NextResponse.json({
      ok: true,
      runner: useAppsScript ? "Google Apps Script" : "Next.js Server",
      result,
    });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to run birthday automation.") },
      { status: 500 }
    );
  }
}
