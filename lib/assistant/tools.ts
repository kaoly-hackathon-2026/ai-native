import "server-only";
import { z } from "zod";
import { TODAY } from "@/lib/clock";
import { allCustomers, allStops, contractsOfCustomer, getMachine, getPart, getTechnician, machinesOfCustomer } from "@/lib/data";
import { PLAN_INCLUDES } from "@/lib/engine/rules";
import { longDate, slotText } from "@/lib/format";
import { locatePart } from "@/lib/parts/locate";
import { predictParts } from "@/lib/parts/predict";
import { addEvent, readEvents } from "@/lib/state";
import type { Customer, LiveEvent, Machine, Plan, Stop, VisitType } from "@/lib/types";
import type { Language } from "@/lib/use-language";
import { fits } from "@/lib/voice/parts";
import { HANDOVER_REASONS, MISUNDERSTANDINGS_BEFORE_HANDOVER, type CallState, type Handover, type LoggedRequest, type PlacedPart } from "./call";
import { accountOf } from "./callers";
import { choosePriority, PRIORITY_WORDS } from "./priority";

export const AUTHOR = "Phone assistant";
const MAX_MACHINES = 20;

/** What one answer may read and change. Tools never take a customer from the model: the account is the call's. */
export interface CallContext {
  state: CallState;
  space: string;
  logged: LoggedRequest[];
  handover: Handover | null;
}

type Result = Record<string, unknown>;
const both = (text: (language: Language) => string) => ({ en: text("en"), fr: text("fr") });
const simplify = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const describe = (m: Machine) => `${m.type}, ${m.brand}, ${m.location}`;

const NOT_IDENTIFIED = { error: "The caller is not identified yet. Ask for the business name and its postcode, then call find_customer." };

/** Conditions des contrats 2026, guaranteed response time of each plan. */
const RESPONSE_TIME: Record<Plan, string> = { Essentiel: "48 business hours", Confort: "24 business hours", Premium: "4 hours for an urgent breakdown" };

const VISIT_WORDS: Record<VisitType, { en: string; fr: string }> = {
  breakdown: { en: "repair of the reported breakdown", fr: "dépannage de la panne signalée" },
  return: { en: "return visit to finish the repair", fr: "retour pour terminer la réparation" },
  preventive: { en: "preventive maintenance visit", fr: "visite d'entretien préventif" },
  leak_check: { en: "regulatory leak check", fr: "contrôle d'étanchéité réglementaire" },
  installation: { en: "installation", fr: "installation" },
  quote_visit: { en: "visit to prepare a quote", fr: "visite pour préparer un devis" },
};

function reason(stop: Stop) {
  const part = stop.type === "return" && stop.expectedPart ? getPart(stop.expectedPart) : null;
  if (!part) return VISIT_WORDS[stop.type];
  return { en: `return visit to fit the part that was ordered (${part.name})`, fr: `retour pour poser la pièce commandée (${part.frenchName})` };
}

const when = (stop: Stop) =>
  both((language) => `${stop.date === TODAY ? (language === "fr" ? "aujourd'hui, " : "today, ") : ""}${longDate(stop.date, language)}, ${slotText(stop.slot, language)}`);

const STATUS_WORDS: Record<Stop["status"], string> = {
  scheduled: "scheduled",
  in_progress: "in progress: the technician has started this visit",
  waiting_for_part: "waiting for the part to be delivered: this date is not confirmed, do not promise it",
};

/** The customer's visits from today on, soonest first, without those already reported in this demo. */
function comingVisits(customer: Customer, events: LiveEvent[]): Stop[] {
  const reported = new Set(events.flatMap((e) => (e.kind === "reported" ? [e.stopId] : [])));
  return allStops()
    .filter((s) => s.customerId === customer.id && s.date >= TODAY && !reported.has(s.id))
    .sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot));
}

