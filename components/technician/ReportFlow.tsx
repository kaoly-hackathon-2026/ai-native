"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Block } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Level, Light } from "@/components/ui/Light";
import { Notice } from "@/components/ui/Notice";
import { Snowflake } from "@/components/ui/Snowflake";
import { euros, longDate } from "@/lib/format";
import type { ClientEvent } from "@/lib/events";
import type { Invoice, InvoiceLine, Report, Suggestion, Warranty } from "@/lib/types";
import { play } from "@/lib/sound";
import { useLanguage } from "@/lib/use-language";
import { CallFailed, confirmReport, transcribe, understandReport, warrantyOf, type Pending, type Understood } from "./report-api";
import { SignaturePad } from "./SignaturePad";
import { useRecorder } from "./use-recorder";

/** A report understood, with the warranty on its parts: null when no part is concerned, "unknown" when the check failed. */
interface Result extends Understood {
  warranty: Warranty | null | "unknown";
}

type Step =
  | { name: "ready" }
  | { name: "typing"; draft: string }
  | { name: "working" }
  | { name: "failed"; problem: string; retry: () => void }
  | { name: "result"; result: Result }
  | { name: "suggestion"; suggestion: Suggestion }
  | { name: "done" };

/** The element around the report, in the page that shows it. */
export const REPORT_ANCHOR = "report";

type T = (english: string, french: string) => string;

function understoodSentence(report: Report, t: T) {
  const outcome = {
    resolved: t("Fixed", "Réparé"),
    part_needed: t("A part is needed", "Une pièce est à commander"),
    unresolved: t("Not fixed yet", "Pas encore réparé"),
    quote_needed: t("A quote is needed", "Un devis est à faire"),
    customer_absent: t("Customer absent", "Client absent"),
  }[report.outcome];
  const parts = report.parts.reduce((sum, part) => sum + part.quantity, 0);
  const pieces = [outcome];
  if (report.durationMin !== null) pieces.push(t(`${report.durationMin} minutes on site`, `${report.durationMin} minutes sur place`));
  if (parts > 0) pieces.push(parts === 1 ? t("1 part fitted", "1 pièce posée") : t(`${parts} parts fitted`, `${parts} pièces posées`));
  return `${pieces.join(", ")}.`;
}

function Line({ line, language, shown }: { line: InvoiceLine; language: "en" | "fr"; shown: boolean }) {
  return (
    <li className={`flex flex-col gap-1 border-b border-line py-4 last:border-b-0 ${shown ? "animate-rise" : "opacity-0"}`}>
      <div className="flex items-baseline justify-between gap-4 text-lg">
        <span className="min-w-0 text-pretty">
          {line.label}
          {line.quantity !== 1 && <span className="text-muted"> × {line.quantity.toLocaleString(language === "fr" ? "fr-FR" : "en-GB")}</span>}
        </span>
        <span className="shrink-0 font-medium tracking-tight tabular-nums">{euros(line.total, language)}</span>
      </div>
      <p className="text-base text-muted">{line.rule}</p>
    </li>
  );
}

const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Time between two lines of the invoice appearing. */
const LINE_EVERY = 240;

/**
 * The invoice, built line by line under the technician's eyes. Every line and the total are on the page from the start:
 * only their entrance is staged, so nothing waits for it. The light fills from coral to green as lines arrive.
 */
function InvoiceLines({ invoice, language, t }: { invoice: Invoice; language: "en" | "fr"; t: T }) {
  const lines = [...invoice.lines, ...invoice.covered.map((line) => ({ ...line, total: 0 }))];
  const [shown, setShown] = useState(() => (calm() ? lines.length : 0));

  useEffect(() => {
    if (shown >= lines.length) return;
    const timer = setTimeout(() => {
      setShown((n) => n + 1);
      play("tick");
    }, LINE_EVERY);
    return () => clearTimeout(timer);
  }, [shown, lines.length]);

  return (
    <section aria-label={t("Invoice", "Facture")} className="flex flex-col">
      <ul>
        {lines.map((line, i) => (
          <Line key={i} line={line} language={language} shown={i < shown} />
        ))}
      </ul>
      <Level value={lines.length ? shown / lines.length : 1} className="mt-2" />
      <div className="mt-6 flex items-end justify-between gap-4">
        <span className="pb-1 text-lg">{t("Total excl. VAT", "Total HT")}</span>
        <span className="figure text-5xl">{euros(invoice.totalExclVat, language)}</span>
      </div>
      <p className="mt-2 text-right text-base text-muted">
        {t(`${euros(invoice.totalInclVat, language)} incl. VAT`, `${euros(invoice.totalInclVat, language)} TTC`)}
      </p>
    </section>
  );
}

