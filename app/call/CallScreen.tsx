"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Light } from "@/components/ui/Light";
import { Notice } from "@/components/ui/Notice";
import { Snowflake } from "@/components/ui/Snowflake";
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

/** What the office receives the moment the assistant logs a breakdown. It arrives on the green side of the light: this one is kept. */
function SentToOffice({ logged, t, language }: { logged: CallView["logged"][number]; t: T; language: "en" | "fr" }) {
  return (
    <div className="relative isolate">
      <Light level={0.9} still className="-inset-x-4 -inset-y-5 -z-10 sm:-inset-x-8" />
      <Card data-sound-on-show="success" className="flex animate-pop flex-col gap-4">
        <p className="flex items-center gap-2 text-base text-muted">
          <span className="grid size-7 place-items-center rounded-full bg-ink text-on-ink">
            <Icon name="check" size={16} />
          </span>
          {t("Sent to the office", "Envoyé au bureau")}
        </p>
        <p className="text-2xl font-medium tracking-tight text-balance sm:text-3xl">{priorityText(logged.priority, t)}</p>
        {logged.parts.length > 0 && (
          <div className="rounded-block bg-surface px-5 py-4">
            <p className="text-base text-muted">{t("Likely parts, and where they are", "Pièces probables, et où elles sont")}</p>
            <ul className="mt-1">
              {logged.parts.map((part) => (
                <li key={part.name} className="flex items-start gap-3 border-b border-line py-3 last:border-b-0 last:pb-1">
                  <Icon name="box" size={22} className="mt-0.5 text-muted" />
                  <span className="flex flex-1 flex-wrap justify-between gap-x-4">
                    <span>{language === "fr" ? part.frenchName : part.name}</span>
                    <span className="text-muted">{stockText(part, t)}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Card>
    </div>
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
      <div className="stagger flex flex-col items-center gap-8 pt-2 pb-10 text-center sm:gap-10 sm:pt-8">
        <div className="relative grid size-44 place-items-center sm:size-56">
          <span aria-hidden className="dots absolute -inset-10" />
          <Snowflake size={104} lit gather turn={!!busy} />
        </div>

        <div className="flex flex-col gap-3">
          <h1 className="text-5xl font-medium tracking-tight sm:text-6xl">{t("Call Brévane", "Appeler Brévane")}</h1>
          <p className="mx-auto max-w-md text-xl text-balance text-muted">{t("Ask when your technician is coming, or report a breakdown.", "Demandez quand passe votre technicien, ou signalez une panne.")}</p>
        </div>

        {unknownLabel && <Notice>{t("This label is not linked to a machine. You can still call.", "Cette étiquette n'est liée à aucun appareil. Vous pouvez quand même appeler.")}</Notice>}

        {machine ? (
          <Card className="flex w-full max-w-md items-center gap-4 p-5 text-left">
            <span className="grid size-14 shrink-0 place-items-center rounded-block bg-surface text-ink">
              <Icon name="scan" size={26} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-base text-muted">{t("About this machine", "À propos de cet appareil")}</span>
              <span className="text-xl font-medium tracking-tight">{machine.type}</span>
              <span className="text-muted">
                {machine.customer} · {machine.location}
              </span>
            </span>
          </Card>
        ) : (
          <label className="flex w-full max-w-md flex-col gap-2 text-left">
            <span className="px-5 text-base text-muted">{t("Calling from", "Vous appelez depuis")}</span>
            <span className="glass-thin relative flex items-center rounded-full has-[select:focus-visible]:outline-3 has-[select:focus-visible]:outline-offset-2 has-[select:focus-visible]:outline-accent">
              <Icon name="pin" className="pointer-events-none absolute left-5 text-muted" />
              <select
                value={caller}
                onChange={(event) => setCaller(event.target.value)}
                style={{ outline: "none" }}
                className="min-h-16 w-full cursor-pointer appearance-none truncate rounded-full bg-transparent pr-12 pl-14 text-lg text-ink"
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
              <svg aria-hidden viewBox="0 0 24 24" className="pointer-events-none absolute right-5 size-5 fill-none stroke-current text-muted" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9.5l6 6 6-6" />
              </svg>
            </span>
            <span className="px-5 text-base text-pretty text-muted">
              {t(
                "On the phone, your number tells us who you are. These businesses expect a technician later today.",
                "Au téléphone, votre numéro suffit à vous reconnaître. Ces établissements attendent un technicien plus tard aujourd'hui.",
              )}
            </span>
          </label>
        )}

        {failure && <Notice>{failure.message}</Notice>}
        <Button onClick={start} disabled={!!busy} className="min-h-16 w-full max-w-md text-xl sm:w-auto sm:min-w-72">
          <Icon name="phone" />
          {busy ? t("Calling…", "Appel en cours…") : t("Call", "Appeler")}
        </Button>
      </div>
    );
  }

  const ended = !!call.ended;
  const recording = recorder.state === "recording";
  const firstAnswer = call.lines.findIndex((line) => line.who === "assistant");
  return (
    <div className="flex flex-1 flex-col gap-6">
      {/* The conversation slides under a strip that blurs it, so no line is ever half-read above the bar. */}
      <div className="sticky top-0 z-10 -mx-5 px-5 pt-3 pb-3 sm:-mx-8 sm:px-8">
        <span aria-hidden className="absolute inset-0 -z-10 backdrop-blur-md [mask-image:linear-gradient(#000_55%,transparent)]" />
        <div className="glass flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-card py-2 pr-2 pl-4">
          <p className="flex min-h-11 items-center gap-3 font-medium tracking-tight">
            <Snowflake size={26} turn={!!busy} className={ended || busy ? "" : "motion-safe:animate-breathe"} />
            {ended ? t("Call transferred", "Appel transféré") : t("On the line with Brévane's assistant", "En ligne avec l'assistant de Brévane")}
          </p>
          <div className="ml-auto flex items-center">
            <Button look="quiet" aria-pressed={sound} onClick={() => (sound ? (voice.stop(), setSound(false)) : setSound(true))}>
              <Icon name={sound ? "sound" : "mute"} size={20} />
              {sound ? t("Voice on", "Voix activée") : t("Voice off", "Voix coupée")}
            </Button>
            <Button look="quiet" onClick={hangUp} className="text-alert! hover:text-alert!">
              <Icon name="phone" size={20} className="rotate-[135deg]" />
              {t("Hang up", "Raccrocher")}
            </Button>
          </div>
        </div>
      </div>

      <ol className="flex flex-col gap-4" aria-live="polite">
        {call.lines.map((line, i) =>
          line.who === "caller" ? (
            <li key={i} className="glass-thin max-w-[85%] animate-rise self-end rounded-3xl rounded-br-lg px-5 py-3 text-lg">
              <span className="sr-only">{t("You: ", "Vous : ")}</span>
              {line.text}
            </li>
          ) : (
            <li key={i} className="flex max-w-[94%] animate-rise gap-3 text-lg sm:text-xl">
              <span className="w-6 shrink-0 pt-1">{i === firstAnswer && <Snowflake size={22} />}</span>
              <span className="text-pretty">
                <span className="sr-only">{t("Assistant: ", "Assistant : ")}</span>
                {line.text}
              </span>
            </li>
          ),
        )}
        {busy && (
          <li className="flex animate-fade items-center gap-3 text-muted">
            <Snowflake size={22} turn />
            {busy === "listening" ? t("Listening to your message…", "Écoute de votre message…") : t("The assistant is answering…", "L'assistant répond…")}
          </li>
        )}
      </ol>

      {call.logged.map((logged, i) => (
        <SentToOffice key={i} logged={logged} t={t} language={language} />
      ))}

      {voiceFailed && sound && <p className="text-base text-muted">{t("The spoken answer could not be played. It is written above.", "La réponse parlée n'a pas pu être lue. Elle est écrite ci-dessus.")}</p>}
      {failure && (
        <div className="flex flex-col items-start gap-3">
          <Notice>{failure.message}</Notice>
          <Button look="secondary" onClick={failure.retry} disabled={!!busy}>
            <Icon name="replay" size={20} />
            {t("Try again", "Réessayer")}
          </Button>
        </div>
      )}

      <div ref={end} className="scroll-mb-44" />

      {ended ? (
        <Card className="mb-8 flex animate-rise flex-col items-start gap-5">
          <p className="text-xl text-pretty">{t("A colleague from the after-sales team takes the call from here.", "Un collègue du service après-vente prend l'appel à partir d'ici.")}</p>
          <Button onClick={hangUp} className="w-full sm:w-auto">
            <Icon name="phone" />
            {t("Call again", "Rappeler")}
          </Button>
        </Card>
      ) : (
        <div className="sticky bottom-0 z-10 -mx-5 mt-auto flex flex-col gap-2 bg-linear-to-t from-page from-70% to-transparent px-5 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))] sm:-mx-8 sm:px-8">
          {recording && (
            <p role="status" className="animate-fade text-center text-base text-muted">
              {t("Listening. Press the square to send.", "J'écoute. Appuyez sur le carré pour envoyer.")}
            </p>
          )}
          {(recorder.state === "refused" || recorder.state === "unsupported") && (
            <p className="text-center text-base text-muted">{t("The microphone is not available. Type your message below.", "Le micro n'est pas disponible. Écrivez votre message ci-dessous.")}</p>
          )}
          <div className="flex items-center gap-3">
            <form onSubmit={submit} className="glass flex min-w-0 flex-1 items-center gap-2 rounded-full py-2 pr-2 pl-6 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-accent">
              <label className="sr-only" htmlFor="message">
                {t("Your message", "Votre message")}
              </label>
              <input
                id="message"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                maxLength={1000}
                autoComplete="off"
                enterKeyHint="send"
                placeholder={t("Or type here", "Ou écrivez ici")}
                style={{ outline: "none" }}
                className="min-h-12 min-w-0 flex-1 bg-transparent text-lg text-ink placeholder:text-muted"
              />
              <button
                type="submit"
                disabled={!draft.trim() || busy !== null}
                aria-label={t("Send", "Envoyer")}
                title={t("Send", "Envoyer")}
                className="press grid size-12 shrink-0 place-items-center rounded-full bg-surface text-ink hover:bg-line disabled:pointer-events-none disabled:opacity-40"
              >
                <Icon name="arrow" size={22} className="-rotate-90" />
              </button>
            </form>
            <span className="relative grid size-16 shrink-0 place-items-center">
              {recording && <span aria-hidden className="absolute inset-0 animate-ring rounded-full bg-ink/40" />}
              <button
                type="button"
                data-sound="none"
                onClick={() => void talk()}
                disabled={busy !== null}
                aria-pressed={recording}
                aria-label={recording ? t("Stop and send", "Arrêter et envoyer") : t("Speak", "Parler")}
                title={recording ? t("Stop and send", "Arrêter et envoyer") : t("Speak", "Parler")}
                className="press relative grid size-16 place-items-center rounded-full bg-ink text-on-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_14px_28px_-12px_rgb(11_20_24/0.6)] hover:bg-ink/88 disabled:pointer-events-none disabled:opacity-40"
              >
                {recording ? <span aria-hidden className="size-5 rounded-md bg-on-ink" /> : <Icon name="mic" size={28} />}
              </button>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
