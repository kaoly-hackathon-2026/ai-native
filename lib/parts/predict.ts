import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** The logistic regression of scripts/predict_part.py, exported by scripts/export_part_model.py. */
interface Model {
  typeTokens: Record<string, string>;
  vocabulary: Record<string, number>;
  idf: number[];
  classes: string[];
  intercept: number[];
  coefficients: number[][];
}

let loaded: Model | undefined;
const model = () => (loaded ??= JSON.parse(readFileSync(join(process.cwd(), "app-data", "part-model.json"), "utf8")) as Model);

/** Same preparation as scikit-learn's TfidfVectorizer(strip_accents="unicode"): lower case, no accents, words of two characters or more. */
const words = (text: string) => text.toLowerCase().normalize("NFKD").replace(/\p{Mn}/gu, "").match(/[\p{L}\p{N}_]{2,}/gu) ?? [];

/** Words and pairs of words, weighted by rarity, as a vector of length one. Only known terms count. */
function weigh(text: string, { vocabulary, idf }: Model): Map<number, number> {
  const tokens = words(text);
  const terms = [...tokens, ...tokens.slice(1).map((token, i) => `${tokens[i]} ${token}`)];
  const weights = new Map<number, number>();
  for (const term of terms) {
    const index = vocabulary[term];
    if (index !== undefined) weights.set(index, (weights.get(index) ?? 0) + idf[index]!);
  }
  const length = Math.hypot(...weights.values()) || 1;
  for (const [index, weight] of weights) weights.set(index, weight / length);
  return weights;
}

/**
 * The parts most likely needed, from what is known before the visit: the customer's words in French, the machine type and its brand.
 * Score: the model's probability. Measured on five unseen months in scripts/predict_part.py.
 */
export function predictParts({ symptom, type, brand }: { symptom: string; type: string; brand: string }, count = 3): { ref: string; score: number }[] {
  const m = model();
  const weights = weigh(`${symptom} ${m.typeTokens[type] ?? ""} MARQUE_${brand}`, m);
  const margins = m.classes.map((_, c) => {
    let sum = m.intercept[c]!;
    for (const [index, weight] of weights) sum += m.coefficients[c]![index]! * weight;
    return sum;
  });
  const highest = Math.max(...margins);
  const odds = margins.map((margin) => Math.exp(margin - highest));
  const total = odds.reduce((a, b) => a + b, 0);
  return m.classes
    .map((ref, c) => ({ ref, score: odds[c]! / total }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count);
}
