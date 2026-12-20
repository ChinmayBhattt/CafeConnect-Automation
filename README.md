# CafeConnect — Cafe Customer Retention & Birthday Automation System

CafeConnect is a lightweight, mobile-first Next.js application that helps cafes increase repeat visits using **table QR code registration**, **instant 20% welcome coupons**, **Google Sheets as a zero-cost database**, **automated daily birthday wishes via Google Apps Script + WhatsApp Cloud API**, and a **protected admin & staff coupon verification portal**.

No Supabase, Firebase, PostgreSQL, MongoDB, n8n, Zapier, Redis, Docker, or AI APIs required.

---

## Features

- **QR Code Registration**: Print a table card with **SCAN & GET 20% OFF**. Guests register in under 60 seconds with no account or login.
- **Duplicate Prevention & Instant Coupons**: Prevents duplicate registrations by normalized E.164 mobile number and issues a unique welcome coupon valid for the registration day only.
- **Google Sheets Database**: Stores all data in a private Google Spreadsheet (`CafeConnect Database`) with tabs for `Customers`, `Coupons`, `Message Logs`, and `Settings`.
- **Daily Birthday Automation**: Google Apps Script runs daily around **9:00 AM IST**, checks consent and deduplicates by customer-year, generates a unique 20% birthday coupon, sends an approved WhatsApp template message, and logs results.
- **WhatsApp Cloud API + Test Mode**: Includes a test mode toggle that logs formatted messages without sending live WhatsApp messages, plus a webhook endpoint (`/api/webhooks/whatsapp`) to track `sent`, `delivered`, `read`, and `failed` statuses.
- **Protected Staff Coupon Verification (`/verify`)**: Server-side validation and locking prevent expired, invalid, or already redeemed coupons from being reused.
- **Admin Dashboard (`/admin`)**: Stats, customer management (search, consent toggle, delete, CSV export), coupon management, QR code generator & printable card, automation runner & message history, and cafe settings.

---

## Application Routes

| Route | Purpose | Access |
| --- | --- | --- |
| `/` | Cafe landing page with QR preview | Public |
| `/register` | Mobile-friendly registration form & opt-out | Public |
| `/success` | Instant welcome coupon display | Public |
| `/admin/login` | Admin & staff login | Public |
| `/admin` | Retention & birthday dashboard | Protected |
| `/admin/customers` | Customer directory, consent toggle, CSV export | Protected |
| `/admin/coupons` | Coupon search, filtering, and redemption | Protected |
| `/admin/qr-code` | QR code PNG download & printable table card | Protected |
| `/admin/automation` | Automation status, logs, manual run, test message | Protected |
| `/admin/settings` | Cafe details, discount %, template, test mode | Protected |
| `/verify` | Staff coupon verification & redemption | Protected |

---

## 1. Local Setup

```bash
npm install
cp .env.example .env.local
```

Generate a secure admin password hash and session secret:

