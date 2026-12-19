import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

/**
 * The meaning colours of the product. One colour, one message, the same on every screen:
 * lost is money or a trip lost and anything urgent, wait is what waits for a part or a decision,
 * kept is what is billed, ready or done, live is what happens now and where to go.
 */
export type Tone = "lost" | "wait" | "kept" | "live" | "plain";

const TONES: Record<Tone, string> = {
  lost: "bg-lost-soft text-lost",
  wait: "bg-wait-soft text-wait",
  kept: "bg-kept-soft text-kept",
  live: "bg-live-soft text-live",
  plain: "bg-surface text-ink",
};

/** A state said in one or two words, with its icon and its colour. Never colour alone: the word carries the message. */
export function Tag({ tone = "plain", icon, children, className = "" }: { tone?: Tone; icon?: IconName; children: ReactNode; className?: string }) {
  return (
    <span className={`inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium whitespace-nowrap ${TONES[tone]} ${className}`}>
      {icon && <Icon name={icon} size={16} className="stroke-2" />}
      {children}
    </span>
  );
}

const BADGE_SIZES = { sm: "size-9", md: "size-12", lg: "size-14" };
const ICON_SIZES = { sm: 18, md: 24, lg: 28 };

/** An icon on its soft colour: the landmark that lets an eye find a kind of information before reading. Always next to a word. */
export function IconBadge({ name, tone = "plain", size = "md", className = "" }: { name: IconName; tone?: Tone; size?: keyof typeof BADGE_SIZES; className?: string }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-block ${BADGE_SIZES[size]} ${TONES[tone]} ${className}`}>
      <Icon name={name} size={ICON_SIZES[size]} />
    </span>
  );
}
