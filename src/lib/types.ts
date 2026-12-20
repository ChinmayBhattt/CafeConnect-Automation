export type MarketingConsent = "Yes" | "No";

export type CouponType = "Welcome Coupon" | "Birthday Coupon";

export type CouponStatus = "Active" | "Redeemed" | "Expired";

export type MessageType = "Birthday Offer" | "Test Message" | "Welcome Coupon";

export type DeliveryStatus =
  | "Test Logged"
  | "Accepted"
  | "Sent"
  | "Delivered"
  | "Read"
  | "Failed"
  | "Skipped";

export interface CustomerRecord {
  rowIndex: number;
  customerId: string;
  fullName: string;
  mobileNumber: string;
  dateOfBirth: string; // YYYY-MM-DD
  marketingConsent: MarketingConsent;
  registrationDate: string; // YYYY-MM-DD
  lastBirthdayMessageYear: string; // YYYY or ""
  totalCouponsRedeemed: number;
}

export interface CouponRecord {
  rowIndex: number;
  couponId: string;
  customerId: string;
  customerName: string;
  mobileNumber: string;
  couponCode: string;
  couponType: CouponType;
  discountPercentage: number;
  createdDate: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  couponStatus: CouponStatus;
  redeemedDate: string; // ISO string or YYYY-MM-DD or ""
}

export interface MessageLogRecord {
  rowIndex: number;
  messageId: string;
  customerId: string;
  customerName: string;
  mobileNumber: string;
  couponCode: string;
  messageType: string;
  messageDate: string; // ISO string
  deliveryStatus: string;
  errorMessage: string;
}

export interface CafeSettings {
  cafeName: string;
  cafeLogo: string;
  cafeAddress: string;
  cafeContactNumber: string;
  discountPercentage: number;
  birthdayMessageTemplate: string;
  googleSheetId: string;
  testMode: boolean;
  defaultCountryCode: string;
}

export interface DashboardStats {
  totalCustomers: number;
  todaysBirthdays: number;
  upcomingBirthdays: number;
  birthdayMessagesSent: number;
  activeCoupons: number;
  redeemedCoupons: number;
  expiredCoupons: number;
  returningCustomers: number;
}

export interface BirthdayAutomationResult {
  date: string;
  year: string;
  testMode: boolean;
  processedBirthdays: number;
  couponsGenerated: number;
  messagesSent: number;
  messagesLoggedTest: number;
  skippedAlreadySent: number;
  skippedNoConsent: number;
  failures: number;
  details: Array<{
    customerId: string;
    customerName: string;
    mobileNumber: string;
    couponCode?: string;
    status: string;
    reason?: string;
  }>;
}
