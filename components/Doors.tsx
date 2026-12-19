import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Desk, Office, Restaurant, Van } from "@/components/entrance/places";
import { SCENE, SPOTS, type PlaceId } from "@/components/entrance/route";
import { Scene, SCENE_STYLES } from "@/components/entrance/Scene";
import { Icon } from "@/components/ui/Icon";
import { Tag } from "@/components/ui/Tag";

/** One real line per door, read from Brévane's data by the page: never a made-up preview. */
export interface DoorHints {
  technician: string;
  office: string;
  accounts: string;
}

interface Door {
  id: PlaceId;
  href: string;
  who: string;
  title: string;
  line: (hints: DoorHints) => string;
  place: (props: { className?: string }) => ReactNode;
  /** Each package switches its door to ready once the page works, so no door ever opens on an empty page. */
  ready: boolean;
}

/** In the order of a repair's life: the customer calls, the technician goes, the office books, accounts bill and chase. */
const DOORS: Door[] = [
  { id: "customer", href: "/call", who: "Customer", title: "Call Brévane", line: () => "Get your real time slot, or report a breakdown.", place: Restaurant, ready: true },
  { id: "technician", href: "/route/E097", who: "Technician", title: "My next stop", line: (hints) => hints.technician, place: Van, ready: true },
  { id: "office", href: "/activity", who: "Office", title: "Today, live", line: (hints) => hints.office, place: Office, ready: true },
  { id: "ceo", href: "/office", who: "Accounts and collections", title: "Invoices and reminders", line: (hints) => hints.accounts, place: Desk, ready: true },
];

/** The one door to take first. */
const FIRST: PlaceId = "technician";

/**
 * The ways into the app, one per person, standing along the route of a repair.
 * On a wide screen they are places in the model, each with its bubble; on a phone, four stops hanging from the same blue line.
 */
export function Doors({ hints }: { hints: DoorHints }) {
  const open = DOORS.filter((door) => door.ready);
  if (open.length === 0) return <p className="text-lg text-muted">Opening today.</p>;
  return (
    <nav aria-label="Choose who you are" className="entrance @container relative mx-auto w-full max-w-xl min-[1000px]:aspect-[1200/640] min-[1000px]:max-w-[1200px]">
      <style>{SCENE_STYLES}</style>
      <Scene className="absolute inset-0 size-full max-[999px]:hidden" />
      <ul className="relative flex flex-col gap-2 pl-9 before:absolute before:inset-y-6 before:left-2 before:w-3 before:rounded-full before:bg-live min-[1000px]:static min-[1000px]:block min-[1000px]:pl-0 min-[1000px]:before:hidden">
        {open.map((door, i) => {
          const spot = SPOTS[door.id];
          const first = door.id === FIRST;
          const Place = door.place;
          const pin = { "--x": `${(spot.x * 100) / SCENE.width}%`, "--y": `${(spot.y * 100) / SCENE.height}%`, "--w": `${(spot.width * 100) / SCENE.width}cqw`, animationDelay: `${i * 60}ms` } as CSSProperties;
          return (
            <li key={door.id} style={pin} className="relative animate-rise min-[1000px]:absolute min-[1000px]:top-(--y) min-[1000px]:left-(--x)">
              <span aria-hidden className="absolute top-1/2 -left-8 size-5 -translate-y-1/2 rounded-full border-4 border-live bg-page min-[1000px]:hidden" />
              {i < open.length - 1 && <Icon name="down" size={12} className="absolute -bottom-2.5 -left-7 stroke-[3.5] text-on-accent min-[1000px]:hidden" />}
              <Link
                href={door.href}
                data-door={door.id}
                data-sound="open"
                className={`press group flex items-center gap-3 rounded-card p-3 min-[1000px]:absolute min-[1000px]:bottom-0 min-[1000px]:left-0 min-[1000px]:-translate-x-1/2 min-[1000px]:flex-col-reverse min-[1000px]:gap-0 min-[1000px]:p-0 ${first ? "max-[999px]:bg-page max-[999px]:py-5 max-[999px]:shadow-card" : ""}`}
              >
                <Place className={`shrink-0 transition-transform duration-200 group-hover:-translate-y-1.5 group-focus-visible:-translate-y-1.5 min-[1000px]:w-(--w) ${first ? "w-24" : "w-18"}`} />
                <span aria-hidden className="h-5 w-0.5 rounded-full bg-ink/35 max-[999px]:hidden" />
                <span className={`flex min-w-0 flex-1 flex-col text-left min-[1000px]:flex-none min-[1000px]:rounded-3xl min-[1000px]:bg-page min-[1000px]:shadow-float ${first ? "min-[1000px]:w-60 min-[1000px]:p-5" : "min-[1000px]:w-56 min-[1000px]:p-4"}`}>
                  <span className="flex items-center justify-between gap-2 text-sm text-muted">
                    <span>
                      {door.who}
                      <span className="sr-only">: </span>
                    </span>
                    <Icon name="arrow" size={20} className="text-ink transition-[color,translate] duration-200 group-hover:translate-x-1 group-hover:text-live group-focus-visible:translate-x-1 group-focus-visible:text-live" />
                  </span>
                  <span className="text-lg font-medium tracking-tight">
                    {door.title}
                    <span className="sr-only">. </span>
                  </span>
                  <span className={`text-sm text-pretty ${first ? "text-ink" : "text-muted"}`}>{door.line(hints)}
                    {first && <span className="sr-only">. </span>}
                  </span>
                  {first && (
                    <Tag tone="live" icon="route" className="mt-3 self-start">
                      Start here
                    </Tag>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
