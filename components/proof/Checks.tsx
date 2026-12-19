import { Icon } from "@/components/ui/Icon";
import { Tag } from "@/components/ui/Tag";
import type { ProofCheck } from "@/lib/proof/run";

const GROUPS: { group: ProofCheck["group"]; title: string }[] = [
  { group: "invoices", title: "Brévane's real invoices" },
  { group: "reference", title: "Reference cases" },
  { group: "data", title: "Traps in the data" },
];

/** Every check of the run, in its three groups. A line that fails opens by itself. */
export function Checks({ checks }: { checks: ProofCheck[] }) {
  return (
    <div className="flex flex-col gap-10">
      {GROUPS.map(({ group, title }) => {
        const lines = checks.filter((check) => check.group === group);
        const passed = lines.filter((check) => check.pass).length;
        return (
          <section key={group} className="flex flex-col gap-3">
            <h2 className="flex flex-wrap items-baseline gap-x-3 px-1 text-lg font-medium tracking-tight">
              {title}
              <span className={`text-sm tabular-nums ${passed === lines.length ? "text-kept" : "text-lost"}`}>
                {passed} of {lines.length} pass
              </span>
            </h2>
            <ul className="card divide-y divide-line overflow-hidden">
              {lines.map((check) => (
                <CheckLine key={check.title} check={check} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function CheckLine({ check }: { check: ProofCheck }) {
  return (
    <li>
      <details open={!check.pass} className={`group ${check.pass ? "" : "bg-lost-soft"}`}>
        <summary className="grid cursor-pointer list-none grid-cols-2 items-start gap-x-5 gap-y-3 px-5 py-4 md:grid-cols-[6rem_1.3fr_1fr_1fr_auto] md:items-center [&::-webkit-details-marker]:hidden">
          <span className="col-span-2 flex items-start gap-3 md:contents">
            <Tag tone={check.pass ? "kept" : "lost"} icon={check.pass ? "check" : "alert"} className="justify-self-start">
              {check.pass ? "Pass" : "Fail"}
            </Tag>
            <span className="flex-1 pt-0.5 font-medium text-pretty md:pt-0">{check.title}</span>
          </span>
          <span className="flex flex-col">
            <span className="text-sm text-muted">Expected</span>
            <span className="tabular-nums">{check.expected}</span>
          </span>
          <span className="flex flex-col">
            <span className="text-sm text-muted">Got</span>
            <span className={`tabular-nums ${check.pass ? "" : "font-medium text-lost"}`}>{check.obtained}</span>
          </span>
          <Icon name="down" size={20} className="text-muted transition-transform group-open:rotate-180 max-md:hidden" />
        </summary>
        <p className="px-5 pb-4 text-sm text-muted md:pl-[7.25rem]">
          Read from {check.source} · {check.ms} ms
        </p>
      </details>
    </li>
  );
}
