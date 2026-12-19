import "server-only";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Contract, Customer, Machine, Part, PastVisit, Stop, Technician } from "./types";

const SHARDS = 64n; // same value in scripts/build_app_data.py

function load<T>(file: string): T {
  return JSON.parse(readFileSync(join(process.cwd(), "app-data", file), "utf8")) as T;
}

/** Reads once per server, on first use. */
function once<T>(create: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= create());
}

const indexBy = <T>(list: T[], key: (item: T) => string) => new Map(list.map((item) => [key(item), item]));

const customers = once(() => indexBy(load<Customer[]>("customers.json"), (c) => c.id));
const machines = once(() => indexBy(load<Machine[]>("machines.json"), (m) => m.id));
const machinesByToken = once(() => indexBy([...machines().values()], (m) => m.token));
const machinesByCustomer = once(() => Map.groupBy(machines().values(), (m) => m.customerId));
const contracts = once(() => indexBy(load<Contract[]>("contracts.json"), (c) => c.id));
const contractsByCustomer = once(() => Map.groupBy(contracts().values(), (c) => c.customerId));
const technicians = once(() => indexBy(load<Technician[]>("technicians.json"), (t) => t.id));
const parts = once(() => indexBy(load<Part[]>("parts.json"), (p) => p.ref));
const stops = once(() => indexBy(load<Stop[]>("stops.json"), (s) => s.id));
const vans = once(() => load<Record<string, Record<string, number>>>("vans.json"));
const spareByVan = once(() => load<Record<string, Record<string, number>>>("van-spare.json"));
const visitShards = new Map<bigint, Record<string, PastVisit[]>>();

export const getCustomer = (id: string) => customers().get(id) ?? null;
export const allCustomers = () => [...customers().values()];
export const getMachine = (id: string) => machines().get(id) ?? null;
export const machineByToken = (token: string) => machinesByToken().get(token) ?? null;
export const machinesOfCustomer = (customerId: string) => machinesByCustomer().get(customerId) ?? [];
export const getContract = (id: string) => contracts().get(id) ?? null;
export const contractsOfCustomer = (customerId: string) => contractsByCustomer().get(customerId) ?? [];
export const allContracts = () => [...contracts().values()];
export const getTechnician = (id: string) => technicians().get(id) ?? null;
export const allTechnicians = () => [...technicians().values()];
export const getPart = (ref: string) => parts().get(ref) ?? null;
export const allParts = () => [...parts().values()];
export const getStop = (id: string) => stops().get(id) ?? null;
export const allStops = () => [...stops().values()];

/** Stops of a day in slot order, for one technician or for everyone. */
export const stopsOn = (date: string, technicianId?: string) =>
  allStops()
    .filter((s) => s.date === date && (!technicianId || s.technicianId === technicianId))
    .sort((a, b) => a.slot.localeCompare(b.slot) || a.id.localeCompare(b.id));

/** Quantity of a part in a technician's van, from the November 2026 inventory. */
export const vanStock = (technicianId: string, ref: string) => vans()[technicianId]?.[ref] ?? 0;

/** Units of a part a technician's van holds above its kit target: what a colleague may take without breaking the kit. */
export const vanSpare = (technicianId: string, ref: string) => spareByVan()[technicianId]?.[ref] ?? 0;

const simplify = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Parts for a brand, universal ones included, filtered by words of their name or reference. */
export function searchParts({ brand, text = "" }: { brand?: string; text?: string }): Part[] {
  const words = simplify(text).split(/\s+/).filter(Boolean);
  return allParts().filter((p) => {
    const searchable = simplify(`${p.ref} ${p.name} ${p.frenchName}`);
    return (!brand || !p.brand || p.brand === brand) && words.every((w) => searchable.includes(w));
  });
}

/** A customer's history, most recent first. */
export function visitsOfCustomer(customerId: string): PastVisit[] {
  const number = BigInt(`0x${createHash("sha1").update(customerId).digest("hex")}`) % SHARDS;
  let shard = visitShards.get(number);
  if (!shard) {
    shard = load<Record<string, PastVisit[]>>(`visits/${number}.json`);
    visitShards.set(number, shard);
  }
  return shard[customerId] ?? [];
}

/** A machine's history, most recent first. */
export function visitsOfMachine(machineId: string): PastVisit[] {
  const machine = getMachine(machineId);
  return machine ? visitsOfCustomer(machine.customerId).filter((v) => v.machineId === machineId) : [];
}
