import type { IconName } from "@/components/ui/Icon";
import type { Tone } from "@/components/ui/Tag";
import type { MondayPoint } from "@/lib/followups/monday";

/**
 * One message per decision, so one tone: money waiting for a reminder and revenue at risk wait,
 * work never billed is lost. Coral appears once on the page.
 */
export const LOOKS: Record<
  MondayPoint["id"],
  { tone: Tone; icon: IconName; tag: string; summary: string; text: string; soft: string; action: { href: string; label: string } }
> = {
  collect: {
    tone: "wait",
    icon: "hourglass",
    tag: "Waiting",
    summary: "overdue, never chased",
    text: "text-wait",
    soft: "bg-wait-soft",
    action: { href: "/office", label: "Open the drafts" },
  },
  renew: {
    tone: "wait",
    icon: "calendar",
    tag: "At risk",
    summary: "contracts ending soon",
    text: "text-wait",
    soft: "bg-wait-soft",
    action: { href: "/office", label: "Open the drafts" },
  },
  bill: {
    tone: "lost",
    icon: "receipt",
    tag: "Lost",
    summary: "work never billed",
    text: "text-lost",
    soft: "bg-lost-soft",
    action: { href: "/route/E097", label: "See the technician's screen" },
  },
};
