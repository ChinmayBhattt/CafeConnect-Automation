/**
 * CafeConnect — Birthday Automation (Google Apps Script)
 *
 * Stores all credentials securely in Script Properties:
 *   - SPREADSHEET_ID
 *   - APPS_SCRIPT_SECRET
 *   - WHATSAPP_ACCESS_TOKEN
 *   - WHATSAPP_PHONE_NUMBER_ID
 *   - WHATSAPP_TEMPLATE_NAME   (default: cafeconnect_birthday_offer)
 *   - TEST_MODE                ("true" or "false", default: "true")
 *   - CAFE_NAME                (fallback if Settings tab empty)
 *   - CAFE_ADDRESS             (fallback if Settings tab empty)
 *   - DISCOUNT_PERCENTAGE      (fallback: 20)
 *
 * Setup:
 *   1. Open your "CafeConnect Database" Google Sheet -> Extensions -> Apps Script.
 *   2. Paste this file into Code.gs and set timeZone to "Asia/Kolkata" in appsscript.json.
 *   3. Add Script Properties under Project Settings -> Script Properties.
 *   4. Run installDailyTrigger() once to schedule the daily 9:00 AM IST trigger.
 *   5. Deploy as Web App (Execute as: Me, Who has access: Anyone) for authenticated
 *      manual runs from the CafeConnect Next.js admin dashboard.
 */

const SHEET_NAMES = {
  CUSTOMERS: "Customers",
  COUPONS: "Coupons",
  MESSAGE_LOGS: "Message Logs",
  SETTINGS: "Settings",
};

const TIMEZONE = "Asia/Kolkata";

function getProp_(key, fallback) {
  const value = PropertiesService.getScriptProperties().getProperty(key);
  return value !== null && value !== "" ? value : fallback;
}

