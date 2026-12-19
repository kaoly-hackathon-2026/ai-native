import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).max(max);
const id = text(40);

/**
 * Events a browser may write by itself.
 * "reported" is left out on purpose: it carries an invoice, so only /api/report saves it, after calculating on the server.
 */
export const clientEvent = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("suggestion_answered"),
    stopId: id,
    suggestion: z.object({
      kind: z.enum(["replacement", "win_back_contract", "contract", "leak_check"]),
      title: text(200),
      reason: text(400),
      indicativeAmount: z.number().nonnegative().nullable(),
    }),
    answer: z.enum(["interested", "not_now"]),
  }),
  z.object({
    kind: z.literal("breakdown_logged"),
    customerId: id,
    machineId: id.nullable(),
    symptom: text(600),
    priority: z.enum(["P1", "P2", "P3"]),
    parts: z.array(id).max(5),
  }),
  z.object({
    kind: z.literal("return_scheduled"),
    stopId: id,
  }),
  z.object({
    kind: z.literal("breakdown_scheduled"),
    loggedId: id,
    customerId: id,
    machineId: id.nullable(),
    priority: z.enum(["P1", "P2", "P3"]),
    branch: z.enum(["Paris", "Lyon"]),
    technicianId: id,
    date: z.iso.date(),
    slot: z.enum(["08:00-10:00", "10:00-12:00", "13:30-15:30", "15:30-17:30"]),
  }),
  z.object({
    kind: z.literal("trip_checked"),
    stopId: id,
    answer: z.enum(["keep", "already_done"]),
  }),
  z.object({
    kind: z.literal("stops_grouped"),
    stopIds: z.array(id).min(2).max(8),
    date: z.iso.date(),
    technicianId: id,
  }),
  z.object({
    kind: z.literal("draft_reviewed"),
    draftId: id,
    action: z.enum(["approved", "edited", "dismissed"]),
    text: z.string().max(4000).nullable(),
  }),
]);

export type ClientEvent = z.infer<typeof clientEvent>;

export const eventRequest = z.object({ author: text(60), event: clientEvent });

/** Name of a demo space. "stage" is the one shared during the final. */
export const SPACE_NAME = /^[a-z0-9-]{1,40}$/;
