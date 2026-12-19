import "server-only";
import { euros } from "@/lib/format";
import type { ReplayVisit } from "./day";
import { endOf, type Moment, type Version, type Caption } from "./timeline";

interface Scene extends Record<Version, (visit: ReplayVisit) => Caption> {
  visitId: string;
  hold: number;
  turnsAfter?: number;
}

const bill = (v: ReplayVisit) => euros(v.engine);
const lost = (v: ReplayVisit) => euros(v.lost);

/** Six real visits of the day. The words are ours, every amount comes from the visit. */
const SCENES: Scene[] = [
  {
    visitId: "LY26-3228",
    hold: 10,
    turnsAfter: 5.5,
    happened: (v) => ({ title: `${euros(Math.floor(v.lost))} fitted. ${euros(v.invoiced ?? 0)} billed.`, text: `${v.city}, near Lyon. The new compressor is on the paper slip, not on the invoice.` }),
    coldflow: (v) => ({ title: `${euros(Math.floor(v.lost))} fitted. ${bill(v)} billed.`, text: "The technician says what they fitted. The part and the labour reach the invoice." }),
  },
  {
    visitId: "LY26-3268",
    hold: 4,
    happened: (v) => ({ title: `${lost(v)} of work. No invoice.`, text: `${v.city}. A fan is replaced, the machine runs again, and the customer never gets a bill.` }),
    coldflow: (v) => ({ title: `${bill(v)} of work. ${bill(v)} billed.`, text: `${v.city}. The same report becomes an invoice, ready to approve.` }),
  },
  {
    visitId: "LY26-3437",
    hold: 4.5,
    happened: (v) => ({ title: "Which machine? Nobody knows.", text: `${v.city}. The slip does not say what was repaired, and ${lost(v)} is never billed.` }),
    coldflow: (v) => ({ title: "Which machine? coldflow.ai asks.", text: `${v.city}. ${bill(v)} goes on the invoice, and someone confirms the machine.` }),
  },
  {
    visitId: "INT-IDF-2026-11038",
    hold: 5,
    happened: (v) => ({ title: "In Paris, a compressor is billed the same day.", text: `${v.city}. The technician reports on a phone, not on paper: ${euros(v.invoiced ?? 0)}.` }),
    coldflow: (v) => ({ title: "Already right? Nothing changes.", text: `${v.city}. A new compressor, ${bill(v)}: the same invoice, to the cent.` }),
  },
  {
    visitId: "INT-IDF-2026-10973",
    hold: 4.5,
    happened: (v) => ({ title: "The right pump is not in the van.", text: `${v.city}. The ice machine stays broken, and someone will have to come back.` }),
    coldflow: (v) => ({ title: "The pump is missing here too.", text: `${v.city}. The visit is billed, ${bill(v)}, and someone still has to come back.` }),
  },
  {
    visitId: "LY26-3564",
    hold: 4,
    happened: (v) => ({ title: "One last repair slips away.", text: `${v.city}. Fixed on site, ${lost(v)}, never billed.` }),
    coldflow: (v) => ({ title: "The last repair is billed too.", text: `${v.city}. Fixed on site, ${bill(v)}.` }),
  },
];

export function storyOf(visits: ReplayVisit[]): Moment[] {
  return SCENES.map(({ visitId, hold, turnsAfter, happened, coldflow }) => {
    const visit = visits.find((v) => v.id === visitId);
    if (!visit) throw new Error(`The story needs visit ${visitId}`);
    return { visitId, branch: visit.branch, at: endOf(visit), hold, turnsAfter, happened: happened(visit), coldflow: coldflow(visit) };
  }).sort((a, b) => a.at - b.at);
}
