"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";

const VIDEO = "https://www.youtube.com/embed/-zNmykoySJk?autoplay=1&rel=0";

/** The demo video in a popup: closes with Escape, the cross or a click outside. */
export function VideoButton() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="press inline-flex min-h-11 items-center gap-2 rounded-full px-4 hover:bg-page">
        <Icon name="play" size={18} />
        <span>Video</span>
      </button>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Demo video" className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={() => setOpen(false)}>
          <div className="relative aspect-video w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            <button type="button" aria-label="Close" autoFocus onClick={() => setOpen(false)} className="absolute -top-12 right-0 grid size-11 place-items-center rounded-full bg-surface text-2xl leading-none">
              ×
            </button>
            <iframe src={VIDEO} title="Demo video" className="size-full rounded-2xl" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
          </div>
        </div>
      )}
    </>
  );
}
