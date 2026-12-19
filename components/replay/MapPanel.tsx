"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import type { Branch } from "@/lib/types";
import { FlatMap } from "./FlatMap";
import type { ReplayMapProps } from "./map-props";

const LiveMap = dynamic(() => import("./LiveMap"), { ssr: false });

/** How each branch reports its visits: the difference that explains the day. */
const REPORTS: Record<Branch, string> = { Paris: "Reports on a phone", Lyon: "Reports on paper" };

/** One branch. The flat map is there from the first image, the live one takes over once it is drawn. */
export function MapPanel({ branch, live, onFail, onReady, ...map }: ReplayMapProps & { branch: Branch; minute: number; live: boolean; onFail: () => void; onReady: () => void }) {
  const [drawn, setDrawn] = useState(false);
  const ready = useCallback(() => {
    setDrawn(true);
    onReady();
  }, [onReady]);
  const showLive = live && drawn;
  return (
    <section aria-label={branch} className="relative min-h-0 overflow-hidden rounded-card bg-surface">
      {!showLive && <div className="absolute inset-0 px-4 pt-14 pb-4"><FlatMap {...map} /></div>}
      {live && <div className={`absolute inset-0 transition-opacity duration-300 ${drawn ? "opacity-100" : "opacity-0"}`}><LiveMap {...map} onReady={ready} onFail={onFail} /></div>}
      <h2 className="pointer-events-none absolute top-2 left-2 flex items-baseline gap-2 rounded-lg bg-page px-3 py-1.5 sm:top-3 sm:left-3 sm:px-4 sm:py-2">
        <span className="text-lg font-medium tracking-tight sm:text-xl">{branch}</span>
        <span className="text-sm text-muted sm:text-base">{REPORTS[branch]}</span>
      </h2>
    </section>
  );
}
