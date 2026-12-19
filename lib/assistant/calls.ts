import "server-only";
import { openRedis } from "@/lib/redis";
import { StateUnavailable } from "@/lib/state";
import type { Priority } from "@/lib/types";
import type { Language } from "@/lib/use-language";
import type { PartStock } from "@/lib/parts/where";

/** The conversation as the model sees it, in plain JSON so it can be stored. */
export type Message =
  | { role: "user"; content: string }
  | { role: "assistant"; content: string; toolCalls?: { id: string; name: string; arguments: string }[] }
  | { role: "tool"; toolCallId: string; name: string; content: string };

export type HandoverReason = "angry" | "dispute" | "danger" | "off_topic" | "asked_for_human" | "not_understood" | "unknown_caller" | "too_long";

/** What the office receives once a breakdown is logged. Shown on the call screen too, so the demo shows it. */
export interface Logged {
  eventId: string;
  machine: string | null;
  priority: Priority;
  parts: PartStock[];
  card: Card;
}

/** What is still unknown about a breakdown, in the order the code asks it. */
export type Detail = "reading" | "since" | "access";

/**
 * The intervention card: what a technician needs to load the van and get in.
 * The model reads the caller's answers into these fields; the code chose which questions to ask.
 */
export interface Card {
  machine: { type: string; brand: string; location: string } | null;
  /** The caller's own words. */
  symptom: string;
  since: string | null;
  /** What the display, the thermometer or an error code says. */
  reading: string | null;
  impact: "goods_at_risk" | "service_stopped" | "impaired" | "minor";
  access: string | null;
  /** The questions the code chose, asked once, after logging. */
  asked: Detail[];
}

/**
 * One phone call, kept on the server: the browser only sends the caller's new words.
 * So nobody can forge what the assistant said earlier, or which customer was recognised.
 */
export interface Call {
  id: string;
  language: Language;
  /** Recognised by the phone number, the QR label or the business name and postcode. */
  customerId: string | null;
  /** Known when the call starts from a machine's QR label. */
  machineId: string | null;
  messages: Message[];
  lines: { who: "caller" | "assistant"; text: string }[];
  misunderstood: number;
  failedIdentifications: number;
  askedWhichMachine: boolean;
  logged: Logged[];
  ended: HandoverReason | null;
}

const LIFETIME_S = 2 * 3600;
const keyOf = (space: string, id: string) => `brevane:call:${space}:${id}`;

interface CallStore {
  read(key: string): Promise<Call | null>;
  write(key: string, call: Call): Promise<void>;
}

function memoryStore(): CallStore {
  const store = globalThis as typeof globalThis & { __calls?: Map<string, Call> };
  const calls = (store.__calls ??= new Map<string, Call>());
  return {
    read: async (key) => structuredClone(calls.get(key) ?? null),
    write: async (key, call) => void calls.set(key, structuredClone(call)),
  };
}

function openStore(): CallStore {
  const redis = openRedis();
  if (redis) {
    return {
      read: (key) => redis.get<Call>(key),
      write: async (key, call) => void (await redis.set(key, call, { ex: LIFETIME_S })),
    };
  }
  // Online, each server has its own memory: the next sentence could land on a server that never heard the call.
  if (process.env.VERCEL) throw new StateUnavailable();
  return memoryStore();
}

let opened: CallStore | undefined;
const store = () => (opened ??= openStore());

export const readCall = (space: string, id: string) => store().read(keyOf(space, id));
export const saveCall = (space: string, call: Call) => store().write(keyOf(space, call.id), call);