function getSpreadsheet_() {
  const sheetId = getProp_("SPREADSHEET_ID", "");
  if (sheetId) {
    return SpreadsheetApp.openById(sheetId);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

function readSettings_(ss) {
  const defaults = {
    cafeName: getProp_("CAFE_NAME", "CafeConnect Roasters"),
    cafeAddress: getProp_("CAFE_ADDRESS", "123 Roast Street, Bengaluru"),
    discountPercentage: Number(getProp_("DISCOUNT_PERCENTAGE", "20")) || 20,
    testMode: getProp_("TEST_MODE", "true") !== "false",
  };

  const sheet = ss.getSheetByName(SHEET_NAMES.SETTINGS);
  if (!sheet) return defaults;

  const data = sheet.getDataRange().getValues();
  for (let i = 1; i < data.length; i++) {
    const key = String(data[i][0] || "").trim();
    const val = String(data[i][1] ?? "").trim();
    if (key === "cafeName" && val) defaults.cafeName = val;
    if (key === "cafeAddress" && val) defaults.cafeAddress = val;
    if (key === "discountPercentage" && val) defaults.discountPercentage = Number(val) || 20;
    if (key === "testMode" && val !== "") defaults.testMode = val === "true";
  }

  return defaults;
}

function sanitizeCell_(value) {
  const str = String(value == null ? "" : value).trim();
  if (!str) return "";
  const first = str.charAt(0);
  if (first === "=" || first === "@" || first === "\t" || first === "\r" || first === "-") {
    return "'" + str;
  }
  return str;
}

function formatDateIST_(date) {
  return Utilities.formatDate(date, TIMEZONE, "yyyy-MM-dd");
}

function normalizeDob_(raw) {
  if (!raw) return "";
  if (Object.prototype.toString.call(raw) === "[object Date]" && !isNaN(raw.getTime())) {
    return formatDateIST_(raw);
  }
  const str = String(raw).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  return "";
}

function generateId_(prefix) {
  const rand = Math.floor(Math.random() * 0xffffff)
    .toString(16)
    .toUpperCase()
    .padStart(6, "0");
  return prefix + "-" + Date.now().toString(36).toUpperCase() + "-" + rand;
}

function generateBirthdayCouponCode_() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return "CC-BDY-" + code;
}

function isDuplicateYearSent_(customerId, year, sentSet, lastYearCol) {
  if (String(lastYearCol || "").trim() === year) return true;
  if (sentSet.has(year + ":" + customerId)) return true;
  return false;
}

/**
 * Installs a daily time-driven trigger around 9:00 AM IST.
 * Safe to run multiple times (replaces existing trigger for the same handler).
 */
function installDailyTrigger() {
  const handler = "runBirthdayAutomation";
  const triggers = ScriptApp.getProjectTriggers();
  for (let i = 0; i < triggers.length; i++) {
    if (triggers[i].getHandlerFunction() === handler) {
      ScriptApp.deleteTrigger(triggers[i]);
    }
  }

  ScriptApp.newTrigger(handler)
    .timeBased()
    .everyDays(1)
    .atHour(9)
    .nearMinute(0)
    .inTimezone(TIMEZONE)
    .create();

  Logger.log("Installed daily trigger for " + handler + " at ~9:00 AM " + TIMEZONE);
}

/**
 * Core daily birthday automation with ScriptLock and customer-year deduplication.
 */
function runBirthdayAutomation(overrideTestMode) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) {
    throw new Error("Birthday automation is already running. Try again shortly.");
  }

  try {
    const ss = getSpreadsheet_();
    const customersSheet = ss.getSheetByName(SHEET_NAMES.CUSTOMERS);
    const couponsSheet = ss.getSheetByName(SHEET_NAMES.COUPONS);
    const logsSheet = ss.getSheetByName(SHEET_NAMES.MESSAGE_LOGS);

    if (!customersSheet || !couponsSheet || !logsSheet) {
      throw new Error("Missing required tabs: Customers, Coupons, Message Logs.");
    }

    const settings = readSettings_(ss);
    const testMode =
      typeof overrideTestMode === "boolean" ? overrideTestMode : settings.testMode;

    const now = new Date();
    const today = formatDateIST_(now);
    const currentYear = today.slice(0, 4);
    const todayMonthDay = today.slice(5, 10);

    // Build customer-year deduplication set from existing Birthday Coupons
    const existingCoupons = couponsSheet.getDataRange().getValues();
    const existingBirthdayCouponByCustomerYear = new Map();
    for (let i = 1; i < existingCoupons.length; i++) {
      const cCustomerId = String(existingCoupons[i][1] || "").trim();
      const cCode = String(existingCoupons[i][4] || "").trim();
      const cType = String(existingCoupons[i][5] || "").trim();
      const cCreated = normalizeDob_(existingCoupons[i][7]);
      if (cType === "Birthday Coupon" && cCustomerId && cCreated.startsWith(currentYear)) {
        existingBirthdayCouponByCustomerYear.set(currentYear + ":" + cCustomerId, cCode);
      }
    }

    // Build customer-year deduplication set from accepted Message Logs
    const existingLogs = logsSheet.getDataRange().getValues();
    const sentCustomerYearSet = new Set();
    for (let i = 1; i < existingLogs.length; i++) {
      const lCustomerId = String(existingLogs[i][1] || "").trim();
      const lType = String(existingLogs[i][5] || "").trim();
      const lDate = String(existingLogs[i][6] || "").trim();
      const lStatus = String(existingLogs[i][7] || "").trim();
      if (
        lType === "Birthday Offer" &&
        lCustomerId &&
        lDate.startsWith(currentYear) &&
        ["Accepted", "Sent", "Delivered", "Read", "Test Logged"].indexOf(lStatus) !== -1
      ) {
        sentCustomerYearSet.add(currentYear + ":" + lCustomerId);
      }
    }

    const customersData = customersSheet.getDataRange().getValues();
    const result = {
      date: today,
      year: currentYear,
      testMode: testMode,
      processedBirthdays: 0,
      couponsGenerated: 0,
      messagesSent: 0,
      messagesLoggedTest: 0,
      skippedAlreadySent: 0,
      skippedNoConsent: 0,
      failures: 0,
      details: [],
    };

    for (let r = 1; r < customersData.length; r++) {
      const rowNumber = r + 1;
      const customerId = String(customersData[r][0] || "").trim();
      const fullName = String(customersData[r][1] || "").trim();
      const mobileNumber = String(customersData[r][2] || "").trim();
      const dob = normalizeDob_(customersData[r][3]);
      const consent = String(customersData[r][4] || "").trim().toLowerCase();
      const lastBdayYear = String(customersData[r][6] || "").trim();

      if (!customerId || !dob || dob.slice(5, 10) !== todayMonthDay) continue;
      result.processedBirthdays += 1;

      if (consent !== "yes" && consent !== "true") {
        result.skippedNoConsent += 1;
        result.details.push({
          customerId: customerId,
          customerName: fullName,
          mobileNumber: mobileNumber,
          status: "Skipped",
          reason: "No marketing consent",
        });
        continue;
      }

      if (isDuplicateYearSent_(customerId, currentYear, sentCustomerYearSet, lastBdayYear)) {
        result.skippedAlreadySent += 1;
        result.details.push({
          customerId: customerId,
          customerName: fullName,
          mobileNumber: mobileNumber,
          status: "Skipped",
          reason: "Already sent in " + currentYear,
        });
        continue;
      }

      // Reuse existing birthday coupon for this year if one was already generated (e.g. previous API failure)
      const dedupKey = currentYear + ":" + customerId;
      let couponCode = existingBirthdayCouponByCustomerYear.get(dedupKey);
      if (!couponCode) {
        couponCode = generateBirthdayCouponCode_();
        const couponId = generateId_("CPN");
        couponsSheet.appendRow([
          sanitizeCell_(couponId),
          sanitizeCell_(customerId),
          sanitizeCell_(fullName),
          "'" + mobileNumber.replace(/^'+/, ""),
          couponCode,
          "Birthday Coupon",
          settings.discountPercentage,
          today,
          today,
          "Active",
          "",
        ]);
        existingBirthdayCouponByCustomerYear.set(dedupKey, couponCode);
        result.couponsGenerated += 1;
      }

      const sendResult = sendWhatsAppTemplate_({
        to: mobileNumber,
        customerName: fullName,
        cafeName: settings.cafeName,
        couponCode: couponCode,
        cafeAddress: settings.cafeAddress,
        testMode: testMode,
      });

      const messageId = sendResult.providerMessageId || generateId_("MSG");
      logsSheet.appendRow([
        sanitizeCell_(messageId),
        sanitizeCell_(customerId),
        sanitizeCell_(fullName),
        "'" + mobileNumber.replace(/^'+/, ""),
        couponCode,
        "Birthday Offer",
        new Date().toISOString(),
        sendResult.deliveryStatus,
        sanitizeCell_(sendResult.errorMessage || ""),
      ]);

      if (sendResult.success) {
        // Update Last Birthday Message Year ONLY after successful API acceptance (or test mode log)
        customersSheet.getRange(rowNumber, 7).setValue(currentYear);
        sentCustomerYearSet.add(dedupKey);

        if (sendResult.testMode) {
          result.messagesLoggedTest += 1;
        } else {
          result.messagesSent += 1;
        }
        result.details.push({
          customerId: customerId,
          customerName: fullName,
          mobileNumber: mobileNumber,
          couponCode: couponCode,
          status: sendResult.deliveryStatus,
        });
      } else {
        result.failures += 1;
        result.details.push({
          customerId: customerId,
          customerName: fullName,
          mobileNumber: mobileNumber,
          couponCode: couponCode,
          status: "Failed",
          reason: sendResult.errorMessage,
        });
      }
    }

    return result;
  } finally {
    lock.releaseLock();
  }
}

function sendWhatsAppTemplate_(params) {
  if (params.testMode) {
    return {
      success: true,
      testMode: true,
      deliveryStatus: "Test Logged",
      providerMessageId: "",
      errorMessage: "",
    };
  }

  const accessToken = getProp_("WHATSAPP_ACCESS_TOKEN", "");
  const phoneNumberId = getProp_("WHATSAPP_PHONE_NUMBER_ID", "");
  const templateName = getProp_("WHATSAPP_TEMPLATE_NAME", "cafeconnect_birthday_offer");

  if (!accessToken || !phoneNumberId) {
    return {
      success: false,
      testMode: false,
      deliveryStatus: "Failed",
      errorMessage: "WHATSAPP_ACCESS_TOKEN or WHATSAPP_PHONE_NUMBER_ID missing in Script Properties.",
    };
  }

  const recipient = String(params.to || "").replace(/\D/g, "");
  const url =
    "https://graph.facebook.com/v21.0/" + encodeURIComponent(phoneNumberId) + "/messages";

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
            { type: "text", text: params.cafeName },
            { type: "text", text: params.couponCode },
            { type: "text", text: params.cafeAddress },
            { type: "text", text: params.cafeName },
          ],
        },
      ],
    },
  };

  try {
    const response = UrlFetchApp.fetch(url, {
      method: "post",
      contentType: "application/json",
      headers: { Authorization: "Bearer " + accessToken },
      payload: JSON.stringify(payload),
      muteHttpExceptions: true,
    });

    const code = response.getResponseCode();
    const json = JSON.parse(response.getContentText() || "{}");

    if (code >= 200 && code < 300) {
      const msgId = json.messages && json.messages[0] ? json.messages[0].id : "";
      return {
        success: true,
        testMode: false,
        deliveryStatus: "Accepted",
        providerMessageId: msgId,
        errorMessage: "",
      };
    }

    return {
      success: false,
      testMode: false,
      deliveryStatus: "Failed",
      errorMessage:
        (json.error && json.error.message) || "WhatsApp Cloud API HTTP " + code,
    };
  } catch (err) {
    return {
      success: false,
      testMode: false,
      deliveryStatus: "Failed",
      errorMessage: err && err.message ? err.message : String(err),
    };
  }
}

/**
 * Authenticated Web App endpoint for triggering birthday automation from Next.js.
 */
function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const expectedSecret = getProp_("APPS_SCRIPT_SECRET", "");

    if (!expectedSecret || body.secret !== expectedSecret) {
      return jsonResponse_({ ok: false, error: "Unauthorized" });
    }

    if (body.action === "runBirthdayAutomation") {
      const overrideTestMode =
        typeof body.testMode === "boolean" ? body.testMode : undefined;
      const result = runBirthdayAutomation(overrideTestMode);
      return jsonResponse_({ ok: true, result: result });
    }

    return jsonResponse_({ ok: false, error: "Unknown action" });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
