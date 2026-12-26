import { z } from "zod";
import type { Dictionary } from "@/i18n/fr";
import { today } from "./format";

export type ErrorKey = keyof Dictionary["errors"];
const e = (key: ErrorKey) => key;

const line = (max = 160) => z.string().trim().max(max, e("long"));
const requiredLine = (max = 160) => line(max).min(1, e("required"));
const email = z.string().trim().toLowerCase().min(1, e("required")).max(200, e("long")).pipe(z.email(e("email")));
const phone = z.string().trim().regex(/^\+?[\d\s().-]{7,25}$/, e("phone"));
const consent = z.literal("on", e("consent"));

export const SERVICE_TYPES = ["concert", "festival", "private", "corporate", "collaboration", "other"] as const;

export const bookingSchema = z.object({
  fullName: requiredLine(),
  organization: line(),
  email,
  phone: z.string().trim().min(1, e("required")).pipe(phone),
  whatsapp: z.union([z.literal(""), phone]),
  country: requiredLine(80),
  city: requiredLine(80),
  serviceType: z.enum(SERVICE_TYPES, e("choice")),
  eventDate: z.iso.date(e("required")).transform((d) => new Date(`${d}T00:00:00Z`)).refine((d) => d > today() && d.getUTCFullYear() < 2100, e("date")),
  venue: line(200),
  budget: requiredLine(80),
  description: z.string().trim().min(1, e("required")).min(20, e("short")).max(5000, e("long")),
  consent,
});

export const contactSchema = z.object({
  topic: z.enum(["GENERAL", "INTERVIEW", "PARTNERSHIP"], e("choice")),
  name: requiredLine(),
  organization: line(),
  email,
  message: z.string().trim().min(1, e("required")).min(10, e("short")).max(5000, e("long")),
  consent: z.string().optional(),
});

export const newsletterSchema = z.object({ email, consent });

export type FieldErrors = Record<string, ErrorKey>;
export function fieldErrors(error: z.ZodError): FieldErrors {
  const out: FieldErrors = {};
  for (const issue of error.issues) out[String(issue.path[0])] ??= issue.message as ErrorKey;
  return out;
}
