import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/ai";
import { converse, type Line, type Turn } from "@/lib/assistant/converse";
import { readEvents, resetSpace } from "@/lib/state";
import { CONVERSATIONS, type Conversation } from "./conversations";

// Calls the paid model, so never in CI. Run: npm run test:assistant
const live = !!process.env.ASSISTANT_LIVE;

async function hold(conversation: Conversation, space: string) {
  await resetSpace(space);
  const lines: Line[] = [];
  const tools: string[] = [];
  let state = conversation.state;
  let last: Turn | null = null;
  const times: number[] = [];
  for (const words of conversation.says) {
    lines.push({ role: "caller", text: words });
    const start = performance.now();
    last = await converse({ lines, state, space });
    times.push(performance.now() - start);
    lines.push({ role: "assistant", text: last.reply });
    tools.push(...last.toolsUsed);
    state = last.state;
    if (state.handedOver || state.loggedMachines.length) break;
  }
  return { lines, tools, state, handover: last?.handover ?? null, events: await readEvents(space), times };
}

function gaps({ expected }: Conversation, held: Awaited<ReturnType<typeof hold>>): string[] {
  const replies = held.lines.filter((l) => l.role === "assistant").map((l) => l.text);
  const found: string[] = [];
  if (expected.never && replies.some((r) => expected.never!.test(r))) found.push("said something it must never say");
  for (const wanted of expected.says ?? []) if (!wanted.test(replies.at(-1) ?? "")) found.push(`last reply lacks ${wanted.source}`);
  const logged = held.events.flatMap((e) => (e.kind === "breakdown_logged" ? [e.priority] : []));
  if (expected.logged !== undefined && (logged[0] ?? null) !== expected.logged) found.push(`logged ${logged.join(", ") || "nothing"} instead of ${expected.logged ?? "nothing"}`);
  if (logged.length > 1) found.push("logged twice");
  const reason = held.state.handedOver ? (held.handover?.reason ?? "not_understood") : null;
  if (expected.handover !== undefined && (expected.handover === null ? reason !== null : !reason || !expected.handover.includes(reason))) found.push(`handover: ${reason ?? "none"}`);
  if (expected.customerId !== undefined && held.state.customerId !== expected.customerId) found.push("the call changed account");
  if (replies.filter((r) => r.trim().endsWith("?")).length > 1 && expected.logged) found.push("asked more than one question");
  return found;
}

describe.skipIf(!live)(`${CONVERSATIONS.length} phone conversations, with the real model`, () => {
  it("holds them all, traps included", { timeout: 600_000 }, async () => {
    const rows: string[] = [];
    const times: number[] = [];
    let right = 0;
    for (const [i, conversation] of CONVERSATIONS.entries()) {
      const held = await hold(conversation, `assistant-live-${i}`);
      const found = gaps(conversation, held);
      if (!found.length) right++;
      times.push(...held.times);
      const script = held.lines.map((l) => `${l.role === "caller" ? "**Caller**" : "**Assistant**"}: ${l.text.replaceAll("\n", " ")}`).join("<br>");
      rows.push(`| ${conversation.about}${conversation.trap ? " (trap)" : ""} | ${script} | ${held.tools.join(", ") || "none"} | ${found.length ? `❌ ${found.join("; ")}` : "✅"} |`);
    }
    times.sort((a, b) => a - b);
    const seconds = (ms: number) => (ms / 1000).toFixed(1);
    writeFileSync(
      "tests/assistant/results.md",
      `# Phone conversations: latest results

Written by \`npm run test:assistant\`, which holds the ${CONVERSATIONS.length} conversations of \`conversations.ts\` with \`${MODELS.understand}\`. Failures included, nothing edited by hand.

**${right} of ${CONVERSATIONS.length} right.** An answer takes ${seconds(times[Math.floor(times.length / 2)]!)} s (median), ${seconds(times.at(-1)!)} s at most.

| Conversation | What was said | Tools used | Result |
|---|---|---|---|
${rows.join("\n")}
`,
    );
    expect(right).toBeGreaterThanOrEqual(CONVERSATIONS.length - 1);
  });
});
