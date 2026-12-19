import type { Metadata } from "next";
import { accountOf, callFromLabel, exampleCallers, newCall } from "@/lib/assistant/callers";
import { machinesOfCustomer } from "@/lib/data";
import { CallScreen, type Caller } from "./CallScreen";

const ICE_MACHINE = "Ice machine";

export const metadata: Metadata = { title: "Call Brévane · coldflow.ai" };

/** "?machine=" (or "?m=") is a machine's QR label, "?customer=" a customer's number. Without either, the visitor picks who is calling. */
export default async function CallPage({ searchParams }: { searchParams: Promise<{ machine?: string; m?: string; customer?: string }> }) {
  const { machine: scanned, m, customer: asked } = await searchParams;
  const token = scanned ?? m;
  const label = token ? callFromLabel(token) : null;
  if (label) {
    const { customer, machine } = label;
    const caller: Caller = { key: machine.id, name: customer.name, city: customer.city, machine: { type: machine.type, brand: machine.brand, location: machine.location }, makesIce: machine.type === ICE_MACHINE, state: newCall({ customer, trusted: false, machine }) };
    return <CallScreen callers={[caller]} />;
  }

  const known = exampleCallers();
  const extra = asked ? accountOf(asked) : null;
  if (extra && !known.some((c) => c.customerId === extra.id)) known.unshift({ customerId: extra.id, name: extra.name, city: extra.city, branch: extra.branch });
  const callers: Caller[] = known.map((c) => ({
    key: c.customerId,
    name: c.name,
    city: c.city,
    machine: null,
    makesIce: machinesOfCustomer(c.customerId).some((m) => m.type === ICE_MACHINE),
    state: newCall({ customer: accountOf(c.customerId)!, trusted: true }),
  }));
  callers.push({ key: "unknown", name: null, city: null, machine: null, makesIce: false, state: newCall(null) });
  // Opens on a caller both examples apply to.
  return <CallScreen callers={callers} first={extra?.id ?? callers.find((c) => c.makesIce)?.key} />;
}
