import { writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/ai";
import { getPart, getStop } from "@/lib/data";
import type { Report } from "@/lib/types";
import { NotAReport, understand } from "@/lib/voice/understand";
import { SPOKEN_CASES, type SpokenCase } from "./cases";

// Calls the paid model, so never in CI. Run: npm run test:voice
const live = !!process.env.VOICE_LIVE;

function differences(expected: SpokenCase["expected"], report: Report | null): string[] {
  if (!expected || !report) return expected || report ? [expected ? "taken for something else than a report" : "taken for a report"] : [];
  const gaps: string[] = [];
  for (const key of ["machineId", "outcome", "durationMin"] as const) {
    if (expected[key] !== report[key]) gaps.push(`${key}: ${report[key]} instead of ${expected[key]}`);
  }
  const refs = (list: (string | null)[]) => list.map((r) => r ?? "unknown").sort().join(" + ") || "none";
  if (refs(report.parts.map((p) => p.ref)) !== refs(expected.parts)) gaps.push(`parts: ${refs(report.parts.map((p) => p.ref))} instead of ${refs(expected.parts)}`);
  if (expected.question ? !expected.question.test(report.question ?? "") : report.question) gaps.push(`question: ${report.question ?? "none"}`);
  return gaps;
}

describe.skipIf(!live)("25 spoken reports, with the real model", () => {
  it("understands at least 23, and never invents a reference", { timeout: 300_000 }, async () => {
    const rows: string[] = [];
    const times: number[] = [];
    let right = 0;
    let invented = 0;
    const check = async (spoken: SpokenCase, i: number) => {
      const start = performance.now();
      const report = await understand({ text: spoken.text, stop: getStop(spoken.stopId)! }).catch((error) => {
        if (error instanceof NotAReport) return null;
        throw error;
      });
      times.push(performance.now() - start);
      invented += report?.parts.filter((p) => p.ref && !getPart(p.ref)).length ?? 0;
      const gaps = differences(spoken.expected, report);
      if (!gaps.length) right++;
      rows[i] = `| ${spoken.about} | ${spoken.text} | ${report?.question ?? ""} | ${gaps.length ? `❌ ${gaps.join("; ")}` : "✅"} |`;
    };
    // Five at a time: quick, and gentle enough on the provider.
    for (let i = 0; i < SPOKEN_CASES.length; i += 5) await Promise.all(SPOKEN_CASES.slice(i, i + 5).map((c, j) => check(c, i + j)));
    times.sort((a, b) => a - b);
    const seconds = (ms: number) => (ms / 1000).toFixed(1);
    writeFileSync(
      "tests/voice/results.md",
      `# Spoken reports: latest results

Written by \`npm run test:voice\`, which sends the 25 sentences of \`cases.ts\` to \`${MODELS.understand}\`. Failures included, nothing edited by hand.

**${right} of ${SPOKEN_CASES.length} right. ${invented} invented references.** Understanding takes ${seconds(times[Math.floor(times.length / 2)]!)} s (median), ${seconds(times.at(-1)!)} s at most.

"Right" means machine, outcome, time spent, part references and the question asked all match what was expected.

| Case | Words | Question asked | Result |
|---|---|---|---|
${rows.join("\n")}
`,
    );
    expect(invented).toBe(0);
    expect(right).toBeGreaterThanOrEqual(23);
  });
});
