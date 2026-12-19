import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/Logo";

/** Each package switches its door to ready once the page works, so no door ever opens on an empty page. */
const DOORS = [
  { href: "/route/E097", title: "Technician", text: "See my next stop", ready: false },
  { href: "/call", title: "Customer", text: "Call Brévane", ready: false },
  { href: "/activity", title: "Office", text: "Follow today, live", ready: false },
  { href: "/monday", title: "Marion", text: "Read this Monday's message", ready: false },
];

export default function Home() {
  const open = DOORS.filter((door) => door.ready);
  return (
    <main className="relative isolate flex min-h-dvh flex-col justify-between gap-16 overflow-hidden px-6 py-8 sm:px-12 sm:py-12">
      <Image
        src="/brand/mark-white.svg"
        alt=""
        width={900}
        height={900}
        priority
        unoptimized
        className="absolute -right-72 -bottom-72 -z-10 size-[44rem] max-w-none drop-shadow-[0_0_28px_rgb(11_20_24/0.13)] sm:-right-40 sm:-bottom-52 sm:size-[58rem]"
      />
      <Logo height={32} />
      <div className="flex max-w-2xl flex-col gap-12">
        <h1 className="text-5xl font-medium tracking-tight text-balance sm:text-7xl">Every repair, all the way to the invoice.</h1>
        {open.length > 0 ? (
          <nav className="border-t border-line">
            {open.map((door) => (
              <Link key={door.href} href={door.href} className="group flex min-h-16 items-baseline gap-4 border-b border-line py-5 text-xl hover:text-accent">
                <span className="w-32 font-medium tracking-tight">{door.title}</span>
                <span className="text-base text-muted group-hover:text-accent">{door.text}</span>
              </Link>
            ))}
          </nav>
        ) : (
          <p className="text-xl text-muted">Opening today.</p>
        )}
      </div>
    </main>
  );
}
