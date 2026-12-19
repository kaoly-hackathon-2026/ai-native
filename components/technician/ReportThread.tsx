import { Icon } from "@/components/ui/Icon";

export type Stage = "say" | "check" | "sign" | "sent";

const STAGES = ["say", "check", "sign"] as const;

/** The report as the next piece of the day's route: three steps on one short blue line. */
export function ReportThread({ stage, t }: { stage: Stage; t: (english: string, french: string) => string }) {
  const names = { say: t("Say it", "Dites-le"), check: t("Check", "Vérifiez"), sign: t("Sign", "Signez") };
  const at = stage === "sent" ? STAGES.length : STAGES.indexOf(stage);
  return (
    <ol aria-label={t("Steps of the report", "Étapes du rapport")} className="relative grid grid-cols-3">
      {STAGES.map((name, i) => {
        const done = i < at;
        const now = i === at;
        return (
          <li key={name} aria-current={now ? "step" : undefined} className="relative flex flex-col items-center gap-1.5">
            {/* The line towards the next step: solid once this one is done, paler ahead. */}
            {i < STAGES.length - 1 && (
              <span
                aria-hidden
                className={`absolute top-[0.9375rem] left-1/2 h-1.5 w-full -translate-y-1/2 rounded-full ${
                  stage === "sent" ? "bg-kept" : done ? "bg-live" : "bg-[color-mix(in_srgb,var(--color-live)_28%,var(--color-surface))]"
                }`}
              />
            )}
            <span
              aria-hidden
              className={`relative grid size-[1.875rem] place-items-center rounded-full shadow-[0_0_0_4px_var(--color-page)] ${
                done ? `bg-kept text-on-accent ${stage === "sent" && i === STAGES.length - 1 ? "animate-pop" : ""}` : now ? "bg-live text-on-accent" : "border-[5px] border-live bg-page"
              }`}
            >
              {done && <Icon name="check" size={18} className="stroke-[2.4]" />}
              {now && <span className="size-2.5 rounded-full bg-page" />}
            </span>
            <span className={`text-sm ${now ? "font-medium text-live" : done ? "text-kept" : "text-muted"}`}>
              {names[name]}
              {done && <span className="sr-only"> {t("(done)", "(fait)")}</span>}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
