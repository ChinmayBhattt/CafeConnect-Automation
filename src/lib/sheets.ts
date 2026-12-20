import { google, type sheets_v4 } from "googleapis";
import {
  COUPON_HEADERS,
  CUSTOMER_HEADERS,
  DEFAULT_SETTINGS,
  MESSAGE_LOG_HEADERS,
  SETTINGS_HEADERS,
  SHEET_NAMES,
} from "./constants";
import {
  daysUntilBirthday,
  generateCouponCode,
  generateId,
  getCurrentYearInCafeTimezone,
  getTodayInCafeTimezone,
  isBirthdayToday,
  normalizeMobile,
  sanitizeCell,
  withLock,
} from "./security";
import type {
  BirthdayAutomationResult,
  CafeSettings,
  CouponRecord,
  CouponStatus,
  CouponType,
  CustomerRecord,
  DashboardStats,
  MarketingConsent,
  MessageLogRecord,
} from "./types";
import { sendWhatsAppBirthdayMessage } from "./whatsapp";

const SHEETS_SCOPE = ["https://www.googleapis.com/auth/spreadsheets"];

function getPrivateKey(): string {
  const raw = process.env.GOOGLE_PRIVATE_KEY || "";
  return raw.replace(/\\n/g, "\n").replace(/^"|"$/g, "");
}

export function isSheetsConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_SHEET_ID &&
      process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      process.env.GOOGLE_PRIVATE_KEY
  );
}

function getSpreadsheetId(): string {
  const id = process.env.GOOGLE_SHEET_ID?.trim();
  if (!id) {
    throw new Error(
      "GOOGLE_SHEET_ID is not configured. Please add it to your .env file and run npm run setup:sheets."
    );
  }
  return id;
}

let cachedClient: sheets_v4.Sheets | null = null;

function getSheetsClient(): sheets_v4.Sheets {
  if (cachedClient) return cachedClient;

  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
  const privateKey = getPrivateKey();

  if (!clientEmail || !privateKey) {
    throw new Error(
      "GOOGLE_SERVICE_ACCOUNT_EMAIL or GOOGLE_PRIVATE_KEY is missing. Please configure your Google service account credentials."
    );
  }

  const auth = new google.auth.JWT({
    email: clientEmail,
    key: privateKey,
    scopes: SHEETS_SCOPE,
  });

  cachedClient = google.sheets({ version: "v4", auth });
  return cachedClient;
}

export async function ensureSheetStructure(): Promise<void> {
  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  const meta = await sheets.spreadsheets.get({
    spreadsheetId,
    fields: "sheets.properties.title",
  });

  const existing = new Set(
    (meta.data.sheets || [])
      .map((s) => s.properties?.title)
      .filter((t): t is string => Boolean(t))
  );

  const requiredTabs: Array<{ name: string; headers: readonly string[] }> = [
    { name: SHEET_NAMES.CUSTOMERS, headers: CUSTOMER_HEADERS },
    { name: SHEET_NAMES.COUPONS, headers: COUPON_HEADERS },
    { name: SHEET_NAMES.MESSAGE_LOGS, headers: MESSAGE_LOG_HEADERS },
    { name: SHEET_NAMES.SETTINGS, headers: SETTINGS_HEADERS },
  ];

  const addSheetRequests = requiredTabs
    .filter((tab) => !existing.has(tab.name))
    .map((tab) => ({
      addSheet: { properties: { title: tab.name } },
    }));

  if (addSheetRequests.length > 0) {
    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: { requests: addSheetRequests },
    });
  }

  for (const tab of requiredTabs) {
    const headerRes = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `'${tab.name}'!A1:Z1`,
    });
    const firstRow = headerRes.data.values?.[0] || [];
    if (firstRow.length === 0) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `'${tab.name}'!A1`,
        valueInputOption: "RAW",
        requestBody: { values: [[...tab.headers]] },
      });
    }
  }
}

