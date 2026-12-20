#!/usr/bin/env node
/**
 * Automatically creates the required tabs, headers, and default settings
 * in the "CafeConnect Database" Google Spreadsheet.
 *
 * Usage:
 *   npm run setup:sheets
 */

import fs from "fs";
import path from "path";
import { google } from "googleapis";

// Lightweight .env loader (no extra dependency needed)
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.resolve(process.cwd(), ".env.local"));
loadEnvFile(path.resolve(process.cwd(), ".env"));

const spreadsheetId = (process.env.GOOGLE_SHEET_ID || "").trim();
const clientEmail = (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "").trim();
const privateKey = (process.env.GOOGLE_PRIVATE_KEY || "")
  .replace(/\\n/g, "\n")
  .replace(/^"|"$/g, "");

if (!spreadsheetId || !clientEmail || !privateKey) {
  console.error(
    "Missing environment variables. Ensure GOOGLE_SHEET_ID, GOOGLE_SERVICE_ACCOUNT_EMAIL, and GOOGLE_PRIVATE_KEY are set in .env or .env.local."
  );
  process.exit(1);
}

const TABS = [
  {
    name: "Customers",
    headers: [
      "Customer ID",
      "Full Name",
      "Mobile Number",
      "Date of Birth",
      "Marketing Consent",
      "Registration Date",
      "Last Birthday Message Year",
      "Total Coupons Redeemed",
    ],
  },
  {
    name: "Coupons",
    headers: [
      "Coupon ID",
      "Customer ID",
      "Customer Name",
      "Mobile Number",
      "Coupon Code",
      "Coupon Type",
      "Discount Percentage",
      "Created Date",
      "Expiry Date",
      "Coupon Status",
      "Redeemed Date",
    ],
  },
  {
    name: "Message Logs",
    headers: [
      "Message ID",
      "Customer ID",
      "Customer Name",
      "Mobile Number",
      "Coupon Code",
      "Message Type",
      "Message Date",
      "Delivery Status",
      "Error Message",
    ],
  },
  {
    name: "Settings",
    headers: ["Key", "Value"],
  },
];

const DEFAULT_BIRTHDAY_TEMPLATE = `Happy Birthday, {{customer_name}}! 🎉

Your special day deserves something delicious!

Celebrate your birthday with us at {{cafe_name}} and enjoy an exclusive 20% discount on your visit.

Your Coupon Code: {{coupon_code}}

Valid Today Only.

Location: {{cafe_address}}

We look forward to celebrating with you!

Team {{cafe_name}}`;

async function main() {
  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });

  const sheets = google.sheets({ version: "v4", auth });

  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "properties.title,sheets.properties(sheetId,title)",
  });

  console.log(`Connected to spreadsheet: "${meta.data.properties?.title}"`);

  const existingTitles = new Set(
    (meta.data.sheets || []).map((s) => s.properties?.title).filter(Boolean)
  );

  const requests = TABS.filter((tab) => !existingTitles.has(tab.name)).map((tab) => ({
    addSheet: {
      properties: {
        title: tab.name,
        gridProperties: { frozenRowCount: 1 },
      },
    },
  }));

  if (requests.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests },
    });
    console.log(`Created tabs: ${requests.map((r) => r.addSheet.properties.title).join(", ")}`);
  } else {
    console.log("All required tabs already exist.");
  }

  for (const tab of TABS) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${tab.name}'!A1`,
      valueInputOption: "RAW",
      requestBody: { values: [tab.headers] },
    });
    console.log(`Verified headers for "${tab.name}".`);
  }

  // Seed default Settings rows only if empty
  const settingsRes = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: "'Settings'!A2:B",
  });
  if (!settingsRes.data.values || settingsRes.data.values.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: "'Settings'!A2",
      valueInputOption: "RAW",
      requestBody: {
        values: [
          ["cafeName", "CafeConnect Roasters"],
          ["cafeLogo", ""],
          ["cafeAddress", "123 Roast Street, Bengaluru, Karnataka"],
          ["cafeContactNumber", "+91 98765 43210"],
          ["discountPercentage", "20"],
          ["birthdayMessageTemplate", DEFAULT_BIRTHDAY_TEMPLATE],
          ["googleSheetId", spreadsheetId],
          ["testMode", "true"],
          ["defaultCountryCode", process.env.DEFAULT_COUNTRY_CODE || "+91"],
        ],
      },
    });
    console.log('Seeded default values in "Settings" tab.');
  }

  console.log("\nCafeConnect Database setup complete!");
}

main().catch((err) => {
  console.error("Setup failed:", err.message || err);
  process.exit(1);
});
