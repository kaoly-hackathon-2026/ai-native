import Link from "next/link";
import { Icon, type IconName } from "@/components/ui/Icon";

/** One real line per door, read from Brévane's data by the page: never a made-up preview. */
export interface DoorHints {
  technician: string;
  office: string;
}

interface Door {
  href: string;
  who: string;
  title: string;
  text: string;
  icon: IconName;
  hint: (hints: DoorHints) => string;
  /** Each package switches its door to ready once the page works, so no door ever opens on an empty page. */
  ready: boolean;
}

const DOORS: Door[] = [
  { href: "/route/E097", who: "Technician", title: "My next stop", text: "Say what you did. The invoice writes itself.", icon: "van", hint: (h) => h.technician, ready: true },
  { href: "/call", who: "Customer", title: "Call Brévane", text: "Get your real time slot, or report a breakdown.", icon: "phone", hint: () => "Answers in French or English, by voice or text", ready: true },
  { href: "/activity", who: "Office", title: "Today, live", text: "Every visit as it happens, and drafts to approve.", icon: "pin", hint: (h) => h.office, ready: true },
  { href: "/monday", who: "Marion, CEO", title: "This Monday's message", text: "Where the money leaks, and what to do about it.", icon: "doc", hint: () => "Three amounts, three decisions", ready: true },
];

/** The ways into the app, one per person. */
export function Doors({ hints }: { hints: DoorHints }) {
  const open = DOORS.filter((door) => door.ready);
  const proof = (
    <Link href="/proof" className="mt-6 inline-block text-muted underline-offset-4 hover:text-accent hover:underline">
      How we check our numbers
    </Link>
  );
  if (open.length === 0)
    return (
      <div>
        <p className="text-xl text-muted">Opening today.</p>
        {proof}
      </div>
    );
  return (
    <nav aria-label="Choose who you are" className="stagger grid w-full gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {open.map((door, i) => (
        <Link key={door.href} href={door.href} data-sound="open" className="card press group relative flex flex-col gap-3 p-6 hover:-translate-y-1 hover:shadow-float xl:min-h-80">
          <span className="flex items-center justify-between gap-3">
            <span className="grid size-14 place-items-center rounded-block bg-surface transition-colors duration-200 group-hover:bg-ink group-hover:text-on-ink">
              <Icon name={door.icon} size={28} />
            </span>
            {i === 0 && <span className="rounded-full bg-ink px-4 py-1.5 text-sm font-medium text-on-ink">Start here</span>}
          </span>
          <span className="mt-2 text-base text-muted">{door.who}</span>
          <span className="text-2xl font-medium tracking-tight text-balance">{door.title}</span>
          <span className="text-pretty text-muted">{door.text}</span>
          <span className="mt-auto flex min-h-14 items-center justify-between gap-3 rounded-block bg-surface px-4 py-3 text-sm">
            <span className="text-pretty">{door.hint(hints)}</span>
            <Icon name="arrow" size={20} className="transition-transform duration-200 group-hover:translate-x-1" />
          </span>
        </Link>
      ))}
      {proof}
    </nav>
  );
}
