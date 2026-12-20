import "server-only";
import { Mistral } from "@mistralai/mistralai";
import { z } from "zod";

/** One provider for the whole product: understanding, conversation, speech to text and text to speech. */
export const MODELS = {
  // Exact versions on purpose: a "latest" name can change behaviour overnight.
  // Not Large 4: it always reasons, 5 to 20 s per answer.
  understand: "mistral-medium-2604",
  transcribe: "voxtral-mini-transcribe-3",
  speak: "voxtral-mini-tts-3",
} as const;

export class AiUnavailable extends Error {}

let client: Mistral | undefined;

/** The hackathon is over: the demo no longer reaches the AI provider, whatever the environment holds. */
export const AI_FROZEN = true;

export function mistral(): Mistral {
  if (AI_FROZEN) throw new AiUnavailable("The demo is closed");
  if (!process.env.MISTRAL_API_KEY) throw new AiUnavailable("MISTRAL_API_KEY is missing");
  return (client ??= new Mistral({ apiKey: process.env.MISTRAL_API_KEY, timeoutMs: 20_000 }));
}

/** Asks for an answer that follows a schema. Throws rather than returning something unchecked. */
export async function askStructured<T extends z.ZodType>(options: { name: string; schema: T; system: string; user: string }): Promise<z.infer<T>> {
  const { name, schema, system, user } = options;
  const answer = await mistral().chat.complete({
    model: MODELS.understand,
    temperature: 0,
    reasoningEffort: "none",
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    responseFormat: { type: "json_schema", jsonSchema: { name, strict: true, schemaDefinition: z.toJSONSchema(schema) } },
  });
  const content = answer.choices?.[0]?.message?.content;
  if (typeof content !== "string") throw new AiUnavailable("Empty answer");
  try {
    return schema.parse(JSON.parse(content));
  } catch (cause) {
    throw new AiUnavailable("Answer does not follow the schema", { cause });
  }
}
