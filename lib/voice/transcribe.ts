import "server-only";
import { MODELS, mistral } from "@/lib/ai";
import type { Language } from "@/lib/use-language";
import { reach } from "./provider";

/** Single words the recogniser must not miss. The service accepts up to 100, without spaces. */
const VOCABULARY = [
  "Polarys", "Frigonord", "Kalda", "Glacéo", "Inoxa", "Thermaline", "Vulcane",
  "compresseur", "évaporateur", "évapo", "condenseur", "ventilo", "régulateur", "régul", "sonde", "NTC", "thermostat",
  "joint", "résistance", "dégivrage", "détendeur", "déshydrateur", "fluide", "frigorigène", "R404A", "R452A", "R290",
  "pompe", "vidange", "électrovanne", "contacteur", "relais", "condensateur", "condo", "surchauffeur", "générateur", "charnière",
  "manifold", "glaçons", "vitrine", "saladette", "plonge", "armoire", "cellule", "hotte", "groupe", "bac", "disjoncte",
];

const EXTENSIONS: Record<string, string> = { "audio/mp4": "m4a", "audio/x-m4a": "m4a", "audio/webm": "webm", "audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/x-wav": "wav", "audio/aac": "aac" };

/** iPhones record mp4, Android phones webm. Returns the extension to use, or null for anything else. */
export const audioExtension = (type: string): string | null => EXTENSIONS[type.split(";")[0]!.trim().toLowerCase()] ?? null;

/** Speech to text. An empty text means nothing was heard. */
export async function transcribe(audio: Blob, language?: Language): Promise<string> {
  const fileName = `report.${audioExtension(audio.type) ?? "webm"}`;
  const answer = await reach(() =>
    mistral().audio.transcriptions.complete({
      model: MODELS.transcribe,
      file: { fileName, content: audio },
      language,
      contextBias: VOCABULARY,
    }),
  );
  return answer.text.trim();
}
