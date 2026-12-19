"use client";

import { useEffect, useState } from "react";
import { Icon } from "./Icon";

/**
 * A floating nudge at the bottom of the screen while the section `target` is still below the fold.
 * It leaves for good once the section shows or the visitor has scrolled on their own.
 */
export function ScrollHint({ target, label }: { target: string; label: string }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const section = document.getElementById(target);
    if (!section) return;
    let gone = false;
    const leave = () => {
      gone = true;
      setShown(false);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (gone) return;
      if (entry?.isIntersecting) leave();
      else setShown(true);
    });
    const onScroll = () => {
      if (window.scrollY > 240) leave();
    };
    observer.observe(section);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, [target]);

  return (
    <button
      type="button"
      aria-hidden={!shown}
      tabIndex={shown ? 0 : -1}
      onClick={() =>
        document
          .getElementById(target)
          ?.scrollIntoView({ behavior: "smooth", block: "start" })
      }
      className={`press fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 w-max whitespace-nowrap rounded-full bg-ink py-2.5 pr-3 pl-5 font-medium text-page shadow-float transition-[opacity,translate] duration-500 ease-(--ease-out-soft) ${
        shown
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0"
      }`}
    >
      {label}
      <span className="grid size-7 place-items-center rounded-full bg-page/15 motion-safe:animate-nudge">
        <Icon name="down" size={18} className="stroke-2" />
      </span>
    </button>
  );
}
