import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiUnavailable, askStructured } from "@/lib/ai";
import { getMachine, getStop } from "@/lib/data";
import { resetSpace, readEvents } from "@/lib/state";
import { billReport, billedTo } from "@/lib/voice/bill";
import { isPossible, saveReport } from "@/lib/voice/confirm";
import { resolvePart } from "@/lib/voice/parts";
import { audioExtension } from "@/lib/voice/transcribe";
import { translate } from "@/lib/voice/translate";
import { NotAReport, understand, withAnswer } from "@/lib/voice/understand";

vi.mock("@/lib/ai", async (original) => ({ ...(await original<typeof import("@/lib/ai")>()), askStructured: vi.fn() }));
const model = vi.mocked(askStructured);

const said = (changes: object = {}) => ({ isReport: true, machine: 1, outcome: "resolved", durationQuote: null, durationMin: null, parts: [], nextStep: null, ...changes });
const part = (changes: object = {}) => ({ quote: "la pompe", family: "POMPE", number: null, quantity: 1, use: "fitted", ...changes });
const lyon = getStop("PLAN-2026-0012")!;
const display = getStop("PLAN-2026-0147")!;

beforeEach(() => void model.mockReset());

describe("finding the reference", () => {
  const machineOf = (stop: typeof lyon) => getMachine(stop.machineId);

  it("takes the part ordered for the visit", () => {
    expect(resolvePart({ family: "POMPE", number: null }, lyon, machineOf(lyon))?.ref).toBe("POMPE-FRI-128");
    expect(resolvePart({ family: "unnamed", number: null }, lyon, machineOf(lyon))?.ref).toBe("POMPE-FRI-128");
  });
  it("prefers the number said aloud, and refuses one that does not exist", () => {
    expect(resolvePart({ family: "POMPE", number: 107 }, lyon, machineOf(lyon))?.ref).toBe("POMPE-FRI-107");
    expect(resolvePart({ family: "POMPE", number: 999 }, lyon, machineOf(lyon))).toBeNull();
  });
  it("uses the van only when one part fits", () => {
    expect(resolvePart({ family: "VEVAP", number: null }, display, machineOf(display))?.ref).toBe("VEVAP-FRI-100");
    expect(resolvePart({ family: "JOINT", number: null }, display, machineOf(display))).toBeNull();
  });
});

describe("what the customer pays for", () => {
  it.each([
    ["PLAN-2026-0012", true, true], // return, no contract
    ["PLAN-2026-0064", false, true], // return, Essentiel
    ["PLAN-2026-0152", true, true], // breakdown, Essentiel
    ["PLAN-2026-0174", false, true], // breakdown, Confort
    ["PLAN-2026-0151", true, true], // breakdown, lapsed Premium
  ])("%s", (id, labour, parts) => {
    const stop = getStop(id)!;
    expect(billedTo(stop, getMachine(stop.machineId)!)).toEqual({ labour, parts });
  });
});

