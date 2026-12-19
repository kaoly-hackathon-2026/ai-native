import "server-only";
import { AiUnavailable, MODELS, mistral } from "@/lib/ai";
import { reach } from "@/lib/voice/provider";
import type { Language } from "@/lib/use-language";

const voices = new Map<Language, Promise<string>>();

/** A preset voice of the provider that speaks the language. Looked up once per server. */
function voiceFor(language: Language): Promise<string> {
  let voice = voices.get(language);
  if (!voice) {
    voice = reach(async () => {
      const found = await mistral().audio.voices.search({ type: "preset", language: [language], pageSize: 20 });
      const id = found.result.data[0]?.id;
      if (!id) throw new AiUnavailable(`No preset voice speaks ${language}`);
      return id;
    });
    voices.set(language, voice);
    voice.catch(() => voices.delete(language));
  }
  return voice;
}

/** Text to speech, as MP3. */
export async function speak(text: string, language: Language): Promise<Uint8Array<ArrayBuffer>> {
  const voiceId = await voiceFor(language);
  const answer = await reach(() => mistral().audio.speech.complete({ model: MODELS.speak, input: text, voiceId, responseFormat: "mp3", stream: false }));
  return Uint8Array.from(Buffer.from(answer.audioData, "base64"));
}
