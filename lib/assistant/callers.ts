import "server-only";
import { NOW, TODAY } from "@/lib/clock";
import { getCustomer, stopsOn } from "@/lib/data";
import type { Branch } from "@/lib/types";

export interface Caller {
  id: string;
  name: string;
  city: string;
  branch: Branch;
}

const clock = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(NOW);

/**
 * Who may be calling in the demo: customers expecting a technician later today, the calls the office gets most.
 * The phone system recognises them by their number; online, choosing one stands in for that.
 */
export function likelyCallers(): Caller[] {
  const seen = new Set<string>();
  return stopsOn(TODAY)
    .filter((s) => s.status === "scheduled" && s.slot.slice(0, 5) > clock)
    .flatMap((s) => {
      const customer = getCustomer(s.customerId);
      if (!customer || seen.has(customer.id)) return [];
      seen.add(customer.id);
      return [{ id: customer.id, name: customer.name, city: customer.city, branch: customer.branch }];
    })
    .sort((a, b) => a.branch.localeCompare(b.branch) || a.name.localeCompare(b.name));
}
