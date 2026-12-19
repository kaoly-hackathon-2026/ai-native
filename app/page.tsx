import Link from "next/link";
import { Logo } from "@/components/Logo";

/** Each package switches its door to ready once the page works, so no door ever opens on an empty page. */
const DOORS = [
  { href: "/route/E097", title: "Technician", text: "My next stop", ready: false },
  { href: "/call", title: "Customer", text: "Call Brévane", ready: false },
  { href: "/activity", title: "Office", text: "Today, live", ready: false },
  { href: "/monday", title: "Marion", text: "This Monday", ready: false },
];

export default function Home() {
  const open = DOORS.filter((door) => door.ready);
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-10 px-6 py-16">
      <Logo height={40} />
      <h1 className="text-4xl font-medium tracking-tight text-balance sm:text-6xl">Every repair, all the way to the invoice.</h1>
      {open.length > 0 ? (
        <nav className="grid gap-3 sm:grid-cols-2">
          {open.map((door) => (
            <Link key={door.href} href={door.href} className="rounded-card border border-line bg-surface p-6 transition-colors hover:border-accent">
              <span className="block text-xl font-medium">{door.title}</span>
              <span className="text-muted">{door.text}</span>
            </Link>
          ))}
        </nav>
      ) : (
        <p className="text-lg text-muted">Opening today.</p>
      )}
    </main>
  );
}
