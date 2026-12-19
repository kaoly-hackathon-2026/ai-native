import type { Contract, Invoice, InvoiceLine, Machine, Part, Report, Stop } from "@/lib/types";
import { billedHours, cents, coveringContract, euros, isRunning, PLAN_INCLUDES, RATES, SOURCE, VAT_RATE } from "./rules";

export interface InvoiceInput {
  stop: Pick<Stop, "id" | "date" | "branch" | "type">;
  report: Pick<Report, "outcome" | "durationMin" | "parts">;
  machine: Machine | null;
  /**
   * The contract linked to the machine. When the machine is not known, the customer's contract: it is then applied,
   * in the customer's favour, and flagged. Either way it only counts if it is running on the visit date.
   */
  contract: Contract | null;
  /** Catalogue entries of the parts in the report. */
  parts: Part[];
}

const hoursText = (hours: number) => (Number.isInteger(hours) ? `${hours} h` : `${Math.floor(hours)} h 30`);
const money = (amount: number) => `€${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;

/**
 * What the customer owes for one visit, from the 2026 rate card and contract terms.
 * Pure: no network, no model. Anything it cannot know goes to `toCheck`, never into a guessed line.
 */
export function calculateInvoice({ stop, report, machine, contract, parts }: InvoiceInput): Invoice {
  const rates = RATES[stop.branch];
  const covering = machine ? coveringContract(contract, machine.contractId, stop.date) : contract && isRunning(contract, stop.date) ? contract : null;
  const plan = covering?.plan ?? null;
  const lines: InvoiceLine[] = [];
  const covered: InvoiceLine[] = [];
  const toCheck: string[] = [];

  const bill = (label: string, quantity: number, unitPrice: number, rule: string) =>
    lines.push({ label, quantity, unitPrice, total: euros(Math.round(cents(unitPrice) * quantity)), rule });
  const include = (label: string, quantity: number, unitPrice: number, rule: string) => covered.push({ label, quantity, unitPrice, total: 0, rule });
  const inPlan = `Included in the ${plan} contract (${SOURCE.contractTerms})`;

  if (!machine && covering) toCheck.push(`Which machine was repaired is not known: the customer's ${covering.plan} contract was applied. Confirm the machine.`);
  else if (!machine) toCheck.push("Which machine was repaired is not known, so contract cover cannot be checked. Billed as without a contract.");
  else if (contract && !covering) toCheck.push(`Contract ${contract.id} does not cover this machine on ${stop.date}. Billed as without a contract.`);

  const travel = () => {
    if (plan) include("Travel", 1, rates.travel, inPlan);
    else bill("Travel", 1, rates.travel, `Flat travel rate in ${stop.branch}, ${money(rates.travel)} (${SOURCE.rateCard})`);
  };

  const labour = (includedByContract: boolean) => {
    if (report.durationMin === null) {
      toCheck.push("Time on site is missing: labour is not billed until it is given.");
      return;
    }
    const hours = billedHours(report.durationMin);
    const label = `Labour, ${hoursText(hours)}`;
    const rule = `${money(rates.hourly)} an hour, per started half-hour, one hour minimum: ${report.durationMin} min on site (${SOURCE.rateCard})`;
    if (includedByContract) include(label, hours, rates.hourly, `${inPlan}. ${rule}`);
    else bill(label, hours, rates.hourly, rule);
  };

  const fittedParts = () => {
    for (const used of report.parts) {
      const part = used.ref ? parts.find((p) => p.ref === used.ref) : undefined;
      if (!part) {
        toCheck.push(`Part "${used.quote}" is not in the catalogue: add it before sending the invoice.`);
        continue;
      }
      if (plan && PLAN_INCLUDES[plan].parts) include(part.name, used.quantity, part.salePrice, inPlan);
      else bill(part.name, used.quantity, part.salePrice, `Catalogue sale price, ${money(part.salePrice)} each`);
    }
  };

  if (report.outcome === "customer_absent") {
    // Conditions 2026: an absent customer without a contract pays the trip; a return trip is never billed again.
    if (stop.type === "return") include("Travel", 1, rates.travel, `A return visit's travel is never billed again (${SOURCE.contractTerms})`);
    else if (stop.type !== "quote_visit") travel();
  } else {
    switch (stop.type) {
      case "breakdown":
        travel();
        labour(plan !== null && PLAN_INCLUDES[plan].breakdownLabour);
        fittedParts();
        break;
      case "return":
        include("Travel", 1, rates.travel, `A return visit's travel is never billed again (${SOURCE.contractTerms})`);
        labour(plan !== null);
        fittedParts();
        break;
      case "leak_check":
        if (plan) include("Leak check", 1, rates.leakCheck, inPlan);
        else bill("Leak check", 1, rates.leakCheck, `Regulatory leak check, flat rate in ${stop.branch}, ${money(rates.leakCheck)} (${SOURCE.rateCard})`);
        fittedParts();
        break;
      case "preventive":
        if (plan) include("Preventive visit", 1, 0, inPlan);
        else toCheck.push("Preventive visit without a running contract: it has no price on the rate card.");
        fittedParts();
        break;
      case "quote_visit":
        include("Visit before a quote", 1, 0, `Visits before a quote are free (${SOURCE.rateCard})`);
        break;
      case "installation":
        toCheck.push("Installations are billed on their signed quote, not from the report.");
        break;
    }
  }

  const net = lines.reduce((sum, line) => sum + cents(line.total), 0);
  const vat = Math.round(net * VAT_RATE);
  return { stopId: stop.id, lines, totalExclVat: euros(net), vat: euros(vat), totalInclVat: euros(net + vat), covered, toCheck };
}
