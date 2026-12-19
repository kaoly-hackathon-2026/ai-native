import { z } from "zod";
import type { Priority } from "@/lib/types";

/** Why a call goes to a colleague. The model picks the reason; code may also force "not_understood". */
export const HANDOVER_REASONS = ["anger", "dispute", "danger", "off_topic", "commercial", "unknown_caller", "asked_for_a_person", "not_understood"] as const;
export type HandoverReason = (typeof HANDOVER_REASONS)[number];

const id = z.string().trim().min(1).max(40);

/**
 * What a call remembers between two answers. The browser holds it and sends it back, like a phone line holds a caller's number.
 * "trusted" is true only when the number calling is the one on file: a name given aloud opens less.
 */
export const callState = z.object({
  customerId: id.nullable(),
  machineId: id.nullable(),
  trusted: z.boolean(),
  misunderstandings: z.number().int().min(0).max(10),
  loggedMachines: z.array(id.nullable()).max(10),
  handedOver: z.boolean(),
});
export type CallState = z.infer<typeof callState>;

export interface PlacedPart {
  ref: string;
  name: string;
  frenchName: string;
  /** Share of past breakdowns like this one that needed this part, according to the model. */
  score: number;
  /** First names of the branch's technicians whose van carries it. */
  inVansOf: string[];
  warehouse: number;
  otherBranch: number;
}

/** A breakdown the assistant logged, as the office receives it. */
export interface LoggedRequest {
  eventId: string;
  customer: string;
  branch: "Paris" | "Lyon";
  machine: { type: string; brand: string; location: string } | null;
  frenchSymptom: string;
  priority: Priority;
  parts: PlacedPart[];
  /** A visit already planned for this machine, which the caller is told about. */
  plannedVisit: { date: string; slot: string; technician: string | null; confirmed: boolean } | null;
}

export interface Handover {
  reason: HandoverReason;
  /** One or two sentences for the colleague who takes the call. */
  summary: { en: string; fr: string };
}

/** Machine types in French, as Brévane's equipment file names them. The app's data carries the English names. */
export const FRENCH_MACHINE: Record<string, string> = {
  "Cold room": "Chambre froide positive",
  "Freezer room": "Chambre froide négative",
  "Blast chiller": "Cellule de refroidissement",
  "Refrigerated display": "Vitrine réfrigérée",
  "Ice machine": "Machine à glaçons",
  "Refrigerated cabinet": "Armoire réfrigérée",
  "Hood dishwasher": "Lave-vaisselle à capot",
  "Refrigerated prep table": "Saladette",
  "Condensing unit": "Groupe de condensation",
  "Combi oven": "Four mixte",
  "Extraction hood": "Hotte d'extraction",
  "Range cooker": "Fourneau",
};

export const MAX_TOOL_CALLS = 5;
export const MISUNDERSTANDINGS_BEFORE_HANDOVER = 2;