function effectiveCouponStatus(coupon: CouponRecord, today = getTodayInCafeTimezone()): CouponStatus {
  if (coupon.couponStatus === "Redeemed") return "Redeemed";
  if (coupon.expiryDate && coupon.expiryDate < today) return "Expired";
  return coupon.couponStatus || "Active";
}

function parseCustomerRow(row: string[], idx: number): CustomerRecord {
  const consentRaw = (row[4] || "").toString().trim().toLowerCase();
  return {
    rowIndex: idx + 2,
    customerId: String(row[0] || ""),
    fullName: String(row[1] || ""),
    mobileNumber: String(row[2] || ""),
    dateOfBirth: String(row[3] || ""),
    marketingConsent: consentRaw === "yes" || consentRaw === "true" ? "Yes" : "No",
    registrationDate: String(row[5] || ""),
    lastBirthdayMessageYear: String(row[6] || ""),
    totalCouponsRedeemed: Number.parseInt(String(row[7] || "0"), 10) || 0,
  };
}

function parseCouponRow(row: string[], idx: number): CouponRecord {
  const record: CouponRecord = {
    rowIndex: idx + 2,
    couponId: String(row[0] || ""),
    customerId: String(row[1] || ""),
    customerName: String(row[2] || ""),
    mobileNumber: String(row[3] || ""),
    couponCode: String(row[4] || "").toUpperCase(),
    couponType: (row[5] === "Birthday Coupon" ? "Birthday Coupon" : "Welcome Coupon") as CouponType,
    discountPercentage: Number.parseInt(String(row[6] || "20"), 10) || 20,
    createdDate: String(row[7] || ""),
    expiryDate: String(row[8] || ""),
    couponStatus: (["Active", "Redeemed", "Expired"].includes(String(row[9] || ""))
      ? String(row[9])
      : "Active") as CouponStatus,
    redeemedDate: String(row[10] || ""),
  };
  record.couponStatus = effectiveCouponStatus(record);
  return record;
}

function parseMessageLogRow(row: string[], idx: number): MessageLogRecord {
  return {
    rowIndex: idx + 2,
    messageId: String(row[0] || ""),
    customerId: String(row[1] || ""),
    customerName: String(row[2] || ""),
    mobileNumber: String(row[3] || ""),
    couponCode: String(row[4] || ""),
    messageType: String(row[5] || ""),
    messageDate: String(row[6] || ""),
    deliveryStatus: String(row[7] || ""),
    errorMessage: String(row[8] || ""),
  };
}

export async function getCustomers(): Promise<CustomerRecord[]> {
  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${SHEET_NAMES.CUSTOMERS}'!A2:H`,
  });

  const rows = (res.data.values || []) as string[][];
  return rows
    .map((row, idx) => parseCustomerRow(row, idx))
    .filter((c) => Boolean(c.customerId || c.mobileNumber));
}

export async function findCustomerByMobile(mobile: string): Promise<CustomerRecord | null> {
  const customers = await getCustomers();
  const targetDigits = mobile.replace(/\D/g, "");
  return (
    customers.find(
      (c) =>
        c.mobileNumber === mobile || c.mobileNumber.replace(/\D/g, "") === targetDigits
    ) || null
  );
}

