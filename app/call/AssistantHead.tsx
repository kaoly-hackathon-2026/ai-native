"use client";

import { useRef } from "react";
import type { IconName } from "@/components/ui/Icon";
import { Snowflake } from "@/components/ui/Snowflake";
import { Tag, type Tone } from "@/components/ui/Tag";
import type { T } from "./call";
import { useLoudness } from "./use-loudness";

export type AssistantState = "idle" | "listening" | "thinking" | "speaking" | "ended";

/**
 * The snowflake is the assistant. What it does is said three times: by motion, by colour and by a word under it.
 * Listening, a blue ring follows the customer's real loudness; thinking, it turns; speaking, three soft rings leave it.
 */
export function AssistantHead({ state, microphone, t }: { state: AssistantState; microphone: MediaStream | null; t: T }) {
  const ring = useRef<HTMLSpanElement>(null);
  useLoudness(microphone, ring);
  const said: Record<AssistantState, { tone: Tone; icon: IconName; text: string }> = {
    idle: { tone: "plain", icon: "phone", text: t("On the line", "En ligne") },
    listening: { tone: "live", icon: "mic", text: t("Listening", "J'écoute") },
    thinking: { tone: "plain", icon: "hourglass", text: t("Answering…", "Je réponds…") },
    speaking: { tone: "live", icon: "sound", text: t("Speaking", "Je parle") },
    ended: { tone: "wait", icon: "user", text: t("Call transferred", "Appel transféré") },
  };
  const now = said[state];
  return (
    <div className="flex w-24 flex-col items-center gap-1">
      <span className="relative grid size-24 place-items-center">
        {state === "listening" && (
          <span ref={ring} aria-hidden className="absolute inset-3 rounded-full border-[3px] border-live bg-live-soft transition-transform duration-100" style={{ transform: "scale(calc(1 + var(--loud, 0) * 0.45))" }} />
        )}
        {state === "speaking" && [0, 1, 2].map((i) => <span key={i} aria-hidden className="absolute inset-4 animate-ring rounded-full border-2 border-live/60" style={{ animationDelay: `${i * 600}ms` }} />)}
        <span className="relative grid size-16 place-items-center rounded-full bg-page shadow-card">
          <Snowflake size={40} turn={state === "thinking"} />
        </span>
      </span>
      <span role="status" className="flex justify-center">
        <Tag tone={now.tone} icon={now.icon}>
          {now.text}
        </Tag>
      </span>
    </div>
  );
}
