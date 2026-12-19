import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { getPart } from "@/lib/data";

/** The model of scripts/predict_part.py, exported by scripts/export_part_model.py. */
interface PartModel {
  types: Record<string, string>;
  terms: string[];
  idf: number[];
  parts: string[];
  intercepts: number[];
  weights: number[][];
}

interface Loaded extends PartModel {
  index: Map<string, number>;
}

let loaded: Loaded | undefined;

function model(): Loaded {
  if (!loaded) {
    const file = JSON.parse(readFileSync(join(process.cwd(), "app-data", "part-model.json"), "utf8")) as PartModel;
    loaded = { ...file, index: new Map(file.terms.map((term, i) => [term, i])) };
  }
  return loaded;
}

/** scikit-learn's TfidfVectorizer: lowercase, accents stripped, words of two characters or more, then pairs of words. */
export function terms(text: string): string[] {
  const plain = text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "");
  const words = (plain.match(/[\p{L}\p{N}_]+/gu) ?? []).filter((word) => [...word].length >= 2);
  return [...words, ...words.slice(1).map((word, i) => `${words[i]} ${word}`)];
}

/** Every known part with its probability, most likely first. Same numbers as predict_proba in Python. */
export function rankParts(text: string): { ref: string; score: number }[] {
  const { index, idf, parts, intercepts, weights } = model();
  const counts = new Map<number, number>();
  for (const term of terms(text)) {
    const i = index.get(term);
    if (i !== undefined) counts.set(i, (counts.get(i) ?? 0) + 1);
  }
  const values = [...counts].map(([i, count]) => [i, count * idf[i]!] as const);
  const norm = Math.hypot(...values.map(([, value]) => value)) || 1;

  const logits = [...intercepts];
  for (const [i, value] of values) weights[i]!.forEach((weight, part) => (logits[part]! += (weight * value) / norm));
  const top = Math.max(...logits);
  const exps = logits.map((logit) => Math.exp(logit - top));
  const sum = exps.reduce((a, b) => a + b, 0);
  return parts.map((ref, i) => ({ ref, score: exps[i]! / sum })).sort((a, b) => b.score - a.score);
}

/** How predict_part.py describes a breakdown: the customer's words, then the machine's type and brand. */
export function describe({ symptom, type, brand }: { symptom: string; type: string; brand: string }): string {
  const typeTerm = model().types[type] ?? `TYPE_${type.replace(/[^\p{L}\p{N}_]+/gu, "_")}`;
  return `${symptom} ${typeTerm} MARQUE_${brand}`;
}

/**
 * The three parts most likely needed, from what the customer says before anyone goes there.
 * Parts made for another brand are skipped: they would not fit.
 */
export function predictParts({ symptom, type, brand }: { symptom: string; type: string; brand: string }): { ref: string; score: number }[] {
  return rankParts(describe({ symptom, type, brand }))
    .filter(({ ref }) => {
      const part = getPart(ref);
      return !!part && (part.brand === null || part.brand === brand);
    })
    .slice(0, 3);
}
