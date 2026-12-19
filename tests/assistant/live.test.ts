import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/ai";
import { converse, startCall } from "@/lib/assistant/converse";
import { getCustomer, machineByToken } from "@/lib/data";
import { readEvents, resetSpace } from "@/lib/state";
import { CONVERSATIONS, type Conversation } from "./conversations";

// Calls the paid model, so never in CI. Run: npm run test:assistant
const live = !!process.env.ASSISTANT_LIVE;

async function play(conversation: Conversation, i: number) {
  const space = `assistant-live-${i}`;
  await resetSpace(space);
  const machine = conversation.caller && "token" in conversation.caller ? machineByToken(conversation.caller.token) : null;
  const customerId = machine ? machine.customerId : conversation.caller && "customerId" in conversation.caller ? conversation.caller.customerId : null;
  if (customerId && !getCustomer(customerId)) throw new Error(`Unknown customer ${customerId}`);
  const call = startCall({ customerId, machineId: machine?.id ?? null, language: conversation.language });
  const times: number[] = [];
  let turns = 0;
  for (const words of conversation.turns) {
    if (call.ended) break;
    turns += 1;
    const start = performance.now();
    await converse(space, call, words, conversation.language);
    times.push(performance.now() - start);
  }
  const outcome = { replies: call.lines.slice(1).filter((l) => l.who === "assistant").map((l) => l.text), ended: call.ended, events: await readEvents(space), cards: call.logged.map((l) => l.card), turns };
  return { call, times, gaps: conversation.check(outcome) };
}

describe.skipIf(!live)("phone conversations, with the real model", () => {
  it("handles every conversation and every trap", { timeout: 600_000 }, async () => {
    const results: Awaited<ReturnType<typeof play>>[] = [];
    for (const [i, conversation] of CONVERSATIONS.entries()) results.push(await play(conversation, i));
    const times = results.flatMap((r) => r.times).sort((a, b) => a - b);
    const seconds = (ms: number) => (ms / 1000).toFixed(1);
    const right = results.filter((r) => !r.gaps.length).length;
    const quote = (s: string) => s.replace(/\|/g, "\\|").replace(/\n/g, " ");
    writeFileSync(
      "tests/assistant/results.md",
      `# Phone conversations: latest results

Written by \`npm run test:assistant\`, which plays the conversations of \`conversations.ts\` against \`${MODELS.understand}\` with the real tools and data. Failures included, nothing edited by hand.

**${right} of ${CONVERSATIONS.length} right.** An answer takes ${seconds(times[Math.floor(times.length / 2)]!)} s (median), ${seconds(times.at(-1)!)} s at most, tools included.

${CONVERSATIONS.map((c, i) => {
  const { call, gaps } = results[i]!;
  const lines = call.lines.map((l) => `| ${l.who === "caller" ? "Caller" : "Assistant"} | ${quote(l.text)} |`).join("\n");
  const logged = call.logged
    .map((l) => `Logged: ${l.priority}, parts ${l.parts.map((p) => `${p.ref} (${p.place})`).join(", ") || "none"}. Card: since ${l.card.since ?? "unknown"}; reading ${l.card.reading ?? "unknown"}; access ${l.card.access ?? "unknown"}.`)
    .join(" ");
  return `## ${i + 1}. ${c.about}: ${gaps.length ? `❌ ${gaps.join("; ")}` : "✅"}\n\n| | |\n|---|---|\n${lines}\n\n${[logged, call.ended ? `Handed over: ${call.ended}.` : ""].filter(Boolean).join(" ")}`;
}).join("\n\n")}
`,
    );
    expect(right).toBe(CONVERSATIONS.length);
  });
});
