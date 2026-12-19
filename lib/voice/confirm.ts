import "server-only";
import { z } from "zod";
import { getMachine, getPart } from "@/lib/data";
import { addEvent, readEvents } from "@/lib/state";
import type { LiveEvent, Report, Stop } from "@/lib/types";
import { billReport } from "./bill";
import { fits } from "./parts";

/** A report as the technician confirms it, after any correction on screen. */
export const confirmedReport = z.object({
  transcript: z.string().trim().min(1).max(16_000),
  machineId: z.string().max(40).nullable(),
  outcome: z.enum(["resolved", "part_needed", "unresolved", "quote_needed", "customer_absent"]),
  durationMin: z.number().int().min(1).max(1440).nullable(),
  parts: z.array(z.object({ ref: z.string().max(40).nullable(), quote: z.string().max(300), quantity: z.number().positive().max(100) })).max(20),
  nextStep: z.string().max(600).nullable(),
  question: z.string().max(400).nullable(),
});

/** The browser may correct a report, not invent a machine or a part. */
export function isPossible(report: Report, stop: Stop): boolean {
  const machine = report.machineId ? getMachine(report.machineId) : null;
  if (report.machineId && machine?.customerId !== stop.customerId) return false;
  return report.parts.every(({ ref }) => {
    if (!ref) return true;
    const part = getPart(ref);
    return !!part && (!machine || fits(part, machine));
  });
}

/** Saves the report with an invoice calculated here. Sent twice because of poor signal, it is saved once. */
export async function saveReport(space: string, author: string, stop: Stop, report: Report, signature?: string): Promise<LiveEvent> {
  const last = (await readEvents(space)).findLast((e) => e.kind === "reported" && e.stopId === stop.id);
  if (last?.kind === "reported" && JSON.stringify(confirmedReport.parse(last.report)) === JSON.stringify(report) && last.signature === signature) return last;
  return addEvent(space, author, { kind: "reported", stopId: stop.id, report, invoice: billReport(stop, report), ...(signature ? { signature } : {}) });
}
