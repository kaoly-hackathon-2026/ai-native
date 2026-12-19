import type { ComponentProps } from "react";

/** A white card with depth. Inside it, pale blocks: <Block>. */
export function Card({ className = "", ...props }: ComponentProps<"section">) {
  return <section className={`card p-6 ${className}`} {...props} />;
}

/** A pale inner block of a card: one fact, one list. */
export function Block({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-block bg-surface p-5 ${className}`} {...props} />;
}

/** What floats over a map or the light: translucent, blurred, with a thin white edge. */
export function Glass({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`glass rounded-card ${className}`} {...props} />;
}
