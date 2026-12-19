import { beforeEach, describe, expect, it, vi } from "vitest";
import { readEvents, resetSpace } from "@/lib/state";

// A scripted model: each answer is taken in turn. The real one is exercised by live.test.ts.
const script: unknown[] = [];
const requests: { toolChoice: string; messages: { role: string }[] }[] = [];
vi.mock("@/lib/ai", async (original) => ({
  ...(await original<typeof import("@/lib/ai")>()),
  mistral: () => ({
    chat: {
      complete: async (request: (typeof requests)[number]) => {
        requests.push(structuredClone(request));
        const next = script.shift();
        if (next instanceof Error) throw next;
        return { choices: [{ message: next }] };
      },
    },
  }),
}));

const { converse, startCall, MAX_TOOL_CALLS } = await import("@/lib/assistant/converse");
const SPACE = "assistant-converse";
const toolCall = (name: string, args: object = {}) => ({ content: "", toolCalls: [{ id: `id-${Math.random()}`, function: { name, arguments: JSON.stringify(args) } }] });

describe("a turn of conversation", () => {
  beforeEach(async () => {
    script.length = 0;
    requests.length = 0;
    await resetSpace(SPACE);
  });

  it("opens with who answers and what is already known", () => {
    expect(startCall({ customerId: "411LY0702", machineId: null, language: "fr" }).lines).toEqual([
      { who: "assistant", text: "Bonjour Grand Hôtel des Voyageurs Sud 49, ici l'assistant de Brévane. Que puis-je faire pour vous ?" },
    ]);
  });

  it("allows five tool calls per answer, then makes the model answer", async () => {
    const call = startCall({ customerId: "411LY0702", machineId: null, language: "en" });
    for (let i = 0; i < MAX_TOOL_CALLS; i++) script.push(toolCall("get_next_visit"));
    script.push({ content: "Laurent comes today between 1:30 and 3:30 pm." });
    await converse(SPACE, call, "When is the technician coming?", "en");
    expect(requests.map((r) => r.toolChoice)).toEqual(["auto", "auto", "auto", "auto", "auto", "none"]);
    expect(call.lines.at(-1)).toEqual({ who: "assistant", text: "Laurent comes today between 1:30 and 3:30 pm." });
  });

  it("ends with fixed words when a person takes over, in the caller's language", async () => {
    const call = startCall({ customerId: "411LY0702", machineId: null, language: "en" });
    script.push(toolCall("hand_over", { reason: "danger" }));
    await converse(SPACE, call, "Ça sent le gaz dans la cuisine", "en");
    expect(call.ended).toBe("danger");
    expect(call.lines.at(-1)!.text).toMatch(/^Pour votre sécurité.*112/);
    expect(requests).toHaveLength(1);
  });

  it("undoes a failed turn but keeps what was logged, so a retry never logs twice", async () => {
    // Wok Express II 32 has a single machine: nothing to ask.
    const call = startCall({ customerId: "CLI-20292", machineId: null, language: "en" });
    const ice = { machine_number: null, caller_said_which: false, caller_words: "It makes water", french_description: "ça fait de l'eau", impact: "impaired" };
    script.push(toolCall("log_breakdown", ice), new Error("network down"));
    await expect(converse(SPACE, call, "My ice machine makes water instead of ice", "en")).rejects.toThrow();
    expect(call.lines).toHaveLength(1);
    expect(call.logged).toHaveLength(1);

    script.push(toolCall("log_breakdown", ice), { content: "It is logged." });
    await converse(SPACE, call, "My ice machine makes water instead of ice", "en");
    expect(await readEvents(SPACE)).toHaveLength(1);
    expect(call.lines.at(-1)!.text).toBe("It is logged.");
  });

  it("removes markdown, since answers are read aloud", async () => {
    const call = startCall({ customerId: "CLI-20977", machineId: null, language: "en" });
    script.push({ content: "You have two:\n- the **Polarys** in the basement\n- the Frigonord" });
    await converse(SPACE, call, "Which machines do I have?", "en");
    expect(call.lines.at(-1)!.text).toBe("You have two: the Polarys in the basement the Frigonord");
  });

  it("never sends the model an empty answer as if it were one", async () => {
    const call = startCall({ customerId: "CLI-20977", machineId: null, language: "en" });
    script.push({ content: "  " });
    await expect(converse(SPACE, call, "Hello?", "en")).rejects.toThrow(/Empty answer/);
  });
});
