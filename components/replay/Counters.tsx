import { euros } from "@/lib/format";
import type { Version } from "@/lib/replay/timeline";

const whole = (amount: number) => euros(Math.round(amount));
const NAMES: Record<Version, string> = { happened: "What happened", coldflow: "With coldflow.ai" };

/** The two versions of the same day. Each one is also the button that shows it on the maps. */
export function Counters({ billed, lost, version, onChoose }: { billed: Record<Version, number>; lost: number; version: Version; onChoose: (version: Version) => void }) {
  return (
    <div role="group" aria-label="Version of the day" className="grid grid-cols-2 gap-1 rounded-card bg-surface p-1">
      {(["happened", "coldflow"] as const).map((name) => {
        const missing = name === "happened" ? lost : 0;
        return (
          <button
            key={name}
            type="button"
            aria-pressed={version === name}
            onClick={() => onChoose(name)}
            className="group rounded-lg px-4 py-2 text-left transition-colors duration-200 hover:bg-page/60 aria-pressed:bg-page sm:px-5 sm:py-4"
          >
            <span className="block text-sm text-muted group-aria-pressed:font-medium group-aria-pressed:text-accent sm:text-base">{NAMES[name]}</span>
            <span className={`block text-3xl sm:mt-1 font-medium tracking-tight tabular-nums sm:text-4xl ${missing > 0 ? "text-alert" : "text-ink"}`}>{whole(missing)}</span>
            <span className="block text-sm text-muted">never billed</span>
            <span className="block text-sm text-ink sm:mt-1 tabular-nums">{whole(billed[name])} billed</span>
          </button>
        );
      })}
    </div>
  );
}