function inWords(stop: Stop) {
  const machine = getMachine(stop.machineId);
  return {
    when: when(stop),
    status: STATUS_WORDS[stop.status],
    technician: getTechnician(stop.technicianId)?.firstName ?? "not assigned yet",
    machine: machine ? describe(machine) : "unknown",
    reason: reason(stop),
  };
}

const customerOf = (state: CallState): Customer | null => (state.customerId ? accountOf(state.customerId) : null);

function handOver(context: CallContext, handover: Handover): Result {
  context.state.handedOver = true;
  context.handover = handover;
  return {
    handedOver: true,
    note: `A colleague at the office takes the call from here. Tell the caller in one sentence, without promising a delay.${handover.reason === "danger" ? " First tell them to move away from the danger and to call 112 if anyone is at risk." : ""}`,
  };
}

interface Tool<P extends z.ZodObject> {
  description: string;
  parameters: P;
  run(args: z.infer<P>, context: CallContext): Promise<Result>;
}

/** Ties a tool's arguments to its schema. */
const tool = <P extends z.ZodObject>(definition: Tool<P>) => definition;

const TOOLS = {
  find_customer: tool({
    description: "Finds the account of a caller whose number is not on file, from the business name and its postcode or city. Call it once you have both.",
    parameters: z.object({ name: z.string().describe("Business name, as the caller said it"), postcode_or_city: z.string().describe("Postcode or city of the business") }),
    async run({ name, postcode_or_city }, context) {
      if (context.state.customerId) return { error: "This call is already about one account. Another account cannot be opened from the same call." };
      const words = simplify(name).split(" ").filter(Boolean);
      const place = simplify(postcode_or_city);
      if (!words.length || !place) return { found: false, note: "Ask for the business name and its postcode." };
      const matches = new Set(
        allCustomers()
          .filter((c) => {
            const known = simplify(c.name).split(" ");
            return words.every((w) => known.includes(w)) && (c.postcode === place || simplify(c.city) === place);
          })
          .map((c) => accountOf(c.id)!.id),
      );
      if (matches.size > 1) return { found: false, note: "Several accounts match. Ask for the exact name written on the invoices. Do not list any name." };
      const customer = matches.size === 1 ? accountOf([...matches][0]!) : null;
      if (!customer) return { found: false, note: "No account matches this name and place. Do not guess one. Ask once for the exact name and postcode; if it fails again, hand over with reason unknown_caller." };
      context.state.customerId = customer.id;
      context.state.trusted = false;
      return { found: true, customer: customer.name, city: customer.city };
    },
  }),

  next_visit: tool({
    description: "The caller's coming visits, from Brévane's real schedule: day, time slot, technician's first name, machine and reason. The only source for a date or a time.",
    parameters: z.object({}),
    async run(_, context) {
      const customer = customerOf(context.state);
      if (!customer) return NOT_IDENTIFIED;
      const events = await readEvents(context.space);
      const visits = comingVisits(customer, events).map((s) => ({ ...inWords(s), ...(context.state.machineId ? { isTheMachineOfThisCall: s.machineId === context.state.machineId } : {}) }));
      const waiting = events.filter((e) => e.kind === "breakdown_logged" && e.customerId === customer.id).length;
      return {
        visits,
        requestsLoggedWithoutSlotYet: waiting,
        ...(visits.length ? {} : { note: "No visit is scheduled. Say so. Do not promise or suggest any date or time: the scheduler will call back." }),
      };
    },
  }),

  machines: tool({
    description: "The machines Brévane has on file for the caller, numbered. Use the number in log_request.",
    parameters: z.object({}),
    async run(_, context) {
      const customer = customerOf(context.state);
      if (!customer) return NOT_IDENTIFIED;
      const all = machinesOfCustomer(customer.id);
      return {
        machines: all.slice(0, MAX_MACHINES).map((m, i) => ({
          number: i + 1,
          type: m.type,
          brand: m.brand,
          location: m.location,
          installedIn: m.installedOn?.slice(0, 4) ?? "unknown",
          ...(m.id === context.state.machineId ? { isTheMachineOfThisCall: true } : {}),
        })),
        ...(all.length > MAX_MACHINES ? { note: `${all.length - MAX_MACHINES} more machines are not listed.` } : {}),
      };
    },
  }),

  contract: tool({
    description: "The caller's maintenance contracts: plan, dates, and what a breakdown visit includes.",
    parameters: z.object({}),
    async run(_, context) {
      const customer = customerOf(context.state);
      if (!customer) return NOT_IDENTIFIED;
      if (!context.state.trusted) return { error: "Contract details are only given when the call comes from the number on file. Say so, and offer to hand over to a colleague." };
      const machines = machinesOfCustomer(customer.id);
      const contracts = contractsOfCustomer(customer.id).map((c) => ({
        plan: c.plan,
        status: c.status,
        from: longDate(c.startsOn),
        until: c.endsOn ? longDate(c.endsOn) : "no end date",
        machinesCovered: machines.filter((m) => m.contractId === c.id).length,
        breakdownVisit: {
          travel: "included",
          labour: PLAN_INCLUDES[c.plan].breakdownLabour ? "included" : "billed",
          parts: PLAN_INCLUDES[c.plan].parts ? "included" : "billed",
          guaranteedResponse: RESPONSE_TIME[c.plan],
        },
      }));
      return {
        contracts,
        note: contracts.length
          ? "Only a contract with status active applies today. Renewals, prices and changes go to a colleague: hand over with reason commercial."
          : "No contract on file: visits are billed at the standard rates. Do not quote any amount.",
      };
    },
  }),

  log_request: tool({
    description:
      "Logs a breakdown for the office and chooses the parts to load. Call it as soon as you know what is wrong and, when the caller has several machines, which one. Report only what the caller said: unknown is false.",
    parameters: z.object({
      machine: z.number().int().nullable().describe("Number of the machine in the list from machines. null when it is the machine of this call, or when it cannot be told"),
      symptom_fr: z.string().describe("What is wrong, in the caller's own words, in French. Translate if they spoke English. No interpretation"),
      cooling_lost: z.boolean().describe("A refrigerated machine no longer keeps its temperature"),
      goods_at_risk: z.boolean().describe("Food or merchandise is inside and may be lost"),
      service_stopped: z.boolean().describe("The kitchen or the shop cannot serve customers because of it"),
      machine_unusable: z.boolean().describe("The machine cannot be used at all"),
    }),
    async run(said, context) {
      const customer = customerOf(context.state);
      if (!customer) return NOT_IDENTIFIED;
      const owned = machinesOfCustomer(customer.id);
      const machine = said.machine === null ? owned.find((m) => m.id === context.state.machineId) : owned[said.machine - 1];
      if (said.machine !== null && !machine) return { error: "This machine number is not in the list. Call machines and use one of its numbers, or null." };
      const machineId = machine?.id ?? null;
      if (context.state.loggedMachines.includes(machineId)) return { alreadyLogged: true, note: "This request is already logged. Do not log it again." };

      const symptom = said.symptom_fr.trim().slice(0, 600);
      if (!symptom) return { error: "symptom_fr is empty." };
      const priority = choosePriority({ coolingLost: said.cooling_lost, goodsAtRisk: said.goods_at_risk, serviceStopped: said.service_stopped, machineUnusable: said.machine_unusable });
      const parts: PlacedPart[] = machine
        ? predictParts({ symptom, type: machine.type, brand: machine.brand }, 10).flatMap(({ ref, score }) => {
            const place = locatePart(ref, customer.branch);
            if (!place || !fits(place.part, machine)) return [];
            return [{ ref, name: place.part.name, frenchName: place.part.frenchName, score, inVansOf: place.carriedBy.map((t) => t.firstName), warehouse: place.warehouse, otherBranch: place.otherBranch }];
          }).slice(0, 3)
        : [];

      const planned = machine ? (comingVisits(customer, await readEvents(context.space)).find((s) => s.machineId === machine.id) ?? null) : null;
      const event = await addEvent(context.space, AUTHOR, { kind: "breakdown_logged", customerId: customer.id, machineId, symptom, priority, parts: parts.map((p) => p.ref) });
      context.state.loggedMachines.push(machineId);
      context.logged.push({
        eventId: event.id,
        customer: customer.name,
        branch: customer.branch,
        machine: machine ? { type: machine.type, brand: machine.brand, location: machine.location } : null,
        frenchSymptom: symptom,
        priority,
        parts,
        plannedVisit: planned && { date: planned.date, slot: planned.slot, technician: getTechnician(planned.technicianId)?.firstName ?? null, confirmed: planned.status !== "waiting_for_part" },
      });
      if (planned) {
        return {
          logged: true,
          visitAlreadyPlannedForThisMachine: inWords(planned),
          note: "A visit is already planned for this machine. Tell the caller when, who and why, and that what they just said is passed on to the technician. Give no other date or time.",
        };
      }
      return {
        logged: true,
        machine: machine ? describe(machine) : "not identified: the scheduler will ask",
        treatedAs: PRIORITY_WORDS[priority],
        note: "Tell the caller it is logged and how it is treated. No time slot exists yet: the scheduler confirms one. Do not give a date or a time. The technician leaves with the likely parts: do not name them.",
      };
    },
  }),

  hand_over: tool({
    description:
      "Passes the call to a colleague at the office. Use it for an angry caller, a disputed invoice or visit, a danger, a request that is not about Brévane's service, anything about prices, discounts or contracts to sign, a caller who cannot be identified, or a caller who asks for a person.",
    parameters: z.object({
      reason: z.enum(HANDOVER_REASONS),
      summary_en: z.string().describe("One or two sentences in English for the colleague: who is calling and what they need"),
      summary_fr: z.string().describe("The same summary in French"),
    }),
    async run({ reason, summary_en, summary_fr }, context) {
      return handOver(context, { reason, summary: { en: summary_en.trim().slice(0, 400), fr: summary_fr.trim().slice(0, 400) } });
    },
  }),

  did_not_understand: tool({
    description: "Call it each time you cannot understand what the caller means, before asking them to say it another way.",
    parameters: z.object({}),
    async run(_, context) {
      context.state.misunderstandings += 1;
      if (context.state.misunderstandings < MISUNDERSTANDINGS_BEFORE_HANDOVER) return { note: "Ask the caller once to say it another way, in one short sentence." };
      return handOver(context, { reason: "not_understood", summary: { en: "The assistant did not understand the caller twice in a row.", fr: "L'assistant n'a pas compris le client deux fois de suite." } });
    },
  }),
};

export type ToolName = keyof typeof TOOLS;

/** The tools as the provider expects them. */
export const toolDefinitions = Object.entries(TOOLS).map(([name, { description, parameters }]) => ({
  type: "function" as const,
  function: { name, description, parameters: z.toJSONSchema(parameters) as Record<string, unknown> },
}));

/** Runs one tool call of the model. Unknown names and wrong arguments are answered, never executed. */
export async function runTool(name: string, rawArguments: unknown, context: CallContext): Promise<Result> {
  if (!Object.hasOwn(TOOLS, name)) return { error: "This tool does not exist." };
  const { parameters, run } = TOOLS[name as ToolName] as unknown as Tool<z.ZodObject>;
  let input = rawArguments;
  if (typeof input === "string") {
    try {
      input = JSON.parse(input || "{}");
    } catch {
      return { error: "The arguments are not valid JSON." };
    }
  }
  const parsed = parameters.safeParse(input ?? {});
  if (!parsed.success) return { error: `Wrong arguments: ${parsed.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}` };
  if (context.state.handedOver) return { error: "The call is already handed over. Say goodbye in one sentence." };
  return run(parsed.data, context);
}
