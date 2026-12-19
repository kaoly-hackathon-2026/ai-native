import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Film } from "@/components/demo/Film";
import { replayVisits } from "@/lib/replay/day";
import { filmFacts } from "@/lib/replay/story";
import type { Roads } from "@/lib/replay/timeline";

export const metadata: Metadata = { title: "The film · coldflow.ai" };

/** The day never changes: calculated once, when the app is built. */
export const dynamic = "force-static";

/** The 48-second film: one repair in Givors, then Lyon's whole day. Reached from the entrance. */
export default function FilmPage() {
  const visits = replayVisits();
  const roads = JSON.parse(readFileSync(join(process.cwd(), "app-data", "replay-routes.json"), "utf8")) as Roads;
  return <Film visits={visits} roads={roads} facts={filmFacts(visits)} />;
}
