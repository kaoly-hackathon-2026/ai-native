import { useId } from "react";
import { Icon } from "@/components/ui/Icon";

/**
 * The day as a route: one thick round line down the left edge, one node per stop.
 * Each row draws its own piece of the line, above and below its node, so rows of any height join up.
 */

/** Sent: the stop in focus whose report has just reached the office. */
export type NodeKind = "done" | "now" | "sent" | "later" | "finished";
/** Done: the part of the route already driven. Ahead: still to drive, paler, with chevrons. Finished: the whole day, green. */
export type Stretch = "done" | "ahead" | "finished";

/** Distance between two rows of the day: the line crosses it. */
export const ROW_GAP = "1rem";

/** Where each kind of node sits, from the top of its row: the centre of the line's turn. */
const CENTRE: Record<NodeKind, string> = { done: "1.75rem", now: "2.625rem", sent: "2.625rem", later: "2.25rem", finished: "2.625rem" };

function Piece({ stretch, top, bottom }: { stretch: Stretch; top: string; bottom: string }) {
  const id = useId();
  if (stretch !== "ahead")
    return <span aria-hidden className={`absolute left-1/2 w-1.5 -translate-x-1/2 ${stretch === "finished" ? "bg-kept" : "bg-live"}`} style={{ top, bottom }} />;
  // Still ahead: an opaque pale blue, so overlapping pieces never darken, with small chevrons pointing down the route.
  return (
    <span aria-hidden className="absolute left-1/2 w-1.5 -translate-x-1/2 bg-[color-mix(in_srgb,var(--color-live)_28%,var(--color-surface))]" style={{ top, bottom }}>
      <svg className="absolute inset-0 size-full" aria-hidden>
        <defs>
          <pattern id={id} width="6" height="22" patternUnits="userSpaceOnUse">
            <path d="M1 9.5l2 2.2 2-2.2" className="fill-none stroke-live" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${id})`} />
      </svg>
    </span>
  );
}

function Node({ kind }: { kind: NodeKind }) {
  if (kind === "now")
    return (
      <span className="grid size-12 place-items-center rounded-full bg-live text-on-accent shadow-[0_0_0_5px_var(--color-page),0_10px_24px_-8px_rgb(10_102_194/0.6)]">
        <Icon name="van" size={26} />
      </span>
    );
  if (kind === "done" || kind === "finished" || kind === "sent")
    return (
      <span className={`grid place-items-center rounded-full bg-kept text-on-accent shadow-[0_0_0_4px_var(--color-page)] ${kind === "done" ? "size-8" : "size-12"} ${kind === "sent" ? "animate-pop" : ""}`}>
        <Icon name="check" size={kind === "done" ? 18 : 26} className="stroke-[2.4]" />
      </span>
    );
  return <span className="block size-6 rounded-full border-[5px] border-live bg-page shadow-[0_0_0_3px_var(--color-surface)]" />;
}

/** The left column of one row: the line coming in, the node, the line going on. */
export function Rail({ kind, above, below, shift = "0rem" }: { kind: NodeKind; above: Stretch | null; below: Stretch | null; shift?: string }) {
  // `shift` moves the node down when its row tucks under the one above it.
  const centre = `calc(${CENTRE[kind]} + ${shift})`;
  return (
    <div aria-hidden className="relative">
      {above && <Piece stretch={above} top={`calc(-1 * ${ROW_GAP})`} bottom={`calc(100% - ${centre})`} />}
      {below && <Piece stretch={below} top={centre} bottom="0" />}
      <span className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top: centre }}>
        <Node kind={kind} />
      </span>
    </div>
  );
}
