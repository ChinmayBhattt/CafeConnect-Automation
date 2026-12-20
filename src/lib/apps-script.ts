import type { BirthdayAutomationResult } from "./types";

export function isAppsScriptConfigured(): boolean {
  return Boolean(process.env.GOOGLE_APPS_SCRIPT_URL && process.env.APPS_SCRIPT_SECRET);
}

export async function triggerAppsScriptBirthdayAutomation(options?: {
  testMode?: boolean;
}): Promise<BirthdayAutomationResult> {
  const url = process.env.GOOGLE_APPS_SCRIPT_URL;
  const secret = process.env.APPS_SCRIPT_SECRET;

  if (!url || !secret) {
    throw new Error("GOOGLE_APPS_SCRIPT_URL or APPS_SCRIPT_SECRET is not configured.");
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      action: "runBirthdayAutomation",
      secret,
      testMode: options?.testMode,
    }),
  });

  const text = await response.text();
  let parsed: { ok?: boolean; result?: BirthdayAutomationResult; error?: string };
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(`Unexpected response from Apps Script (HTTP ${response.status}).`);
  }

  if (!response.ok || !parsed.ok || !parsed.result) {
    throw new Error(parsed.error || "Apps Script birthday automation failed.");
  }

  return parsed.result;
}
