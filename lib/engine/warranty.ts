import type { Machine, Part, Warranty } from "@/lib/types";
import { cents, CONSUMABLE_FAMILIES, euros, SOURCE, WARRANTY_CLAIM_DAYS, WARRANTY_LABOUR_REFUND, WARRANTY_MONTHS } from "./rules";

const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const iso = (date: Date) => date.toISOString().slice(0, 10);

function addMonths(date: string, months: number): string {
  const d = day(date);
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(d.getUTCDate(), lastDay));
  return iso(target);
}

const addDays = (date: string, days: number) => iso(new Date(day(date).getTime() + days * 86_400_000));

/** Whole months from one date to another. */
function monthsBetween(from: string, to: string): number {
  const a = day(from);
  const b = day(to);
  const months = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
  return b.getUTCDate() < a.getUTCDate() ? months - 1 : months;
}

const refused = (manufacturer: string, reason: string, endsOn: string | null = null): Warranty => ({
  eligible: false, manufacturer, endsOn, claimBefore: null, expectedAmount: 0, reason,
});

/**
 * Whether the machine's manufacturer pays back a part replaced on `date`.
 * Rules from the manufacturer warranty memo: duration from commissioning, consumables excluded,
 * claim within 60 days, refund of the purchase price plus €65 of labour.
 */
export function checkWarranty({ machine, part, date }: { machine: Machine; part: Part; date: string }): Warranty {
  const manufacturer = machine.brand;
  const months = WARRANTY_MONTHS[manufacturer];
  if (CONSUMABLE_FAMILIES.has(part.family)) return refused(manufacturer, `${part.name} is a consumable: no manufacturer covers it (${SOURCE.warranties}).`);
  if (months === undefined) return refused(manufacturer, `${manufacturer} is not in the manufacturer warranty memo.`);
  if (!machine.installedOn) return refused(manufacturer, "The machine has no installation date, so its warranty cannot be verified.");

  const endsOn = addMonths(machine.installedOn, months);
  const age = monthsBetween(machine.installedOn, date);
  const terms = `${manufacturer} covers parts for ${months} months after commissioning; this machine was ${age} months old`;
  if (date < machine.installedOn) return refused(manufacturer, "The repair is dated before the machine's installation: check the dates.", endsOn);
  if (date > endsOn) return refused(manufacturer, `Expired: ${terms} (${SOURCE.warranties}).`, endsOn);

  const expectedAmount = euros(cents(part.purchasePrice) + cents(WARRANTY_LABOUR_REFUND));
  const claimBefore = addDays(date, WARRANTY_CLAIM_DAYS);
  return {
    eligible: true,
    manufacturer,
    endsOn,
    claimBefore,
    expectedAmount,
    reason: `Under warranty: ${terms}. ${manufacturer} refunds the purchase price plus €${WARRANTY_LABOUR_REFUND} if claimed by ${claimBefore} (${SOURCE.warranties}).`,
  };
}
