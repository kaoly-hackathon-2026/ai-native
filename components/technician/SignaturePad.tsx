"use client";

import { useRef, useState, type PointerEvent } from "react";
import { Button } from "@/components/ui/Button";
import { SIGNATURE_BOX } from "@/components/ui/SignatureImage";
import { useLanguage } from "@/lib/use-language";

/** The customer signs with a finger. Gives SVG path data, or null while nothing is drawn. Replaces the signed paper slip. */
export function SignaturePad({ onChange }: { onChange: (path: string | null) => void }) {
  const { t } = useLanguage();
  const [path, setPath] = useState("");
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
      <div className="flex items-baseline justify-between">
        <h3 className="text-base text-muted">{t("Customer's signature", "Signature du client")}</h3>
        {path && (
          <Button look="quiet" onClick={() => update("")} className="-mr-3">
            {t("Clear", "Effacer")}
          </Button>
        )}
      </div>
      <div className="relative rounded-card border border-line bg-page">
        <svg
          viewBox={`0 0 ${SIGNATURE_BOX.width} ${SIGNATURE_BOX.height}`}
          className="block h-auto w-full touch-none select-none"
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
          <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-muted">{t("Sign here with a finger", "Signez ici avec le doigt")}</p>
        )}
      </div>
    </section>
  );
}

