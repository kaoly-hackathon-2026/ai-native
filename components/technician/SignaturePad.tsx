"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SIGNATURE_BOX } from "@/components/ui/SignatureImage";
import { useLanguage } from "@/lib/use-language";

/** The customer signs with a finger on a white sheet. Gives SVG path data, or null while nothing is drawn. Replaces the signed paper slip. */
export function SignaturePad({ initial = null, onChange }: { initial?: string | null; onChange: (path: string | null) => void }) {
  const { t } = useLanguage();
  // A signature already drawn comes back, say after a failed send: nothing is ever lost.
  const [path, setPath] = useState(initial ?? "");
  const drawing = useRef(false);

  const point = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = Math.round(((event.clientX - box.left) / box.width) * SIGNATURE_BOX.width);
    const y = Math.round(((event.clientY - box.top) / box.height) * SIGNATURE_BOX.height);
    return `${Math.max(0, Math.min(SIGNATURE_BOX.width, x))} ${Math.max(0, Math.min(SIGNATURE_BOX.height, y))}`;
  };
  const update = (next: string) => {
    setPath(next);
    onChange(next.includes("L") ? next : null);
  };

  return (
    <section className="flex flex-col gap-2">
      <div className="relative mx-1.5 rounded-block bg-page shadow-float">
        <p className="flex items-center gap-2 px-4 pt-4 text-sm font-medium text-muted">
          <Icon name="pen" size={20} className="text-ink" />
          {t("The customer signs here", "Le client signe ici")}
        </p>
        <div className="relative">
          {/* The dotted line a signature rests on. */}
          <span aria-hidden className="pointer-events-none absolute inset-x-5 bottom-[28%] border-b-2 border-dotted border-muted/50" />
          <svg
            viewBox={`0 0 ${SIGNATURE_BOX.width} ${SIGNATURE_BOX.height}`}
            className="relative block h-auto w-full touch-none select-none"
            aria-label={t("Sign here with a finger", "Signez ici avec le doigt")}
            role="img"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId);
              drawing.current = true;
              update(`${path}${path ? " " : ""}M${point(event)}`);
            }}
            onPointerMove={(event) => {
              if (drawing.current && path.length < 18_000) update(`${path} L${point(event)}`);
            }}
            onPointerUp={() => (drawing.current = false)}
            onPointerCancel={() => (drawing.current = false)}
          >
            <path d={path} fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          {!path && (
            <p aria-hidden className="pointer-events-none absolute inset-x-0 top-[38%] text-center text-lg text-muted">
              {t("Sign here with a finger", "Signez ici avec le doigt")}
            </p>
          )}
        </div>
      </div>
      <Button look="quiet" onClick={() => update("")} disabled={!path} className="min-h-14 self-end text-lg">
        <Icon name="close" size={20} />
        {t("Clear", "Effacer")}
      </Button>
    </section>
  );
}
