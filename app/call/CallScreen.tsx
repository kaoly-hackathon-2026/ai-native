"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { IconBadge } from "@/components/ui/Tag";
import type { Caller } from "@/lib/assistant/callers";
import { bringIntoView } from "@/lib/scroll";
import { useLanguage } from "@/lib/use-language";
import { useRecorder } from "@/lib/use-recorder";
import { AssistantHead, type AssistantState } from "./AssistantHead";
import { BeforeCall, UNKNOWN } from "./BeforeCall";
import { Breakdown } from "./Breakdown";
import { post, ticketsByLine, type CallView, type MachineView, type Visit } from "./call";
import { Conversation } from "./Conversation";
import { TalkBar } from "./TalkBar";
import { useVoice } from "./use-voice";

const NO_VISITS: Visit[] = [];

/** The machine types of the data, in French for the French screen. */
const FRENCH_TYPE: Record<string, string> = {
  "Cold room": "Chambre froide", "Freezer room": "Chambre froide négative", "Blast chiller": "Cellule de refroidissement",
  "Refrigerated display": "Vitrine réfrigérée", "Ice machine": "Machine à glaçons", "Refrigerated cabinet": "Armoire réfrigérée",
  "Hood dishwasher": "Lave-vaisselle à capot", "Refrigerated prep table": "Saladette", "Condensing unit": "Groupe de condensation",
  "Combi oven": "Four mixte", "Extraction hood": "Hotte d'extraction", "Range cooker": "Fourneau",
};

