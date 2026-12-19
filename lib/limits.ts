import "server-only";
import { openRedis } from "./redis";

export class TooManyCalls extends Error {}

// The whole jury may share one address on the venue's Wi-Fi, so the address limit stays high.
const LIMITS = [
  { name: "space", perHour: 80 },
  { name: "address", perHour: 600 },
  { name: "all", perHour: 1500 },
] as const;

/** Call first in every route that uses a paid model. */
export async function limitCalls(request: Request, space: string): Promise<void> {
  const redis = openRedis();
  if (!redis) return; // development only: online, the routes need Redis to save anything
  const address = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const hour = Math.floor(Date.now() / 3_600_000);
  const who = { space, address, all: "" };
  const keys = LIMITS.map((l) => `brevane:calls:${l.name}:${who[l.name]}:${hour}`);

  const batch = redis.pipeline();
  for (const key of keys) batch.incr(key).expire(key, 3600);
  const results = await batch.exec<number[]>();
  if (LIMITS.some((limit, i) => results[i * 2]! > limit.perHour)) throw new TooManyCalls();
}
