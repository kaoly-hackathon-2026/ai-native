import { beforeEach, describe, expect, it } from "vitest";
import { eventRequest, SPACE_NAME } from "@/lib/events";
import { addEvent, readEvents, resetSpace } from "@/lib/state";
import type { EventContent } from "@/lib/types";

const breakdown = (symptom: string): EventContent => ({
  kind: "breakdown_logged",
  customerId: "411LY0702",
  machineId: null,
  symptom,
  priority: "P1",
  parts: [],
});

describe("shared state", () => {
  beforeEach(() => resetSpace("a"));

  it("keeps spaces apart and events in order", async () => {
    await addEvent("a", "Customer", breakdown("First"));
    await addEvent("a", "Customer", breakdown("Second"));
    expect(await readEvents("a")).toMatchObject([{ symptom: "First" }, { symptom: "Second" }]);
    expect(await readEvents("b")).toEqual([]);
  });

  it("refuses an invoice written by a browser", () => {
    const invoice = { author: "x", event: { kind: "reported", stopId: "a", invoice: { totalExclVat: 1 } } };
    expect(eventRequest.safeParse(invoice).success).toBe(false);
    expect(eventRequest.safeParse({ author: "Customer", event: breakdown("No ice") }).success).toBe(true);
    expect(eventRequest.safeParse({ author: "Office", event: { kind: "return_scheduled", stopId: "PLAN-2026-0080" } }).success).toBe(true);
  });

  it("only accepts simple space names", () => {
    expect(SPACE_NAME.test("stage")).toBe(true);
    for (const name of ["", "A b", "../x", "a".repeat(41)]) expect(SPACE_NAME.test(name)).toBe(false);
  });
});
