/**
 * The guided tour: eight stops along a repair's life, across the pages.
 * Each screen marks its stop with a `data-tour` attribute; the tour only reads them.
 */
export interface TourStep {
  route: string;
  anchor: string;
  /** Lit instead while the marked thing is not on screen yet: a CSS selector. */
  fallback?: string;
  /** Ten words at most. */
  en: string;
  fr: string;
}

export const STEPS: TourStep[] = [
  { route: "/call", anchor: "call-talk", fallback: 'main [data-sound="press"]', en: "A customer calls. Talk or type: the assistant answers.", fr: "Un client appelle. Parlez ou écrivez : l’assistant répond." },
  { route: "/call", anchor: "call-card", en: "The breakdown becomes one card, ready for the van.", fr: "La panne devient une fiche, prête pour la camionnette." },
  { route: "/route/E097", anchor: "route-strip", en: "The technician’s day: one line, one dot per stop.", fr: "La journée du technicien : une ligne, un point par arrêt." },
  { route: "/route/E097", anchor: "route-report", en: "One big button: say the report, nothing to retype.", fr: "Un gros bouton : dictez le rapport, rien à ressaisir." },
  { route: "/logistics", anchor: "logistics-van", en: "The evening before: which parts go in which van.", fr: "La veille au soir : quelles pièces dans quelle camionnette." },
  { route: "/office", anchor: "office-approve", en: "The invoice is written. A person approves it.", fr: "La facture est écrite. Une personne la valide." },
  { route: "/monday", anchor: "ceo-lanes", en: "Marion sees what ran alone, what waits, what is urgent.", fr: "Marion voit ce qui a tourné seul, ce qui attend, l’urgent." },
  { route: "/monday", anchor: "ceo-agents", en: "Every agent, AI or code. From here, walk freely.", fr: "Chaque agent, IA ou code. D’ici, explorez librement." },
];

/** Where the demo and the entrance send a visitor to start the tour. */
export const TOUR_START = `${STEPS[0]!.route}?tour=1`;

// ---------- Remembered in the browser ----------

const RUNNING = "tour-step";
const DONE = "tour-done";

export function readStep(): number | null {
  try {
    const stored = localStorage.getItem(RUNNING);
    if (stored === null) return null;
    const step = Number(stored);
    return Number.isInteger(step) && step >= 0 && step < STEPS.length ? step : null;
  } catch {
    return null;
  }
}

export function saveStep(step: number | null) {
  try {
    if (step === null) {
      localStorage.removeItem(RUNNING);
      localStorage.setItem(DONE, "1");
    } else {
      localStorage.setItem(RUNNING, String(step));
      localStorage.removeItem(DONE);
    }
  } catch {
    // Private browsing: the tour still runs on this page.
  }
}
