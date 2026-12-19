import "server-only";
import { allCustomers, allParts, allTechnicians, getMachine, vanSpare } from "@/lib/data";
import type { Stop } from "@/lib/types";
import { findGroups, type StopGroup } from "./grouping";
import type { PlanningContext } from "./plan";

/** What the planning functions read about customers, machines, technicians and warehouses, for the given stops. */
export function planningContext(stops: readonly Stop[]): PlanningContext {
  const customerIds = new Set(stops.map((s) => s.customerId));
  const customers = Object.fromEntries(
    allCustomers().filter((c) => customerIds.has(c.id)).map((c) => [c.id, { name: c.name, postcode: c.postcode, city: c.city, lat: c.lat, lon: c.lon }]),
  );
  const machines = Object.fromEntries(stops.flatMap((s) => { const m = getMachine(s.machineId); return m ? [[s.machineId, { type: m.type }]] : []; }));
  const wanted = new Set(stops.flatMap((s) => (s.expectedPart ? [s.expectedPart] : [])));
  const parts = allParts().filter((p) => wanted.has(p.ref));
  return {
    customers,
    machines,
    technicians: Object.fromEntries(allTechnicians().map((t) => [t.id, t])),
    warehouse: Object.fromEntries(parts.map((p) => [p.ref, { Paris: p.stockParis, Lyon: p.stockLyon }])),
    vanSpare: Object.fromEntries(parts.map((p) => [p.ref, Object.fromEntries(allTechnicians().flatMap((t) => (vanSpare(t.id, p.ref) > 0 ? [[t.id, vanSpare(t.id, p.ref)]] : [])))])),
    partNames: Object.fromEntries(parts.map((p) => [p.ref, p.name])),
  };
}

/** Groups of visits in the same area that one technician could do in one trip. See grouping.ts for the rules. */
export const suggestGroups = (stops: readonly Stop[]): StopGroup[] => findGroups(stops, planningContext(stops));
