import "server-only";
import { z } from "zod";
import { TODAY } from "@/lib/clock";
import { allCustomers, allStops, contractsOfCustomer, getCustomer, getMachine, getTechnician, machinesOfCustomer } from "@/lib/data";
import { isRunning } from "@/lib/engine/rules";
import { predictParts } from "@/lib/parts/predict";
import { whereIs } from "@/lib/parts/where";
import { addEvent, readEvents } from "@/lib/state";
import { longDate } from "@/lib/format";
import type { Customer, LiveEvent, Machine, Plan, Priority, Stop } from "@/lib/types";
import type { Language } from "@/lib/use-language";
import type { Call, HandoverReason } from "./calls";

const simplify = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const FILLER = new Set(["le", "la", "les", "l", "de", "du", "des", "d", "the", "restaurant", "societe", "sarl", "sas", "et", "and"]);

/** The account itself, when this one is a Sellsy duplicate: visits and stops point to the original. */
const original = (customer: Customer) => (customer.duplicateOf ? (getCustomer(customer.duplicateOf) ?? customer) : customer);

/** Business name and postcode or town, as the call centre checks them today. Only an exact single match counts. */
export function findCustomer(name: string, place: string): Customer[] {
  const words = simplify(name).split(" ").filter((w) => w && !FILLER.has(w));
  const where = simplify(place);
  if (!words.length || !where) return [];
  const found = allCustomers().filter((c) => {
    const own = new Set(simplify(c.name).split(" "));
    return words.every((w) => own.has(w)) && (c.postcode === place.replace(/\s/g, "") || simplify(c.city) === where);
  });
  return [...new Map(found.map((c) => [original(c).id, original(c)])).values()];
}

/** The customer's machines in a stable order, so "number 2" means the same machine all call long. */
export const machinesOf = (customerId: string) => [...machinesOfCustomer(customerId)].sort((a, b) => a.type.localeCompare(b.type) || a.id.localeCompare(b.id));

export const machineWords = (machine: Machine) => `${machine.type}, ${machine.brand}, ${machine.location}`;

/** What changed today in this demo space: visits reported, stops moved to another technician. */
function upcomingStops(customerId: string, events: LiveEvent[]): (Stop & { done: boolean })[] {
  const reported = new Set(events.flatMap((e) => (e.kind === "reported" ? [e.stopId] : [])));
  const moved = new Map(events.flatMap((e) => (e.kind === "stops_grouped" ? e.stopIds.map((id) => [id, e] as const) : [])));
  return allStops()
    .filter((s) => s.customerId === customerId && s.date >= TODAY)
    .map((s) => {
      const group = moved.get(s.id);
      return { ...s, ...(group ? { date: group.date, technicianId: group.technicianId } : {}), done: reported.has(s.id) };
    })
    .sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot));
}

const VISIT: Record<Stop["type"], string> = {
  breakdown: "breakdown repair",
  return: "return visit to finish a repair",
  preventive: "preventive maintenance",
  leak_check: "leak check",
  installation: "installation",
  quote_visit: "visit for a quote",
};

/** Procédure dépannage 2019: P1 same day, P2 within 24 hours, P3 planned. */
const PRIORITY: Record<Impact, Priority> = { goods_at_risk: "P1", service_stopped: "P1", impaired: "P2", minor: "P3" };
const PRIORITY_MEANING: Record<Priority, string> = {
  P1: "urgent: our procedure aims for a visit the same day",
  P2: "a disruptive breakdown: our procedure aims for a visit within 24 hours",
  P3: "not urgent: a visit will be planned",
};
/** Contract terms 2026: guaranteed response time. */
const RESPONSE: Record<Plan, string> = { Essentiel: "48 business hours", Confort: "24 business hours", Premium: "4 hours for an urgent breakdown" };
const INCLUDED: Record<Plan, string> = {
  Essentiel: "travel included; labour and parts billed",
  Confort: "travel and labour included; parts billed",
  Premium: "travel, labour and parts included",
};

const impact = z.enum(["goods_at_risk", "service_stopped", "impaired", "minor"]);
type Impact = z.infer<typeof impact>;

const SCHEMAS = {
  find_customer: z.object({
    business_name: z.string().min(1).max(120).describe("Name of the caller's business, as they say it"),
    postcode_or_town: z.string().min(1).max(60).describe("Postcode or town of the business"),
  }),
  get_next_visit: z.object({}),
  get_machines: z.object({}),
  get_contract: z.object({}),
  log_breakdown: z.object({
    machine_number: z.number().int().nullable().describe("Number from get_machines, or null when it is not clear yet"),
    caller_said_which: z.boolean().describe("true when the caller's words name which machine it is, by its place (in any language: \"arrière-boutique\" is \"back of shop\") or its brand, or it is their only one of its kind. false when you picked it yourself"),
    caller_words: z.string().min(1).max(600).describe("The caller's description of the problem, in their own words and language"),
    french_description: z.string().min(1).max(300).describe("The problem in short spoken French, as a French restaurant owner would say it"),
    impact: impact.describe("goods_at_risk: no more cold with food inside. service_stopped: the kitchen cannot work. impaired: works badly. minor: noise, small issue"),
  }),
  could_not_understand: z.object({}),
  hand_over: z.object({ reason: z.enum(["angry", "dispute", "danger", "off_topic", "asked_for_human"]) }),
} as const;