export async function registerCustomerAndIssueCoupon(input: {
  fullName: string;
  mobileNumber: string;
  dateOfBirth: string;
  marketingConsent: boolean;
}): Promise<{
  customer: CustomerRecord;
  coupon: CouponRecord;
  cafeName: string;
}> {
  const settings = await getCafeSettings();
  const normalizedMobile = normalizeMobile(input.mobileNumber, settings.defaultCountryCode);

  return withLock(`register:${normalizedMobile}`, async () => {
    const existing = await findCustomerByMobile(normalizedMobile);
    if (existing) {
      throw new Error(
        "This mobile number is already registered with us. Each customer can claim the welcome discount once."
      );
    }

    const sheets = getSheetsClient();
    const spreadsheetId = getSpreadsheetId();
    const today = getTodayInCafeTimezone();

    const customerId = generateId("CUST");
    const couponId = generateId("CPN");
    const couponCode = generateCouponCode("Welcome Coupon");
    const consentValue: MarketingConsent = input.marketingConsent ? "Yes" : "No";

    const customerRow = [
      sanitizeCell(customerId),
      sanitizeCell(input.fullName),
      sanitizeCell(normalizedMobile, true),
      sanitizeCell(input.dateOfBirth),
      sanitizeCell(consentValue),
      sanitizeCell(today),
      "",
      "0",
    ];

    const couponRow = [
      sanitizeCell(couponId),
      sanitizeCell(customerId),
      sanitizeCell(input.fullName),
      sanitizeCell(normalizedMobile, true),
      sanitizeCell(couponCode),
      "Welcome Coupon",
      String(settings.discountPercentage),
      sanitizeCell(today),
      sanitizeCell(today),
      "Active",
      "",
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `'${SHEET_NAMES.CUSTOMERS}'!A:H`,
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: [customerRow] },
    });

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `'${SHEET_NAMES.COUPONS}'!A:K`,
      valueInputOption: "RAW",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: [couponRow] },
    });

    const customer: CustomerRecord = {
      rowIndex: -1,
      customerId,
      fullName: input.fullName.trim(),
      mobileNumber: normalizedMobile,
      dateOfBirth: input.dateOfBirth,
      marketingConsent: consentValue,
      registrationDate: today,
      lastBirthdayMessageYear: "",
      totalCouponsRedeemed: 0,
    };

    const coupon: CouponRecord = {
      rowIndex: -1,
      couponId,
      customerId,
      customerName: input.fullName.trim(),
      mobileNumber: normalizedMobile,
      couponCode,
      couponType: "Welcome Coupon",
      discountPercentage: settings.discountPercentage,
      createdDate: today,
      expiryDate: today,
      couponStatus: "Active",
      redeemedDate: "",
    };

    return { customer, coupon, cafeName: settings.cafeName };
  });
}

export async function updateCustomerConsent(
  customerId: string,
  consent: MarketingConsent
): Promise<CustomerRecord> {
  return withLock(`customer:${customerId}`, async () => {
    const customers = await getCustomers();
    const target = customers.find((c) => c.customerId === customerId);
    if (!target) {
      throw new Error("Customer not found.");
    }

    const sheets = getSheetsClient();
    const spreadsheetId = getSpreadsheetId();

    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${SHEET_NAMES.CUSTOMERS}'!E${target.rowIndex}`,
      valueInputOption: "RAW",
      requestBody: { values: [[consent]] },
    });

    return { ...target, marketingConsent: consent };
  });
}

export async function optOutByMobile(mobileInput: string): Promise<CustomerRecord> {
  const settings = await getCafeSettings();
  const normalized = normalizeMobile(mobileInput, settings.defaultCountryCode);
  const target = await findCustomerByMobile(normalized);
  if (!target) {
    throw new Error("No customer found with this mobile number.");
  }
  return updateCustomerConsent(target.customerId, "No");
}

export async function updateCustomerLastBirthdayYear(
  customerId: string,
  year: string
): Promise<void> {
  const customers = await getCustomers();
  const target = customers.find((c) => c.customerId === customerId);
  if (!target) return;

  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${SHEET_NAMES.CUSTOMERS}'!G${target.rowIndex}`,
    valueInputOption: "RAW",
    requestBody: { values: [[sanitizeCell(year)]] },
  });
}

