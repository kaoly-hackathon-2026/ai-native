"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { LanguageChoice } from "@/components/ui/LanguageChoice";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { FRENCH_MACHINE, type CallState, type Handover, type HandoverReason, type LoggedRequest, type PlacedPart } from "@/lib/assistant/call";
import type { Priority } from "@/lib/types";
import { longDate, slotText } from "@/lib/format";
import { useLanguage, type Language } from "@/lib/use-language";

export interface Caller {
  key: string;
  /** Null for a number Brévane does not know. */
  name: string | null;
  city: string | null;
  machine: { type: string; brand: string; location: string } | null;
  /** Whether the caller owns an ice machine: the second example only makes sense then. */
  makesIce: boolean;
  state: CallState;
}

type Entry =
  | { kind: "line"; role: "caller" | "assistant"; text: string }
  | { kind: "logged"; request: LoggedRequest }
  | { kind: "handover"; handover: Handover };

type T = (english: string, french: string) => string;

const GREETING = {
  en: "Brévane, hello. I am the assistant. How can I help you?",
  fr: "Brévane, bonjour. Je suis l'assistant. Que puis-je pour vous ?",
};

/** A moment of silence: played on the first tap, so that phones let the answers be heard afterwards. */
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=";

async function call<R>(url: string, init: RequestInit, read: (response: Response) => Promise<R>): Promise<R> {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? "");
  return read(response);
}

const json = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

function Icon({ path }: { path: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  );
}
const MICROPHONE = "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3ZM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3";
const STOP = "M7 7h10v10H7z";

const PRIORITY: Record<Priority, [string, string]> = {
  P1: ["Urgent: a visit the same day is the target", "Urgent : objectif, un passage dans la journée"],
  P2: ["Soon: a visit within 24 hours is the target", "Rapide : objectif, un passage sous 24 heures"],
  P3: ["Routine: scheduled with the next visits", "Courant : planifié avec les prochains passages"],
};

const REASON: Record<HandoverReason, [string, string]> = {
  anger: ["The caller is upset", "Le client est mécontent"],
  dispute: ["An invoice or a visit is disputed", "Une facture ou une visite est contestée"],
  danger: ["A danger was reported", "Un danger a été signalé"],
  off_topic: ["Not about Brévane's service", "Hors du service de Brévane"],
  commercial: ["A price, a discount or a contract", "Un prix, une remise ou un contrat"],
  unknown_caller: ["The caller could not be identified", "Le client n'a pas pu être identifié"],
  asked_for_a_person: ["The caller asked for a person", "Le client a demandé une personne"],
  not_understood: ["The assistant did not understand twice", "L'assistant n'a pas compris deux fois"],
};

function whereIs(part: PlacedPart, branch: "Paris" | "Lyon", t: T): string {
  const other = branch === "Paris" ? "Lyon" : "Paris";
  const places = [
    part.inVansOf.length === 1 && t(`in ${part.inVansOf[0]}'s van`, `dans le camion de ${part.inVansOf[0]}`),
    part.inVansOf.length > 1 && t(`in ${part.inVansOf.length} ${branch} vans`, `dans ${part.inVansOf.length} camions de ${branch}`),
    part.warehouse > 0 && t(`${part.warehouse} at the ${branch} warehouse`, `${part.warehouse} au dépôt de ${branch}`),
  ].filter(Boolean);
  if (places.length) return places.join(", ");
  return part.otherBranch > 0 ? t(`None in ${branch}: ${part.otherBranch} at the ${other} warehouse`, `Aucune à ${branch} : ${part.otherBranch} au dépôt de ${other}`) : t("Not in stock: to order", "Pas en stock : à commander");
}