export type ToolName = keyof typeof SCHEMAS;

const DESCRIPTIONS: Record<ToolName, string> = {
  find_customer: "Recognise the caller's business when the number is unknown. Needed before anything about an account.",
  get_next_visit: "The caller's next scheduled visits: day, time slot, technician's first name, reason. Also breakdowns already logged today.",
  get_machines: "The caller's machines, numbered, with brand, place and contract.",
  get_contract: "The caller's maintenance contracts: plan, status, end date, response time, what is included.",
  log_breakdown: "Log a breakdown for the office, with its priority, and choose the parts to bring.",
  could_not_understand: "Call when you cannot understand what the caller wants.",
  hand_over: "Transfer the call to a person: angry caller, dispute about an invoice or price, danger, off-topic request, or the caller asks for a person.",
};

export const TOOLS = (Object.keys(SCHEMAS) as ToolName[]).map((name) => ({
  type: "function" as const,
  function: { name, description: DESCRIPTIONS[name], parameters: z.toJSONSchema(SCHEMAS[name]) as Record<string, unknown> },
}));

type Result = Record<string, unknown>;

const NOT_IDENTIFIED: Result = { error: "The caller's business is not recognised yet. Ask for its name and postcode or town, then use find_customer." };

/** "13:30" said aloud: "1:30 pm", or "13 h 30". */
function hour(time: string, language: Language): string {
  const [h, m] = time.split(":").map(Number) as [number, number];
  if (language === "fr") return `${h} h${m ? ` ${String(m).padStart(2, "0")}` : ""}`;
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, "0")}` : ""} ${h < 12 ? "am" : "pm"}`;
}

/** The day and slot in the words the assistant says: the model repeats them rather than reading a time itself. */
export function spokenSlot(date: string, slot: string, language: Language): string {
  const [from = "", to = ""] = slot.split("-");
  const days = Math.round((Date.parse(date) - Date.parse(TODAY)) / 86_400_000);
  const day =
    days === 0 ? (language === "fr" ? "aujourd'hui" : "today")
    : days === 1 ? (language === "fr" ? "demain" : "tomorrow")
    : longDate(date, language);
  return language === "fr" ? `${day} entre ${hour(from, "fr")} et ${hour(to, "fr")}` : `${day} between ${hour(from, "en")} and ${hour(to, "en")}`;
}

function nextVisit(customer: Customer, events: LiveEvent[], language: Language): Result {
  const visits = upcomingStops(customer.id, events).map((s) => {
    const technician = getTechnician(s.technicianId);
    const machine = getMachine(s.machineId);
    const state = s.done
      ? "the technician has finished and sent the report"
      : s.status === "in_progress"
        ? "the technician is on site now"
        : s.status === "waiting_for_part"
          ? "planned, but waiting for a part: the date is not confirmed yet"
          : "confirmed";
    return { when: spokenSlot(s.date, s.slot, language), technician_first_name: technician?.firstName ?? null, reason: VISIT[s.type], machine: machine ? machineWords(machine) : null, state };
  });
  const logged = events.filter((e) => e.kind === "breakdown_logged" && e.customerId === customer.id);
  return {
    visits,
    breakdowns_logged_today_without_slot: logged.length,
    ...(visits.length ? {} : { note: "No visit is scheduled. Say so, and promise no date." }),
  };
}

