import { z } from "zod";

/** MongoDB 24-character hex ObjectId pattern. */
export const OBJECT_ID_REGEX = /^[a-fA-F0-9]{24}$/;

/** Amount pattern: positive number with up to 2 decimal places. */
export const AMOUNT_REGEX = /^\d+(\.\d{1,2})?$/;

/**
 * Trims a string and validates it as a 24-char MongoDB ObjectId.
 */
export const objectIdSchema = z
  .string()
  .trim()
  .min(1, "Account ID is required")
  .regex(OBJECT_ID_REGEX, "Account ID must be a 24-character hex ID");

export const loginSchema = z.object({
  email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z
  .object({
    username: z
      .string()
      .trim()
      .min(2, "Username must be at least 2 characters")
      .max(40, "Username must be 40 characters or fewer"),
    email: z.string().trim().min(1, "Email is required").email("Enter a valid email address"),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .max(128, "Password is too long"),
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const sendMoneySchema = z.object({
  fromAccount: objectIdSchema,
  toAccount: objectIdSchema,
  amount: z
    .string()
    .trim()
    .min(1, "Amount is required")
    .regex(AMOUNT_REGEX, "Enter a valid amount with up to 2 decimal places")
    .refine((val) => Number(val) > 0, "Amount must be greater than zero"),
  note: z.string().trim().max(120, "Note must be 120 characters or fewer").optional(),
});

export const initialFundsSchema = z.object({
  toAccount: objectIdSchema,
  amount: z
    .string()
    .trim()
    .min(1, "Amount is required")
    .regex(AMOUNT_REGEX, "Enter a valid amount with up to 2 decimal places")
    .refine((val) => Number(val) > 0, "Amount must be greater than zero"),
});

/**
 * Evaluates password strength for registration UX feedback.
 * @param {string} password
 * @returns {{ score: number, label: string, colorClass: string }}
 */
export function getPasswordStrength(password) {
  if (!password) {
    return { score: 0, label: "", colorClass: "bg-muted" };
  }
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: "Weak", colorClass: "bg-rose-600" };
  if (score === 2) return { score: 2, label: "Fair", colorClass: "bg-amber-500" };
  if (score === 3) return { score: 3, label: "Good", colorClass: "bg-emerald-500" };
  return { score: 4, label: "Strong", colorClass: "bg-emerald-600" };
}
