import type { IconName } from "@/components/ui/Icon";
import { euros, longDate } from "@/lib/format";
import type { BeatId } from "@/lib/replay/film";
import type { FilmFacts } from "@/lib/replay/story";

/** Who does the work of a line. Only two things are a model: Voxtral listens and speaks, Mistral Medium reads and talks. The rest is code. */
export type Kind = "AI" | "Code" | "A person";

export interface Line {
  who: string;
  icon: IconName;
  kind: Kind;
  /** For a model: which one. */
  by?: string;
  text: string;
  /** French words from the data, as written, and their meaning. */
  quote?: { fr: string; en: string };
  /** What Brévane's own data says happened on this job, and what happens with coldflow.ai. */
  before?: string;
  after?: string;
}

export const whole = (amount: number) => euros(Math.round(amount));

const MODELS = "Voxtral listens, Mistral Medium understands";

/** The log of the film: who acts, and what coldflow.ai does in their place. Every figure comes from the facts. */
export function linesOf(facts: FilmFacts): Record<BeatId, Line[]> {
  const { focus, call, part, lyon, year } = facts;
  const others = lyon.lostVisits - 1;
  return {
    call: [
      { who: "The customer", icon: "phone", kind: "A person", text: `Calls on ${longDate(call.openedOn)} at ${call.at}.`, quote: { fr: call.words, en: call.meaning } },
      { who: "Phone assistant", icon: "mic", kind: "AI", by: MODELS, text: "Answers at once, asks what the machine does, logs the breakdown." },
      { who: "Planner", icon: "calendar", kind: "Code", text: "Proposes a technician and a slot. The office accepts.", before: `The visit came ${call.waitDays} days later`, after: "A real slot, given during the call" },
    ],
    part: [
      { who: "Parts list", icon: "list", kind: "Code", text: "Names the parts this breakdown may need, from past repairs." },
      { who: "Logistics", icon: "box", kind: "A person", text: `Loads van ${focus.van} the evening before. On this job: ${part.name}.` },
      { who: "Planner", icon: "route", kind: "Code", text: "Groups the day’s stops into one trip.", ...(facts.returnVisit ? { before: "A return visit: a second trip for one breakdown", after: "The part leaves with the van" } : {}) },
    ],
    repair: [
      { who: `Technician ${focus.van}`, icon: "van", kind: "A person", text: `Drives to ${focus.city}, the part on board.` },
      { who: `Technician ${focus.van}`, icon: "wrench", kind: "A person", text: "Fits the new compressor. The machine runs." },
      { who: `Technician ${focus.van}`, icon: "mic", kind: "A person", text: "Says the report into the phone. No typing.", quote: { fr: focus.frenchReport, en: focus.meaning } },
      { who: "Report reader", icon: "doc", kind: "AI", by: MODELS, text: "Reads the report and finds the part that was fitted.", before: "A paper slip, retyped at the office on Friday", after: "Read on the spot, nothing retyped" },
    ],
    price: [
      { who: "Brévane’s invoice", icon: "receipt", kind: "A person", text: `${euros(focus.invoiced)}: the labour only. Nobody typed the compressor.` },
      { who: "Invoice engine", icon: "euro", kind: "Code", text: "Prices the same report, from the rate card and the contract." },
      { who: "Invoice engine", icon: "euro", kind: "Code", text: `${euros(focus.engine)} owed for this repair.`, before: `${euros(focus.invoiced)} billed, ${whole(focus.lost)} never billed`, after: `${euros(focus.engine)} on the invoice` },
    ],
    approve: [
      { who: "Invoice engine", icon: "pen", kind: "Code", text: "Writes the invoice as a draft. Nothing is sent." },
      { who: "The office", icon: "user", kind: "A person", text: "Reads the reason and approves in one click." },
      { who: "Accounts", icon: "send", kind: "Code", text: "Prepares the line for the accounting software.", ...(focus.lateDays !== null && focus.lateDays > 1 ? { before: `Billed ${focus.lateDays} days after the repair`, after: "Ready the day of the repair" } : {}) },
    ],
    monday: [
      { who: "Day’s count", icon: "euro", kind: "Code", text: `Adds up Lyon’s day: ${whole(lyon.lost)} never billed, this compressor and ${others} other repairs.` },
      { who: "Message writer", icon: "chat", kind: "Code", text: "Writes Marion’s Monday message: where money leaks, what to do." },
      { who: "Marion", icon: "user", kind: "A person", text: "Decides. Nobody hired, nobody fired.", before: `${whole(year.lost)} a year never billed`, after: "Every finished repair reaches its invoice" },
    ],
  };
}
