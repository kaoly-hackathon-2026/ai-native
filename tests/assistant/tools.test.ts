import { beforeEach, describe, expect, it } from "vitest";
import { AiUnavailable } from "@/lib/ai";
import { MAX_TOOL_CALLS, type CallState } from "@/lib/assistant/call";
import { accountOf, callFromLabel, exampleCallers, newCall } from "@/lib/assistant/callers";
import { clockTimes, converse, type AskModel, type ModelToolCall } from "@/lib/assistant/converse";
import { choosePriority } from "@/lib/assistant/priority";
import { AUTHOR, runTool, type CallContext } from "@/lib/assistant/tools";
import { allCustomers, allStops, getMachine, getPart, getStop, getTechnician, machinesOfCustomer } from "@/lib/data";
import { readEvents, resetSpace } from "@/lib/state";

const SPACE = "assistant-tests";
const lyon = getStop("PLAN-2026-0012")!;
const paris = getStop("PLAN-2026-0064")!;

const callOf = (customerId: string | null, more: Partial<CallState> = {}): CallContext => ({
  state: { ...newCall(customerId ? { customer: accountOf(customerId)!, trusted: true } : null), ...more },
  space: SPACE,
  logged: [],
  handover: null,
});

const uses = (name: string, args: Record<string, unknown> = {}): ModelToolCall => ({ id: name, function: { name, arguments: JSON.stringify(args) } });

/** A model that follows a script: each step is the tools to call, or the words to say. */
function scripted(...steps: (ModelToolCall[] | string)[]): AskModel {
  let step = 0;
  return async () => {
    const now = steps[Math.min(step++, steps.length - 1)]!;
    return typeof now === "string" ? { text: now, toolCalls: [] } : { text: "", toolCalls: now };
  };
}