```bash
npm run hash-password -- "YourStrongPassword123!"
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the outputs into `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` in `.env.local`.

---

## 2. Google Sheets Setup

1. Create a new Google Spreadsheet named **`CafeConnect Database`**.
2. Copy the **Spreadsheet ID** from the URL (`https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`).
3. Go to [Google Cloud Console](https://console.cloud.google.com/) and create/select a project.
4. Enable the **Google Sheets API**.
5. Go to **IAM & Admin → Service Accounts → Create Service Account**.
6. Under **Keys → Add Key → Create new key → JSON**, download the JSON key file.
7. Share your `CafeConnect Database` spreadsheet with the service account's `client_email` as **Editor**. (Keep the sheet private — do NOT make it public.)
8. Add these values to `.env.local`:
   - `GOOGLE_SHEET_ID`
   - `GOOGLE_SERVICE_ACCOUNT_EMAIL`
   - `GOOGLE_PRIVATE_KEY` (keep `\n` escaped inside quotes)
9. Automatically create the required tabs, column headers, and default settings:

```bash
npm run setup:sheets
```

This creates:
- `Customers` (`Customer ID`, `Full Name`, `Mobile Number`, `Date of Birth`, `Marketing Consent`, `Registration Date`, `Last Birthday Message Year`, `Total Coupons Redeemed`)
- `Coupons` (`Coupon ID`, `Customer ID`, `Customer Name`, `Mobile Number`, `Coupon Code`, `Coupon Type`, `Discount Percentage`, `Created Date`, `Expiry Date`, `Coupon Status`, `Redeemed Date`)
- `Message Logs` (`Message ID`, `Customer ID`, `Customer Name`, `Mobile Number`, `Coupon Code`, `Message Type`, `Message Date`, `Delivery Status`, `Error Message`)
- `Settings` (key-value store edited via `/admin/settings`)

---

## 3. Google Apps Script Deployment (Daily 9:00 AM IST Automation)

1. Open your `CafeConnect Database` spreadsheet.
2. Click **Extensions → Apps Script**.
3. Copy `google-apps-script/Code.gs` into `Code.gs`.
4. In Project Settings, enable **Show "appsscript.json" manifest file in editor** and replace it with `google-apps-script/appsscript.json` (sets timezone to `Asia/Kolkata`).
5. Under **Project Settings → Script Properties**, add:
   - `SPREADSHEET_ID`
   - `APPS_SCRIPT_SECRET` (same random string as in `.env.local`)
   - `WHATSAPP_ACCESS_TOKEN`
   - `WHATSAPP_PHONE_NUMBER_ID`
   - `WHATSAPP_TEMPLATE_NAME` (e.g. `cafeconnect_birthday_offer`)
   - `TEST_MODE` (`true` for safe testing, `false` for live sends)
6. In the editor, select **`installDailyTrigger`** and click **Run** once. Grant permissions when prompted. This schedules `runBirthdayAutomation` daily around **9:00 AM IST**.
7. Click **Deploy → New deployment → Web app**:
   - **Execute as**: Me
   - **Who has access**: Anyone (authenticated via `APPS_SCRIPT_SECRET`)
8. Copy the Web App URL into `GOOGLE_APPS_SCRIPT_URL` in `.env.local`.

---

## 4. WhatsApp Cloud API Setup

1. Create a Meta Developer app at [developers.facebook.com](https://developers.facebook.com/) and add the **WhatsApp** product.
2. Under **API Setup**, copy:
   - Permanent System User Access Token → `WHATSAPP_ACCESS_TOKEN`
   - Phone Number ID → `WHATSAPP_PHONE_NUMBER_ID`
   - WhatsApp Business Account ID → `WHATSAPP_BUSINESS_ACCOUNT_ID`
3. Create and submit an approved **Marketing** message template (e.g., `cafeconnect_birthday_offer`, language `en`) with this body:

```text
Happy Birthday, {{1}}! 🎉

Your special day deserves something delicious!

Celebrate your birthday with us at {{2}} and enjoy an exclusive 20% discount on your visit.

Your Coupon Code: {{3}}

Valid Today Only.

Location: {{4}}

We look forward to celebrating with you!

Team {{5}}
```

Parameters map in order to: `customer_name`, `cafe_name`, `coupon_code`, `cafe_address`, `cafe_name`.

4. *(Optional)* Configure delivery status webhooks:
   - Callback URL: `https://your-domain.com/api/webhooks/whatsapp`
   - Verify Token: `WHATSAPP_WEBHOOK_VERIFY_TOKEN`
   - Subscribe to the `messages` webhook field to update `Message Logs` with `Sent`, `Delivered`, `Read`, and `Failed`.

---

## 5. Run Locally

```bash
npm run dev
```

Visit `http://localhost:3000`.

Useful checks:

```bash
npm run typecheck
npm run build
```

---

## 6. Production Deployment (Vercel)

1. Push this repository to GitHub/GitLab.
2. Import the project into Vercel (zero extra infra required).
3. Add all environment variables from `.env.example` in Vercel Project Settings.
4. Set `NEXT_PUBLIC_APP_URL` to your production domain (e.g., `https://yourcafe.vercel.app`).
5. Deploy, then open `/admin/qr-code` to download and print your production table QR cards.

---

## Security Notes

- Keep the Google Spreadsheet **private**; only the Next.js server and Apps Script access it.
- All user values written to Google Sheets use `RAW` input mode plus formula-injection neutralization.
- Admin and staff routes are protected with `scrypt` password hashing and HMAC-SHA256 signed HTTP-only session cookies.
- Concurrent registrations and coupon redemptions are guarded with keyed async locks on the server and `LockService.getScriptLock()` in Apps Script.
- Public registration and opt-out endpoints are rate-limited.
# CafeConnect-Automation