/** Tap, speak, tap: the technician's words become a checked invoice, then one suggestion for the customer. */
export function ReportFlow({
  stopId,
  technicianId,
  author,
  suggestion,
  send,
  onConfirm,
  onDone,
}: {
  stopId: string;
  technicianId: string;
  /** Who signs the report in the live activity. */
  author: string;
  /** Chosen by the engine for this stop, shown once the report is confirmed. */
  suggestion: Suggestion | null;
  send: (event: ClientEvent) => Promise<unknown>;
  /** Called just before the report is saved: from then on, the live events list this stop as reported. */
  onConfirm: () => void;
  onDone: () => void;
}) {
  const { language, t } = useLanguage();
  const recorder = useRecorder();
  const [step, setStep] = useState<Step>({ name: "ready" });
  /** Everything said so far about this stop, as the server understood it: the first account, then answers to questions. */
  const [words, setWords] = useState("");
  /** The question waiting for an answer: the next words complete the same report. */
  const [pending, setPending] = useState<Pending | null>(null);
  /** The last words sent, kept so a failed attempt can be edited instead of typed again. */
  const [lastSent, setLastSent] = useState("");
  const [saving, setSaving] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);

  // Each new step starts at the top of the screen, so the answer is never below the fold.
  useEffect(() => {
    if (step.name !== "ready" && step.name !== "typing") document.getElementById(REPORT_ANCHOR)?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [step.name]);

  const problemText = (error: unknown) => {
    if (!(error instanceof CallFailed)) return t("That did not work. Nothing is lost: try again.", "Ça n'a pas marché. Rien n'est perdu : réessayez.");
    if (error.status === 0) return t("No network. Nothing is lost: try again when you have signal.", "Pas de réseau. Rien n'est perdu : réessayez quand vous avez du signal.");
    // The server explains what to change in the words or the recording ("Nothing was heard", "Say what you did").
    if (error.explanation && error.status >= 401 && error.status < 500) return error.explanation;
    return t("That did not work. Nothing is lost: try again.", "Ça n'a pas marché. Rien n'est perdu : réessayez.");
  };

  /** The warranty is checked by the engine as soon as the report names a catalogue part. Its failure is said, never hidden. */
  async function withWarranty(understood: Understood): Promise<Result> {
    if (understood.report.question || !understood.report.parts.some((part) => part.ref)) return { ...understood, warranty: null };
    try {
      return { ...understood, warranty: await warrantyOf(technicianId, stopId, understood.report) };
    } catch {
      return { ...understood, warranty: "unknown" };
    }
  }

  async function understand(text: string, reply: Pending | null) {
    setLastSent(text);
    setStep({ name: "working" });
    try {
      const result = await withWarranty(await understandReport(stopId, text, language, reply));
      const { transcript, question } = result.report;
      setWords(transcript);
      setPending(question ? { transcript, question } : null);
      setStep({ name: "result", result });
    } catch (error) {
      setStep({ name: "failed", problem: problemText(error), retry: () => void understand(text, reply) });
    }
  }

  async function fromAudio(audio: Blob, reply: Pending | null) {
    setStep({ name: "working" });
    try {
      const text = await transcribe(audio, language);
      await understand(text, reply);
    } catch (error) {
      // The recording stays in memory: "Try again" sends the same audio.
      setStep({ name: "failed", problem: problemText(error), retry: () => void fromAudio(audio, reply) });
    }
  }

  async function toggleRecording() {
    if (recorder.state === "recording") {
      void fromAudio(await recorder.stop(), pending);
    } else {
      play("open");
      await recorder.start();
    }
  }

  async function confirm(result: Result) {
    setSaving(true);
    onConfirm();
    try {
      await confirmReport(stopId, author, result.report, signature);
      play("success");
      setStep(suggestion ? { name: "suggestion", suggestion } : { name: "done" });
    } catch (error) {
      setStep({ name: "failed", problem: problemText(error), retry: () => setStep({ name: "result", result }) });
    } finally {
      setSaving(false);
    }
  }

  async function answerSuggestion(suggestion: Suggestion, answer: "interested" | "not_now") {
    setSaving(true);
    try {
      await send({ kind: "suggestion_answered", stopId, suggestion, answer });
      play("success");
      setStep({ name: "done" });
    } catch (error) {
      setStep({ name: "failed", problem: problemText(error), retry: () => setStep({ name: "suggestion", suggestion }) });
    } finally {
      setSaving(false);
    }
  }

  const microphoneProblem =
    recorder.state === "refused"
      ? t("The microphone is blocked. Type instead, or allow it in your browser settings.", "Le micro est bloqué. Écrivez, ou autorisez-le dans les réglages du navigateur.")
      : recorder.state === "unsupported"
        ? t("This phone cannot record here. Type instead.", "Ce téléphone ne peut pas enregistrer ici. Écrivez plutôt.")
        : null;

  /** One button to speak. While it listens it turns into a round stop button with a calm ring: no waveform, the level is not measured. */
  const speakButton = (label: string, hint?: string) =>
    recorder.state === "recording" ? (
      <div className="flex flex-col items-center gap-5 py-4">
        <span className="relative grid size-28 place-items-center">
          <Light still className="-inset-8 motion-safe:animate-breathe" />
          <span aria-hidden className="absolute inset-0 rounded-full border border-ink/30 motion-safe:animate-ring" />
          <span aria-hidden className="absolute inset-0 rounded-full border border-ink/30 [animation-delay:0.9s] motion-safe:animate-ring" />
          <button
            type="button"
            data-sound="none"
            onClick={() => {
              play("tap");
              void toggleRecording();
            }}
            aria-live="polite"
            className="press relative flex size-28 flex-col items-center justify-center gap-2 rounded-full bg-ink text-lg font-medium text-on-ink shadow-float select-none"
          >
            <span aria-hidden className="size-5 rounded-[5px] bg-on-ink" />
            {t("Done", "Terminé")}
          </button>
        </span>
        {hint && (
          <p role="status" className="relative max-w-xs text-center text-lg text-pretty">
            {hint}
          </p>
        )}
      </div>
    ) : (
      <Button data-sound="none" onClick={() => void toggleRecording()} className="min-h-20 w-full text-xl" aria-live="polite">
        <Icon name="mic" size={28} />
        {label}
      </Button>
    );

  const typeInstead = (draft = "") => (
    <Button look="quiet" onClick={() => setStep({ name: "typing", draft })} className="min-h-14 self-center text-lg">
      <Icon name="keyboard" />
      {t("Type instead", "Écrire plutôt")}
    </Button>
  );

  if (step.name === "typing") {
    return (
      <form
        className="flex animate-rise flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const text = step.draft.trim();
          if (text) void understand(text, pending);
        }}
      >
        <label htmlFor="report-text" className="text-2xl font-medium tracking-tight">
          {t("What did you do?", "Qu'avez-vous fait ?")}
        </label>
        <textarea
          id="report-text"
          autoFocus
          rows={5}
          value={step.draft}
          onChange={(event) => setStep({ name: "typing", draft: event.target.value })}
          placeholder={t("Pump replaced, 45 minutes, it makes ice again.", "Pompe changée, trois quarts d'heure, ça refait des glaçons.")}
          className="rounded-block border border-line bg-surface p-4 text-lg placeholder:text-muted focus:border-muted focus:bg-page"
        />
        <Button type="submit" disabled={!step.draft.trim()} className="min-h-16 w-full">
          {t("Send", "Envoyer")}
          <Icon name="arrow" />
        </Button>
        <Button look="quiet" onClick={() => setStep({ name: "ready" })} className="min-h-14 self-center text-lg">
          <Icon name="mic" />
          {t("Speak instead", "Parler plutôt")}
        </Button>
      </form>
    );
  }

  if (step.name === "working") {
    return (
      <div role="status" className="flex animate-fade flex-col items-center gap-5 py-10">
        <Snowflake size={56} turn />
        <p className="text-xl text-muted">{t("Reading your report…", "Lecture de votre rapport…")}</p>
      </div>
    );
  }

  if (step.name === "failed") {
    return (
      <div className="flex flex-col gap-4">
        <Notice>{step.problem}</Notice>
        <Button onClick={step.retry} className="min-h-16 w-full">
          <Icon name="replay" />
          {t("Try again", "Réessayer")}
        </Button>
        {typeInstead(lastSent)}
      </div>
    );
  }

  if (step.name === "result") {
    const { report, invoice, warranty } = step.result;
    if (report.question) {
      return (
        <div className="flex animate-rise flex-col gap-6">
          <p className="text-3xl font-medium tracking-tight text-balance">{report.question}</p>
          {microphoneProblem && <Notice>{microphoneProblem}</Notice>}
          {speakButton(t("Answer", "Répondre"))}
          {recorder.state !== "recording" && typeInstead()}
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-6">
        <p className="flex animate-rise items-start gap-3 text-2xl font-medium tracking-tight text-pretty">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-surface">
            <Icon name="check" size={20} />
          </span>
          {understoodSentence(report, t)}
        </p>
        <InvoiceLines invoice={invoice} language={language} t={t} />
        {invoice.toCheck.length > 0 && (
          <Block className="flex items-start gap-4">
            <Icon name="doc" className="mt-0.5 text-muted" />
            <div className="min-w-0">
              <h3 className="font-medium">{t("The office will check", "Le bureau vérifiera")}</h3>
              <ul className="mt-2 list-disc pl-5 text-muted">
                {invoice.toCheck.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </Block>
        )}
        {warranty === "unknown" && (
          <Notice>{t("The warranty could not be checked. The office will check it.", "La garantie n'a pas pu être vérifiée. Le bureau la vérifiera.")}</Notice>
        )}
        {warranty && warranty !== "unknown" && (
          <Block className="flex items-start gap-4">
            <Icon name="shield" className="mt-0.5 text-muted" />
            <div className="min-w-0">
              <h3 className="font-medium">
                {warranty.eligible
                  ? t(`Under ${warranty.manufacturer} warranty`, `Sous garantie ${warranty.manufacturer}`)
                  : t("No warranty", "Pas de garantie")}
              </h3>
              <p className="mt-1 text-muted">
                {warranty.eligible && warranty.claimBefore
                  ? t(
                      `${euros(warranty.expectedAmount, language)} back if claimed before ${longDate(warranty.claimBefore, language)}.`,
                      `${euros(warranty.expectedAmount, language)} récupérés si réclamé avant le ${longDate(warranty.claimBefore, language)}.`,
                    )
                  : warranty.reason}
              </p>
            </div>
          </Block>
        )}
        <SignaturePad onChange={setSignature} />
        <Button onClick={() => void confirm(step.result)} disabled={saving} className="min-h-20 w-full text-xl">
          <Icon name="check" size={28} />
          {t("Looks right", "C'est bon")}
        </Button>
        <Button
          look="quiet"
          onClick={() => {
            setPending(null);
            setStep({ name: "typing", draft: words });
          }}
          className="min-h-14 self-center text-lg"
        >
          {t("Fix something", "Corriger")}
        </Button>
      </div>
    );
  }

  if (step.name === "suggestion") {
    const { suggestion } = step;
    return (
      <div className="flex animate-rise flex-col gap-5">
        {/* The light leans to green: something the customer keeps. It frames the offer, the words stay on white. */}
        <div className="relative overflow-hidden rounded-block">
          <Light level={1} still className="inset-0" />
          <div className="relative m-2.5 flex flex-col gap-3 rounded-[0.75rem] bg-page/75 p-5">
            <p className="flex items-center gap-2 text-base text-muted">
              <Icon name="spark" size={20} />
              {t("Before you leave, suggest this", "Avant de partir, proposez ceci")}
            </p>
            <h3 className="text-3xl font-medium tracking-tight text-balance">{suggestion.title}</h3>
            <p className="text-lg text-pretty">{suggestion.reason}</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => void answerSuggestion(suggestion, "interested")} disabled={saving} className="min-h-16 px-4">
            {t("Interested", "Intéressé")}
          </Button>
          <Button look="secondary" onClick={() => void answerSuggestion(suggestion, "not_now")} disabled={saving} className="min-h-16 px-4">
            {t("Not now", "Pas maintenant")}
          </Button>
        </div>
      </div>
    );
  }

  if (step.name === "done") {
    return (
      <div className="flex animate-rise flex-col gap-6">
        <p className="flex items-center gap-4 text-2xl font-medium tracking-tight">
          <span className="grid size-12 shrink-0 animate-pop place-items-center rounded-full bg-glow-high">
            <Icon name="check" size={26} />
          </span>
          {t("Report sent to the office.", "Rapport envoyé au bureau.")}
        </p>
        <Button onClick={onDone} className="min-h-20 w-full text-xl">
          {t("Next stop", "Arrêt suivant")}
          <Icon name="arrow" size={28} />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {microphoneProblem && <Notice>{microphoneProblem}</Notice>}
      {speakButton(t("Report", "Raconter"), t("Listening. Say what you did, the parts and the time spent.", "J'écoute. Dites ce que vous avez fait, les pièces et le temps passé."))}
      {recorder.state !== "recording" && typeInstead()}
    </div>
  );
}