export async function deleteCustomerById(customerId: string): Promise<void> {
  return withLock(`delete-customer:${customerId}`, async () => {
    const customers = await getCustomers();
    const target = customers.find((c) => c.customerId === customerId);
    if (!target) {
      throw new Error("Customer not found.");
    }

    const sheets = getSheetsClient();
    const spreadsheetId = getSpreadsheetId();

    const meta = await sheets.spreadsheets.get({
      spreadsheetId,
      fields: "sheets.properties(sheetId,title)",
    });

    const sheetMeta = meta.data.sheets?.find(
      (s) => s.properties?.title === SHEET_NAMES.CUSTOMERS
    );
    const sheetId = sheetMeta?.properties?.sheetId;
    if (sheetId === undefined || sheetId === null) {
      throw new Error("Customers sheet tab not found.");
    }

    await sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: "ROWS",
                startIndex: target.rowIndex - 1,
                endIndex: target.rowIndex,
              },
            },
          },
        ],
      },
    });
  });
}

export async function getCoupons(): Promise<CouponRecord[]> {
  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${SHEET_NAMES.COUPONS}'!A2:K`,
  });

  const rows = (res.data.values || []) as string[][];
  return rows
    .map((row, idx) => parseCouponRow(row, idx))
    .filter((c) => Boolean(c.couponCode || c.couponId));
}

export async function findCouponByCode(code: string): Promise<CouponRecord | null> {
  const target = code.trim().toUpperCase();
  const coupons = await getCoupons();
  return coupons.find((c) => c.couponCode.toUpperCase() === target) || null;
}

export async function createBirthdayCoupon(
  customer: CustomerRecord,
  discountPercentage: number,
  today = getTodayInCafeTimezone()
): Promise<CouponRecord> {
  const existing = await getCoupons();
  const duplicate = existing.find(
    (c) =>
      c.customerId === customer.customerId &&
      c.couponType === "Birthday Coupon" &&
      c.createdDate.startsWith(today.slice(0, 4))
  );
  if (duplicate) {
    return duplicate;
  }

  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  const couponId = generateId("CPN");
  const couponCode = generateCouponCode("Birthday Coupon");

  const row = [
    sanitizeCell(couponId),
    sanitizeCell(customer.customerId),
    sanitizeCell(customer.fullName),
    sanitizeCell(customer.mobileNumber, true),
    sanitizeCell(couponCode),
    "Birthday Coupon",
    String(discountPercentage),
    sanitizeCell(today),
    sanitizeCell(today),
    "Active",
    "",
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `'${SHEET_NAMES.COUPONS}'!A:K`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [row] },
  });

  return {
    rowIndex: -1,
    couponId,
    customerId: customer.customerId,
    customerName: customer.fullName,
    mobileNumber: customer.mobileNumber,
    couponCode,
    couponType: "Birthday Coupon",
    discountPercentage,
    createdDate: today,
    expiryDate: today,
    couponStatus: "Active",
    redeemedDate: "",
  };
}

export async function redeemCouponByCode(code: string): Promise<CouponRecord> {
  const normalizedCode = code.trim().toUpperCase();

  return withLock(`coupon:${normalizedCode}`, async () => {
    const coupons = await getCoupons();
    const coupon = coupons.find((c) => c.couponCode.toUpperCase() === normalizedCode);

    if (!coupon) {
      throw new Error("Coupon code not found.");
    }

    const today = getTodayInCafeTimezone();

    if (coupon.couponStatus === "Redeemed") {
      throw new Error(
        `This coupon was already redeemed${coupon.redeemedDate ? ` on ${coupon.redeemedDate.slice(0, 10)}` : ""}.`
      );
    }

    if (coupon.expiryDate < today || coupon.couponStatus === "Expired") {
      const sheets = getSheetsClient();
      await sheets.spreadsheets.values.update({
        spreadsheetId: getSpreadsheetId(),
        range: `'${SHEET_NAMES.COUPONS}'!J${coupon.rowIndex}`,
        valueInputOption: "RAW",
        requestBody: { values: [["Expired"]] },
      });
      throw new Error(`This coupon expired on ${coupon.expiryDate}.`);
    }

    const sheets = getSheetsClient();
    const spreadsheetId = getSpreadsheetId();
    const redeemedTimestamp = new Date().toISOString();

    await sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `'${SHEET_NAMES.COUPONS}'!J${coupon.rowIndex}:K${coupon.rowIndex}`,
      valueInputOption: "RAW",
      requestBody: { values: [["Redeemed", redeemedTimestamp]] },
    });

    const customers = await getCustomers();
    const customer = customers.find((c) => c.customerId === coupon.customerId);
    if (customer) {
      const nextCount = customer.totalCouponsRedeemed + 1;
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `'${SHEET_NAMES.CUSTOMERS}'!H${customer.rowIndex}`,
        valueInputOption: "RAW",
        requestBody: { values: [[String(nextCount)]] },
      });
    }

    return {
      ...coupon,
      couponStatus: "Redeemed",
      redeemedDate: redeemedTimestamp,
    };
  });
}

