import type { CafeSettings } from "./types";

export const SPREADSHEET_TITLE = "CafeConnect Database";

export const SHEET_NAMES = {
  CUSTOMERS: "Customers",
  COUPONS: "Coupons",
  MESSAGE_LOGS: "Message Logs",
  SETTINGS: "Settings",
} as const;

export const CUSTOMER_HEADERS = [
  "Customer ID",
  "Full Name",
  "Mobile Number",
  "Date of Birth",
  "Marketing Consent",
  "Registration Date",
  "Last Birthday Message Year",
  "Total Coupons Redeemed",
] as const;

export const COUPON_HEADERS = [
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
] as const;

export const MESSAGE_LOG_HEADERS = [
  "Message ID",
  "Customer ID",
  "Customer Name",
  "Mobile Number",
  "Coupon Code",
  "Message Type",
  "Message Date",
  "Delivery Status",
  "Error Message",
] as const;

export const SETTINGS_HEADERS = ["Key", "Value"] as const;

export const DEFAULT_BIRTHDAY_TEMPLATE = `Happy Birthday, {{customer_name}}! 🎉

Your special day deserves something delicious!

Celebrate your birthday with us at {{cafe_name}} and enjoy an exclusive 20% discount on your visit.

Your Coupon Code: {{coupon_code}}

Valid Today Only.

Location: {{cafe_address}}

We look forward to celebrating with you!

Team {{cafe_name}}`;

export const DEFAULT_SETTINGS: CafeSettings = {
  cafeName: "CafeConnect Roasters",
  cafeLogo: "",
  cafeAddress: "123 Roast Street, Bengaluru, Karnataka",
  cafeContactNumber: "+91 98765 43210",
  discountPercentage: 20,
  birthdayMessageTemplate: DEFAULT_BIRTHDAY_TEMPLATE,
  googleSheetId: process.env.GOOGLE_SHEET_ID || "",
  testMode: true,
  defaultCountryCode: process.env.DEFAULT_COUNTRY_CODE || "+91",
};

export const SESSION_COOKIE_NAME = "cafeconnect_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days
export const CAFE_TIMEZONE = process.env.CAFE_TIMEZONE || "Asia/Kolkata";
