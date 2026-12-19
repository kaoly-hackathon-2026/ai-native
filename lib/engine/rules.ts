// Every number here is written in one of Brévane's documents, named next to it. Nothing is estimated.
import type { Branch, Contract, Plan } from "@/lib/types";

const RATE_CARD = "2026 rate card";
const CONTRACT_TERMS = "2026 contract terms";

/** Grille tarifaire 2026, unchanged since 2025. Euros excluding VAT. */
export const RATES: Record<Branch, { travel: number; hourly: number; leakCheck: number }> = {
  Paris: { travel: 79, hourly: 92, leakCheck: 145 },
  Lyon: { travel: 69, hourly: 86, leakCheck: 135 },
};

export const VAT_RATE = 0.2;

/** Conditions des contrats 2026: what each plan includes on a visit. */
export const PLAN_INCLUDES: Record<Plan, { breakdownLabour: boolean; parts: boolean }> = {
  Essentiel: { breakdownLabour: false, parts: false },
  Confort: { breakdownLabour: true, parts: false },
  Premium: { breakdownLabour: true, parts: true },
};

/** Conditions des contrats 2026, catalogue prices: base plus one amount per machine. */
export const PLAN_PRICE: Record<Plan, { base: number; perMachine: number }> = {
  Essentiel: { base: 480, perMachine: 60 },
  Confort: { base: 890, perMachine: 110 },
  Premium: { base: 1450, perMachine: 190 },
};

/** Garanties constructeurs, March 2025: parts warranty in months from commissioning. */
export const WARRANTY_MONTHS: Record<string, number> = {
  Polarys: 24, Glacéo: 24, Vulcane: 24, Frigonord: 12, Thermaline: 12, Inoxa: 12, Kalda: 12,
};
/** Not covered by any manufacturer: refrigerant, filters, gaskets, probes, universal thermostats, contactors, capacitors. */
export const CONSUMABLE_FAMILIES = new Set(["FLUID", "FILTR", "JOINT", "SONDE", "THERM", "CONTA", "CONDO"]);
export const WARRANTY_CLAIM_DAYS = 60;
export const WARRANTY_LABOUR_REFUND = 65;

/** Mémo fluides frigorigènes 2026: global warming potential, and the yearly check threshold in tonnes CO2 equivalent. */
export const GWP: Record<string, number> = { R404A: 3922, R134a: 1430, R452A: 2140, R449A: 1397, R290: 3, R744: 1 };
export const LEAK_CHECK_THRESHOLD_T = 5;

export const SOURCE = { rateCard: RATE_CARD, contractTerms: CONTRACT_TERMS, warranties: "manufacturer warranty memo", refrigerants: "2026 refrigerant memo" };

/** Labour is billed per started half-hour, one hour minimum. Returns hours. */
export const billedHours = (minutes: number) => Math.max(Math.ceil(minutes / 30) / 2, 1);

export const isRunning = (contract: Contract, date: string) => contract.startsOn <= date && (contract.endsOn === null || date <= contract.endsOn);

/** A contract covers a visit only if it is linked to the machine and running on the visit date. */
export function coveringContract(contract: Contract | null, machineContractId: string | null, date: string): Contract | null {
  return contract && contract.id === machineContractId && isRunning(contract, date) ? contract : null;
}

export const cents = (euros: number) => Math.round(euros * 100);
export const euros = (cents: number) => cents / 100;