export async function getMessageLogs(): Promise<MessageLogRecord[]> {
  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId,
    range: `'${SHEET_NAMES.MESSAGE_LOGS}'!A2:I`,
  });

  const rows = (res.data.values || []) as string[][];
  return rows
    .map((row, idx) => parseMessageLogRow(row, idx))
    .filter((m) => Boolean(m.messageId || m.mobileNumber))
    .reverse();
}

export async function appendMessageLog(input: {
  messageId?: string;
  customerId: string;
  customerName: string;
  mobileNumber: string;
  couponCode: string;
  messageType: string;
  deliveryStatus: string;
  errorMessage?: string;
}): Promise<MessageLogRecord> {
  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();
  const messageId = input.messageId || generateId("MSG");
  const messageDate = new Date().toISOString();

  const row = [
    sanitizeCell(messageId),
    sanitizeCell(input.customerId),
    sanitizeCell(input.customerName),
    sanitizeCell(input.mobileNumber, true),
    sanitizeCell(input.couponCode),
    sanitizeCell(input.messageType),
    sanitizeCell(messageDate),
    sanitizeCell(input.deliveryStatus),
    sanitizeCell(input.errorMessage || ""),
  ];

  await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: `'${SHEET_NAMES.MESSAGE_LOGS}'!A:I`,
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [row] },
  });

  return {
    rowIndex: -1,
    messageId,
    customerId: input.customerId,
    customerName: input.customerName,
    mobileNumber: input.mobileNumber,
    couponCode: input.couponCode,
    messageType: input.messageType,
    messageDate,
    deliveryStatus: input.deliveryStatus,
    errorMessage: input.errorMessage || "",
  };
}

export async function updateMessageDeliveryStatus(
  messageId: string,
  status: string,
  errorMessage?: string
): Promise<boolean> {
  const logs = await getMessageLogs();
  const match = logs.find((l) => l.messageId === messageId);
  if (!match || match.rowIndex < 2) return false;

  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${SHEET_NAMES.MESSAGE_LOGS}'!H${match.rowIndex}:I${match.rowIndex}`,
    valueInputOption: "RAW",
    requestBody: {
      values: [[sanitizeCell(status), sanitizeCell(errorMessage || match.errorMessage || "")]],
    },
  });

  return true;
}

export async function getCafeSettings(): Promise<CafeSettings> {
  const fallback: CafeSettings = {
    ...DEFAULT_SETTINGS,
    googleSheetId: process.env.GOOGLE_SHEET_ID || "",
    defaultCountryCode: process.env.DEFAULT_COUNTRY_CODE || "+91",
  };

  if (!isSheetsConfigured()) return fallback;

  try {
    const sheets = getSheetsClient();
    const spreadsheetId = getSpreadsheetId();
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `'${SHEET_NAMES.SETTINGS}'!A2:B`,
    });

    const rows = (res.data.values || []) as string[][];
    const map = new Map<string, string>();
    for (const [k, v] of rows) {
      if (k) map.set(String(k).trim(), String(v ?? ""));
    }

    return {
      cafeName: map.get("cafeName") || fallback.cafeName,
      cafeLogo: map.get("cafeLogo") ?? fallback.cafeLogo,
      cafeAddress: map.get("cafeAddress") || fallback.cafeAddress,
      cafeContactNumber: map.get("cafeContactNumber") || fallback.cafeContactNumber,
      discountPercentage:
        Number.parseInt(map.get("discountPercentage") || "", 10) ||
        fallback.discountPercentage,
      birthdayMessageTemplate:
        map.get("birthdayMessageTemplate") || fallback.birthdayMessageTemplate,
      googleSheetId: map.get("googleSheetId") || fallback.googleSheetId,
      testMode:
        map.has("testMode") ? map.get("testMode") === "true" : fallback.testMode,
      defaultCountryCode:
        map.get("defaultCountryCode") || fallback.defaultCountryCode,
    };
  } catch {
    return fallback;
  }
}

