import "server-only";
import { openRedis } from "./redis";

export class TooManyCalls extends Error {}

const addressOf = (request: Request) => request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
const thisHour = () => Math.floor(Date.now() / 3_600_000);

/** Free actions, per address and per hour: far above a room full of visitors, far below a script in a loop. */
const ACTIONS_PER_HOUR = 3000;

/** Call first in every route that saves or calculates something without a paid model. A counter that fails never stops a visitor. */
export async function limitActions(request: Request): Promise<void> {
  const redis = openRedis();
  if (!redis) return;
  const key = `brevane:actions:${addressOf(request)}:${thisHour()}`;
  const counted = await redis.pipeline().incr(key).expire(key, 3600).exec<[number, number]>().catch(() => null);
  if (counted && counted[0] > ACTIONS_PER_HOUR) throw new TooManyCalls();
}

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
  const hour = thisHour();
  const who = { space, address: addressOf(request), all: "" };
  const keys = LIMITS.map((l) => `brevane:calls:${l.name}:${who[l.name]}:${hour}`);

  const batch = redis.pipeline();
  for (const key of keys) batch.incr(key).expire(key, 3600);
  const results = await batch.exec<number[]>();
  if (LIMITS.some((limit, i) => results[i * 2]! > limit.perHour)) throw new TooManyCalls();
}
