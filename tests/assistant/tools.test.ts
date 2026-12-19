import { beforeEach, describe, expect, it } from "vitest";
import { startCall } from "@/lib/assistant/converse";
import { findCustomer, machinesOf, runTool, spokenSlot } from "@/lib/assistant/tools";
import { allStops, getPart, machineByToken } from "@/lib/data";
import { addEvent, readEvents, resetSpace } from "@/lib/state";

const SPACE = "assistant-tools";
const LYON_HOTEL = "411LY0702"; // Grand Hôtel des Voyageurs Sud 49: return visit today at 13:30 with Laurent, two ice machines
const NO_VISIT = "CLI-10000"; // Pausa Café Rungis: nothing scheduled
const run = (call: ReturnType<typeof startCall>, name: string, args: object = {}) => runTool(SPACE, call, name, JSON.stringify(args));

describe("the assistant's tools", () => {
  beforeEach(() => resetSpace(SPACE));

  it("recognises a business only from its name and its postcode or town", () => {
    expect(findCustomer("Grand Hôtel des Voyageurs Sud 49", "69006").map((c) => c.id)).toEqual([LYON_HOTEL]);
    expect(findCustomer("grand hotel des voyageurs sud 49", "Lyon 6e").map((c) => c.id)).toEqual([LYON_HOTEL]);
    expect(findCustomer("Grand Hôtel des Voyageurs Sud 49", "75001")).toEqual([]);
    expect(findCustomer("Le Grand Fantôme", "75099")).toEqual([]);
  });

  it("gives the real slot, the technician's first name and the reason", async () => {
    const result = await run(startCall({ customerId: LYON_HOTEL, machineId: null, language: "fr" }), "get_next_visit");
    expect(result.visits).toContainEqual(
      expect.objectContaining({ when: "aujourd'hui entre 13 h 30 et 15 h 30", technician_first_name: "Laurent", reason: "return visit to finish a repair", state: "confirmed" }),
    );
  });

  it("words days and slots in code, so the model only repeats them", () => {
    expect(spokenSlot("2026-12-01", "13:30-15:30", "en")).toBe("today between 1:30 pm and 3:30 pm");
    expect(spokenSlot("2026-12-02", "08:00-10:00", "fr")).toBe("demain entre 8 h et 10 h");
    expect(spokenSlot("2026-12-04", "10:00-12:00", "en")).toBe("Friday 4 December between 10 am and 12 pm");
  });

  it("follows the office: a return it schedules is confirmed to the caller", async () => {
    const waiting = allStops().find((s) => s.status === "waiting_for_part")!;
    const call = startCall({ customerId: waiting.customerId, machineId: null, language: "en" });
    const before = await run(call, "get_next_visit");
    expect(before.visits).toContainEqual(expect.objectContaining({ state: expect.stringMatching(/waiting for a part/) }));
    await addEvent(SPACE, "Office", { kind: "return_scheduled", stopId: waiting.id });
    const after = (await run(call, "get_next_visit")) as { visits: { state: string }[] };
    expect(after.visits.map((v) => v.state)).not.toContainEqual(expect.stringMatching(/waiting for a part/));
  });

  it("says when nothing is scheduled, so nothing is promised", async () => {
    const result = await run(startCall({ customerId: NO_VISIT, machineId: null, language: "en" }), "get_next_visit");
    expect(result.visits).toEqual([]);
    expect(result.note).toMatch(/promise no date/);
  });

  it("reads nothing before the caller is recognised", async () => {
    const call = startCall({ customerId: null, machineId: null, language: "en" });
    for (const tool of ["get_next_visit", "get_machines", "get_contract"]) expect(await run(call, tool)).toHaveProperty("error");
  });

  it("never switches to another business once the caller is recognised", async () => {
    const call = startCall({ customerId: NO_VISIT, machineId: null, language: "en" });
    const result = await run(call, "find_customer", { business_name: "Grand Hôtel des Voyageurs Sud 49", postcode_or_town: "69006" });
    expect(result.error).toMatch(/another business/);
    expect(call.customerId).toBe(NO_VISIT);
  });

  it("hands an unknown caller to a person after two failed tries", async () => {
    const call = startCall({ customerId: null, machineId: null, language: "en" });
    await run(call, "find_customer", { business_name: "Le Grand Fantôme", postcode_or_town: "75099" });
    expect(call.ended).toBeNull();
    await run(call, "find_customer", { business_name: "Le Grand Fantome", postcode_or_town: "Paris" });
    expect(call.ended).toBe("unknown_caller");
  });

  it("hands over after two misunderstandings", async () => {
    const call = startCall({ customerId: NO_VISIT, machineId: null, language: "en" });
    await run(call, "could_not_understand");
    expect(call.ended).toBeNull();
    await run(call, "could_not_understand");
    expect(call.ended).toBe("not_understood");
  });

  it("asks once which machine when two are alike, even if the model guessed, then logs with a priority and parts that fit", async () => {
    const call = startCall({ customerId: LYON_HOTEL, machineId: null, language: "fr" });
    const words = { caller_words: "La machine à glaçons fait de l'eau", french_description: "la machine fait de l'eau au lieu des glaçons", impact: "goods_at_risk" };
    const machines = machinesOf(LYON_HOTEL);
    const ice = machines.findIndex((m) => m.type === "Ice machine" && m.location === "back of shop");

    const guess = await run(call, "log_breakdown", { machine_number: ice + 1, caller_said_which: false, ...words });
    expect(guess).toMatchObject({
      status: "need_machine",
      options: [
        { number: machines.findIndex((m) => m.location === "basement" && m.type === "Ice machine") + 1, machine: "Ice machine, Polarys, basement" },
        { number: ice + 1, machine: "Ice machine, Frigonord, back of shop" },
      ],
    });
    const result = await run(call, "log_breakdown", { machine_number: ice + 1, caller_said_which: true, ...words });
    expect(result.status).toBe("logged");

    const [event] = await readEvents(SPACE);
    expect(event).toMatchObject({ kind: "breakdown_logged", author: "Phone assistant", customerId: LYON_HOTEL, machineId: machines[ice]!.id, priority: "P1" });
    if (event?.kind !== "breakdown_logged") throw new Error("not logged");
    expect(event.parts).toHaveLength(3);
    for (const ref of event.parts) expect([null, machines[ice]!.brand]).toContain(getPart(ref)!.brand);
    expect(call.logged[0]!.parts.map((p) => p.place)).not.toContain(undefined);

    expect((await run(call, "log_breakdown", { machine_number: ice + 1, caller_said_which: true, ...words })).status).toBe("already_logged");
    expect(await readEvents(SPACE)).toHaveLength(1);
  });

  it("knows the machine when the call comes from its QR label", async () => {
    const machine = machineByToken("jRwXziY1RvK1")!;
    const call = startCall({ customerId: machine.customerId, machineId: machine.id, language: "fr" });
    const result = await run(call, "log_breakdown", { machine_number: null, caller_said_which: false, caller_words: "Elle fait du bruit", french_description: "elle fait du bruit", impact: "minor" });
    expect(result.status).toBe("logged");
    expect(call.logged[0]).toMatchObject({ machine: machine.id, priority: "P3" });
  });

  it("refuses unknown tools and bad arguments without crashing", async () => {
    const call = startCall({ customerId: NO_VISIT, machineId: null, language: "en" });
    expect(await runTool(SPACE, call, "delete_everything", "{}")).toHaveProperty("error");
    expect(await runTool(SPACE, call, "log_breakdown", "not json")).toHaveProperty("error");
    expect(await run(call, "log_breakdown", { impact: "apocalyptic" })).toHaveProperty("error");
  });
});
