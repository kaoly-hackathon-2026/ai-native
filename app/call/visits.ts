import "server-only";
import { spokenSlot } from "@/lib/assistant/tools";
import { TODAY } from "@/lib/clock";
import { allStops, getCustomer, getTechnician } from "@/lib/data";
import type { Language } from "@/lib/use-language";
import type { Visit } from "./call";

/** "today between 1:30 pm and 3:30 pm" gives the day, "Today", and the words of the slot alone. */
function split(date: string, slot: string, language: Language) {
  const words = spokenSlot(date, slot, language);
  const cut = words.indexOf(language === "fr" ? " entre " : " between ");
  const day = words.slice(0, cut);
  return { day: day.charAt(0).toUpperCase() + day.slice(1), said: words.slice(cut + 1) };
}

/** The confirmed visits a customer still expects, read from the schedule: what a ticket may show. */
export function confirmedVisits(customerId: string): Visit[] {
  const customer = getCustomer(customerId);
  const id = customer?.duplicateOf ?? customerId;
  return allStops()
    .filter((stop) => stop.customerId === id && stop.date >= TODAY && stop.status === "scheduled")
    .sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot))
    .map((stop) => {
      const en = split(stop.date, stop.slot, "en");
      const fr = split(stop.date, stop.slot, "fr");
      return { id: stop.id, day: { en: en.day, fr: fr.day }, slot: stop.slot, technician: getTechnician(stop.technicianId)?.firstName ?? null, said: { en: en.said, fr: fr.said } };
    });
}
