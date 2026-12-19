import "server-only";
import { MODELS, mistral } from "@/lib/ai";
import type { Language } from "@/lib/use-language";
import { reach } from "@/lib/voice/provider";

const voices = new Map<Language, Promise<string>>();

/** A preset voice that speaks this language, chosen once per server. */
function voiceFor(language: Language): Promise<string> {
  let voice = voices.get(language);
  if (!voice) {
    voice = reach(async () => {
      const pages = await mistral().audio.voices.search({ type: "preset", pageSize: 100 });
      const presets = pages.result.data;
      const speaks = presets.filter((v) => v.languages?.some((l) => l.toLowerCase().startsWith(language)));
      // One calm voice for both languages: a woman's, without an emotion variant such as "Jane - Sad".
      const chosen = speaks.find((v) => v.gender === "female" && !v.name.includes(" - ")) ?? speaks[0] ?? presets[0];
      if (!chosen) throw new Error("No preset voice");
      return chosen.id;
    });
    voices.set(language, voice);
    voice.catch(() => voices.delete(language));
  }
  return voice;
}

/** Text to speech with Voxtral. Returns MP3 bytes. */
export async function speak(text: string, language: Language): Promise<ArrayBuffer> {
  const voiceId = await voiceFor(language);
  const answer = await reach(() => mistral().audio.speech.complete({ model: MODELS.speak, input: text, voiceId, responseFormat: "mp3" }));
  const bytes = Buffer.from(answer.audioData, "base64");
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}
