import { Icon } from "@/components/ui/Icon";
import { IconBadge, Tag } from "@/components/ui/Tag";
import type { Review } from "@/lib/followups/live";
import { iconOf, lineOf, type Item } from "./items";

export const RESULT: Record<Review["action"], { text: string; tone: "kept" | "plain" }> = {
  approved: { text: "Approved", tone: "kept" },
  edited: { text: "Approved with your changes", tone: "kept" },
  dismissed: { text: "Dismissed", tone: "plain" },
};

/** One row of the pile. The selected one is lifted out of the list, white, and reaches over the sheet. A handled one folds to a line. */
export function PileRow({ item, selected, result, onPick }: { item: Item; selected: boolean; result: Review["action"] | null; onPick: () => void }) {
  const line = lineOf(item);
  if (result) {
    const look = RESULT[result];
    return (
      <button
        type="button"
        onClick={onPick}
        aria-current={selected || undefined}
        className={`press flex w-full items-center gap-3 rounded-block px-3 py-2 text-left transition-[background,transform] duration-300 ease-out-soft hover:bg-page/60 ${selected ? "bg-page shadow-card min-[1000px]:translate-x-5" : ""}`}
      >
        <span className="min-w-0 flex-1 truncate text-muted">{line.name}</span>
        <Tag tone={look.tone} icon={look.tone === "kept" ? "check" : "close"}>
          {look.text}
        </Tag>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onPick}
      aria-current={selected || undefined}
      className={`press group relative flex w-full items-center gap-3.5 rounded-block px-3 text-left transition-[background,box-shadow,transform,padding] duration-300 ease-out-soft ${
        selected ? "z-10 bg-page py-4 shadow-float min-[1000px]:translate-x-5" : "py-3 hover:bg-page/60"
      }`}
    >
      <IconBadge name={iconOf(item)} size={selected ? "md" : "sm"} className={selected ? "" : "bg-page/70"} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`truncate font-medium ${selected ? "text-lg" : ""}`}>{line.name}</span>
        <span className="truncate text-muted">{line.what}</span>
      </span>
      <span className="flex shrink-0 flex-col items-end">
        <span className={`font-medium tracking-tight tabular-nums ${selected ? "text-lg" : ""}`}>{line.amount}</span>
        <span className="text-sm text-muted">{line.unit}</span>
      </span>
      <Icon name="arrow" size={18} className={`text-muted min-[1000px]:hidden`} />
    </button>
  );
}