describe("the assistant's tools", () => {
  beforeEach(() => resetSpace(SPACE));

  it("gives the real slot, first name and reason, in Lyon and in Paris", async () => {
    for (const stop of [lyon, paris]) {
      const { visits } = (await runTool("next_visit", {}, callOf(stop.customerId))) as { visits: { when: { en: string; fr: string }; technician: string; reason: { en: string } }[] };
      const [start, finish] = stop.slot.split("-");
      expect(visits[0]!.when.en).toContain(`${start} to ${finish}`);
      expect(visits[0]!.when.fr).toContain("aujourd'hui");
      expect(visits[0]!.technician).toBe(getTechnician(stop.technicianId)!.firstName);
      expect(visits[0]!.reason.en).toContain(getPart(stop.expectedPart!)!.name);
    }
  });

  it("says that nothing is scheduled, and to promise nothing", async () => {
    const withVisit = new Set(allStops().map((s) => s.customerId));
    const quiet = allCustomers().find((c) => !c.duplicateOf && !withVisit.has(c.id))!;
    const result = await runTool("next_visit", {}, callOf(quiet.id));
    expect(result).toMatchObject({ visits: [] });
    expect(result.note).toMatch(/Do not promise/);
  });

  it("gives nothing until the caller is identified, and never opens a second account", async () => {
    const unknown = callOf(null);
    for (const tool of ["next_visit", "machines", "contract"]) expect(await runTool(tool, {}, unknown)).toHaveProperty("error");
    expect(await runTool("log_request", { machine: null, symptom_fr: "plus de froid", cooling_lost: true, goods_at_risk: true, service_stopped: false, machine_unusable: true }, unknown)).toHaveProperty("error");
    expect(await readEvents(SPACE)).toEqual([]);

    expect(await runTool("find_customer", { name: "Restaurant Qui N'existe Pas", postcode_or_city: "75001" }, unknown)).toMatchObject({ found: false });
    expect(unknown.state.customerId).toBeNull();

    const real = accountOf(lyon.customerId)!;
    expect(await runTool("find_customer", { name: real.name, postcode_or_city: "00000" }, unknown)).toMatchObject({ found: false });
    expect(await runTool("find_customer", { name: real.name.toUpperCase(), postcode_or_city: real.postcode }, unknown)).toMatchObject({ found: true });
    expect(unknown.state).toMatchObject({ customerId: real.id, trusted: false });

    const other = accountOf(paris.customerId)!;
    expect(await runTool("find_customer", { name: other.name, postcode_or_city: other.postcode }, unknown)).toHaveProperty("error");
    expect(unknown.state.customerId).toBe(real.id);
  });

  it("keeps contract details for the number on file", async () => {
    expect(await runTool("contract", {}, callOf(paris.customerId, { trusted: false }))).toHaveProperty("error");
    const { contracts } = (await runTool("contract", {}, callOf(paris.customerId))) as { contracts: { plan: string; breakdownVisit: { labour: string } }[] };
    expect(contracts).toContainEqual(expect.objectContaining({ plan: "Essentiel", breakdownVisit: expect.objectContaining({ labour: "billed", parts: "billed" }) }));
  });

  it("logs a breakdown once, with a priority and parts chosen by code", async () => {
    const context = callOf(lyon.customerId);
    const machine = getMachine(lyon.machineId)!;
    const number = machinesOfCustomer(lyon.customerId).indexOf(machine) + 1;
    const said = { machine: number, symptom_fr: "la machine fait de l'eau au lieu de glaçons", cooling_lost: false, goods_at_risk: false, service_stopped: false, machine_unusable: true };

    const result = await runTool("log_request", said, context);
    // A return visit is already planned for this machine: the caller hears about it, and the office still gets the new symptom.
    expect(result).toMatchObject({ logged: true, visitAlreadyPlannedForThisMachine: { technician: getTechnician(lyon.technicianId)!.firstName } });
    expect(JSON.stringify(result)).not.toMatch(/[A-Z]{4,5}-[A-Z]{3}-\d{3}|P[123]\b/);

    const [request] = context.logged;
    expect(request).toMatchObject({ priority: "P2", branch: "Lyon", machine: { type: machine.type, brand: machine.brand }, plannedVisit: { date: lyon.date, slot: lyon.slot, confirmed: true } });
    expect(request!.parts).toHaveLength(3);
    for (const part of request!.parts) expect([null, machine.brand]).toContain(getPart(part.ref)!.brand);

    expect(await readEvents(SPACE)).toMatchObject([{ kind: "breakdown_logged", author: AUTHOR, customerId: lyon.customerId, machineId: machine.id, priority: "P2", parts: request!.parts.map((p) => p.ref) }]);
    expect(await runTool("log_request", said, context)).toMatchObject({ alreadyLogged: true });
    expect(await readEvents(SPACE)).toHaveLength(1);
    expect(await runTool("log_request", { ...said, machine: 999 }, context)).toHaveProperty("error");
  });

  it("knows the machine when the call comes from a QR label", async () => {
    const machine = getMachine(lyon.machineId)!;
    const label = callFromLabel(machine.token)!;
    const context: CallContext = { state: newCall({ ...label, trusted: false }), space: SPACE, logged: [], handover: null };
    await runTool("log_request", { machine: null, symptom_fr: "plus de glaçons", cooling_lost: false, goods_at_risk: false, service_stopped: false, machine_unusable: true }, context);
    expect(context.logged[0]!.machine).toMatchObject({ type: machine.type });
    expect(callFromLabel("not-a-label")).toBeNull();
  });

  it("follows Brévane's procedure for priorities", () => {
    const none = { coolingLost: false, goodsAtRisk: false, serviceStopped: false, machineUnusable: false };
    expect(choosePriority({ ...none, coolingLost: true, goodsAtRisk: true })).toBe("P1");
    expect(choosePriority({ ...none, serviceStopped: true })).toBe("P1");
    expect(choosePriority({ ...none, coolingLost: true })).toBe("P2");
    expect(choosePriority({ ...none, machineUnusable: true })).toBe("P2");
    expect(choosePriority({ ...none, goodsAtRisk: true })).toBe("P3");
    expect(choosePriority(none)).toBe("P3");
  });

  it("hands over after two misunderstandings, then runs nothing more", async () => {
    const context = callOf(lyon.customerId);
    expect(await runTool("did_not_understand", {}, context)).not.toHaveProperty("handedOver");
    expect(await runTool("did_not_understand", {}, context)).toMatchObject({ handedOver: true });
    expect(context.handover).toMatchObject({ reason: "not_understood" });
    expect(await runTool("next_visit", {}, context)).toHaveProperty("error");
  });

  it("answers unknown tools and wrong arguments without running anything", async () => {
    const context = callOf(lyon.customerId);
    expect(await runTool("delete_everything", {}, context)).toHaveProperty("error");
    expect(await runTool("hand_over", { reason: "because", summary_en: "x", summary_fr: "x" }, context)).toHaveProperty("error");
    expect(await runTool("hand_over", "{not json", context)).toHaveProperty("error");
    expect(context.state.handedOver).toBe(false);
  });

  it("offers callers from both branches, from the schedule", () => {
    const callers = exampleCallers();
    expect(callers.map((c) => c.branch).sort()).toEqual(["Lyon", "Lyon", "Paris", "Paris"]);
    expect(callers.map((c) => c.customerId)).toContain(lyon.customerId);
  });
});

