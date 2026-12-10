import { z } from "zod";
import { isIsoDate } from "@/domain/dates";

/** Form inputs shared by server actions. Every action parses its FormData with these (§11). */
const text = (max: number, label: string) => z.string().trim().max(max, `${label} is too long (at most ${max} characters).`);

export const pgNameSchema = text(80, "The name").min(1, "Give the PG a name.");
export const addressSchema = text(200, "The address").optional().transform((v) => v || undefined);
export const upiIdSchema = z
  .string()
  .trim()
  .regex(/^[\w.-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,63}$/, "Enter a UPI ID like name@okhdfcbank.");
export const personNameSchema = text(80, "The name").min(1, "Enter a name.");
export const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, "").replace(/^\+?91(?=\d{10}$)/, ""))
  .pipe(z.string().regex(/^\d{10}$/, "Phone must be exactly 10 digits."));
export const isoDateSchema = z.string().refine(isIsoDate, "Enter a valid date.");
export const foodPlanSchema = z.enum(["veg", "nonVeg", "none"], { message: "Choose a food plan." });

/** Reads a form field as a string ("" when missing or a file). */
export function field(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

/** The first problem's message, for showing under a form. */
export function firstError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Please check the form.";
}
