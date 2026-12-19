import { describe, expect, it } from "vitest";
import * as data from "@/lib/data";

describe("data", () => {
  it("keeps every row of the exports", () => {
    expect(data.allCustomers().filter((c) => c.branch === "Paris")).toHaveLength(4152);
    expect(data.allCustomers().filter((c) => c.branch === "Lyon")).toHaveLength(1229);
    expect(data.allStops()).toHaveLength(190);
    expect(data.allContracts()).toHaveLength(1675);
    expect(data.allTechnicians()).toHaveLength(68);
  });

  it("links every stop to a customer, a machine and a technician", () => {
    for (const stop of data.allStops()) {
      expect(data.getCustomer(stop.customerId)?.branch, stop.id).toBe(stop.branch);
      expect(data.getMachine(stop.machineId)?.customerId, stop.id).toBe(stop.customerId);
      expect(data.getTechnician(stop.technicianId), stop.id).not.toBeNull();
      if (stop.expectedPart) expect(data.getPart(stop.expectedPart), stop.id).not.toBeNull();
    }
  });

  it("moves visits from duplicate accounts to the original customer", () => {
    const copies = data.allCustomers().filter((c) => c.duplicateOf);
    expect(copies.length).toBeGreaterThan(0);
    for (const copy of copies) {
      expect(data.getCustomer(copy.duplicateOf!)?.duplicateOf, copy.id).toBeNull();
      expect(data.visitsOfCustomer(copy.id), copy.id).toEqual([]);
    }
  });

  it("reads the Lyon case: a 2008 machine, a return visit for a pump", () => {
    const stop = data.getStop("PLAN-2026-0012")!;
    expect(stop).toMatchObject({ slot: "13:30-15:30", type: "return", expectedPart: "POMPE-FRI-128", originId: "LY26-5559" });
    expect(data.getTechnician(stop.technicianId)).toMatchObject({ firstName: "Laurent", lastName: "Maillard" });
    expect(data.getMachine(stop.machineId)).toMatchObject({ type: "Ice machine", installedOn: "2008-08-26", chargeKg: 0.36, contractId: null });
    expect(data.visitsOfMachine(stop.machineId)[0]).toMatchObject({
      id: "LY26-5559",
      outcome: "part_needed",
      frenchSymptom: "la machine à glaçons fait de l'eau au lieu de glaçons",
    });
    expect(data.getPart("POMPE-FRI-128")).toMatchObject({ name: "Drain pump Frigonord 128", salePrice: 90.03 });
  });

  it("reads the Paris case under contract", () => {
    const machine = data.getMachine(data.getStop("PLAN-2026-0064")!.machineId)!;
    expect(machine.installedOn).toBe("2023-06-27");
    expect(data.getContract(machine.contractId!)).toMatchObject({ plan: "Essentiel", status: "active" });
  });

  it("reads job LY26-3228", () => {
    const job = data.visitsOfCustomer("411LY1682").find((v) => v.id === "LY26-3228");
    expect(job).toMatchObject({ date: "2026-07-27", type: "return", machineId: null });
    expect(data.getPart("COMP-KAL-114")?.salePrice).toBe(718.11);
  });

  it("gives each machine a unique token that reveals nothing", () => {
    const machines = data.allCustomers().flatMap((c) => data.machinesOfCustomer(c.id));
    expect(machines).toHaveLength(28580);
    expect(new Set(machines.map((m) => m.token)).size).toBe(28580);
    expect(machines.filter((m) => m.token.includes(m.id.slice(3)) || data.machineByToken(m.token) !== m)).toEqual([]);
  });

  it("places every stop near its branch", () => {
    for (const stop of data.allStops()) {
      const { lat, lon } = data.getCustomer(stop.customerId)!;
      const [branchLat, branchLon] = stop.branch === "Paris" ? [48.86, 2.35] : [45.75, 4.85];
      expect(Math.hypot(lat - branchLat!, lon - branchLon!), stop.id).toBeLessThan(1);
    }
  });

  it("finds parts by French or English words", () => {
    expect(data.searchParts({ brand: "Frigonord", text: "pompe vidange" }).map((p) => p.ref)).toContain("POMPE-FRI-128");
    expect(data.searchParts({ brand: "Frigonord", text: "drain pump" }).map((p) => p.ref)).toContain("POMPE-FRI-128");
  });
});
