import { Icon, type IconName } from "@/components/ui/Icon";
import { IconBadge } from "@/components/ui/Tag";
import type { Kind, Line } from "./script";

const KIND_ICON: Record<Kind, IconName> = { AI: "spark", Code: "list", "A person": "user" };

/** Who does it: a model, code or a person. Said with a word and an icon, as on /proof. */
export function KindTag({ kind }: { kind: Kind }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-ink/25 bg-page px-2 py-0.5 text-sm font-semibold whitespace-nowrap">
      <Icon name={KIND_ICON[kind]} size={14} className="stroke-2" />
      {kind}
    </span>
  );
}

/** One line of the log. The line being said is lifted out of the list; the ones before it rest, shorter. */
export function LogLine({ line, current, quote = false }: { line: Line; current: boolean; quote?: boolean }) {
  if (!current) {
    return (
      <div className="flex items-start gap-2.5 py-1">
        <IconBadge name={line.icon} size="sm" className="!size-7 !rounded-lg" />
        <p className="line-clamp-2 min-w-0 flex-1 text-sm"><span className="font-semibold">{line.who}</span> · {line.text}</p>
        <KindTag kind={line.kind} />
      </div>
    );
  }
  return (
    <div className="rounded-block bg-page p-3.5 shadow-float motion-safe:animate-rise">
      <div className="flex items-center gap-2.5">
        <IconBadge name={line.icon} tone="live" size="sm" />
        <p className="min-w-0 flex-1 text-base font-semibold">{line.who}</p>
        <KindTag kind={line.kind} />
      </div>
      <p className="mt-2 text-lg leading-snug text-pretty">{line.text}</p>
      {quote && line.quote && (
        <p className="mt-1.5 border-l-4 border-live/40 pl-3 text-base">
          <span lang="fr">« {line.quote.fr} »</span>
          <span className="block text-sm text-muted">{line.quote.en}</span>
        </p>
      )}
      {line.by && <p className="mt-1 text-sm text-muted">{line.by}</p>}
      {line.before && line.after && (
        <dl className="mt-2.5 grid grid-cols-[auto_1fr] items-baseline gap-x-2.5 gap-y-1 border-t border-line pt-2.5 text-sm">
          <dt className="font-medium text-muted">Before</dt>
          <dd className="text-lost">{line.before}</dd>
          <dt className="font-medium text-muted">Now</dt>
          <dd className="font-medium text-kept">{line.after}</dd>
        </dl>
      )}
    </div>
  );
}
