"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { euros, longDate } from "@/lib/format";
import type { ClientEvent } from "@/lib/events";
import type { InvoiceLine, Report, Suggestion } from "@/lib/types";
import { useLanguage } from "@/lib/use-language";
import { CallFailed, confirmReport, transcribe, understandReport, type ReportResult } from "./report-api";
import { useRecorder } from "./use-recorder";

type Step =
  | { name: "ready" }
  | { name: "typing"; draft: string }
  | { name: "working" }
  | { name: "failed"; problem: string; retry: () => void }
  | { name: "result"; result: ReportResult }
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

function Line({ line, language }: { line: InvoiceLine; language: "en" | "fr" }) {
  return (
    <li className="flex flex-col gap-1 border-b border-line py-4 last:border-b-0">
      <div className="flex items-baseline justify-between gap-4 text-lg">
        <span>
          {line.label}
          {line.quantity !== 1 && <span className="text-muted"> × {line.quantity.toLocaleString(language === "fr" ? "fr-FR" : "en-GB")}</span>}
        </span>
        <span className="font-medium tracking-tight tabular-nums">{euros(line.total, language)}</span>
      </div>
      <p className="text-base text-muted">{line.rule}</p>
    </li>
  );
}

/** Tap, speak, tap: the technician's words become a checked invoice, then one suggestion for the customer. */
export function ReportFlow({ stopId, send, onDone }: { stopId: string; send: (event: ClientEvent) => Promise<unknown>; onDone: () => void }) {
  const { language, t } = useLanguage();
  const recorder = useRecorder();
  const [step, setStep] = useState<Step>({ name: "ready" });
  /** Everything said so far about this stop: the first account, then answers to questions. */
  const [words, setWords] = useState("");
  /** True while a question is waiting: the next words complete the same report. */
  const [answering, setAnswering] = useState(false);
  /** The last words sent, kept so a failed attempt can be edited instead of typed again. */
  const [lastSent, setLastSent] = useState("");
  const [saving, setSaving] = useState(false);

  // Each new step starts at the top of the screen, so the answer is never below the fold.
  useEffect(() => {
    if (step.name !== "ready" && step.name !== "typing") document.getElementById(REPORT_ANCHOR)?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [step.name]);

  const problemText = (error: unknown) =>
    error instanceof CallFailed && error.message === "offline"
      ? t("No network. Nothing is lost: try again when you have signal.", "Pas de réseau. Rien n'est perdu : réessayez quand vous avez du signal.")
      : t("That did not work. Nothing is lost: try again.", "Ça n'a pas marché. Rien n'est perdu : réessayez.");

  async function understand(text: string) {
    setLastSent(text);
    setStep({ name: "working" });
    try {
      const result = await understandReport(stopId, text);
      setWords(text);
      setAnswering(result.report.question !== null);
      setStep({ name: "result", result });
    } catch (error) {
      setStep({ name: "failed", problem: problemText(error), retry: () => void understand(text) });
    }
  }

  const withWordsSoFar = (text: string) => (answering && words ? `${words}\n${text}` : text);

  async function fromAudio(audio: Blob, before: string) {
    setStep({ name: "working" });
    try {
      const text = await transcribe(audio, language);
      await understand(before ? `${before}\n${text}` : text);
    } catch (error) {
      setStep({ name: "failed", problem: problemText(error), retry: () => void fromAudio(audio, before) });
    }
  }

  async function toggleRecording() {
    if (recorder.state === "recording") {
      void fromAudio(await recorder.stop(), answering ? words : "");
    } else {
      await recorder.start();
    }
  }

  async function confirm(result: ReportResult) {
    setSaving(true);
    try {
      await confirmReport(stopId, result.report);
      setStep(result.suggestion ? { name: "suggestion", suggestion: result.suggestion } : { name: "done" });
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

  const speakButton = (label: string) => (
    <Button onClick={() => void toggleRecording()} className="min-h-20 w-full text-xl" aria-live="polite">
      {recorder.state === "recording" ? (
        <>
          <span aria-hidden className="size-3 animate-pulse rounded-full bg-alert motion-reduce:animate-none" />
          {t("Done", "Terminé")}
        </>
      ) : (
        label
      )}
    </Button>
  );

  const typeInstead = (draft = "") => (
    <Button look="quiet" onClick={() => setStep({ name: "typing", draft })} className="self-center">
      {t("Type instead", "Écrire plutôt")}
    </Button>
  );

  if (step.name === "typing") {
    return (
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          const text = step.draft.trim();
          if (text) void understand(withWordsSoFar(text));
        }}
      >
        <label htmlFor="report-text" className="text-lg font-medium">
          {t("What did you do?", "Qu'avez-vous fait ?")}
        </label>
        <textarea
          id="report-text"
          autoFocus
          rows={5}
          value={step.draft}
          onChange={(event) => setStep({ name: "typing", draft: event.target.value })}
          placeholder={t("Pump replaced, 45 minutes, it makes ice again.", "Pompe changée, trois quarts d'heure, ça refait des glaçons.")}
          className="rounded-card border border-muted bg-page p-4 text-lg"
        />
        <Button type="submit" disabled={!step.draft.trim()} className="w-full">
          {t("Send", "Envoyer")}
        </Button>
        <Button look="quiet" onClick={() => setStep({ name: "ready" })} className="self-center">
          {t("Speak instead", "Parler plutôt")}
        </Button>
      </form>
    );
  }

  if (step.name === "working") {
    return (
      <p role="status" className="py-6 text-center text-xl text-muted">
        {t("Reading your report…", "Lecture de votre rapport…")}
      </p>
    );
  }

  if (step.name === "failed") {
    return (
      <div className="flex flex-col gap-4">
        <Notice>{step.problem}</Notice>
        <Button onClick={step.retry} className="w-full">
          {t("Try again", "Réessayer")}
        </Button>
        {typeInstead(lastSent || words)}
      </div>
    );
  }

  if (step.name === "result") {
    const { report, invoice, warranty } = step.result;
    if (report.question) {
      return (
        <div className="flex flex-col gap-6">
          <p className="text-3xl font-medium tracking-tight text-balance">{report.question}</p>
          {microphoneProblem && <Notice>{microphoneProblem}</Notice>}
          {speakButton(t("Answer", "Répondre"))}
          {typeInstead()}
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-6">
        <p className="text-2xl font-medium tracking-tight">{understoodSentence(report, t)}</p>
        <section aria-label={t("Invoice", "Facture")}>
          <ul>
            {invoice.lines.map((line, i) => (
              <Line key={i} line={line} language={language} />
            ))}
            {invoice.covered.map((line, i) => (
              <Line key={`covered-${i}`} line={{ ...line, total: 0 }} language={language} />
            ))}
          </ul>
          <div className="flex items-baseline justify-between gap-4 border-t border-ink pt-4 text-xl">
            <span>{t("Total excl. VAT", "Total HT")}</span>
            <span className="font-medium tracking-tight tabular-nums">{euros(invoice.totalExclVat, language)}</span>
          </div>
          <p className="mt-1 text-right text-base text-muted">
            {t(`${euros(invoice.totalInclVat, language)} incl. VAT`, `${euros(invoice.totalInclVat, language)} TTC`)}
          </p>
        </section>
        {invoice.toCheck.length > 0 && (
          <section className="rounded-card bg-surface p-5">
            <h3 className="font-medium">{t("The office will check", "Le bureau vérifiera")}</h3>
            <ul className="mt-2 list-disc pl-5 text-muted">
              {invoice.toCheck.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        )}
        {warranty && (
          <section className="rounded-card bg-surface p-5">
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
          </section>
        )}
        <Button onClick={() => void confirm(step.result)} disabled={saving} className="min-h-20 w-full text-xl">
          {t("Looks right", "C'est bon")}
        </Button>
        <Button
          look="quiet"
          onClick={() => {
            setAnswering(false);
            setStep({ name: "typing", draft: words });
          }}
          className="self-center"
        >
          {t("Fix something", "Corriger")}
        </Button>
      </div>
    );
  }

  if (step.name === "suggestion") {
    const { suggestion } = step;
    return (
      <div className="flex flex-col gap-5">
        <p className="text-base text-muted">{t("Before you leave, suggest this", "Avant de partir, proposez ceci")}</p>
        <h3 className="text-3xl font-medium tracking-tight text-balance">{suggestion.title}</h3>
        <p className="text-lg">{suggestion.reason}</p>
        <div className="grid grid-cols-2 gap-3">
          <Button onClick={() => void answerSuggestion(suggestion, "interested")} disabled={saving}>
            {t("Interested", "Intéressé")}
          </Button>
          <Button look="secondary" onClick={() => void answerSuggestion(suggestion, "not_now")} disabled={saving}>
            {t("Not now", "Pas maintenant")}
          </Button>
        </div>
      </div>
    );
  }

  if (step.name === "done") {
    return (
      <div className="flex flex-col gap-5">
        <p className="text-2xl font-medium tracking-tight">{t("Report sent to the office.", "Rapport envoyé au bureau.")}</p>
        <Button onClick={onDone} className="min-h-20 w-full text-xl">
          {t("Next stop", "Arrêt suivant")}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {microphoneProblem && <Notice>{microphoneProblem}</Notice>}
      {recorder.state === "recording" && (
        <p role="status" className="text-center text-lg text-muted">
          {t("Listening. Say what you did, the parts and the time spent.", "J'écoute. Dites ce que vous avez fait, les pièces et le temps passé.")}
        </p>
      )}
      {speakButton(t("Report", "Raconter"))}
      {recorder.state !== "recording" && typeInstead()}
    </div>
  );
}