function LoggedCard({ request, t, language }: { request: LoggedRequest; t: T; language: Language }) {
  const { machine, parts, branch, plannedVisit: visit } = request;
  return (
    <Card className="flex flex-col gap-4">
      <p className="text-muted">{t("Now on the office's screen", "Désormais sur l'écran du bureau")}</p>
      <div>
        <p className="text-xl font-medium tracking-tight">{machine ? `${t(machine.type, FRENCH_MACHINE[machine.type] ?? machine.type)}, ${machine.brand}` : t("Machine to confirm", "Appareil à confirmer")}</p>
        <p lang="fr" className="text-muted">« {request.frenchSymptom} »</p>
      </div>
      {visit ? (
        <p>
          {visit.confirmed ? t("Added to the visit already planned:", "Ajouté à la visite déjà prévue :") : t("Added to the visit waiting for its part:", "Ajouté à la visite en attente de sa pièce :")}{" "}
          {longDate(visit.date, language)}, {slotText(visit.slot, language)}
          {visit.technician ? `, ${visit.technician}` : ""}
        </p>
      ) : (
        <p>{t(...PRIORITY[request.priority])}</p>
      )}
      {parts.length > 0 && (
        <div>
          <p className="text-muted">{t("Parts to load, from past breakdowns like this one", "Pièces à charger, d'après les pannes semblables")}</p>
          <ul className="mt-1 divide-y divide-line border-t border-line">
            {parts.map((part) => (
              <li key={part.ref} className="flex flex-wrap items-baseline justify-between gap-x-4 py-2">
                <span className="font-medium">{t(part.name, part.frenchName)}</span>
                <span className="text-muted">{whereIs(part, branch, t)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

export function CallScreen({ callers, first }: { callers: Caller[]; first?: string }) {
  const { language, t } = useLanguage();
  const [callerKey, setCallerKey] = useState(first ?? callers[0]!.key);
  const caller = callers.find((c) => c.key === callerKey) ?? callers[0]!;

  const [inCall, setInCall] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [state, setState] = useState<CallState>(caller.state);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<"recording" | "waiting" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [spoken, setSpoken] = useState(true);
  const [voiceProblem, setVoiceProblem] = useState(false);

  const player = useRef<HTMLAudioElement | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const end = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [entries, busy]);

  async function say(text: string, to: Language) {
    if (!spoken || !player.current) return;
    try {
      const audio = await call("/api/assistant/speech", json({ text, language: to }), (r) => r.blob());
      player.current.src = URL.createObjectURL(audio);
      await player.current.play();
      setVoiceProblem(false);
    } catch {
      setVoiceProblem(true);
    }
  }

  function pickUp() {
    player.current = new Audio(SILENCE);
    void player.current.play().catch(() => null);
    setEntries([{ kind: "line", role: "assistant", text: GREETING[language] }]);
    setState(caller.state);
    setProblem(null);
    setInCall(true);
    void say(GREETING[language], language);
  }

  function hangUp() {
    player.current?.pause();
    recorder.current?.stream.getTracks().forEach((track) => track.stop());
    recorder.current = null;
    setBusy(null);
    setDraft("");
    setInCall(false);
  }

  async function send(text: string) {
    const words = text.trim();
    if (!words || busy === "waiting") return;
    const lines = [...entries.flatMap((e) => (e.kind === "line" ? [{ role: e.role, text: e.text }] : [])), { role: "caller" as const, text: words }];
    setEntries((now) => [...now, { kind: "line", role: "caller", text: words }]);
    setDraft("");
    setProblem(null);
    setBusy("waiting");
    try {
      const turn = await call("/api/assistant", json({ lines, state }), (r) => r.json() as Promise<{ reply: string; state: CallState; logged: LoggedRequest[]; handover: Handover | null }>);
      setState(turn.state);
      setEntries((now) => [
        ...now,
        { kind: "line", role: "assistant", text: turn.reply },
        ...turn.logged.map((request): Entry => ({ kind: "logged", request })),
        ...(turn.handover ? [{ kind: "handover", handover: turn.handover } as const] : []),
      ]);
      void say(turn.reply, language);
    } catch (error) {
      // The caller's words go back to the field, so that nothing has to be said twice.
      setEntries((now) => now.slice(0, -1));
      setDraft(words);
      setProblem((error instanceof Error && error.message) || t("The assistant did not answer. Try again.", "L'assistant n'a pas répondu. Réessayez."));
    } finally {
      setBusy(null);
    }
  }

  async function listen() {
    setProblem(null);
    player.current?.pause();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const recording = new MediaRecorder(stream);
      recording.ondataavailable = (event) => chunks.push(event.data);
      recording.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        if (recorder.current !== recording) return;
        recorder.current = null;
        setBusy("waiting");
        const form = new FormData();
        form.set("audio", new Blob(chunks, { type: recording.mimeType }));
        form.set("language", language);
        try {
          const { text } = await call("/api/transcribe", { method: "POST", body: form }, (r) => r.json() as Promise<{ text: string }>);
          setBusy(null);
          await send(text);
        } catch (error) {
          setBusy(null);
          setProblem((error instanceof Error && error.message) || t("Nothing was heard. Try again, or type.", "Rien n'a été entendu. Réessayez, ou écrivez."));
        }
      };
      recorder.current = recording;
      recording.start();
      setBusy("recording");
    } catch {
      setProblem(t("The microphone is not available. Type your message instead.", "Le micro n'est pas disponible. Écrivez votre message."));
    }
  }

  const who = caller.name ? `${caller.name}, ${caller.city}` : t("A number Brévane does not know", "Un numéro inconnu de Brévane");
  const started = entries.some((e) => e.kind === "line" && e.role === "caller");
  const examples = [t("When is your technician coming?", "Quand passe votre technicien ?"), ...(caller.makesIce ? [t("My machine makes water instead of ice", "Ma machine fait de l'eau au lieu de glaçons")] : [])];

  if (!inCall) {
    return (
      <div className="flex min-h-dvh flex-col">
        <PageHeader>
          <LanguageChoice />
        </PageHeader>
        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-10 px-5 pb-16 sm:px-8">
          <div className="flex flex-col gap-3">
            <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{t("Call Brévane", "Appeler Brévane")}</h1>
            <p className="text-xl text-muted">{t("The assistant picks up at once, day and night.", "L'assistant décroche tout de suite, jour et nuit.")}</p>
          </div>
          {caller.machine ? (
            <p className="text-lg">
              {t("About this machine:", "Au sujet de cet appareil :")} <span className="font-medium">{t(caller.machine.type, FRENCH_MACHINE[caller.machine.type] ?? caller.machine.type)}, {caller.machine.brand}</span>
              <span className="block text-muted">{who}</span>
            </p>
          ) : (
            <label className="flex flex-col gap-2 text-muted">
              {t("You are calling from", "Vous appelez depuis")}
              <select value={caller.key} onChange={(event) => setCallerKey(event.target.value)} className="min-h-14 rounded-card border border-muted bg-page px-4 text-lg text-ink">
                {callers.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.name ? `${c.name}, ${c.city}` : t("A number Brévane does not know", "Un numéro inconnu de Brévane")}
                  </option>
                ))}
              </select>
            </label>
          )}
          <Button onClick={pickUp}>{t("Call", "Appeler")}</Button>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-dvh flex-col">
      <PageHeader>
        <div className="flex items-center gap-2">
          <LanguageChoice />
          <Button look="quiet" onClick={hangUp}>
            {t("End the call", "Raccrocher")}
          </Button>
        </div>
      </PageHeader>

      <main className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col px-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-line pb-2 text-muted">
          <p>
            {t("On the line:", "En ligne :")} <span className="text-ink">{who}</span>
          </p>
          <Button look="quiet" aria-pressed={!spoken} onClick={() => { if (spoken) player.current?.pause(); setSpoken(!spoken); }}>
            {spoken ? t("Mute the voice", "Couper la voix") : t("Turn the voice on", "Remettre la voix")}
          </Button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto py-6" aria-live="polite">
          {entries.map((entry, i) =>
            entry.kind === "line" ? (
              <p key={i} className={entry.role === "caller" ? "max-w-[85%] self-end rounded-card bg-ink px-4 py-3 text-on-ink" : "max-w-[85%] self-start text-xl"}>
                {entry.text}
              </p>
            ) : entry.kind === "logged" ? (
              <LoggedCard key={i} request={entry.request} t={t} language={language} />
            ) : (
              <Card key={i} className="flex flex-col gap-2">
                <p className="text-muted">{t("Passed to a colleague, with this note", "Transmis à un collègue, avec cette note")}</p>
                <p className="text-xl font-medium tracking-tight">{t(...REASON[entry.handover.reason])}</p>
                <p>{t(entry.handover.summary.en, entry.handover.summary.fr)}</p>
              </Card>
            ),
          )}
          {busy === "waiting" && <p className="self-start text-muted">{t("One moment…", "Un instant…")}</p>}
          <div ref={end} />
        </div>

        <div className="flex flex-col gap-3 border-t border-line py-4">
          {problem && <Notice>{problem}</Notice>}
          {voiceProblem && spoken && <p className="text-muted">{t("The spoken answer is unavailable right now. The written one is above.", "La réponse parlée est indisponible. La réponse écrite est au-dessus.")}</p>}

          {state.handedOver ? (
            <Button onClick={hangUp}>{t("End the call", "Raccrocher")}</Button>
          ) : (
            <>
              {!started && busy === null && (
                <div className="flex flex-wrap gap-x-2">
                  {examples.map((example) => (
                    <Button key={example} look="quiet" onClick={() => send(example)}>
                      {example}
                    </Button>
                  ))}
                </div>
              )}
              <Button onClick={busy === "recording" ? () => recorder.current?.stop() : listen} disabled={busy === "waiting"} aria-pressed={busy === "recording"} className="aria-pressed:bg-accent aria-pressed:text-on-accent">
                <Icon path={busy === "recording" ? STOP : MICROPHONE} />
                {busy === "recording" ? t("Stop and send", "Arrêter et envoyer") : t("Speak", "Parler")}
              </Button>
              <form
                className="flex gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void send(draft);
                }}
              >
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  maxLength={1200}
                  aria-label={t("Your message", "Votre message")}
                  placeholder={t("Or type here", "Ou écrivez ici")}
                  className="min-h-14 min-w-0 flex-1 rounded-card border border-muted bg-page px-4 text-lg placeholder:text-muted"
                />
                <Button look="secondary" type="submit" disabled={!draft.trim() || busy !== null}>
                  {t("Send", "Envoyer")}
                </Button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