describe("understanding", () => {
  it("builds the reference case", async () => {
    model.mockResolvedValue(said({ durationQuote: "trois quarts d'heure", durationMin: 45, parts: [part()] }));
    expect(await understand({ text: "La pompe, changée, trois quarts d'heure", stop: lyon })).toMatchObject({
      machineId: "EQ-254378", outcome: "resolved", durationMin: 45, parts: [{ ref: "POMPE-FRI-128" }], question: null,
    });
  });
  it("ignores a time the technician never said, and asks for it", async () => {
    model.mockResolvedValue(said({ durationQuote: "une heure", durationMin: 60 }));
    const report = await understand({ text: "C'est réparé", stop: lyon, language: "fr" });
    expect(report.durationMin).toBeNull();
    expect(report.question).toBe("Combien de temps avez-vous passé sur place ?");
  });
  it("gives no reference to a part that was never named", async () => {
    model.mockResolvedValue(said({ parts: [part({ quote: "le compresseur", family: "COMP" })] }));
    expect((await understand({ text: "C'est réparé", stop: lyon })).parts[0]!.ref).toBeNull();
  });
  it("keeps a part to order out of the invoice", async () => {
    model.mockResolvedValue(said({ outcome: "part_needed", durationQuote: "une heure", durationMin: 60, parts: [part({ use: "to_order" })] }));
    expect(await understand({ text: "Faut commander la pompe, une heure", stop: lyon })).toMatchObject({ parts: [], nextStep: "To order: Drain pump Frigonord 128", question: null });
  });
  it("asks nothing when the customer was absent", async () => {
    model.mockResolvedValue(said({ machine: null, outcome: "customer_absent" }));
    expect(await understand({ text: "Personne", stop: lyon })).toMatchObject({ machineId: "EQ-254378", question: null });
  });
  it("never asks the same question twice", async () => {
    model.mockResolvedValue(said());
    const first = await understand({ text: "C'est réparé", stop: lyon });
    expect(first.question).toBe("How long did the job take?");
    expect((await understand({ text: withAnswer(first.transcript, first.question!, "No idea"), stop: lyon })).question).toBeNull();
  });
  it("refuses what is not a report", async () => {
    model.mockResolvedValue(said({ isReport: false }));
    await expect(understand({ text: "Il fait beau", stop: lyon })).rejects.toBeInstanceOf(NotAReport);
  });
  it("turns a provider failure into a clear error, never a report", async () => {
    model.mockRejectedValue(new TypeError("fetch failed"));
    await expect(understand({ text: "C'est réparé", stop: lyon })).rejects.toBeInstanceOf(AiUnavailable);
  });
});

describe("confirming", () => {
  const report = { transcript: "x", machineId: "EQ-254378", outcome: "resolved" as const, durationMin: 45, parts: [{ ref: "POMPE-FRI-128", quote: "la pompe", quantity: 1 }], nextStep: null, question: null };

  it("bills both reference visits to the cent", () => {
    expect(billReport(lyon, report).totalExclVat).toBe(176.03);
    const paris = { ...report, machineId: "EQ-171743", durationMin: null, parts: [{ ref: "ELECV-POL-107", quote: "", quantity: 1 }] };
    expect(billReport(getStop("PLAN-2026-0064")!, paris).totalExclVat).toBe(55.78);
  });
  it("refuses another customer's machine, and a part that does not exist or fit", () => {
    expect(isPossible(report, lyon)).toBe(true);
    expect(isPossible({ ...report, machineId: "EQ-171743" }, lyon)).toBe(false);
    for (const ref of ["POMPE-FRI-999", "POMPE-KAL-100"]) expect(isPossible({ ...report, parts: [{ ref, quote: "", quantity: 1 }] }, lyon)).toBe(false);
  });
  it("saves once when sent twice, and again when corrected", async () => {
    await resetSpace("voice-test");
    const first = await saveReport("voice-test", "Laurent", lyon, report);
    expect((await saveReport("voice-test", "Laurent", lyon, report)).id).toBe(first.id);
    await saveReport("voice-test", "Laurent", lyon, { ...report, durationMin: 100 });
    expect(await readEvents("voice-test")).toHaveLength(2);
  });
});

describe("translation", () => {
  it("pays once per sentence, and tries again after a failure", async () => {
    model.mockRejectedValueOnce(new Error("down")).mockResolvedValue({ english: "No more ice" });
    await expect(translate("plus de glaçons")).rejects.toBeInstanceOf(AiUnavailable);
    expect(await translate("plus de glaçons")).toBe("No more ice");
    expect(await translate(" plus de glaçons ")).toBe("No more ice");
    expect(model).toHaveBeenCalledTimes(2);
  });
});

it("accepts what iPhones and Android phones record", () => {
  expect(audioExtension("audio/mp4")).toBe("m4a");
  expect(audioExtension("audio/webm;codecs=opus")).toBe("webm");
  expect(audioExtension("text/html")).toBeNull();
});