/** A customer's call to Brévane's assistant, by voice or by text: before the call, then the conversation and what it produced. */
export function CallScreen({ callers, visits, machine, unknownLabel }: { callers: Caller[]; visits: Record<string, Visit[]>; machine: MachineView | null; unknownLabel: boolean }) {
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
  /** The call on the line. An answer that comes back after hanging up is dropped. */
  const line = useRef<string | null>(null);

  const machineName = (type: string) => (language === "fr" ? (FRENCH_TYPE[type] ?? type) : type);
  const expected = visits[machine ? machine.customerId : caller] ?? NO_VISITS;
  const tickets = useMemo(() => ticketsByLine(call?.lines ?? [], expected), [call?.lines, expected]);

  useEffect(() => {
    bringIntoView(end.current, "end");
  }, [call?.lines.length, call?.logged.length, busy]);

  async function speakLast(callId: string) {
    if (!sound) return;
    try {
      const response = await fetch("/api/assistant/speech", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ callId }) });
      if (!response.ok) throw new Error();
      const audio = await response.arrayBuffer();
      if (line.current !== callId) return;
      await voice.play(audio);
      setVoiceFailed(false);
    } catch {
      if (line.current === callId) setVoiceFailed(true);
    }
  }

  async function start() {
    voice.unlock();
    setFailure(null);
    setBusy("answering");
    try {
      const opened = await post<CallView>("/api/assistant", { start: true, caller: machine || caller === UNKNOWN ? null : caller, machine: machine?.token ?? null, language });
      line.current = opened.callId;
      setCall(opened);
      void speakLast(opened.callId);
    } catch (error) {
      setFailure({ message: (error as Error).message, retry: start });
    } finally {
      setBusy(null);
    }
  }

  async function send(text: string) {
    if (!call || line.current !== call.callId) return;
    voice.stop();
    setFailure(null);
    setBusy("answering");
    setCall({ ...call, lines: [...call.lines, { who: "caller", text }] });
    try {
      const next = await post<CallView>("/api/assistant", { callId: call.callId, text, language });
      if (line.current !== call.callId) return;
      setCall(next);
      setDraft("");
      void speakLast(next.callId);
    } catch (error) {
      if (line.current !== call.callId) return;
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
      const response = await fetch("/api/transcribe", { method: "POST", body: form }).catch(() => {
        throw new Error("The connection was lost.");
      });
      const answer = await response.json().catch(() => ({ error: "The connection was lost." }));
      if (!response.ok) throw new Error(answer.error);
      setBusy(null);
      await send(answer.text);
    } catch (error) {
      setBusy(null);
      if (line.current === null) return;
      setFailure({ message: `${(error as Error).message} ${t("You can also type.", "Vous pouvez aussi écrire.")}`, retry: () => void talk() });
    }
  }

  function hangUp() {
    line.current = null;
    voice.stop();
    if (recorder.state === "recording") void recorder.stop();
    setVoiceFailed(false);
    setCall(null);
    setFailure(null);
    setDraft("");
  }

  if (!call) {
    return (
      <BeforeCall t={t} callers={callers} caller={caller} onCaller={setCaller} machine={machine} unknownLabel={unknownLabel} calling={!!busy}>
        {failure && <Notice>{failure.message}</Notice>}
        <div className="sticky bottom-0 z-10 -mx-5 mt-auto flex w-[calc(100%+2.5rem)] justify-center bg-linear-to-t from-surface from-70% to-transparent px-5 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button onClick={start} disabled={!!busy} className="min-h-16 w-full">
            <Icon name="phone" />
            {busy ? t("Calling…", "Appel en cours…") : t("Call", "Appeler")}
          </Button>
        </div>
      </BeforeCall>
    );
  }

  const ended = !!call.ended;
  const state: AssistantState = ended ? "ended" : recorder.state === "recording" ? "listening" : busy ? "thinking" : voice.speaking ? "speaking" : "idle";
  return (
    <div data-sound="none" className="flex flex-1 flex-col gap-5">
      <h1 className="sr-only">{t("On the line with Brévane's assistant", "En ligne avec l'assistant de Brévane")}</h1>

      {/* The conversation slides under a strip that blurs it, so no line is ever half-read behind the assistant. */}
      <div className="sticky top-0 z-10 -mx-5 grid grid-cols-[1fr_auto_1fr] items-start gap-1 px-3 pt-3 pb-6">
        <span aria-hidden className="absolute inset-0 -z-10 bg-surface/95 backdrop-blur-md [mask-image:linear-gradient(#000_82%,transparent)]" />
        <Button look="quiet" aria-pressed={sound} onClick={() => (sound ? (voice.stop(), setSound(false)) : setSound(true))} className="justify-self-start px-2! text-sm whitespace-nowrap">
          <Icon name={sound ? "sound" : "mute"} size={20} />
          {sound ? t("Voice on", "Voix activée") : t("Voice off", "Voix coupée")}
        </Button>
        <AssistantHead state={state} microphone={recorder.stream} t={t} />
        <Button look="quiet" onClick={hangUp} className="justify-self-end px-2! text-sm font-medium whitespace-nowrap text-lost! hover:bg-lost-soft!">
          <Icon name="phone" size={20} className="rotate-[135deg]" />
          {t("Hang up", "Raccrocher")}
        </Button>
      </div>

      <Conversation lines={call.lines} tickets={tickets} language={language} t={t} />

      {call.logged.map((logged, i) => (
        <Breakdown key={i} logged={logged} language={language} t={t} quiet={sound} machineName={machineName} />
      ))}

      {voiceFailed && sound && <p className="text-sm text-muted">{t("The spoken answer could not be played. It is written above.", "La réponse parlée n'a pas pu être lue. Elle est écrite ci-dessus.")}</p>}
      {failure && (
        <div className="flex flex-col items-start gap-3">
          <Notice>{failure.message}</Notice>
          <Button look="secondary" onClick={failure.retry} disabled={!!busy}>
            <Icon name="replay" size={20} />
            {t("Try again", "Réessayer")}
          </Button>
        </div>
      )}

      {ended && (
        <section className="flex animate-rise items-center gap-4 rounded-card bg-wait-soft p-5">
          <IconBadge name="user" tone="wait" size="lg" className="bg-page!" />
          <p className="text-lg text-pretty">{t("A colleague from the after-sales team takes the call from here.", "Un collègue du service après-vente prend l'appel à partir d'ici.")}</p>
        </section>
      )}

      <div ref={end} className="scroll-mb-60" />

      {ended ? (
        <div className="sticky bottom-0 z-10 -mx-5 mt-auto bg-linear-to-t from-surface from-70% to-transparent px-5 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <Button onClick={hangUp} className="min-h-16 w-full">
            <Icon name="phone" />
            {t("Call again", "Rappeler")}
          </Button>
        </div>
      ) : (
        <TalkBar t={t} recorder={recorder.state} busy={busy !== null} draft={draft} onDraft={setDraft} onTalk={() => void talk()} onSend={(text) => void send(text)} />
      )}
    </div>
  );
}
