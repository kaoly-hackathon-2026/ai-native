"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Snowflake } from "@/components/ui/Snowflake";
import { IconBadge, Tag, type Tone } from "@/components/ui/Tag";
import type { ClientEvent } from "@/lib/events";
import type { Outcome, Suggestion, Warranty } from "@/lib/types";
import { bringIntoView } from "@/lib/scroll";
import { play } from "@/lib/sound";
import { useLanguage } from "@/lib/use-language";
import { useRecorder } from "@/lib/use-recorder";
import { Receipt } from "./Receipt";
import { CallFailed, confirmReport, transcribe, understandReport, warrantyOf, type Pending, type Understood } from "./report-api";
import { ReportThread, type Stage } from "./ReportThread";
import { SignaturePad } from "./SignaturePad";
import { useLoudness } from "./use-loudness";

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

const OUTCOME: Record<Outcome, { tone: Tone; icon: IconName; words: (t: T) => string }> = {
  resolved: { tone: "kept", icon: "check", words: (t) => t("Fixed", "Réparé") },
  part_needed: { tone: "wait", icon: "hourglass", words: (t) => t("A part is needed", "Une pièce est à commander") },
  quote_needed: { tone: "wait", icon: "hourglass", words: (t) => t("A quote is needed", "Un devis est à faire") },
  unresolved: { tone: "plain", icon: "wrench", words: (t) => t("Not fixed yet", "Pas encore réparé") },
  customer_absent: { tone: "plain", icon: "user", words: (t) => t("Customer absent", "Client absent") },
};

/** The step's main buttons, fixed at the bottom of the screen where a thumb reaches them. */
function BottomBar({ children }: { children: ReactNode }) {
  return createPortal(
    <div className="glass-thin fixed inset-x-0 bottom-0 z-30 rounded-none border-x-0 border-b-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="mx-auto flex w-full max-w-[30rem] flex-col items-stretch gap-1 px-4 pt-3">{children}</div>
    </div>,
    document.body,
  );
}

/** One fact understood from the report, with its icon tile. */
function Fact({ icon, label, children }: { icon: IconName; label: string; children: ReactNode }) {
  return (
    <li className="flex items-start gap-3.5">
      <IconBadge name={icon} />
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="text-sm font-medium text-muted">{label}</p>
        <div className="text-lg text-pretty">{children}</div>
      </div>
    </li>
  );
}

