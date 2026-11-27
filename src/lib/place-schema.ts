import { z } from "zod";
import { CATEGORIES } from "./config";

export const placeSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(100),
  category: z.enum(CATEGORIES, { message: "Choose a valid category" }),
  description: z.string().trim().min(10, "Description should be at least 10 characters").max(4000),
  address: z.string().trim().max(300).optional().or(z.literal("")),
  prepNotes: z.string().trim().max(600, "Keep preparation notes under 600 characters").optional().or(z.literal("")),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .regex(/^(https:\/\/[^\s"'<>]+|\/api\/uploads\/[a-f0-9]{32}\.(jpg|png|webp))$/i, "Upload a photo or use an https:// image link")
    .optional()
    .or(z.literal("")),
  priceRupees: z.coerce.number().min(1, "Price must be at least ₹1").max(1000000),
  slotMinutes: z.coerce.number().int().min(10, "Minimum slot is 10 minutes").max(720),
  capacity: z.coerce.number().int().min(1).max(500),
  advanceDays: z.coerce.number().int().min(1).max(365),
  isActive: z.boolean().default(true),
});

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");

export const scheduleSchema = z.object({
  days: z
    .array(z.object({ weekday: z.number().int().min(0).max(6), isOff: z.boolean(), openTime: hhmm, closeTime: hhmm }))
    .length(7),
}).refine((v) => v.days.every((d) => d.isOff || d.openTime < d.closeTime), { message: "Closing time must be after opening time" });

export const blockedSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid date")
    .refine((d) => !Number.isNaN(Date.parse(`${d}T00:00:00Z`)) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d), "Invalid date"),
  reason: z.string().trim().max(200).optional(),
});

export const DEFAULT_SCHEDULE = Array.from({ length: 7 }, (_, weekday) => ({
  weekday,
  isOff: weekday === 0,
  openTime: "09:00",
  closeTime: "18:00",
}));
