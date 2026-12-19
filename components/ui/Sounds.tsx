"use client";

import { useEffect, useSyncExternalStore } from "react";
import { buzz, play, prepareSound, setSound, soundIsOn, watchSound, type Sound } from "@/lib/sound";
import { Icon } from "./Icon";

const PRESSABLE = "button, a[href], summary, select, [role='button'], input[type='range'], input[type='checkbox'], label[for]";

/**
 * Gives every control of the app its click, in one place: no screen has to ask for it.
 * A control picks another sound with data-sound="press | toggle | success | open | none".
 * An element with data-sound-on-show plays its sound when it appears (an error, a result).
 */
export function Sounds() {
  useEffect(() => {
    const timer = setTimeout(() => {
      if ("requestIdleCallback" in window) requestIdleCallback(prepareSound, { timeout: 2000 });
      else prepareSound();
    }, 1200);
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const control = (event.target as Element | null)?.closest?.(PRESSABLE);
      if (!control || (control as HTMLButtonElement).disabled) return;
      const sound = (control.closest("[data-sound]") as HTMLElement | null)?.dataset.sound ?? "tap";
      if (sound === "none") return;
      play(sound as Sound);
      if (sound === "press") buzz();
    };
    const seen = new WeakSet<Element>();
    const announce = (node: Node) => {
      if (!(node instanceof HTMLElement)) return;
      const marked = node.matches("[data-sound-on-show]") ? [node] : [...node.querySelectorAll<HTMLElement>("[data-sound-on-show]")];
      for (const element of marked) {
        if (seen.has(element)) continue;
        seen.add(element);
        play(element.dataset.soundOnShow as Sound);
      }
    };
    const observer = new MutationObserver((changes) => changes.forEach((change) => change.addedNodes.forEach(announce)));
    document.addEventListener("click", onClick, true);
    observer.observe(document.body, { childList: true, subtree: true });
    return () => {
      document.removeEventListener("click", onClick, true);
      observer.disconnect();
    };
  }, []);
  return null;
}

/** Turns the app's clicks and chimes off and on. The choice is kept on the device. */
export function SoundToggle({ className = "" }: { className?: string }) {
  const on = useSyncExternalStore(watchSound, soundIsOn, () => true);
  return (
    <button
      type="button"
      data-sound="none"
      aria-pressed={on}
      aria-label={on ? "Turn the app's sounds off" : "Turn the app's sounds on"}
      title={on ? "Sounds on" : "Sounds off"}
      onClick={() => setSound(!on)}
      className={`press glass-thin grid size-11 place-items-center rounded-full text-muted hover:text-ink ${className}`}
    >
      <Icon name={on ? "sound" : "mute"} size={20} />
    </button>
  );
}