describe("one answer of the assistant", () => {
  beforeEach(() => resetSpace(SPACE));
  const input = (text: string) => ({ lines: [{ role: "caller" as const, text }], state: newCall({ customer: accountOf(lyon.customerId)!, trusted: true }), space: SPACE });

  it("returns the model's words with what the tools changed", async () => {
    const turn = await converse(input("Quand passe le technicien ?"), scripted([uses("next_visit")], "Laurent passe aujourd'hui entre 13h30 et 15h30."));
    expect(turn).toMatchObject({ reply: "Laurent passe aujourd'hui entre 13h30 et 15h30.", toolsUsed: ["next_visit"], logged: [], handover: null });
  });

  it("refuses a time that is not in the schedule", async () => {
    await expect(converse(input("Quand passe le technicien ?"), scripted("Il passe à 16h45."))).rejects.toBeInstanceOf(AiUnavailable);
    await expect(converse(input("Quand passe le technicien ?"), scripted([uses("next_visit")], "He comes between 1:30 pm and 3:30 pm."))).resolves.toBeTruthy();
    await expect(converse(input("Vous pouvez venir à 16h45 ?"), scripted("Je note votre demande pour 16h45, le planificateur confirmera."))).resolves.toBeTruthy();
  });

  it(`runs at most ${MAX_TOOL_CALLS} tools per answer`, async () => {
    const many = Array.from({ length: 4 }, () => uses("machines"));
    const turn = await converse(input("?"), scripted(many, many, "Voilà."));
    expect(turn.toolsUsed).toHaveLength(MAX_TOOL_CALLS);
  });

  it("hands the call over when the model asks", async () => {
    const turn = await converse(input("Passez-moi quelqu'un"), scripted([uses("hand_over", { reason: "asked_for_a_person", summary_en: "Wants a person.", summary_fr: "Veut une personne." })], "Je vous passe un collègue."));
    expect(turn.state.handedOver).toBe(true);
    expect(turn.handover).toEqual({ reason: "asked_for_a_person", summary: { en: "Wants a person.", fr: "Veut une personne." } });
  });

  it("reads clock times however they are written", () => {
    expect(clockTimes("entre 13h30 et 15 h 30, or 1:30 pm, 08.00")).toEqual([90, 210, 90, 480]);
    expect(clockTimes("sous 24 heures, 3 machines, le 1 décembre 2026")).toEqual([]);
  });
});
