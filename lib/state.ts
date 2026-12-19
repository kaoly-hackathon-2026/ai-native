import "server-only";
import { randomUUID } from "node:crypto";
import type { Redis } from "@upstash/redis";
import { openRedis } from "./redis";
import type { EventContent, LiveEvent } from "./types";

const LIFETIME_S = 24 * 3600;
const MAX_EVENTS = 500;

export class StateUnavailable extends Error {}
export class SpaceFull extends Error {}

interface EventLog {
  read(key: string): Promise<LiveEvent[]>;
  append(key: string, event: LiveEvent): Promise<void>;
  clear(key: string): Promise<void>;
}

function redisLog(redis: Redis): EventLog {
  return {
    read: (key) => redis.lrange<LiveEvent>(key, 0, -1),
    async append(key, event) {
      if ((await redis.llen(key)) >= MAX_EVENTS) throw new SpaceFull();
      await redis.multi().rpush(key, event).expire(key, LIFETIME_S).exec();
    },
    async clear(key) {
      await redis.del(key);
    },
  };
}

function memoryLog(): EventLog {
  // Survives hot reloads of the development server.
  const store = globalThis as typeof globalThis & { __events?: Map<string, LiveEvent[]> };
  const spaces = (store.__events ??= new Map<string, LiveEvent[]>());
  return {
    read: async (key) => [...(spaces.get(key) ?? [])],
    async append(key, event) {
      const events = spaces.get(key) ?? [];
      if (events.length >= MAX_EVENTS) throw new SpaceFull();
      spaces.set(key, [...events, event]);
    },
    async clear(key) {
      spaces.delete(key);
    },
  };
}

function openLog(): EventLog {
  const redis = openRedis();
  if (redis) return redisLog(redis);
  // Online, each server has its own memory: a clear error is better than a state that lies.
  if (process.env.VERCEL) throw new StateUnavailable();
  return memoryLog();
}

let opened: EventLog | undefined;
const log = () => (opened ??= openLog());
const keyOf = (space: string) => `brevane:${space}`;

export const readEvents = async (space: string) => log().read(keyOf(space));

export async function addEvent(space: string, author: string, content: EventContent): Promise<LiveEvent> {
  const event: LiveEvent = { id: randomUUID(), at: new Date().toISOString(), author, ...content };
  await log().append(keyOf(space), event);
  return event;
}

export const resetSpace = async (space: string) => log().clear(keyOf(space));
