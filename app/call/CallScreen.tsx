"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Notice } from "@/components/ui/Notice";
import type { Caller } from "@/lib/assistant/callers";
import type { Priority } from "@/lib/types";
import { useLanguage } from "@/lib/use-language";
import { useRecorder } from "./use-recorder";

interface PartView {
  name: string;
  frenchName: string;
  place: "van" | "warehouse" | "other_branch" | "to_order";
  vansWithIt: number;
  inWarehouse: number;
  inOtherBranch: number;
}

interface CallView {
  callId: string;
  lines: { who: "caller" | "assistant"; text: string }[];
  ended: string | null;
  logged: { priority: Priority; parts: PartView[] }[];
}

type T = (english: string, french: string) => string;

async function post<R>(url: string, body: unknown): Promise<R> {
  const response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const answer = await response.json().catch(() => ({ error: "The connection was lost." }));
  if (!response.ok) throw new Error(answer.error ?? "Something went wrong.");
  return answer as R;
}

const UNKNOWN = "unknown";

function priorityText(priority: Priority, t: T) {
  return {
    P1: t("Urgent: a visit today", "Urgent : passage aujourd'hui"),
    P2: t("Within 24 hours", "Sous 24 heures"),
    P3: t("Not urgent: a visit will be planned", "Pas urgent : une visite sera planifiée"),
  }[priority];
}

function stockText(part: PartView, t: T) {
  const pieces = [
    part.vansWithIt > 0 && t(`in ${part.vansWithIt} van${part.vansWithIt > 1 ? "s" : ""}`, `dans ${part.vansWithIt} camion${part.vansWithIt > 1 ? "s" : ""}`),
    part.inWarehouse > 0 && t(`${part.inWarehouse} at the warehouse`, `${part.inWarehouse} au magasin`),
    part.inOtherBranch > 0 && t(`${part.inOtherBranch} at the other branch`, `${part.inOtherBranch} à l'autre agence`),
  ].filter(Boolean);
  return pieces.length ? pieces.join(" · ") : t("to order", "à commander");
}

