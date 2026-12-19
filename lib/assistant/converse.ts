import "server-only";
import { randomUUID } from "node:crypto";
import { AiUnavailable, MODELS, mistral } from "@/lib/ai";
import { reach } from "@/lib/voice/provider";
import type { Language } from "@/lib/use-language";
import type { Call, Message } from "./calls";
import { closing, greeting, languageOf, systemPrompt } from "./prompt";
import { runTool, TOOLS } from "./tools";

/** Per answer. Past it, the model must answer with what it already has. */
export const MAX_TOOL_CALLS = 5;
/** A call this long is not going well: a person takes over. */
const MAX_TURNS = 16;

type Chunk = { type: string; text?: string };
const textOf = (content: unknown) =>
  typeof content === "string" ? content : Array.isArray(content) ? (content as Chunk[]).map((c) => (c.type === "text" ? (c.text ?? "") : "")).join("") : "";

/** The conversation in the provider's format. */
function toProvider(call: Call) {
  return [
    { role: "system" as const, content: systemPrompt(call) },
    ...call.messages.map((m: Message) => {
      if (m.role === "tool") return { role: "tool" as const, content: m.content, toolCallId: m.toolCallId, name: m.name };
      if (m.role === "user") return { role: "user" as const, content: m.content };
      return {
        role: "assistant" as const,
        content: m.content,
        toolCalls: m.toolCalls?.map((t) => ({ id: t.id, type: "function", function: { name: t.name, arguments: t.arguments } })),
      };
    }),
  ];
}

/** A new call: the code says hello, with what the phone system already knows. */
export function startCall(options: { customerId: string | null; machineId: string | null; language: Language }): Call {
  const call: Call = {
    id: randomUUID(),
    language: options.language,
    customerId: options.customerId,
    machineId: options.machineId,
    messages: [],
    lines: [],
    misunderstood: 0,
    failedIdentifications: 0,
    askedWhichMachine: false,
    logged: [],
    ended: null,
  };
  const hello = greeting(call, options.language);
  call.messages.push({ role: "assistant", content: hello });
  call.lines.push({ who: "assistant", text: hello });
  return call;
}

/** Answers are read aloud: markdown the model slips in would be spoken or shown as symbols. */
const plainText = (text: string) => text.replace(/\*\*|__|`/g, "").replace(/^\s*(#+|[-*•]|\d+\.)\s+/gm, "").replace(/\s*\n\s*/g, " ").trim();

function say(call: Call, text: string) {
  call.messages.push({ role: "assistant", content: text });
  call.lines.push({ who: "assistant", text });
}

/**
 * The caller's words in, the assistant's answer out. The model reads the data through tools, at most five per answer;
 * the code decides who the caller is, the priority, the parts and when a person takes over.
 * On a failure, the turn is undone but what was already logged stays logged, so a retry does not log twice.
 */
export async function converse(space: string, call: Call, words: string, screenLanguage: Language): Promise<void> {
  if (call.ended) return;
  const language = languageOf(words, screenLanguage);
  call.language = language;
  const before = { messages: call.messages.length, lines: call.lines.length };
  call.messages.push({ role: "user", content: words });
  call.lines.push({ who: "caller", text: words });

  if (call.lines.filter((l) => l.who === "caller").length > MAX_TURNS) {
    call.ended = "too_long";
    return say(call, closing("too_long", language));
  }

  try {
    let used = 0;
    for (;;) {
      const answer = await reach(() =>
        mistral().chat.complete({
          model: MODELS.understand,
          temperature: 0.2,
          reasoningEffort: "none",
          maxTokens: 400,
          messages: toProvider(call),
          tools: TOOLS,
          toolChoice: used < MAX_TOOL_CALLS ? "auto" : "none",
          parallelToolCalls: false,
        }),
      );
      const message = answer.choices?.[0]?.message;
      const requested = (message?.toolCalls ?? []).slice(0, MAX_TOOL_CALLS - used);

      if (requested.length) {
        const toolCalls = requested.map((t) => ({
          id: t.id ?? randomUUID().slice(0, 9),
          name: t.function.name,
          arguments: typeof t.function.arguments === "string" ? t.function.arguments : JSON.stringify(t.function.arguments),
        }));
        call.messages.push({ role: "assistant", content: textOf(message?.content), toolCalls });
        for (const tool of toolCalls) {
          used += 1;
          const result = await runTool(space, call, tool.name, tool.arguments);
          call.messages.push({ role: "tool", toolCallId: tool.id, name: tool.name, content: JSON.stringify(result) });
        }
        if (call.ended) return say(call, closing(call.ended, language));
        continue;
      }

      const reply = plainText(textOf(message?.content));
      if (!reply) throw new AiUnavailable("Empty answer");
      return say(call, reply);
    }
  } catch (error) {
    call.messages.length = before.messages;
    call.lines.length = before.lines;
    throw error;
  }
}