/** Tap, speak, tap: the technician's words become a checked invoice, signed by the customer, then one suggestion for them. */
export function ReportFlow({
  stopId,
  technicianId,
  author,
  machine,
  suggestion,
  next,
  send,
  onConfirm,
  onDone,
  shown = true,
}: {
  stopId: string;
  technicianId: string;
  /** Who signs the report in the live activity. */
  author: string;
  /** The machine planned for this visit, to name it when the report is about it. */
  machine: { id: string; name: string } | null;
  /** Chosen by the engine for this stop, shown once the report is confirmed. */
  suggestion: Suggestion | null;
  /** The stop after this one, named on the last button. */
  next: { time: string; customer: string } | null;
  send: (event: ClientEvent) => Promise<unknown>;
  /** Called just before the report is saved: from then on, the live events list this stop as reported. */
  onConfirm: () => void;
  onDone: () => void;
  /** False while the technician looks back at the stop: the report waits, and its buttons leave the bottom of the screen. */
  shown?: boolean;
}) {
  const { language, t } = useLanguage();
  const recorder = useRecorder();
  const ring = useRef<HTMLSpanElement>(null);
  useLoudness(recorder.stream, ring);
  const [step, setStep] = useState<Step>({ name: "ready" });
  /** Where the report stands on its three-step line. */
  const [stage, setStage] = useState<Stage>("say");
  /** Everything said so far about this stop, as the server understood it: the first account, then answers to questions. */
  const [words, setWords] = useState("");
  /** The question waiting for an answer: the next words complete the same report. */
  const [pending, setPending] = useState<Pending | null>(null);
  /** The last words sent, kept so a failed attempt can be edited instead of typed again. */
  const [lastSent, setLastSent] = useState("");
  /** The words being read right now, shown so the technician sees they were heard. Empty while a recording is transcribed. */
  const [heard, setHeard] = useState("");
  const [saving, setSaving] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);
  const recording = recorder.state === "recording";

  // Each new step starts at the top of the screen, so the answer is never below the fold.
  useEffect(() => {
    if (step.name !== "ready" && step.name !== "typing") bringIntoView(document.getElementById(REPORT_ANCHOR), "start");
  }, [step.name, stage]);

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
    setHeard(text);
    setStep({ name: "working" });
    try {
      const result = await withWarranty(await understandReport(stopId, text, language, reply));
      const { transcript, question } = result.report;
      setWords(transcript);
      setPending(question ? { transcript, question } : null);
      setStage("check");
      setStep({ name: "result", result });
    } catch (error) {
      setStep({ name: "failed", problem: problemText(error), retry: () => void understand(text, reply) });
    }
  }

  async function fromAudio(audio: Blob, reply: Pending | null) {
    setHeard("");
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
    if (recording) {
      // No sound here: the microphone is still open until the recording stops.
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
      setStage("sent");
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

  /** The one round button to speak. While it listens, a blue ring follows the real loudness of the voice; one press stops. */
  const micButton = (label: string) => (
    <div className="flex flex-col items-center gap-5 pt-3">
      <span className="relative grid size-28 place-items-center">
        {recording && <span ref={ring} aria-hidden className="absolute -inset-1 rounded-full bg-live-soft ring-[6px] ring-live transition-transform duration-75 ease-out" />}
        <button
          type="button"
          data-sound="none"
          onClick={() => void toggleRecording()}
          aria-label={recording ? t("Done, stop recording", "Terminé, arrêter l'enregistrement") : label}
          className="press relative grid size-28 place-items-center rounded-full bg-ink text-on-ink shadow-float select-none hover:bg-ink/88"
        >
          {recording ? <span aria-hidden className="size-8 rounded-[0.5rem] bg-on-ink" /> : <Icon name="mic" size={44} />}
        </button>
      </span>
      <span aria-hidden className="text-lg font-medium">
        {recording ? t("Done", "Terminé") : label}
      </span>
    </div>
  );

  const typeInstead = (draft = "") =>
    !recording && (
      <Button look="quiet" onClick={() => setStep({ name: "typing", draft })} className="min-h-14 self-center text-lg">
        <Icon name="keyboard" />
        {t("Type instead", "Écrire plutôt")}
      </Button>
    );

  const listening = recording && (
    <div className="flex flex-col items-start gap-3">
      <Tag tone="live" icon="mic">
        {t("Listening", "J'écoute")}
      </Tag>
      <p role="status" className="text-lg text-pretty">
        {t("Listening. Say what you did, the parts and the time spent.", "J'écoute. Dites ce que vous avez fait, les pièces et le temps passé.")}
      </p>
    </div>
  );

  /** What the step shows, and the buttons it keeps at the bottom. */
  let body: ReactNode = null;
  let bar: ReactNode = null;
  /** Room left at the end, so the fixed buttons never hide the last line. */
  let room = "h-36";

  if (step.name === "ready") {
    body = (
      <div className="flex flex-col gap-5 pt-2">
        <h2 className="text-3xl font-medium tracking-tight text-balance">{t("What did you do?", "Qu'avez-vous fait ?")}</h2>
        {microphoneProblem && <Notice>{microphoneProblem}</Notice>}
        {listening}
      </div>
    );
    bar = (
      <>
        {micButton(t("Report", "Raconter"))}
        {typeInstead()}
      </>
    );
    room = "h-64";
  } else if (step.name === "typing") {
    body = (
      <form
        id="report-form"
        className="flex flex-col gap-4 pt-2"
        onSubmit={(event) => {
          event.preventDefault();
          const text = step.draft.trim();
          if (text) void understand(text, pending);
        }}
      >
        <label htmlFor="report-text" className="text-3xl font-medium tracking-tight text-balance">
          {pending ? pending.question : t("What did you do?", "Qu'avez-vous fait ?")}
        </label>
        <textarea
          id="report-text"
          autoFocus
          rows={6}
          value={step.draft}
          onChange={(event) => setStep({ name: "typing", draft: event.target.value })}
          placeholder={t("Pump replaced, 45 minutes, it makes ice again.", "Pompe changée, trois quarts d'heure, ça refait des glaçons.")}
          className="rounded-block border border-line bg-surface p-4 text-lg placeholder:text-muted focus:border-live focus:bg-page"
        />
      </form>
    );
    bar = (
      <>
        <Button type="submit" form="report-form" disabled={!step.draft.trim()} className="min-h-16 w-full text-xl">
          {t("Send", "Envoyer")}
          <Icon name="arrow" />
        </Button>
        <Button look="quiet" onClick={() => setStep({ name: "ready" })} className="min-h-14 self-center text-lg">
          <Icon name="mic" />
          {t("Speak instead", "Parler plutôt")}
        </Button>
      </>
    );
  } else if (step.name === "working") {
    body = (
      <div role="status" className="flex animate-fade flex-col items-center gap-6 py-8 text-center">
        {heard && (
          <blockquote className="w-full rounded-block bg-surface p-4 text-left text-lg text-pretty">
            <span className="sr-only">{t("You said:", "Vous avez dit :")} </span>“{heard}”
          </blockquote>
        )}
        <Snowflake size={64} turn />
        <p className="text-xl">{t("Reading your report…", "Lecture de votre rapport…")}</p>
      </div>
    );
    room = "h-4";
  } else if (step.name === "failed") {
    body = (
      <div className="flex flex-col gap-4 pt-2">
        <Notice>{step.problem}</Notice>
        {lastSent && (
          <figure className="flex items-start gap-3.5">
            <IconBadge name="chat" />
            <div className="min-w-0 pt-0.5">
              <figcaption className="text-sm font-medium text-muted">{t("What you said, kept", "Ce que vous avez dit, gardé")}</figcaption>
              <blockquote className="text-lg text-pretty">“{lastSent}”</blockquote>
            </div>
          </figure>
        )}
      </div>
    );
    bar = (
      <>
        <Button onClick={step.retry} className="min-h-16 w-full text-xl">
          <Icon name="replay" />
          {t("Try again", "Réessayer")}
        </Button>
        {typeInstead(lastSent)}
      </>
    );
  } else if (step.name === "result" && step.result.report.question) {
    const { report } = step.result;
    body = (
      <div className="flex flex-col gap-5 pt-2">
        <div className="-mx-2 flex items-start gap-3.5 rounded-block bg-wait-soft p-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-block bg-page text-wait">
            <Icon name="chat" />
          </span>
          <div className="min-w-0">
            <p className="flex min-h-8 items-center text-sm font-medium">{t("One question", "Une question")}</p>
            <p className="text-2xl font-medium tracking-tight text-pretty">{report.question}</p>
          </div>
        </div>
        {microphoneProblem && <Notice>{microphoneProblem}</Notice>}
        {listening}
      </div>
    );
    bar = (
      <>
        {micButton(t("Answer", "Répondre"))}
        {typeInstead()}
      </>
    );
    room = "h-64";
  } else if (step.name === "result" && stage !== "sign") {
    const { report, invoice, warranty } = step.result;
    const outcome = OUTCOME[report.outcome];
    body = (
      <div className="flex flex-col gap-6 pt-2">
        <section className="flex flex-col gap-4">
          <h2 className="text-sm font-medium text-muted">{t("What I understood", "Ce que j'ai compris")}</h2>
          <ul className="stagger flex flex-col gap-4">
            <Fact icon="cold" label={t("Machine", "Machine")}>
              {report.machineId === null ? (
                <Tag tone="wait" icon="hourglass">
                  {t("Not known", "Inconnue")}
                </Tag>
              ) : machine && report.machineId === machine.id ? (
                machine.name
              ) : (
                t("Another machine of this customer", "Une autre machine de ce client")
              )}
            </Fact>
            <Fact icon="check" label={t("Result", "Résultat")}>
              <Tag tone={outcome.tone} icon={outcome.icon}>
                {outcome.words(t)}
              </Tag>
            </Fact>
            <Fact icon="clock" label={t("Time on site", "Temps sur place")}>
              {report.durationMin === null ? (
                <Tag tone="wait" icon="hourglass">
                  {t("Not said", "Non précisé")}
                </Tag>
              ) : (
                <span className="text-2xl tabular-nums">{t(`${report.durationMin} minutes`, `${report.durationMin} minutes`)}</span>
              )}
            </Fact>
            {report.parts.length > 0 && (
              <Fact icon="box" label={t("Parts fitted", "Pièces posées")}>
                <ul>
                  {report.parts.map((part, i) => (
                    <li key={i}>
                      {part.quantity !== 1 && `${part.quantity} × `}
                      <span lang="fr">“{part.quote}”</span>
                    </li>
                  ))}
                </ul>
              </Fact>
            )}
          </ul>
        </section>
        <Receipt invoice={invoice} warranty={warranty} language={language} t={t} />
      </div>
    );
    bar = (
      <>
        <Button
          onClick={() => {
            setStage("sign");
          }}
          className="min-h-16 w-full text-xl"
        >
          <Icon name="check" size={26} />
          {t("Looks right", "C'est bon")}
        </Button>
        <Button
          look="quiet"
          onClick={() => {
            setPending(null);
            setStage("say");
            setStep({ name: "typing", draft: words });
          }}
          className="min-h-14 self-center text-lg"
        >
          {t("Fix something", "Corriger")}
        </Button>
      </>
    );
  } else if (step.name === "result") {
    const { result } = step;
    body = (
      <div className="flex flex-col gap-4 pt-2">
        <h2 className="text-3xl font-medium tracking-tight text-balance">{t("Hand the phone to the customer", "Tendez le téléphone au client")}</h2>
        <SignaturePad initial={signature} onChange={setSignature} />
      </div>
    );
    bar = (
      <>
        <Button onClick={() => void confirm(result)} disabled={saving} className="min-h-16 w-full text-xl">
          <Icon name="send" size={26} />
          {signature ? t("Send the report", "Envoyer le rapport") : t("Send without a signature", "Envoyer sans signature")}
        </Button>
        <Button look="quiet" onClick={() => setStage("check")} disabled={saving} className="min-h-14 self-center text-lg">
          <Icon name="back" />
          {t("Back to the invoice", "Retour à la facture")}
        </Button>
      </>
    );
  } else if (step.name === "suggestion") {
    const { suggestion } = step;
    body = (
      <section className="flex animate-rise flex-col gap-4 pt-2">
        <p className="flex items-center gap-3 text-sm font-medium text-muted">
          <IconBadge name="spark" tone="live" />
          {t("Before you leave, suggest this", "Avant de partir, proposez ceci")}
        </p>
        <h2 className="text-3xl font-medium tracking-tight text-balance">{suggestion.title}</h2>
        <p className="text-lg text-pretty">{suggestion.reason}</p>
      </section>
    );
    bar = (
      <div className="grid grid-cols-2 gap-3 pb-1">
        <Button onClick={() => void answerSuggestion(suggestion, "interested")} disabled={saving} className="min-h-16 px-3 whitespace-nowrap">
          {t("Interested", "Intéressé")}
        </Button>
        <Button look="secondary" onClick={() => void answerSuggestion(suggestion, "not_now")} disabled={saving} className="min-h-16 px-3 whitespace-nowrap">
          {t("Not now", "Pas maintenant")}
        </Button>
      </div>
    );
  } else {
    body = (
      <div className="flex flex-col items-center gap-5 py-6 text-center">
        <span className="grid size-20 animate-pop place-items-center rounded-full bg-kept text-on-accent shadow-[0_0_0_8px_var(--color-kept-soft)]">
          <Icon name="check" size={40} className="stroke-[2.2]" />
        </span>
        <p role="status" className="text-3xl font-medium tracking-tight text-balance">
          {t("Report sent to the office.", "Rapport envoyé au bureau.")}
        </p>
      </div>
    );
    bar = (
      <Button onClick={onDone} className="mb-1 min-h-16 w-full justify-between px-6 text-xl">
        <span className="flex min-w-0 flex-col items-start text-left leading-tight">
          <span>{t("Next stop", "Arrêt suivant")}</span>
          {next && (
            <span className="max-w-full truncate text-base font-normal text-on-ink/80">
              {next.time} · {next.customer}
            </span>
          )}
        </span>
        <Icon name="arrow" size={28} />
      </Button>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <ReportThread stage={stage} t={t} />
      <div key={`${step.name}-${stage}`} className="animate-rise">
        {body}
      </div>
      <div aria-hidden className={room} />
      {bar && shown && <BottomBar>{bar}</BottomBar>}
    </div>
  );
}
