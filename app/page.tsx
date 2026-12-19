import { readFileSync } from "node:fs";
import { join } from "node:path";
import { AfterTheDay } from "@/components/replay/AfterTheDay";
import { Replay } from "@/components/replay/Replay";
import { dayTotals, replayVisits } from "@/lib/replay/day";
import { storyOf } from "@/lib/replay/story";
import type { Roads } from "@/lib/replay/timeline";

/** The day never changes: calculated once, when the app is built. */
export const dynamic = "force-static";

export default function Home() {
  const visits = replayVisits();
  const roads = JSON.parse(readFileSync(join(process.cwd(), "app-data", "replay-routes.json"), "utf8")) as Roads;
  return (
    <main>
      <Replay visits={visits} roads={roads} moments={storyOf(visits)} />
      <AfterTheDay totals={dayTotals(visits)} />
    </main>
  );
}
