import type { Language } from "./use-language";

const locale = (language: Language) => (language === "fr" ? "fr-FR" : "en-GB");

/** €804.11, or 804,11 € in French. Whole amounts drop their cents. */
export const euros = (amount: number, language: Language = "en") =>
  new Intl.NumberFormat(locale(language), { style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger" }).format(amount);

/** "Tuesday 1 December", from "2026-12-01". */
export const longDate = (date: string, language: Language = "en") =>
  new Intl.DateTimeFormat(locale(language), { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(date));

/** "13:30 to 15:30", from "13:30-15:30". */
export const slotText = (slot: string, language: Language = "en") => slot.replace("-", language === "fr" ? " à " : " to ");
