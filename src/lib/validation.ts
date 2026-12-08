import { z } from "zod";

const trimmedText = (max: number, label: string) =>
  z.string().trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);

const optionalText = (max: number, label: string) =>
  z
    .string()
    .trim()
    .max(max, `${label} must be ${max} characters or fewer.`)
    .optional()
    .transform((value) => value || null);

const email = z
  .string()
  .trim()
  .email("Please enter a valid email address.")
  .max(254, "Email address is too long.")
  .transform((value) => value.toLowerCase());

function isValidIsoDate(value: string) {
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

const futureDate = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || null)
  .refine(
    (value) => !value || (/^\d{4}-\d{2}-\d{2}$/.test(value) && isValidIsoDate(value)),
    "Please choose a valid draw date.",
  )
  .refine(
    (value) => !value || value > new Date().toISOString().slice(0, 10),
    "The draw date must be in the future.",
  );

export const createGroupSchema = z.object({
  name: trimmedText(80, "Group name"),
  hostName: trimmedText(80, "Your name"),
  hostEmail: email,
  spendingLimit: z
    .union([z.literal(""), z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Enter a valid spending limit.")])
    .optional()
    .transform((value) => (value ? Number(value) : null))
    .refine((value) => value === null || (Number.isFinite(value) && value > 0), "Spending limit must be greater than zero."),
  currency: z.string().trim().regex(/^[A-Za-z]{3}$/, "Choose a three-letter currency.").default("USD"),
  drawDate: futureDate,
  message: optionalText(500, "Message"),
  hostParticipates: z.boolean().default(true),
});

export const joinGroupSchema = z.object({
  name: trimmedText(80, "Name"),
  email,
  wishlist: optionalText(500, "Wishlist"),
});

export const wishlistSchema = z.object({
  wishlist: optionalText(500, "Wishlist"),
});

export const groupUpdateSchema = z.object({
  name: trimmedText(80, "Group name"),
  spendingLimit: z
    .union([z.literal(""), z.string().trim().regex(/^\d+(\.\d{1,2})?$/, "Enter a valid spending limit.")])
    .optional()
    .transform((value) => (value ? Number(value) : null))
    .refine((value) => value === null || (Number.isFinite(value) && value > 0), "Spending limit must be greater than zero."),
  currency: z.string().trim().regex(/^[A-Za-z]{3}$/, "Choose a three-letter currency."),
  drawDate: futureDate,
  message: optionalText(500, "Message"),
});

export type CreateGroupInput = z.infer<typeof createGroupSchema>;
