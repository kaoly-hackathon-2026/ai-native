import "server-only";
import type { Machine, Outcome, Stop } from "@/lib/types";
import type { Language } from "@/lib/use-language";
import { billedTo } from "./bill";
import { FAMILIES, numbersInVan, type SpokenFamily } from "./parts";

export interface Understood {
  machine: Machine | null;
  outcome: Outcome;
  durationMin: number | null;
  parts: { ref: string | null; quote: string; family: SpokenFamily }[];
}

const oneOf = (numbers: number[], or: string) =>
  numbers.length < 2 ? numbers.join("") : `${numbers.slice(0, -1).join(", ")} ${or} ${numbers.at(-1)}`;

function aboutPart(part: Understood["parts"][number], stop: Stop, machine: Machine, language: Language): string {
  if (part.family === "unnamed") return language === "fr" ? "Quelle pièce avez-vous posée ?" : "Which part did you fit?";
  const numbers = part.family === "other" ? [] : numbersInVan(part.family, stop, machine);
  if (part.family !== "other" && numbers.length > 1) {
    return language === "fr"
      ? `Pièce posée : ${FAMILIES[part.family].fr}. C'est le numéro ${oneOf(numbers, "ou")} ?`
      : `You fitted a ${FAMILIES[part.family].en}. Was it number ${oneOf(numbers, "or")}?`;
  }
  return language === "fr" ? `Quelle est la référence de « ${part.quote} » ?` : `What is the reference of “${part.quote}”?`;
}

/**
 * The single most useful question, or null.
 * Only asked when the answer changes the machine or the invoice, and never twice.
 */
export function chooseQuestion(understood: Understood, stop: Stop, language: Language, conversation: string): string | null {
  const { machine, outcome, durationMin, parts } = understood;
  const questions: string[] = [];
  if (!machine) {
    questions.push(language === "fr" ? "Sur quel appareil avez-vous travaillé ?" : "Which machine did you work on?");
  } else if (outcome !== "customer_absent") {
    const billed = billedTo(stop, machine);
    const unclear = parts.find((p) => !p.ref);
    if (unclear && billed.parts) questions.push(aboutPart(unclear, stop, machine, language));
    if (durationMin === null && billed.labour) {
      questions.push(language === "fr" ? "Combien de temps avez-vous passé sur place ?" : "How long did the job take?");
    }
  }
  return questions.find((q) => !conversation.includes(q)) ?? null;
}
