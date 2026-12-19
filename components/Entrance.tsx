"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Snowflake } from "@/components/ui/Snowflake";

const APP = "/app";
/** The arrows gather, the light passes, the app opens. Never longer: the page is already loaded. */
const LASTS = 1000;

/**
 * The way from the demo into the app: the six arrows slide into the snowflake while the light
 * passes from coral to green behind it. Plays once; if the page is slow, the snowflake keeps turning until it is there.
 */
export function OpenTheApp({ className = "", children = "Open the app" }: { className?: string; children?: ReactNode }) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const [slow, setSlow] = useState(false);
  const going = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    router.prefetch(APP);
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, [router]);

  const go = () => {
    if (going.current) return;
    going.current = true;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setLeaving(true);
    timers.current.push(
      setTimeout(() => router.push(APP), calm ? 180 : LASTS),
      setTimeout(() => setSlow(true), LASTS + 300),
    );
  };

  return (
    <>
      <Button onClick={go} aria-disabled={leaving} data-sound="whoosh" className={className}>
        {children}
        <Icon name="arrow" />
      </Button>
      {leaving &&
        createPortal(
          <div role="status" className="fixed inset-0 z-[100] grid animate-fade place-items-center overflow-hidden bg-page">
            <style>{"@keyframes entrance-pass{to{transform:translateX(-66.66%)}}"}</style>
            <div aria-hidden className="absolute size-[min(36rem,130vw)] overflow-hidden rounded-full [mask-image:radial-gradient(closest-side,#000_20%,transparent_100%)]">
              <div className="h-full w-[300%] animate-[entrance-pass_1s_ease-in-out_both] bg-linear-to-r from-glow-low via-glow-mid to-glow-high" />
            </div>
            <Snowflake size={128} gather turn={slow} className="relative" />
            <span className="sr-only">Opening the app</span>
          </div>,
          document.body,
        )}
    </>
  );
}

/** The app's title takes the focus on arrival, so a keyboard or a screen reader starts in the right place. */
export function ArrivalTitle({ className = "", children }: { className?: string; children: ReactNode }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus({ preventScroll: true }), []);
  return (
    <h1 ref={title} tabIndex={-1} style={{ outline: "none" }} className={className}>
      {children}
    </h1>
  );
}
