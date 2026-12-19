import type { FormEvent } from "react";
import { Icon } from "@/components/ui/Icon";
import type { T } from "./call";
import type { RecorderState } from "@/lib/use-recorder";

/** The customer's turn: one large microphone, and a field to type instead. Fixed at the bottom of the call. */
export function TalkBar({
  t,
  recorder,
  busy,
  draft,
  onDraft,
  onTalk,
  onSend,
}: {
  t: T;
  recorder: RecorderState;
  busy: boolean;
  draft: string;
  onDraft: (text: string) => void;
  onTalk: () => void;
  onSend: (text: string) => void;
}) {
  const recording = recorder === "recording";
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (text && !busy) onSend(text);
  };
  return (
    <div data-tour="call-talk" className="sticky bottom-0 z-10 -mx-5 mt-auto flex flex-col items-center gap-3 bg-linear-to-t from-surface from-80% to-transparent px-5 pt-10 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {recording && (
        <p role="status" className="animate-fade text-center text-sm text-muted">
          {t("Listening. Press the square to send.", "J'écoute. Appuyez sur le carré pour envoyer.")}
        </p>
      )}
      {(recorder === "refused" || recorder === "unsupported") && (
        <p className="text-center text-sm text-muted">{t("The microphone is not available. Type your message below.", "Le micro n'est pas disponible. Écrivez votre message ci-dessous.")}</p>
      )}
      <button
        type="button"
        onClick={onTalk}
        disabled={busy}
        aria-pressed={recording}
        aria-label={recording ? undefined : t("Speak", "Parler")}
        title={recording ? undefined : t("Speak", "Parler")}
        className={`press flex h-20 items-center justify-center gap-3 bg-ink text-lg font-medium text-on-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_14px_28px_-12px_rgb(11_20_24/0.6)] hover:bg-ink/88 disabled:pointer-events-none disabled:opacity-40 ${recording ? "rounded-3xl px-7" : "w-20 rounded-full"}`}
      >
        {recording ? (
          <>
            <span aria-hidden className="size-5 rounded-md bg-on-ink" />
            {t("Stop and send", "Arrêter et envoyer")}
          </>
        ) : (
          <Icon name="mic" size={32} />
        )}
      </button>
      <form onSubmit={submit} className="flex w-full items-center gap-2 rounded-full bg-page py-1.5 pr-1.5 pl-5 shadow-card has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-accent">
        <Icon name="keyboard" size={22} className="text-muted" />
        <label className="sr-only" htmlFor="message">
          {t("Your message", "Votre message")}
        </label>
        <input
          id="message"
          value={draft}
          onChange={(event) => onDraft(event.target.value)}
          maxLength={1000}
          autoComplete="off"
          enterKeyHint="send"
          placeholder={t("Or type here", "Ou écrivez ici")}
          style={{ outline: "none" }}
          className="min-h-12 min-w-0 flex-1 bg-transparent text-lg text-ink placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={!draft.trim() || busy}
          aria-label={t("Send", "Envoyer")}
          title={t("Send", "Envoyer")}
          className="press grid size-12 shrink-0 place-items-center rounded-full bg-surface text-ink hover:bg-line disabled:pointer-events-none disabled:opacity-40"
        >
          <Icon name="send" size={22} />
        </button>
      </form>
    </div>
  );
}
