import "server-only";
import { TODAY } from "@/lib/clock";
import { getCustomer, getMachine, machineByToken, stopsOn } from "@/lib/data";
import type { Branch, Customer, Machine } from "@/lib/types";
import type { CallState } from "./call";

/** Visits and stops point to the original account of a Sellsy duplicate: so does a call. */
export function accountOf(customerId: string): Customer | null {
  const customer = getCustomer(customerId);
  return customer?.duplicateOf ? (getCustomer(customer.duplicateOf) ?? customer) : customer;
}

export const newCall = (from: { customer: Customer; trusted: boolean; machine?: Machine } | null): CallState => ({
  customerId: from?.customer.id ?? null,
  machineId: from?.machine?.id ?? null,
  trusted: from?.trusted ?? false,
  misunderstandings: 0,
  loggedMachines: [],
  handedOver: false,
});

/** A call opened from a machine's QR label: the machine is known, the person holding the phone is not. */
export function callFromLabel(token: string): { customer: Customer; machine: Machine } | null {
  const machine = machineByToken(token);
  const customer = machine ? accountOf(machine.customerId) : null;
  return machine && customer ? { customer, machine } : null;
}

export interface ExampleCaller {
  customerId: string;
  name: string;
  city: string;
  branch: Branch;
}

/**
 * Numbers the demo can call from: per branch, the first two customers waiting for a return visit this afternoon.
 * They are the ones who call to ask when the technician is coming.
 */
export function exampleCallers(): ExampleCaller[] {
  const waiting = stopsOn(TODAY).filter((s) => s.type === "return" && s.status === "scheduled" && s.slot >= "12:00");
  return (["Lyon", "Paris"] as const).flatMap((branch) =>
    waiting
      .filter((s) => s.branch === branch)
      .slice(0, 2)
      .flatMap((s) => {
        const customer = accountOf(s.customerId);
        return customer && getMachine(s.machineId) ? [{ customerId: customer.id, name: customer.name, city: customer.city, branch }] : [];
      }),
  );
}