export async function saveCafeSettings(settings: CafeSettings): Promise<CafeSettings> {
  const sheets = getSheetsClient();
  const spreadsheetId = getSpreadsheetId();

  const entries: Array<[string, string]> = [
    ["cafeName", sanitizeCell(settings.cafeName)],
    ["cafeLogo", sanitizeCell(settings.cafeLogo)],
    ["cafeAddress", sanitizeCell(settings.cafeAddress)],
    ["cafeContactNumber", sanitizeCell(settings.cafeContactNumber, true)],
    ["discountPercentage", String(settings.discountPercentage)],
    ["birthdayMessageTemplate", sanitizeCell(settings.birthdayMessageTemplate)],
    ["googleSheetId", sanitizeCell(settings.googleSheetId || spreadsheetId)],
    ["testMode", String(settings.testMode)],
    ["defaultCountryCode", sanitizeCell(settings.defaultCountryCode || "+91", true)],
  ];

  await ensureSheetStructure();

  await sheets.spreadsheets.values.clear({
    spreadsheetId,
    range: `'${SHEET_NAMES.SETTINGS}'!A2:B`,
  });

  await sheets.spreadsheets.values.update({
    spreadsheetId,
    range: `'${SHEET_NAMES.SETTINGS}'!A1`,
    valueInputOption: "RAW",
    requestBody: {
      values: [[...SETTINGS_HEADERS], ...entries],
    },
  });

  return settings;
}

export async function getDashboardData(): Promise<{
  stats: DashboardStats;
  todaysBirthdayCustomers: CustomerRecord[];
  upcomingBirthdayCustomers: Array<CustomerRecord & { daysUntil: number }>;
  recentCoupons: CouponRecord[];
  recentLogs: MessageLogRecord[];
}> {
  const [customers, coupons, logs] = await Promise.all([
    getCustomers(),
    getCoupons(),
    getMessageLogs(),
  ]);

  const today = getTodayInCafeTimezone();

  const todaysBirthdayCustomers = customers.filter((c) => isBirthdayToday(c.dateOfBirth, today));

  const upcomingBirthdayCustomers = customers
    .map((c) => ({ ...c, daysUntil: daysUntilBirthday(c.dateOfBirth, today) }))
    .filter((c) => c.daysUntil > 0 && c.daysUntil <= 30)
    .sort((a, b) => a.daysUntil - b.daysUntil);

  const birthdayMessagesSent = logs.filter(
    (l) =>
      l.messageType === "Birthday Offer" &&
      ["Accepted", "Sent", "Delivered", "Read", "Test Logged"].includes(l.deliveryStatus)
  ).length;

  const activeCoupons = coupons.filter((c) => c.couponStatus === "Active").length;
  const redeemedCoupons = coupons.filter((c) => c.couponStatus === "Redeemed").length;
  const expiredCoupons = coupons.filter((c) => c.couponStatus === "Expired").length;

  const birthdayRedeemerIds = new Set(
    coupons
      .filter((c) => c.couponType === "Birthday Coupon" && c.couponStatus === "Redeemed")
      .map((c) => c.customerId)
  );
  const returningCustomers = customers.filter(
    (c) => c.totalCouponsRedeemed >= 2 || birthdayRedeemerIds.has(c.customerId)
  ).length;

  return {
    stats: {
      totalCustomers: customers.length,
      todaysBirthdays: todaysBirthdayCustomers.length,
      upcomingBirthdays: upcomingBirthdayCustomers.length,
      birthdayMessagesSent,
      activeCoupons,
      redeemedCoupons,
      expiredCoupons,
      returningCustomers,
    },
    todaysBirthdayCustomers,
    upcomingBirthdayCustomers,
    recentCoupons: coupons.slice().reverse().slice(0, 6),
    recentLogs: logs.slice(0, 6),
  };
}

