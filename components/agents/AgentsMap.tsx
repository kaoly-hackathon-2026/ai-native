import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { IconBadge } from "@/components/ui/Tag";
import { AGENTS, type AgentCounts } from "./agents";
import { By } from "./By";

/**
 * What runs at Brévane, as stops along one thick blue route, in the order of a repair's life.
 * Each stop opens the screen of the person who approves its work: the only place where a profile is switched.
 */
export function AgentsMap({ counts }: { counts: AgentCounts }) {
  return (
    <section
      data-tour="ceo-agents"
      aria-labelledby="agents-title"
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="agents-title" className="text-2xl font-medium tracking-tight">
          What runs for you
        </h2>
        <p className="text-muted">
          From the customer&apos;s call to the invoice. Open one to see it as the
          person who approves it.
        </p>
      </div>

      <ol className="relative grid gap-4 pl-10 xl:grid-cols-6 xl:gap-3 xl:pt-0 xl:pl-0">
        {/* The route: down the left on a phone, across the page on a large screen. */}
        <span
          aria-hidden
          className="absolute top-3 bottom-3 left-[0.9rem] w-2 rounded-full bg-live/85 xl:top-auto xl:right-6 xl:bottom-[2.6rem] xl:left-6 xl:h-2 xl:w-auto"
        />
        {AGENTS.map((agent) => {
          const count = agent.count(counts);
          return (
            <li key={agent.id} className="relative flex xl:flex-col">
              <span
                aria-hidden
                className="absolute top-7 -left-10 grid size-9 place-items-center rounded-full border-4 border-live bg-page xl:static xl:order-2 xl:mx-auto xl:my-2.5 xl:size-9"
              >
                <span className="size-2.5 rounded-full bg-live" />
              </span>
              <Link
                href={agent.serves.href}
                className="press group card flex w-full flex-col gap-3 p-5 transition-transform hover:-translate-y-0.5 xl:order-1 xl:h-full xl:p-4"
              >
                <span className="flex items-center justify-between gap-2">
                  <IconBadge name={agent.icon} tone="live" size="sm" />
                  <By by={agent.by} />
                </span>
                <span className="flex flex-col gap-1">
                  <span className="text-lg leading-tight font-medium">
                    {agent.name}
                  </span>
                  <span className="text-ink">{agent.does}</span>
                  <span className="text-sm text-muted">{agent.engine}</span>
                </span>
                <span className="mt-auto flex flex-col gap-3">
                  {count && (
                    <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-kept-soft px-3 py-1 text-sm font-medium text-kept">
                      <Icon name="check" size={16} className="stroke-2" />
                      {count}
                    </span>
                  )}
                  <span className="flex items-center gap-1.5 border-t border-line pt-3 text-sm font-medium text-live">
                    <Icon name="user" size={16} />
                    <span className="min-w-0 flex-1">
                      Open as the {agent.serves.person}
                    </span>
                    <Icon
                      name="arrow"
                      size={16}
                      className="transition-transform group-hover:translate-x-0.5"
                    />
                  </span>
                </span>
              </Link>
              <span
                aria-hidden
                className="order-3 hidden text-center text-sm font-medium text-muted xl:block"
              >
                {agent.serves.department}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