/** What the office receives the moment the assistant logs a breakdown. */
function SentToOffice({ logged, t, language }: { logged: CallView["logged"][number]; t: T; language: "en" | "fr" }) {
  return (
    <Card className="flex flex-col gap-3">
      <p className="text-base text-muted">{t("Sent to the office", "Envoyé au bureau")}</p>
      <p className="text-lg font-medium tracking-tight">{priorityText(logged.priority, t)}</p>
      {logged.parts.length > 0 && (
        <div>
          <p className="text-base text-muted">{t("Likely parts, and where they are", "Pièces probables, et où elles sont")}</p>
          <ul className="mt-1">
            {logged.parts.map((part) => (
              <li key={part.name} className="flex flex-wrap justify-between gap-x-4 border-b border-line py-2 last:border-b-0">
                <span>{language === "fr" ? part.frenchName : part.name}</span>
                <span className="text-muted">{stockText(part, t)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

/** Plays the spoken answers. Created on the tap that starts the call, so phones let it play afterwards. */
function useVoice() {
  const context = useRef<AudioContext | null>(null);
  const playing = useRef<AudioBufferSourceNode | null>(null);
  return {
    unlock() {
      context.current ??= new AudioContext();
      void context.current.resume();
    },
    async play(audio: ArrayBuffer) {
      const ctx = context.current;
      if (!ctx) return;
      const buffer = await ctx.decodeAudioData(audio);
      playing.current?.stop();
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start();
      playing.current = source;
    },
    stop() {
      playing.current?.stop();
      playing.current = null;
    },
  };
}

export function CallScreen({
  callers,
  machine,
  unknownLabel,
}: {
  callers: Caller[];
  machine: { token: string; type: string; location: string; customer: string } | null;
  unknownLabel: boolean;
}) {
  const { language, t } = useLanguage();
  const [caller, setCaller] = useState(callers[0]?.id ?? UNKNOWN);
  const [call, setCall] = useState<CallView | null>(null);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState<null | "listening" | "answering">(null);
  const [failure, setFailure] = useState<{ message: string; retry: () => void } | null>(null);
  const [voiceFailed, setVoiceFailed] = useState(false);
  const [sound, setSound] = useState(true);
  const recorder = useRecorder();
  const voice = useVoice();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [call?.lines.length, busy]);

  async function speakLast(callId: string) {
    if (!sound) return;
    try {
      const response = await fetch("/api/assistant/speech", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ callId }) });
      if (!response.ok) throw new Error();
      await voice.play(await response.arrayBuffer());
      setVoiceFailed(false);
    } catch {
      setVoiceFailed(true);
    }
  }

  async function start() {
    voice.unlock();
    setFailure(null);
    setBusy("answering");
    try {
      const opened = await post<CallView>("/api/assistant", {
        start: true,
        caller: machine || caller === UNKNOWN ? null : caller,
        machine: machine?.token ?? null,
        language,
      });
      setCall(opened);
      void speakLast(opened.callId);
    } catch (error) {
      setFailure({ message: (error as Error).message, retry: start });
    } finally {
      setBusy(null);
    }
  }

  async function send(text: string) {
    if (!call) return;
    setFailure(null);
    setBusy("answering");
    setCall({ ...call, lines: [...call.lines, { who: "caller", text }] });
    try {
      const next = await post<CallView>("/api/assistant", { callId: call.callId, text, language });
      setCall(next);
      setDraft("");
      void speakLast(next.callId);
    } catch (error) {
      setCall(call);
      setDraft(text);
      setFailure({ message: (error as Error).message, retry: () => void send(text) });
    } finally {
      setBusy(null);
    }
  }

  async function talk() {
    if (recorder.state !== "recording") {
      voice.stop();
      return recorder.start();
    }
    const audio = await recorder.stop();
    setFailure(null);
    setBusy("listening");
    const form = new FormData();
    form.append("audio", audio);
    form.append("language", language);
    try {
      const response = await fetch("/api/transcribe", { method: "POST", body: form });
      const answer = await response.json().catch(() => ({ error: "The connection was lost." }));
      if (!response.ok) throw new Error(answer.error);
      setBusy(null);
      await send(answer.text);
    } catch (error) {
      setBusy(null);
      setFailure({ message: `${(error as Error).message} ${t("You can also type.", "Vous pouvez aussi écrire.")}`, retry: () => void talk() });
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (text && !busy) void send(text);
  }

  function hangUp() {
    voice.stop();
    setCall(null);
    setFailure(null);
    setDraft("");
  }

  if (!call) {
    return (
      <div className="flex flex-col gap-8 pt-6 sm:pt-12">
        <div className="flex flex-col gap-3">
          <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">{t("Call Brévane", "Appeler Brévane")}</h1>
          <p className="text-xl text-muted">{t("Ask when your technician is coming, or report a breakdown.", "Demandez quand passe votre technicien, ou signalez une panne.")}</p>
        </div>

        {unknownLabel && <Notice>{t("This label is not linked to a machine. You can still call.", "Cette étiquette n'est liée à aucun appareil. Vous pouvez quand même appeler.")}</Notice>}

        {machine ? (
          <Card className="flex flex-col gap-1">
            <p className="text-base text-muted">{t("About this machine", "À propos de cet appareil")}</p>
            <p className="text-lg font-medium tracking-tight">{machine.type}</p>
            <p className="text-muted">
              {machine.customer} · {machine.location}
            </p>
          </Card>
        ) : (
          <label className="flex flex-col gap-2">
            <span className="text-base text-muted">{t("Calling from", "Vous appelez depuis")}</span>
            <select
              value={caller}
              onChange={(event) => setCaller(event.target.value)}
              className="min-h-14 rounded-card border border-muted bg-page px-4 text-lg text-ink"
            >
              {(["Paris", "Lyon"] as const).map((branch) => (
                <optgroup key={branch} label={branch}>
                  {callers
                    .filter((c) => c.branch === branch)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}, {c.city}
                      </option>
                    ))}
                </optgroup>
              ))}
              <option value={UNKNOWN}>{t("A number we don't know", "Un numéro inconnu")}</option>
            </select>
            <span className="text-base text-muted">
              {t(
                "On the phone, your number tells us who you are. These businesses expect a technician later today.",
                "Au téléphone, votre numéro suffit à vous reconnaître. Ces établissements attendent un technicien plus tard aujourd'hui.",
              )}
            </span>
          </label>
        )}

        {failure && <Notice>{failure.message}</Notice>}
        <Button onClick={start} disabled={!!busy} className="w-full sm:w-auto sm:self-start">
          {busy ? t("Calling…", "Appel en cours…") : t("Call", "Appeler")}
        </Button>
      </div>
    );
  }

  const ended = !!call.ended;
  return (
    <div className="flex flex-col gap-6 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-lg font-medium tracking-tight">{ended ? t("Call transferred", "Appel transféré") : t("On the line with Brévane's assistant", "En ligne avec l'assistant de Brévane")}</p>
        <div className="flex items-center gap-1">
          <Button look="quiet" aria-pressed={sound} onClick={() => (sound ? (voice.stop(), setSound(false)) : setSound(true))}>
            {sound ? t("Sound on", "Son activé") : t("Sound off", "Son coupé")}
          </Button>
          <Button look="quiet" onClick={hangUp}>
            {t("Hang up", "Raccrocher")}
          </Button>
        </div>
      </div>

      <ol className="flex flex-col gap-4" aria-live="polite">
        {call.lines.map((line, i) => (
          <li key={i} className={line.who === "caller" ? "max-w-[85%] self-end rounded-card bg-surface px-5 py-3 text-lg" : "max-w-[90%] text-lg"}>
            <span className="sr-only">{line.who === "caller" ? t("You: ", "Vous : ") : t("Assistant: ", "Assistant : ")}</span>
            {line.text}
          </li>
        ))}
        {busy && <li className="text-muted">{busy === "listening" ? t("Listening to your message…", "Écoute de votre message…") : t("The assistant is answering…", "L'assistant répond…")}</li>}
      </ol>

      {call.logged.map((logged, i) => (
        <SentToOffice key={i} logged={logged} t={t} language={language} />
      ))}

      {voiceFailed && sound && <p className="text-base text-muted">{t("The spoken answer could not be played. It is written above.", "La réponse parlée n'a pas pu être lue. Elle est écrite ci-dessus.")}</p>}
      {failure && (
        <div className="flex flex-col gap-2">
          <Notice>{failure.message}</Notice>
          <Button look="secondary" onClick={failure.retry} disabled={!!busy}>
            {t("Try again", "Réessayer")}
          </Button>
        </div>
      )}

      <div ref={end} className="scroll-mb-40" />

      {ended ? (
        <div className="flex flex-col gap-3">
          <p className="text-lg">{t("A colleague from the after-sales team takes the call from here.", "Un collègue du service après-vente prend l'appel à partir d'ici.")}</p>
          <Button onClick={hangUp} className="w-full sm:w-auto sm:self-start">
            {t("Call again", "Rappeler")}
          </Button>
        </div>
      ) : (
        <div className="sticky bottom-0 flex flex-col gap-3 bg-page pt-2 pb-4">
          <Button onClick={() => void talk()} disabled={busy !== null} aria-pressed={recorder.state === "recording"} className="w-full">
            {recorder.state === "recording" ? t("Stop and send", "Arrêter et envoyer") : t("Speak", "Parler")}
          </Button>
          {(recorder.state === "refused" || recorder.state === "unsupported") && (
            <p className="text-base text-muted">{t("The microphone is not available. Type your message below.", "Le micro n'est pas disponible. Écrivez votre message ci-dessous.")}</p>
          )}
          <form onSubmit={submit} className="flex gap-2">
            <label className="sr-only" htmlFor="message">
              {t("Your message", "Votre message")}
            </label>
            <input
              id="message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              maxLength={1000}
              autoComplete="off"
              placeholder={t("Or type here", "Ou écrivez ici")}
              className="min-h-14 min-w-0 flex-1 rounded-card border border-muted bg-page px-4 text-lg text-ink placeholder:text-muted"
            />
            <Button type="submit" look="secondary" disabled={!draft.trim() || busy !== null}>
              {t("Send", "Envoyer")}
            </Button>
          </form>
        </div>
      )}
    </div>
  );
}
