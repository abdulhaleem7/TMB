import { z } from "zod";
import { normaliseWhatsAppNumber } from "./whatsapp";

export const MAX_CART_LINES = 30;
export const MAX_IMAGES = 10;

const singleLine = (value: string) => value.replace(/\s+/g, " ").trim();

const titleCase = (value: string) =>
  value.toLowerCase().replace(/(^|[\s/-])(\p{L})/gu, (_, gap: string, c: string) => gap + c.toUpperCase());

/** "  navy  BLUE" and "Navy Blue" must be the same colour in filters. */
export const normaliseColour = (value: string) => titleCase(singleLine(value));
export const normaliseSize = (value: string) => singleLine(value).toUpperCase();

export const productInputSchema = z.object({
  name: z
    .string()
    .transform(singleLine)
    .pipe(z.string().min(2, "Enter the abaya's name.").max(100, "Keep the name under 100 characters.")),
  description: z
    .string()
    .trim()
    .min(1, "Add a short description.")
    .max(4000, "Keep the description under 4,000 characters."),
  price: z
    .number({ error: "Enter the price in Naira, numbers only." })
    .int("Enter the price in whole Naira.")
    .min(1, "Enter the price in Naira.")
    .max(100_000_000, "That price looks too high."),
  status: z.enum(["AVAILABLE", "SOLD_OUT"]),
  isHidden: z.boolean(),
  featured: z.boolean(),
  colour: z
    .string()
    .transform(normaliseColour)
    .pipe(z.string().min(1, "Enter the abaya's colour.").max(40, "Keep the colour under 40 characters.")),
  sizes: z
    .array(z.string().transform(normaliseSize).pipe(z.string().min(1).max(20)))
    .max(30, "Use at most 30 sizes.")
    .transform((sizes) => [...new Set(sizes)]),
  images: z
    .array(
      z.discriminatedUnion("kind", [
        z.object({ kind: z.literal("existing"), id: z.string().max(64), isPrimary: z.boolean() }),
        z.object({
          kind: z.literal("new"),
          publicId: z.string().max(200),
          version: z.number().int().positive(),
          signature: z.string().max(128),
          isPrimary: z.boolean(),
        }),
      ]),
    )
    .max(MAX_IMAGES, `Use at most ${MAX_IMAGES} photos.`),
});

export type ProductInput = z.input<typeof productInputSchema>;

const optionalText = z.string().trim();

const phoneNumber = optionalText.transform((value, ctx) => {
  if (!value) return null;
  const number = normaliseWhatsAppNumber(value);
  if (!number) {
    ctx.addIssue({
      code: "custom",
      message: "Enter a full phone number, for example 0801 234 5678 or +234 801 234 5678.",
    });
    return z.NEVER;
  }
  return number;
});

const settingsFields = z.object({
  brandName: z
    .string()
    .transform(singleLine)
    .pipe(z.string().min(1, "Enter the brand name.").max(60, "Keep the brand name under 60 characters.")),
  whatsappNumber: phoneNumber,
  secondWhatsappNumber: phoneNumber,
  contactEmail: optionalText.transform((value, ctx) => {
    if (!value) return null;
    if (!z.email().safeParse(value).success) {
      ctx.addIssue({ code: "custom", message: "Enter a valid email address." });
      return z.NEVER;
    }
    return value;
  }),
  instagramUrl: optionalText.transform((value, ctx) => {
    if (!value) return null;
    const handle = value.match(
      /^(?:(?:https?:\/\/)?(?:www\.)?instagram\.com\/|@)?([a-zA-Z0-9._]{1,30})\/?(?:\?.*)?$/,
    );
    if (!handle) {
      ctx.addIssue({ code: "custom", message: "Enter an Instagram username or profile link." });
      return z.NEVER;
    }
    return `https://www.instagram.com/${handle[1]}`;
  }),
  showSoldOut: z.boolean(),
});

export const settingsSchema = settingsFields.superRefine((settings, ctx) => {
  const { whatsappNumber: first, secondWhatsappNumber: second } = settings;
  if (!second || (first && first !== second)) return;
  ctx.addIssue({
    code: "custom",
    path: ["secondWhatsappNumber"],
    message: first ? "This is the same as the first number." : "Fill in the first WhatsApp number before adding a second.",
  });
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("Enter your email address.")),
  password: z.string().min(1, "Enter your password.").max(200),
});

export const newPasswordSchema = z
  .string()
  .min(10, "Use at least 10 characters.")
  .max(200, "Use at most 200 characters.");

/** What the browser is allowed to tell us about a cart. Prices are only compared, never trusted. */
export const cartRequestSchema = z
  .array(
    z.object({
      productId: z.number().int().positive(),
      seenPrice: z.number().int().nonnegative(),
    }),
  )
  .max(MAX_CART_LINES)
  // Every abaya is a single piece, so it can be ordered only once.
  .refine((items) => new Set(items.map((item) => item.productId)).size === items.length);

export type CartRequest = z.infer<typeof cartRequestSchema>;
