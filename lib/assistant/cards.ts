import "server-only";
import { openRedis } from "@/lib/redis";
import { StateUnavailable } from "@/lib/state";
import type { Card } from "./calls";

/**
 * The intervention card of a logged breakdown, kept by the id of its `breakdown_logged` event,
 * so the office and logistics read the same card the caller saw.
 */
const LIFETIME_S = 7 * 24 * 3600;
const keyOf = (space: string, eventId: string) => `brevane:card:${space}:${eventId}`;

function memory() {
  const store = globalThis as typeof globalThis & { __cards?: Map<string, Card> };
  return (store.__cards ??= new Map<string, Card>());
}

export async function saveCard(space: string, eventId: string, card: Card): Promise<void> {
  const redis = openRedis();
  if (redis) return void (await redis.set(keyOf(space, eventId), card, { ex: LIFETIME_S }));
  if (process.env.VERCEL) throw new StateUnavailable();
  memory().set(keyOf(space, eventId), structuredClone(card));
}

export async function readCard(space: string, eventId: string): Promise<Card | null> {
  const redis = openRedis();
  if (redis) return redis.get<Card>(keyOf(space, eventId));
  return structuredClone(memory().get(keyOf(space, eventId)) ?? null);
}
