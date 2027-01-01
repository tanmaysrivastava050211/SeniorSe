import { z } from "zod";

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "College email is required.")
  .email("Enter a valid college email address.");

export const registerSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(2, "Full name must be at least 2 characters.")
      .max(150, "Full name cannot exceed 150 characters."),
    email: emailSchema,
    mobile_number: z
      .string()
      .trim()
      .transform((val) => {
        const digits = val.replace(/\D/g, "");
        if (digits.length === 12 && digits.startsWith("91")) {
          return digits.slice(2);
        }
        if (digits.length === 11 && digits.startsWith("0")) {
          return digits.slice(1);
        }
        return digits;
      })
      .refine((val) => /^[6-9]\d{9}$/.test(val), {
        message: "Enter a valid 10-digit Indian mobile number.",
      }),
    college_id: z.coerce
      .number()
      .int("Please choose your college from the list.")
      .positive("Please choose your college from the list."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters long."),
    confirm_password: z
      .string()
      .min(1, "Please re-enter your password."),
    hostel_or_dept: z
      .string()
      .trim()
      .max(120, "Maximum 120 characters.")
      .optional()
      .or(z.literal("")),
    study_year: z
      .union([
        z.coerce
          .number()
          .int()
          .min(1, "Year must be between 1 and 6.")
          .max(6, "Year must be between 1 and 6."),
        z.literal(""),
        z.null(),
        z.undefined(),
      ])
      .optional(),
    accept_privacy: z.boolean().refine((val) => val === true, {
      message: "Please accept the Privacy Policy to continue.",
    }),
    accept_terms: z.boolean().refine((val) => val === true, {
      message: "Please accept the Terms & Conditions to continue.",
    }),
  })
  .refine((data) => data.password === data.confirm_password, {
    message: "Passwords do not match.",
    path: ["confirm_password"],
  });

export type RegisterFormValues = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required."),
  accept_privacy: z.boolean().refine((val) => val === true, {
    message: "Please accept the Privacy Policy to continue.",
  }),
  accept_terms: z.boolean().refine((val) => val === true, {
    message: "Please accept the Terms & Conditions to continue.",
  }),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const verifyOtpSchema = z.object({
  email: emailSchema,
  code: z
    .string()
    .trim()
    .regex(
      /^\d{6}$/,
      "Enter the 6-digit numeric OTP sent to your college email."
    ),
});

export type VerifyOtpFormValues = z.infer<typeof verifyOtpSchema>;

export const passwordResetRequestSchema = z.object({
  email: emailSchema,
});

export type PasswordResetRequestFormValues = z.infer<
  typeof passwordResetRequestSchema
>;

export const passwordResetConfirmSchema = z.object({
  email: emailSchema,
  code: z
    .string()
    .trim()
    .regex(
      /^\d{6}$/,
      "Enter the 6-digit numeric OTP sent to your college email."
    ),
  new_password: z
    .string()
    .min(8, "New password must be at least 8 characters long."),
});

export type PasswordResetConfirmFormValues = z.infer<
  typeof passwordResetConfirmSchema
>;

export const listingFormSchema = z
  .object({
    category_id: z.coerce
      .number()
      .int()
      .positive("Please select a product category."),
    title: z
      .string()
      .trim()
      .min(5, "Title must be at least 5 characters.")
      .max(120, "Title cannot exceed 120 characters."),
    description: z
      .string()
      .trim()
      .min(15, "Provide at least 15 characters describing the item condition.")
      .max(2000, "Description cannot exceed 2000 characters."),
    price_rupees: z.coerce
      .number()
      .min(1, "Asking price must be at least ₹1.")
      .max(500000, "Asking price cannot exceed ₹5,00,000."),
    original_price_rupees: z
      .union([
        z.coerce
          .number()
          .min(1, "Original MRP must be at least ₹1.")
          .max(1000000, "Original MRP cannot exceed ₹10,00,000."),
        z.literal(""),
        z.null(),
        z.undefined(),
      ])
      .optional(),
    condition: z.enum(["like_new", "good", "fair", "needs_repair"]),
    age_months: z.coerce
      .number()
      .int("Age must be a whole number of months.")
      .min(0, "Age cannot be negative.")
      .max(240, "Age cannot exceed 240 months."),
    is_negotiable: z.boolean().default(false),
    status: z.enum(["draft", "active"]).default("active"),
  })
  .refine(
    (data) => {
      if (
        typeof data.original_price_rupees === "number" &&
        !Number.isNaN(data.original_price_rupees)
      ) {
        return data.original_price_rupees >= data.price_rupees;
      }
      return true;
    },
    {
      message: "Original MRP cannot be less than your asking price.",
      path: ["original_price_rupees"],
    }
  );

export type ListingFormValues = z.infer<typeof listingFormSchema>;
