"use client";

import dynamic from "next/dynamic";
import { useCallback, useState, type ReactNode } from "react";
import type { Version } from "@/lib/replay/timeline";
import { FlatMap } from "./FlatMap";
import type { ReplayMapProps } from "./map-props";

const LiveMap = dynamic(() => import("./LiveMap"), { ssr: false });

export const SIDES: Record<Version, string> = { happened: "Today", coldflow: "With coldflow.ai" };

/**
 * One side of the comparison: the same city, the same vans, the same clock.
 * The flat map is there from the first image, the live one takes over once it is drawn.
 */
export function MapPanel({ told, note, veiled = false, live, onFail, onReady, children, ...map }: ReplayMapProps & { told: boolean; note: string; /** The opening is written over the maps: on a narrow screen the labels step aside. */ veiled?: boolean; minute: number; live: boolean; onFail: () => void; onReady: () => void; children?: ReactNode }) {
  const [drawn, setDrawn] = useState(false);
  const ready = useCallback(() => {
    setDrawn(true);
    onReady();
  }, [onReady]);
  const showLive = live && drawn;
  return (
    <section aria-label={SIDES[map.version]} className="relative min-h-0 overflow-hidden rounded-card border-4 border-page bg-surface shadow-card">
      {!showLive && <div className="absolute inset-0 pt-12 pr-[34%] pb-8 pl-2 sm:pt-5 sm:pr-5 sm:pb-20 sm:pl-[38%]"><FlatMap {...map} /></div>}
      {live && <div className={`absolute inset-0 transition-opacity duration-500 ${drawn ? "opacity-100" : "opacity-0"}`}><LiveMap {...map} onReady={ready} onFail={onFail} /></div>}
      {/* The live map runs under the figure: a white veil keeps it readable. The flat map leaves that corner free. */}
      {showLive && <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b from-page/90 to-page/0 sm:h-52" />}
      <div className={`pointer-events-none absolute inset-x-3 top-3 flex items-start justify-between gap-3 transition-opacity duration-500 sm:inset-x-5 sm:top-5 sm:flex-col sm:justify-start sm:gap-4 ${veiled ? "max-md:opacity-0" : ""}`}>
        <h2 className={`flex min-h-10 items-baseline gap-2 rounded-full px-4 py-2 transition-colors duration-300 ${told ? "bg-ink text-on-ink shadow-float" : "glass-thin text-ink"}`}>
          <span className="text-base font-medium tracking-tight sm:text-lg">{SIDES[map.version]}</span>
          <span className={`text-sm max-sm:hidden ${told ? "text-on-ink/75" : "text-muted"}`}>{note}</span>
        </h2>
        {children}
      </div>
    </section>
  );
}
