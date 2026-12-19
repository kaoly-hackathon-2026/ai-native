import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Film } from "@/components/demo/Film";
import { replayVisits } from "@/lib/replay/day";
import { filmFacts } from "@/lib/replay/story";
import type { Roads } from "@/lib/replay/timeline";

/** The day never changes: calculated once, when the app is built. */
export const dynamic = "force-static";

export default function Home() {
  const visits = replayVisits();
  const roads = JSON.parse(readFileSync(join(process.cwd(), "app-data", "replay-routes.json"), "utf8")) as Roads;
  return <Film visits={visits} roads={roads} facts={filmFacts(visits)} />;
}