async function logBreakdown(space: string, call: Call, customer: Customer, args: z.infer<(typeof SCHEMAS)["log_breakdown"]>): Promise<Result> {
  const machines = machinesOf(customer.id);
  const scanned = call.machineId ? getMachine(call.machineId) : null;
  let machine = scanned ?? (args.machine_number !== null ? (machines[args.machine_number - 1] ?? null) : null);
  if (!machine && machines.length === 1) machine = machines[0]!;

  // The code, not the model, decides whether the machine is clear: a guess between two alike would send the wrong parts.
  const alike = machine ? machines.filter((m) => m.type === machine!.type) : machines;
  const unclear = !scanned && alike.length > 1 && (!machine || !args.caller_said_which);
  if (unclear && !call.askedWhichMachine) {
    call.askedWhichMachine = true;
    return {
      status: "need_machine",
      options: alike.map((m) => ({ number: machines.indexOf(m) + 1, machine: machineWords(m) })),
      instruction: "If the caller's words already name one of these, log it again now with its number and caller_said_which true. Otherwise ask once which one it is, by its place. If they do not know, log it with machine_number null.",
    };
  }
  if (unclear && !args.caller_said_which) machine = null;
  if (call.logged.some((l) => l.machine === (machine?.id ?? null))) return { status: "already_logged", instruction: "It is already logged in this call. Do not log it again." };

  const priority = PRIORITY[args.impact];
  const next = upcomingStops(customer.id, []).find((s) => !machine || s.machineId === machine.id);
  const parts = machine
    ? predictParts({ symptom: args.french_description, type: machine.type, brand: machine.brand }).flatMap(({ ref }) => whereIs(ref, customer.branch, next?.technicianId ?? null) ?? [])
    : [];
  const event = await addEvent(space, "Phone assistant", {
    kind: "breakdown_logged",
    customerId: customer.id,
    machineId: machine?.id ?? null,
    symptom: args.caller_words,
    priority,
    parts: parts.map((p) => p.ref),
  });
  call.logged.push({ eventId: event.id, machine: machine?.id ?? null, priority, parts });

  const contract = machine?.contractId ? contractsOfCustomer(customer.id).find((c) => c.id === machine.contractId && isRunning(c, TODAY)) : undefined;
  return {
    status: "logged",
    priority: PRIORITY_MEANING[priority],
    contract_response_time: contract ? RESPONSE[contract.plan] : "no maintenance contract on this machine",
    likely_parts_prepared: parts.length,
    instruction: "Tell the caller it is logged, how urgent it is, and that the scheduler will call back with a time. Never say when the visit or the call back will be.",
  };
}

/** Runs one tool for this call. Only ever reads the recognised customer's own data. */
export async function runTool(space: string, call: Call, name: string, rawArguments: string): Promise<Result> {
  if (!(name in SCHEMAS)) return { error: `Unknown tool ${name}.` };
  const tool = name as ToolName;
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawArguments || "{}");
  } catch {
    return { error: "The arguments are not valid JSON." };
  }
  const args = SCHEMAS[tool].safeParse(parsed);
  if (!args.success) return { error: `Invalid arguments: ${args.error.issues.map((i) => i.message).join("; ")}` };

  if (tool === "hand_over") {
    call.ended = (args.data as { reason: HandoverReason }).reason;
    return { status: "transferring" };
  }
  if (tool === "could_not_understand") {
    call.misunderstood += 1;
    if (call.misunderstood >= 2) call.ended = "not_understood";
    return call.ended ? { status: "transferring" } : { instruction: "Ask the caller, once, to say it again in other words." };
  }
  if (tool === "find_customer") {
    const { business_name, postcode_or_town } = args.data as z.infer<(typeof SCHEMAS)["find_customer"]>;
    const found = findCustomer(business_name, postcode_or_town);
    if (call.customerId) {
      const same = found.length === 1 && found[0]!.id === call.customerId;
      return same
        ? { status: "already_recognised" }
        : { error: "The caller is already recognised as another business. Never give any information about another business. Say you can only help with their own account." };
    }
    if (found.length !== 1) {
      call.failedIdentifications += 1;
      if (call.failedIdentifications >= 2) call.ended = "unknown_caller";
      if (call.ended) return { status: "transferring" };
      return { status: found.length ? "several_match" : "not_found", instruction: "Ask the caller to check the business name and postcode, once." };
    }
    call.customerId = found[0]!.id;
    return { status: "recognised", business: found[0]!.name, town: found[0]!.city, branch: found[0]!.branch };
  }

  const customer = call.customerId ? getCustomer(call.customerId) : null;
  if (!customer) return NOT_IDENTIFIED;

  switch (tool) {
    case "get_next_visit":
      return nextVisit(customer, await readEvents(space), call.language);
    case "get_machines":
      return {
        machines: machinesOf(customer.id).map((m, i) => ({
          number: i + 1,
          machine: machineWords(m),
          installed: m.installedOn?.slice(0, 4) ?? "unknown",
          under_contract: !!m.contractId && contractsOfCustomer(customer.id).some((c) => c.id === m.contractId && isRunning(c, TODAY)),
          ...(m.id === call.machineId ? { the_caller_scanned_it: true } : {}),
        })),
      };
    case "get_contract":
      return {
        contracts: contractsOfCustomer(customer.id).map((c) => ({
          plan: c.plan,
          status: isRunning(c, TODAY) && c.status === "active" ? "active" : c.status,
          ends: c.endsOn,
          next_renewal: c.nextRenewalOn,
          guaranteed_response_time: RESPONSE[c.plan],
          included: INCLUDED[c.plan],
          machines_covered: machinesOfCustomer(customer.id).filter((m) => m.contractId === c.id).length,
        })),
      };
    case "log_breakdown":
      return logBreakdown(space, call, customer, args.data as z.infer<(typeof SCHEMAS)["log_breakdown"]>);
  }
}
