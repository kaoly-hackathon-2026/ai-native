import type { IconName } from "@/components/ui/Icon";
import { IconBadge, Tag, type Tone } from "@/components/ui/Tag";
import type { Priority } from "@/lib/types";
import type { Language } from "@/lib/use-language";
import type { LoggedView, PartView, T } from "./call";

function priorityTag(priority: Priority, t: T): { tone: Tone; icon: IconName; text: string } {
  return {
    P1: { tone: "lost" as const, icon: "alert" as const, text: t("Urgent: a visit today", "Urgent : passage aujourd'hui") },
    P2: { tone: "wait" as const, icon: "hourglass" as const, text: t("Within 24 hours", "Sous 24 heures") },
    P3: { tone: "plain" as const, icon: "calendar" as const, text: t("Not urgent: a visit will be planned", "Pas urgent : une visite sera planifiée") },
  }[priority];
}

function stockText(part: PartView, t: T) {
  const pieces = [
    part.vansWithIt > 0 && t(`in ${part.vansWithIt} van${part.vansWithIt > 1 ? "s" : ""}`, `dans ${part.vansWithIt} camion${part.vansWithIt > 1 ? "s" : ""}`),
    part.inWarehouse > 0 && t(`${part.inWarehouse} at the warehouse`, `${part.inWarehouse} au magasin`),
    part.inOtherBranch > 0 && t(`${part.inOtherBranch} at the other branch`, `${part.inOtherBranch} à l'autre agence`),
  ].filter(Boolean);
  return pieces.length ? pieces.join(" · ") : t("to order", "à commander");
}

/** A part within reach is kept; one to order, or to bring from the other branch, waits. */
const partTone = (part: PartView): Tone => (part.place === "van" || part.place === "warehouse" ? "kept" : "wait");

/**
 * What the office received the moment the assistant logged the breakdown: how urgent, and the likely parts.
 * `quiet` holds the arrival sound back while the assistant's voice may be playing.
 */
export function Breakdown({ logged, language, t, quiet }: { logged: LoggedView; language: Language; t: T; quiet: boolean }) {
  const priority = priorityTag(logged.priority, t);
  return (
    <section data-sound-on-show={quiet ? undefined : "success"} className="card flex animate-pop flex-col gap-4 p-5 shadow-float">
      <div className="flex items-start gap-4">
        <IconBadge name="wrench" tone={priority.tone} size="lg" />
        <div className="flex min-w-0 flex-col items-start gap-2">
          <h2 className="text-lg font-medium tracking-tight">{t("Breakdown logged", "Panne enregistrée")}</h2>
          <Tag tone={priority.tone} icon={priority.icon} className="whitespace-normal">
            {priority.text}
          </Tag>
        </div>
      </div>
      <p className="flex items-center gap-2 text-sm font-medium text-kept">
        <IconBadge name="check" tone="kept" size="sm" />
        {t("Sent to the office", "Envoyé au bureau")}
      </p>
      {logged.parts.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <h3 className="text-sm text-muted">{t("Likely parts, and where they are", "Pièces probables, et où elles sont")}</h3>
          <ul className="flex flex-col gap-3">
            {logged.parts.map((part) => (
              <li key={part.name} className="flex items-center gap-3">
                <IconBadge name="box" tone={partTone(part)} size="sm" />
                <span className="flex min-w-0 flex-col">
                  <span lang="fr" className="text-lg">
                    {part.frenchName}
                  </span>
                  {language === "en" && <span className="text-sm text-muted">{part.name}</span>}
                  <span className={`text-sm font-medium ${partTone(part) === "kept" ? "text-kept" : "text-wait"}`}>{stockText(part, t)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
