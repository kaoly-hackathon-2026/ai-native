import Link from "next/link";
import { Logo } from "@/components/Logo";
import { IsoStill } from "@/components/scene/IsoStill";
import type { SceneView } from "@/components/scene/IsoScene";
import { Icon } from "@/components/ui/Icon";
import { euros } from "@/lib/format";
import type { ReplayVisit } from "@/lib/replay/day";
import { FILM_LENGTH, STARTS } from "@/lib/replay/film";
import type { FilmFacts } from "@/lib/replay/story";
import type { Roads } from "@/lib/replay/timeline";
import { EngineInvoice, SentInvoice, Slip } from "./cards";
import { frameAt, prepareDay } from "./day";
import { End, HONESTY } from "./End";

const whole = (amount: number) => euros(Math.round(amount));

/** No film for reduced motion, old devices or no WebGL: the three chapters that matter, as still pictures with the same words. */
export function StillFilm({ visits, roads, facts }: { visits: ReplayVisit[]; roads: Roads; facts: FilmFacts }) {
  const day = prepareDay(visits, roads, facts);
  const { focus } = facts;
  const around: SceneView = { around: [day.focus.lon, day.focus.lat], closeness: 0.84 };
  const picture = (second: number, view: SceneView, lifted: boolean) => (
    <div className="aspect-[16/10] w-full overflow-hidden rounded-card bg-surface">
      <IsoStill streets={day.streets} depots={day.depots} stops={day.stops.map((s) => (s.id === focus.id ? { ...s, lifted } : s))} view={view} frame={frameAt(second, day, false)} width={1200} height={750} places={day.places.Lyon} />
    </div>
  );
  const chapters = [
    { second: STARTS[2]! + 8, view: around, lifted: true, amount: { value: whole(focus.lost), label: "never billed", tone: "text-lost" }, title: "The part is on the slip. Nobody typed it on the invoice.", cards: [<Slip key="slip" focus={focus} tilt={false} />, <SentInvoice key="sent" focus={focus} tilt={false} />] },
    { second: STARTS[3]! + 10.5, view: around, lifted: true, amount: { value: euros(focus.engine), label: "billed", tone: "text-kept" }, title: "Same repair, with coldflow.ai: the technician says what they fitted, the code prices it, the office approves.", cards: [<EngineInvoice key="engine" focus={focus} shown={focus.lines.length + 1} tilt={false} />] },
    { second: STARTS[4]! + 5.9, view: { fit: day.fit.Lyon } as SceneView, lifted: false, amount: { value: whole(facts.lyon.lost), label: "never billed in Lyon, in one day", tone: "text-lost" }, title: `Paris reports on a phone: ${whole(facts.paris.lost)} lost. Lyon reports on paper.`, cards: [] },
  ];
  return (
    <main className="mx-auto flex max-w-5xl flex-col gap-14 px-4 py-6 sm:px-8">
      <header className="flex min-h-12 items-center justify-between gap-3">
        <Logo height={26} />
        <Link href="/app" className="press glass-thin inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium whitespace-nowrap hover:bg-page sm:px-5">
          Open the app
          <Icon name="arrow" size={18} />
        </Link>
      </header>
      <h1 className="text-3xl font-medium tracking-tight text-balance sm:text-5xl">
        A {whole(Math.floor(focus.lost))} compressor. An {euros(focus.invoiced)} invoice.
        <span className="mt-2 block text-xl font-normal text-muted">Monday 27 July 2026 at Brévane, replayed from its own data.</span>
      </h1>
      {chapters.map((c) => (
        <section key={c.title} className="flex flex-col gap-4">
          {picture(Math.min(c.second, FILM_LENGTH), c.view, c.lifted)}
          <p className="flex flex-col"><span className={`figure text-6xl ${c.amount.tone}`}>{c.amount.value}</span><span className={`text-lg font-medium ${c.amount.tone}`}>{c.amount.label}</span></p>
          <h2 className="text-2xl font-medium tracking-tight text-balance sm:text-3xl">{c.title}</h2>
          {c.cards.length > 0 && <div className="flex flex-wrap gap-4">{c.cards}</div>}
        </section>
      ))}
      <End facts={facts} still />
      <p className="text-sm text-muted">{HONESTY}</p>
    </main>
  );
}
