import type { Metadata } from "next";
import { followUpFacts, followUps, officeDrafts, stopInfos } from "@/lib/followups/facts";
import { OfficePile } from "./OfficePile";

export const metadata: Metadata = { title: "Invoices and reminders · coldflow.ai" };

export default function OfficePage() {
  const { setAside } = followUps();
  return <OfficePile drafts={officeDrafts()} setAside={setAside} stops={stopInfos()} lastInvoiceNumber={followUpFacts().lastInvoiceNumber} />;
}
