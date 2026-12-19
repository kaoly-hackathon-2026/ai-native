import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Snowflake } from "@/components/ui/Snowflake";
import { IconBadge } from "@/components/ui/Tag";
import type { Caller } from "@/lib/assistant/callers";
import type { MachineView, T } from "./call";

export const UNKNOWN = "unknown";

/** Before the call: who is calling, about what. The black pill that starts the call is given by the screen, fixed at the bottom. */
export function BeforeCall({
  t,
  callers,
  caller,
  onCaller,
  machine,
  unknownLabel,
  calling,
  children,
}: {
  t: T;
  callers: Caller[];
  caller: string;
  onCaller: (id: string) => void;
  machine: MachineView | null;
  unknownLabel: boolean;
  calling: boolean;
  children: ReactNode;
}) {
  const chosen = callers.find((c) => c.id === caller);
  return (
    <div className="stagger flex flex-1 flex-col items-center gap-7 pt-2 text-center sm:pt-6">
      <div className="relative grid size-40 place-items-center sm:size-48">
        <span aria-hidden className="dots absolute -inset-10" />
        <Snowflake size={112} lit gather turn={calling} />
      </div>

      <div className="flex flex-col gap-3">
        <h1 className="text-5xl font-medium tracking-tight">{t("Call Brévane", "Appeler Brévane")}</h1>
        <p className="mx-auto max-w-sm text-lg text-balance text-muted">{t("Ask when your technician is coming, or report a breakdown.", "Demandez quand passe votre technicien, ou signalez une panne.")}</p>
      </div>

      {unknownLabel && <Notice>{t("This label is not linked to a machine. You can still call.", "Cette étiquette n'est liée à aucun appareil. Vous pouvez quand même appeler.")}</Notice>}

      {machine ? (
        <section className="card flex w-full items-center gap-4 p-4 text-left">
          <IconBadge name="cold" size="lg" />
          <span className="flex min-w-0 flex-col">
            <span className="text-sm text-muted">{t("About this machine", "À propos de cet appareil")}</span>
            <span className="text-lg font-medium tracking-tight">{machine.type}</span>
            <span className="text-sm text-muted">
              {machine.customer} · {machine.location}
            </span>
          </span>
        </section>
      ) : (
        <div className="flex w-full flex-col gap-2 text-left">
          <span id="calling-from" className="px-2 text-sm text-muted">
            {t("Calling from", "Vous appelez depuis")}
          </span>
          <div className="card press relative flex items-center gap-4 p-4 has-[select:focus-visible]:outline-3 has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-accent">
            <IconBadge name="pin" tone="live" size="lg" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-lg leading-snug font-medium tracking-tight text-pretty">{chosen ? chosen.name : t("A number we don't know", "Un numéro inconnu")}</span>
              {chosen && (
                <span className="text-sm text-muted">
                  {chosen.city} · {chosen.branch}
                </span>
              )}
            </span>
            <span className="flex items-center gap-1 text-sm font-medium text-live">
              {t("Change", "Changer")}
              <Icon name="down" size={18} />
            </span>
            <select aria-labelledby="calling-from" value={caller} onChange={(event) => onCaller(event.target.value)} className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0">
              {(["Paris", "Lyon"] as const).map((branch) => (
                <optgroup key={branch} label={branch}>
                  {callers
                    .filter((c) => c.branch === branch)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}, {c.city}
                      </option>
                    ))}
                </optgroup>
              ))}
              <option value={UNKNOWN}>{t("A number we don't know", "Un numéro inconnu")}</option>
            </select>
          </div>
          <p className="px-2 text-sm text-pretty text-muted">
            {t(
              "On the phone, your number tells us who you are. These businesses expect a technician later today.",
              "Au téléphone, votre numéro suffit à vous reconnaître. Ces établissements attendent un technicien plus tard aujourd'hui.",
            )}
          </p>
        </div>
      )}

      {children}
    </div>
  );
}
