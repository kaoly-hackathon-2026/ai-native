"use client";

import { useState, type CSSProperties } from "react";
import { IconBadge, Tag } from "@/components/ui/Tag";
import type { Step } from "@/lib/proof/steps";

/** A person acts on every step but the ones that only help reading. */
const personActs = (step: Step) => !step.person.startsWith("Nobody");

/** Who does a step, said in words: the model, our code, and a person when one has to act. */
function Who({ step }: { step: Step }) {
  return (
    <>
      {step.by === "AI" ? (
        <Tag icon="spark" className="bg-ink! text-on-ink!">
          AI
        </Tag>
      ) : (
        <Tag icon="keyboard" className="bg-page! shadow-card">
          Code
        </Tag>
      )}
      {personActs(step) && (
        <Tag icon="user" className="bg-page! shadow-card">
          A person
        </Tag>
      )}
    </>
  );
}

function Detail({ step }: { step: Step }) {
  return (
    <dl className="flex flex-col gap-3">
      {(
        [
          ["doc", "Reads", step.reads],
          ["pen", "Writes", step.writes],
          ["user", "A person", step.person],
        ] as const
      ).map(([icon, label, text]) => (
        <div key={label} className="flex items-start gap-3">
          <IconBadge name={icon} size="sm" />
          <div className="flex flex-col">
            <dt className="text-sm text-muted">{label}</dt>
            <dd className="text-pretty">{text}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

/**
 * The way a visit goes through the system, drawn as the product's route: one node per step, tagged by who does it.
 * On a wide screen the route crosses the page and the chosen step opens under its node; on a phone it runs down the left with every step open.
 */
export function Steps({ steps }: { steps: Step[] }) {
  const [chosen, setChosen] = useState(2);
  const step = steps[chosen] ?? steps[0];
  if (!step) return null;
  return (
    <>
      <div className="flex flex-col max-[999px]:hidden">
        <ol className="grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
          {steps.map((s, i) => (
            <li key={s.step} className="flex">
              <button type="button" aria-pressed={i === chosen} onClick={() => setChosen(i)} className="group flex w-full flex-col items-center gap-3 rounded-block pt-2 pb-3 text-center">
                <span className="flex h-[4.5rem] flex-col items-center justify-end gap-1">
                  <Who step={s} />
                </span>
                <span className={`relative flex w-full justify-center before:absolute before:inset-x-0 before:top-1/2 before:h-3 before:-translate-y-1/2 before:bg-live ${i === 0 ? "before:rounded-l-full" : ""} ${i === steps.length - 1 ? "before:rounded-r-full" : ""}`}>
                  <span className="relative size-8 rounded-full border-[6px] border-live bg-page transition-transform duration-200 group-hover:scale-110 group-aria-pressed:scale-125 group-aria-pressed:bg-ink" />
                </span>
                <span className="px-2 text-sm text-pretty group-aria-pressed:font-medium">
                  <span className="tabular-nums text-muted">{i + 1}. </span>
                  {s.step}
                </span>
              </button>
            </li>
          ))}
        </ol>
        <div aria-live="polite" className="relative pt-6" style={{ "--at": `${((chosen + 0.5) * 100) / steps.length}%` } as CSSProperties}>
          <span aria-hidden className="absolute top-0 left-(--at) h-6 w-0.5 -translate-x-1/2 rounded-full bg-ink/35 transition-[left] duration-200" />
          <div className="card relative left-[clamp(15rem,var(--at),calc(100%-15rem))] flex w-[30rem] -translate-x-1/2 flex-col gap-4 p-6 shadow-float transition-[left] duration-200">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="mr-auto text-lg font-medium tracking-tight">{step.step}</h3>
              <Who step={step} />
            </div>
            <Detail step={step} />
          </div>
        </div>
      </div>

      <ol className="relative flex flex-col gap-8 pl-10 before:absolute before:inset-y-2 before:left-2 before:w-3 before:rounded-full before:bg-live min-[1000px]:hidden">
        {steps.map((s, i) => (
          <li key={s.step} className="relative flex flex-col gap-3">
            <span aria-hidden className="absolute top-0.5 -left-[2.375rem] size-6 rounded-full border-[5px] border-live bg-page" />
            <h3 className="text-lg font-medium tracking-tight">
              <span className="tabular-nums text-muted">{i + 1}. </span>
              {s.step}
            </h3>
            <div className="flex flex-wrap gap-2">
              <Who step={s} />
            </div>
            <Detail step={s} />
          </li>
        ))}
      </ol>
    </>
  );
}