export async function runBirthdayAutomationServer(options?: {
  forceTestMode?: boolean;
}): Promise<BirthdayAutomationResult> {
  return withLock("birthday-automation-run", async () => {
    const today = getTodayInCafeTimezone();
    const currentYear = getCurrentYearInCafeTimezone();
    const settings = await getCafeSettings();
    const effectiveTestMode =
      options?.forceTestMode !== undefined ? options.forceTestMode : settings.testMode;

    const customers = await getCustomers();
    const result: BirthdayAutomationResult = {
      date: today,
      year: currentYear,
      testMode: effectiveTestMode,
      processedBirthdays: 0,
      couponsGenerated: 0,
      messagesSent: 0,
      messagesLoggedTest: 0,
      skippedAlreadySent: 0,
      skippedNoConsent: 0,
      failures: 0,
      details: [],
    };

    for (const customer of customers) {
      if (!isBirthdayToday(customer.dateOfBirth, today)) continue;
      result.processedBirthdays += 1;

      if (customer.marketingConsent !== "Yes") {
        result.skippedNoConsent += 1;
        result.details.push({
          customerId: customer.customerId,
          customerName: customer.fullName,
          mobileNumber: customer.mobileNumber,
          status: "Skipped",
          reason: "No marketing consent",
        });
        continue;
      }

      if (customer.lastBirthdayMessageYear === currentYear) {
        result.skippedAlreadySent += 1;
        result.details.push({
          customerId: customer.customerId,
          customerName: customer.fullName,
          mobileNumber: customer.mobileNumber,
          status: "Skipped",
          reason: `Already sent in ${currentYear}`,
        });
        continue;
      }

      const coupon = await createBirthdayCoupon(
        customer,
        settings.discountPercentage,
        today
      );
      result.couponsGenerated += 1;

      const sendResult = await sendWhatsAppBirthdayMessage({
        mobileNumber: customer.mobileNumber,
        customerName: customer.fullName,
        couponCode: coupon.couponCode,
        settings: { ...settings, testMode: effectiveTestMode },
      });

      await appendMessageLog({
        messageId: sendResult.providerMessageId || generateId("MSG"),
        customerId: customer.customerId,
        customerName: customer.fullName,
        mobileNumber: customer.mobileNumber,
        couponCode: coupon.couponCode,
        messageType: "Birthday Offer",
        deliveryStatus: sendResult.deliveryStatus,
        errorMessage: sendResult.errorMessage || "",
      });

      if (sendResult.success) {
        await updateCustomerLastBirthdayYear(customer.customerId, currentYear);
        if (sendResult.testMode) {
          result.messagesLoggedTest += 1;
        } else {
          result.messagesSent += 1;
        }
        result.details.push({
          customerId: customer.customerId,
          customerName: customer.fullName,
          mobileNumber: customer.mobileNumber,
          couponCode: coupon.couponCode,
          status: sendResult.deliveryStatus,
        });
      } else {
        result.failures += 1;
        result.details.push({
          customerId: customer.customerId,
          customerName: customer.fullName,
          mobileNumber: customer.mobileNumber,
          couponCode: coupon.couponCode,
          status: "Failed",
          reason: sendResult.errorMessage,
        });
      }
    }

    return result;
  });
}
