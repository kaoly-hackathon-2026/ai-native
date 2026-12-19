import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getCustomer, getTechnician, stopsOn, vanSpare, vanStock } from "@/lib/data";
import type { Stop } from "@/lib/types";
import { nearestColleague } from "./nearest";
import type { ColleagueWithPart, TripCheck } from "./types";

let checks: Map<string, TripCheck> | undefined;
const load = () =>
  (checks ??= new Map(
    (JSON.parse(readFileSync(join(process.cwd(), "app-data", "trip-checks.json"), "utf8")) as { checks: TripCheck[] }).checks.map((c) => [c.stopId, c]),
  ));

/** The earlier return that may already have done this trip's repair, or null. The app only warns: the office decides. */
export const tripCheckOf = (stopId: string) => load().get(stopId) ?? null;
export const allTripChecks = () => [...load().values()];

/** For a part the stop needs and this van lacks: a colleague of the same branch working the same day who holds one above their kit target, nearest postcode first.
 *  The same rule as the office's view: a van only gives what it holds above its kit, so no kit is broken. */
export function colleagueWithPart(stop: Stop, ref: string): ColleagueWithPart | null {
  if (vanStock(stop.technicianId, ref) > 0) return null;
  const here = getCustomer(stop.customerId)?.postcode ?? "";
  const candidates = stopsOn(stop.date)
    .filter((s) => s.branch === stop.branch && s.technicianId !== stop.technicianId && vanSpare(s.technicianId, ref) > 0)
    .flatMap((s) => {
      const customer = getCustomer(s.customerId);
      return customer ? [{ technicianId: s.technicianId, units: vanSpare(s.technicianId, ref), postcode: customer.postcode, city: customer.city }] : [];
    });
  const best = nearestColleague(here, candidates);
  return best ? { ...best, firstName: getTechnician(best.technicianId)?.firstName ?? "" } : null;
}
