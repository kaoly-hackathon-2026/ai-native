import type { IconName } from "@/components/ui/Icon";
import type { Doer } from "./By";

/** What the map counts live, from the events of the demo space and the drafts the code wrote. */
export interface AgentCounts {
  calls: number;
  parts: number;
  grouped: number;
  reports: number;
  priced: number;
  drafts: number;
}

export interface Agent {
  id: string;
  name: string;
  by: Doer;
  /** The model, named exactly, or what the code reads. */
  engine: string;
  does: string;
  icon: IconName;
  count: (c: AgentCounts) => string | null;
  /** The department it serves and the person who approves: the link opens that person's screen. */
  serves: { department: string; person: string; href: string };
}

const many = (n: number, one: string, more = `${one}s`) =>
  n > 0 ? `${n.toLocaleString("en-GB")} ${n === 1 ? one : more}` : null;

/**
 * What runs at Brévane, in the order of a repair's life, as docs/architecture.md draws it.
 * Only two things are a model: Mistral Medium and Voxtral. Everything else is code.
 */
export const AGENTS: Agent[] = [
  {
    id: "phone",
    name: "Phone assistant",
    by: "AI",
    engine: "Voxtral listens and speaks, Mistral Medium answers",
    does: "Answers the customer, logs the breakdown, gives a real slot",
    icon: "phone",
    count: (c) => many(c.calls, "call logged", "calls logged"),
    serves: {
      department: "Operations",
      person: "Operations Director",
      href: "/activity",
    },
  },
  {
    id: "parts",
    name: "Parts model",
    by: "Code",
    engine: "Statistics of past repairs on the same machine",
    does: "Chooses the parts to load before the van leaves",
    icon: "box",
    count: (c) => many(c.parts, "part suggested", "parts suggested"),
    serves: {
      department: "Logistics",
      person: "Logistics manager",
      href: "/activity",
    },
  },
  {
    id: "trips",
    name: "Trip grouping",
    by: "Code",
    engine: "Planned visits, addresses and technicians",
    does: "Puts nearby visits on the same trip",
    icon: "route",
    count: (c) => many(c.grouped, "trip grouped", "trips grouped"),
    serves: {
      department: "Operations",
      person: "Operations Director",
      href: "/activity",
    },
  },
  {
    id: "reports",
    name: "Report reader",
    by: "AI",
    engine: "Voxtral listens, Mistral Medium reads the report",
    does: "Turns the technician's words into a report, no slip to retype",
    icon: "mic",
    count: (c) => many(c.reports, "report read", "reports read"),
    serves: { department: "Field", person: "Technician", href: "/route/E097" },
  },
  {
    id: "invoices",
    name: "Invoice engine",
    by: "Code",
    engine: "2026 rate card, contracts, warranties",
    does: "Prices each visit the same day it is reported",
    icon: "receipt",
    count: (c) => many(c.priced, "visit priced", "visits priced"),
    serves: {
      department: "Finance",
      person: "Chief Financial Officer",
      href: "/office?desk=finance",
    },
  },
  {
    id: "followups",
    name: "Follow-up writer",
    by: "Code",
    engine: "Sage, EBP, quotes and contracts files",
    does: "Writes reminders, credit notes, quotes and renewals",
    icon: "send",
    count: (c) => many(c.drafts, "draft written", "drafts written"),
    serves: {
      department: "Sales",
      person: "Sales Director",
      href: "/office?desk=sales",
    },
  },
];
