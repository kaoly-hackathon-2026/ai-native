import Link from "next/link";

/** Each package switches its door to ready once the page works, so no door ever opens on an empty page. */
const DOORS = [
  { href: "/route/E097", title: "Technician", text: "See my next stop", ready: true },
  { href: "/call", title: "Customer", text: "Call Brévane", ready: false },
  { href: "/activity", title: "Office", text: "Follow today, live", ready: false },
  { href: "/monday", title: "Marion", text: "Read this Monday's message", ready: false },
];

/** The ways into the app, one per person. */
export function Doors() {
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
    <nav className="border-t border-line">
      {open.map((door) => (
        <Link key={door.href} href={door.href} className="group flex min-h-16 items-baseline gap-4 border-b border-line py-5 text-xl hover:text-accent">
          <span className="w-32 font-medium tracking-tight">{door.title}</span>
          <span className="text-base text-muted group-hover:text-accent">{door.text}</span>
        </Link>
      ))}
      {proof}
    </nav>
  );
}
