import type { Priority } from "@/lib/types";

/** What the caller said about the breakdown. The model fills these in; it never chooses the priority. */
export interface BreakdownFacts {
  coolingLost: boolean;
  goodsAtRisk: boolean;
  serviceStopped: boolean;
  machineUnusable: boolean;
}

/**
 * Brévane's breakdown procedure (2019, still in force):
 * P1 loss of cooling with merchandise, or kitchen shut down during service. P2 disruptive fault. P3 everything else.
 */
export function choosePriority({ coolingLost, goodsAtRisk, serviceStopped, machineUnusable }: BreakdownFacts): Priority {
  if ((coolingLost && goodsAtRisk) || serviceStopped) return "P1";
  if (coolingLost || machineUnusable) return "P2";
  return "P3";
}

/** The procedure's targets. They are targets, not appointments: the assistant never turns them into a slot. */
export const PRIORITY_WORDS: Record<Priority, { en: string; fr: string }> = {
  P1: { en: "urgent, the target is a visit the same day", fr: "urgent, l'objectif est un passage dans la journée" },
  P2: { en: "to be handled quickly, the target is within 24 hours", fr: "à traiter rapidement, l'objectif est sous 24 heures" },
  P3: { en: "not urgent, it will be scheduled with the next visits", fr: "non urgent, ce sera planifié avec les prochains passages" },
};
