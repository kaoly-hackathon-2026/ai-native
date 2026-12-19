import type { Language } from "@/lib/use-language";

/** "4 March 2025", from "2025-03-04": for dates that may be in another year than today. */
export const dateWithYear = (date: string, language: Language) =>
  new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date));
