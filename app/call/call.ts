import type { Card } from "@/lib/assistant/calls";
import type { Priority } from "@/lib/types";

/** A likely part for a logged breakdown, and where it is. */
export interface PartView {
  name: string;
  frenchName: string;
  place: "van" | "warehouse" | "other_branch" | "to_order";
  vansWithIt: number;
  inWarehouse: number;
  inOtherBranch: number;
}

export interface LoggedView {
  priority: Priority;
  parts: PartView[];
  card: Card;
}

export interface Line {
  who: "caller" | "assistant";
  text: string;
}

/** What the server says of a call: the conversation, what the office received, and whether a person took over. */
export interface CallView {
  callId: string;
  lines: Line[];
  ended: string | null;
  logged: LoggedView[];
}

/** A visit in the schedule, as the page read it from Brévane's data, with the words the assistant says for its slot. */
export interface Visit {
  id: string;
  day: { en: string; fr: string };
  slot: string;
  technician: string | null;
  said: { en: string; fr: string };
}

export interface MachineView {
  token: string;
  type: string;
  location: string;
  customer: string;
  customerId: string;
}

export type T = (english: string, french: string) => string;

export async function post<R>(url: string, body: unknown): Promise<R> {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {
    throw new Error("The connection was lost.");
  });
  const answer = await response.json().catch(() => ({ error: "The connection was lost." }));
  if (!response.ok) throw new Error(answer.error ?? "Something went wrong.");
  return answer as R;
}

const plain = (text: string) => text.toLowerCase().replace(/\s+/g, " ");

/**
 * The time slot an answer confirms, if any: the assistant repeats the slot in words written by code,
 * so an answer that holds those words is about that visit. The ticket then shows the schedule's own values, never the model's.
 */
export function ticketsByLine(lines: Line[], visits: Visit[]): Map<number, Visit> {
  const tickets = new Map<number, Visit>();
  const shown = new Set<string>();
  lines.forEach((line, i) => {
    if (line.who !== "assistant") return;
    const text = plain(line.text);
    const visit = visits.find((v) => !shown.has(v.id) && (text.includes(plain(v.said.en)) || text.includes(plain(v.said.fr))));
    if (!visit) return;
    shown.add(visit.id);
    tickets.set(i, visit);
  });
  return tickets;
}
