import { NOW, TODAY } from "@/lib/clock";
import type { Contract, Customer, Machine, PastVisit, Suggestion } from "@/lib/types";
import { GWP, LEAK_CHECK_THRESHOLD_T, PLAN_PRICE, RATES } from "./rules";

export interface SuggestionInput {
  machine: Machine | null;
  customer: Customer;
  /** All of the customer's contracts, running or not. */
  contracts: Contract[];
  /** The customer's past visits. */
  visits: PastVisit[];
}

const YEAR_AGO = `${NOW.getFullYear() - 1}${TODAY.slice(4)}`;
const yearsSince = (date: string) => Math.floor((Date.parse(TODAY) - Date.parse(date)) / (365.25 * 86_400_000));
const breakdownsInAYear = (visits: PastVisit[]) => visits.filter((v) => v.type === "breakdown" && v.date !== null && v.date >= YEAR_AGO);

/**
 * At most one thing worth suggesting to the customer, in this order: replace a worn-out machine,
 * win back a lapsed contract, offer a contract, sell a leak check. Same thresholds as scripts/qr_and_sales.py.
 * The reason quotes the machine's own facts; the amount is a catalogue price, or none when only a quote can tell.
 */
export function chooseSuggestion({ machine, customer, contracts, visits }: SuggestionInput): Suggestion | null {
  const active = contracts.some((c) => c.status === "active");
  const lapsed = contracts.filter((c) => c.status === "lapsed").sort((a, b) => (b.endsOn ?? "").localeCompare(a.endsOn ?? ""))[0];
  const customerBreakdowns = breakdownsInAYear(visits);

  if (machine?.installedOn) {
    const breakdowns = customerBreakdowns.filter((v) => v.machineId === machine.id).length;
    const age = yearsSince(machine.installedOn);
    if (breakdowns >= 3 && age >= 10) {
      return {
        kind: "replacement",
        title: `Replace this ${machine.type.toLowerCase()}`,
        reason: `${breakdowns} breakdowns in the last 12 months on a machine installed ${age} years ago.`,
        indicativeAmount: null,
      };
    }
  }

  if (!active && lapsed) {
    return {
      kind: "win_back_contract",
      title: `Renew the ${lapsed.plan} contract`,
      reason: `Their ${lapsed.plan} contract ended on ${lapsed.endsOn} without being renewed.`,
      indicativeAmount: lapsed.yearlyPrice,
    };
  }

  if (!active && customerBreakdowns.length >= 3) {
    return {
      kind: "contract",
      title: "Offer an Essentiel contract",
      reason: `${customerBreakdowns.length} breakdowns in the last 12 months, all billed without a contract.`,
      indicativeAmount: PLAN_PRICE.Essentiel.base + PLAN_PRICE.Essentiel.perMachine,
    };
  }

  if (!active && machine?.refrigerant && machine.chargeKg !== null && GWP[machine.refrigerant] !== undefined) {
    const tonnes = (machine.chargeKg * GWP[machine.refrigerant]!) / 1000;
    const due = machine.lastLeakCheck === null || machine.lastLeakCheck < YEAR_AGO;
    if (tonnes > LEAK_CHECK_THRESHOLD_T && due) {
      return {
        kind: "leak_check",
        title: "Book the yearly leak check",
        reason: `${machine.chargeKg} kg of ${machine.refrigerant} is ${tonnes.toFixed(1)} t CO2 equivalent, above the 5 t that requires a yearly check; ${
          machine.lastLeakCheck ? `the last one was on ${machine.lastLeakCheck}` : "no check is on record"
        }.`,
        indicativeAmount: RATES[customer.branch].leakCheck,
      };
    }
  }

  return null;
}
