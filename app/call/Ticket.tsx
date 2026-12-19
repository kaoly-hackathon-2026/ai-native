import { IconBadge, Tag } from "@/components/ui/Tag";
import { slotText } from "@/lib/format";
import type { Language } from "@/lib/use-language";
import type { T, Visit } from "./call";

/** A confirmed time slot, as a ticket the customer keeps: its values come from the schedule, not from the model's sentence. */
export function Ticket({ visit, language, t }: { visit: Visit; language: Language; t: T }) {
  return (
    <section aria-label={t("Your time slot", "Votre créneau")} className="relative -rotate-1 animate-pop overflow-hidden rounded-card bg-page shadow-float">
      <div className="flex items-start gap-4 p-5 pb-4">
        <IconBadge name="calendar" tone="kept" size="lg" />
        <p className="flex min-w-0 flex-col">
          <span className="text-sm text-muted">{t("Your time slot", "Votre créneau")}</span>
          <span className="text-lg font-medium tracking-tight">{visit.day[language]}</span>
        </p>
      </div>
      <p className="figure px-5 pb-5 text-5xl sm:text-6xl">{slotText(visit.slot, language)}</p>
      <div className="relative flex flex-wrap items-center justify-between gap-3 border-t-2 border-dashed border-line px-5 py-4">
        <span aria-hidden className="absolute -top-3 -left-3 size-6 rounded-full bg-surface" />
        <span aria-hidden className="absolute -top-3 -right-3 size-6 rounded-full bg-surface" />
        {visit.technician && (
          <p className="flex items-center gap-3">
            <IconBadge name="user" size="sm" />
            <span className="flex flex-col">
              <span className="text-sm text-muted">{t("Your technician", "Votre technicien")}</span>
              <span className="text-lg font-medium tracking-tight">{visit.technician}</span>
            </span>
          </p>
        )}
        <Tag tone="kept" icon="check">
          {t("Confirmed in the schedule", "Confirmé au planning")}
        </Tag>
      </div>
    </section>
  );
}
