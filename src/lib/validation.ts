import { z } from "zod";

export const registrationSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(80, "Name must be 80 characters or fewer."),
  mobileNumber: z
    .string()
    .trim()
    .min(7, "Please enter a valid mobile number.")
    .max(20, "Mobile number is too long."),
  dateOfBirth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please select a valid date of birth.")
    .refine((val) => {
      const d = new Date(`${val}T00:00:00Z`);
      if (Number.isNaN(d.getTime())) return false;
      const now = new Date();
      return d <= now && d.getUTCFullYear() >= 1900;
    }, "Date of birth cannot be in the future."),
  marketingConsent: z.literal(true, {
    errorMap: () => ({
      message: "Please agree to receive your coupon and birthday offers.",
    }),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(1, "Please enter your password."),
});

export const couponCodeSchema = z.object({
  couponCode: z
    .string()
    .trim()
    .min(4, "Please enter a valid coupon code.")
    .max(32, "Coupon code is too long.")
    .transform((v) => v.toUpperCase()),
});

export const updateConsentSchema = z.object({
  marketingConsent: z.enum(["Yes", "No"]),
});

export const settingsSchema = z.object({
  cafeName: z.string().trim().min(2).max(100),
  cafeLogo: z.string().trim().max(500).optional().default(""),
  cafeAddress: z.string().trim().min(5).max(300),
  cafeContactNumber: z.string().trim().min(7).max(25),
  discountPercentage: z.coerce.number().int().min(1).max(100),
  birthdayMessageTemplate: z.string().trim().min(10).max(1500),
  googleSheetId: z.string().trim().max(200).optional().default(""),
  testMode: z.boolean(),
  defaultCountryCode: z
    .string()
    .trim()
    .regex(/^\+?\d{1,4}$/, "Country code must be like +91")
    .optional()
    .default("+91"),
});

export const testMessageSchema = z.object({
  mobileNumber: z.string().trim().min(7).max(20),
  customerName: z.string().trim().min(1).max(80).default("Valued Guest"),
  forceSend: z.boolean().optional().default(false),
});

export const optOutSchema = z.object({
  mobileNumber: z.string().trim().min(7).max(20),
});
