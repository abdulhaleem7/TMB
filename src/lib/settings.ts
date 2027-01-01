import "server-only";
import { cache } from "react";
import { db } from "./db";

const DEFAULTS = {
  brandName: "TMB",
  whatsappNumber: null as string | null,
  secondWhatsappNumber: null as string | null,
  contactEmail: null as string | null,
  instagramUrl: null as string | null,
  showSoldOut: true,
};

export type Settings = typeof DEFAULTS;

export const getSettings = cache(async (): Promise<Settings> => {
  const row = await db.siteSettings.findUnique({ where: { id: 1 } });
  return row ?? DEFAULTS;
});
