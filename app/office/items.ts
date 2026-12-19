import type { IconName } from "@/components/ui/Icon";
import type { Tone } from "@/components/ui/Tag";
import type { StopInfo } from "@/lib/followups/facts";
import { invoiceDraftId, type Reported } from "@/lib/followups/live";
import { money } from "@/lib/followups/messages";
import type { Draft, DraftKind, SetAside } from "@/lib/followups/types";

export type Filter = "all" | "reminder" | "credit_note" | "quote" | "contract";

/** One thing in the pile: a draft to approve, an invoice from the field, or an overdue invoice left to a person. */
export type Item =
  | { type: "invoice"; id: string; reported: Reported; stop: StopInfo }
  | { type: "draft"; id: string; draft: Draft }
  | { type: "dispute"; id: string; dispute: SetAside["disputes"][number] }
  | { type: "chain"; id: string; chain: SetAside["chains"][number] };

export const euro = (amount: number) => money(amount, "en");
export const plural = (n: number, word: string) => `${n.toLocaleString("en-GB")} ${word}${n === 1 ? "" : "s"}`;

/** "€1,204.50 incl. VAT": the amount, and its quiet unit, exactly as the draft says it. */
export function stakeParts(label: string) {
  const cut = label.indexOf(" ");
  return cut > 0 ? { amount: label.slice(0, cut), unit: label.slice(cut + 1) } : { amount: label, unit: "" };
}

export function itemsOf(invoices: (Reported & { stop: StopInfo })[], drafts: Draft[], setAside: SetAside): Item[] {
  return [
    ...invoices.map((r) => ({ type: "invoice" as const, id: invoiceDraftId(r.stopId), reported: r, stop: r.stop })),
    ...drafts.map((draft) => ({ type: "draft" as const, id: draft.id, draft })),
    ...setAside.disputes.map((dispute) => ({ type: "dispute" as const, id: `dispute-${dispute.invoice.number}`, dispute })),
    ...setAside.chains.map((chain) => ({ type: "chain" as const, id: `chain-${chain.name}`, chain })),
  ];
}

const KIND_FILTER: Record<DraftKind, Filter> = { reminder: "reminder", credit_note: "credit_note", quote: "quote", renewal: "contract", win_back: "contract" };

export function shownIn(filter: Filter, item: Item) {
  if (filter === "all") return true;
  if (item.type === "draft") return KIND_FILTER[item.draft.kind] === filter;
  // Overdue invoices held back for a person belong with the reminders they replace.
  return filter === "reminder" && (item.type === "dispute" || item.type === "chain");
}

/** The icon says the kind; it never carries a colour, because colour says a state. */
const KIND_ICON: Record<DraftKind, IconName> = { reminder: "bell", credit_note: "euro", quote: "doc", renewal: "calendar", win_back: "calendar" };

export function iconOf(item: Item): IconName {
  if (item.type === "invoice") return "receipt";
  if (item.type === "draft") return KIND_ICON[item.draft.kind];
  return "user";
}

/** What the row says, in one line. */
export function lineOf(item: Item) {
  switch (item.type) {
    case "invoice":
      return { name: item.stop.customerName, what: `Invoice from ${item.stop.technician}'s report`, amount: euro(item.reported.invoice.totalExclVat), unit: "excl. VAT" };
    case "draft":
      return { name: item.draft.customerName, what: item.draft.title, ...stakeParts(item.draft.stakeLabel) };
    case "dispute":
      return { name: item.dispute.customerName, what: `Disputes invoice ${item.dispute.invoice.number}`, amount: euro(item.dispute.invoice.inclVat), unit: "incl. VAT" };
    case "chain":
      return { name: item.chain.name, what: `${plural(item.chain.invoices, "overdue invoice")}, a chain`, amount: euro(item.chain.inclVat), unit: "incl. VAT" };
  }
}

/** Why this draft exists, as states: only facts the draft already carries. */
export function tagsOf(item: Item): { tone: Tone; icon: IconName; text: string }[] {
  switch (item.type) {
    case "invoice": {
      const tags: { tone: Tone; icon: IconName; text: string }[] = [
        item.reported.signature ? { tone: "kept", icon: "pen", text: "Signed by the customer" } : { tone: "wait", icon: "pen", text: "Not signed" },
      ];
      if (item.reported.invoice.toCheck.length > 0) tags.push({ tone: "wait", icon: "alert", text: "To check" });
      return tags;
    }
    case "draft": {
      const { kind, later } = item.draft;
      if (kind === "reminder") return [{ tone: "lost", icon: "clock", text: "Overdue" }, ...(later ? [{ tone: "wait" as const, icon: "bell" as const, text: "Chased twice or more" }] : [])];
      if (kind === "credit_note") return [{ tone: "wait", icon: "euro", text: "Billed above the contract" }];
      if (kind === "quote") return [{ tone: "wait", icon: "hourglass", text: "Waiting for an answer" }];
      if (kind === "renewal") return [{ tone: "wait", icon: "calendar", text: "Contract ending" }];
      return [{ tone: "lost", icon: "calendar", text: "Contract lapsed" }];
    }
    case "dispute":
      return [{ tone: "wait", icon: "chat", text: "Disputed by the customer" }];
    case "chain":
      return [{ tone: "wait", icon: "user", text: "For a person" }];
  }
}
