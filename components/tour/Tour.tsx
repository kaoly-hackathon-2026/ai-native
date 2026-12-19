"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useLanguage } from "@/lib/use-language";
import { readStep, saveStep, STEPS } from "./steps";

interface Box {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** Air around the lit thing, and between it and the caption. */
const PAD = 8;
const GAP = 16;
const EDGE = 12;
/** A screen that does not carry its mark yet gets this long, then the tour speaks without lighting anything. */
const WAIT = 1500;

const sameBox = (a: Box | null, b: Box | null) => a === b || (a !== null && b !== null && a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height);

/** True when the page answers: a screen that is not online yet is skipped, never shown as an error. */
async function exists(route: string) {
  try {
    return (await fetch(route, { method: "HEAD" })).status !== 404;
  } catch {
    return true;
  }
}

/**
 * The guided tour. The page is dimmed, one thing is lit and stays usable, one line says what it is.
 * Mounted once for every page; draws nothing until `?tour=1` starts it or a running tour is found in the browser.
 */
export function Tour() {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useLanguage();
  const [step, setStep] = useState<number | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const [waited, setWaited] = useState(false);
  const [view, setView] = useState<[number, number]>([0, 0]);
  const [cardHeight, setCardHeight] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);

  // Start again with ?tour=1, or carry on where the browser remembers.
  useEffect(() => {
    const url = new URL(window.location.href);
    let now = readStep();
    if (url.searchParams.get("tour") === "1") {
      now = Math.max(STEPS.findIndex((s) => s.route === pathname), 0);
      saveStep(now);
      url.searchParams.delete("tour");
      window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
    }
    // Only known in the browser, so decided after the first image.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStep(now);
    // Off the tour's page nothing is followed: measured here, so the waiting card stays clear of the title.
    setView([window.innerWidth, window.innerHeight]);
  }, [pathname]);

  const current = step === null ? null : STEPS[step]!;
  const here = current !== null && current.route === pathname;

  // Find the lit thing, bring it into view, then follow it as the page scrolls or changes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBox(null);
    setWaited(false);
    if (!current || !here) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let shown: Element | null = null;
    const late = setTimeout(() => setWaited(true), WAIT);
    const follow = () => {
      // The talk bar only appears once the call has started: until then, the button that starts it.
      const target = document.querySelector(`[data-tour="${current.anchor}"]`) ?? (current.fallback ? document.querySelector(current.fallback) : null);
      if (target && target !== shown) {
        shown = target;
        target.scrollIntoView({ block: "center", inline: "nearest", behavior: calm ? "auto" : "smooth" });
      }
      if (!target) shown = null;
      const rect = target?.getBoundingClientRect();
      const found = rect && rect.width > 0 && rect.height > 0 ? { top: Math.round(rect.top), left: Math.round(rect.left), width: Math.round(rect.width), height: Math.round(rect.height) } : null;
      setBox((before) => (sameBox(before, found) ? before : found));
      setView((before) => (before[0] === window.innerWidth && before[1] === window.innerHeight ? before : [window.innerWidth, window.innerHeight]));
      frame = requestAnimationFrame(follow);
    };
    frame = requestAnimationFrame(follow);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(late);
    };
  }, [current, here]);

  useLayoutEffect(() => {
    if (card.current) setCardHeight(card.current.offsetHeight);
  }, [step, box, view, here]);

  // The keyboard starts on "Next".
  useEffect(() => {
    if (step !== null) next.current?.focus({ preventScroll: true });
  }, [step, here]);

  const stop = useCallback(() => {
    saveStep(null);
    setStep(null);
  }, []);

  const goTo = useCallback(async (wanted: number, direction: 1 | -1) => {
    let target = wanted;
    // Skip the stops of a page that is not online.
    while (target >= 0 && target < STEPS.length && STEPS[target]!.route !== pathname && !(await exists(STEPS[target]!.route))) {
      const missing = STEPS[target]!.route;
      while (target >= 0 && target < STEPS.length && STEPS[target]!.route === missing) target += direction;
    }
    if (target < 0) return;
    if (target >= STEPS.length) return stop();
    saveStep(target);
    setStep(target);
    if (STEPS[target]!.route !== pathname) router.push(STEPS[target]!.route);
  }, [pathname, router, stop]);

  const last = step === STEPS.length - 1;
  const forward = useCallback(() => {
    if (step === null) return;
    if (!here) return router.push(STEPS[step]!.route);
    void goTo(step + 1, 1);
  }, [step, here, goTo, router]);
  const back = useCallback(() => {
    if (step !== null && step > 0) void goTo(step - 1, -1);
  }, [step, goTo]);

  // Escape leaves; the arrows walk. Never while someone types in the page.
  const keys = useRef({ forward, back, stop, here });
  useEffect(() => {
    keys.current = { forward, back, stop, here };
  });
  useEffect(() => {
    if (step === null) return;
    const press = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.key === "Escape") return keys.current.stop();
      if (!keys.current.here || target?.closest("input, textarea, select, [contenteditable]")) return;
      if (event.key === "ArrowRight") keys.current.forward();
      else if (event.key === "ArrowLeft") keys.current.back();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [step]);

  if (step === null || !current) return null;

  // ---------- Where things go ----------
  const [width, height] = view;
  const lit = here && box ? { top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 } : null;
  const narrow = width < 640;
  const cardWidth = Math.min(384, width - EDGE * 2);
  // Nothing lit: out of the way of the page's main action, which sits at the bottom centre, or at the bottom of a phone.
  let place: CSSProperties = narrow ? { left: EDGE, top: EDGE } : { left: Math.max(width - cardWidth - EDGE * 2, EDGE), bottom: EDGE * 2 };
  if (lit && cardHeight > 0) {
    const below = height - (lit.top + lit.height);
    const centred = Math.min(Math.max(lit.left + lit.width / 2 - cardWidth / 2, EDGE), Math.max(width - cardWidth - EDGE, EDGE));
    if (narrow) place = lit.top + lit.height / 2 > height / 2 ? { left: EDGE, top: EDGE } : { left: EDGE, bottom: EDGE };
    else if (below >= cardHeight + GAP + EDGE) place = { left: centred, top: lit.top + lit.height + GAP };
    else if (lit.top >= cardHeight + GAP + EDGE) place = { left: centred, top: lit.top - GAP - cardHeight };
    else if (width - (lit.left + lit.width) >= cardWidth + GAP + EDGE) place = { left: lit.left + lit.width + GAP, top: Math.min(Math.max(lit.top, EDGE), height - cardHeight - EDGE) };
    else if (lit.left >= cardWidth + GAP + EDGE) place = { left: lit.left - GAP - cardWidth, top: Math.min(Math.max(lit.top, EDGE), height - cardHeight - EDGE) };
    else place = lit.top + lit.height / 2 > height / 2 ? { left: centred, top: EDGE } : { left: centred, bottom: EDGE };
  }

  const line = !here ? t("The tour is waiting for you.", "La visite vous attend.") : t(current.en, current.fr);
  const action = !here ? t("Back to the tour", "Reprendre la visite") : last ? t("Walk freely", "Explorer librement") : t("Next", "Suivant");
  const shade = "pointer-events-auto fixed bg-transparent";

  return (
    <div className="pointer-events-none fixed inset-0 z-[90]" data-tour-layer>
      {lit ? (
        <>
          {/* The dim is one shadow around the lit thing; four unseen panels keep clicks off the rest. The hole itself is the real page. */}
          <div aria-hidden className="fixed rounded-[1.25rem] shadow-[0_0_0_200vmax_rgb(11_20_24/0.6)] ring-2 ring-page motion-safe:transition-[top,left,width,height] motion-safe:duration-300" style={lit} />
          <div aria-hidden className={shade} style={{ top: 0, left: 0, right: 0, height: Math.max(lit.top, 0) }} />
          <div aria-hidden className={shade} style={{ top: lit.top + lit.height, left: 0, right: 0, bottom: 0 }} />
          <div aria-hidden className={shade} style={{ top: lit.top, left: 0, width: Math.max(lit.left, 0), height: lit.height }} />
          <div aria-hidden className={shade} style={{ top: lit.top, left: lit.left + lit.width, right: 0, height: lit.height }} />
        </>
      ) : (
        here && waited && <div aria-hidden className="fixed inset-0 bg-ink/15 motion-safe:animate-fade" />
      )}

      <div
        ref={card}
        role="dialog"
        aria-label={t("Guided tour", "Visite guidée")}
        className={`pointer-events-auto fixed flex flex-col gap-4 rounded-card bg-page p-5 shadow-float motion-safe:transition-[top,left,bottom] motion-safe:duration-300 ${here && !lit && !waited ? "opacity-0" : "motion-safe:animate-pop"}`}
        style={{ width: cardWidth || undefined, ...place }}
        key={here ? step : "away"}
      >
        {/* The tour's own route: one dot per stop. */}
        <div className="flex items-center gap-3">
          <ol aria-hidden className="relative flex flex-1 items-center justify-between before:absolute before:inset-x-1 before:top-1/2 before:h-1.5 before:-translate-y-1/2 before:rounded-full before:bg-live-soft">
            {STEPS.map((s, i) => (
              <li key={s.anchor} className={`relative rounded-full ${i === step ? "size-4 border-4 border-live bg-page" : i < step ? "size-2.5 bg-live" : "size-2.5 bg-line"}`} />
            ))}
          </ol>
          <span className="text-sm font-medium whitespace-nowrap text-muted tabular-nums">
            {step + 1} {t("of", "sur")} {STEPS.length}
          </span>
        </div>
        <p aria-live="polite" className="text-xl leading-snug font-medium tracking-tight text-balance">
          {line}
        </p>
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={stop} className="press -ml-2 inline-flex min-h-11 items-center rounded-full px-3 text-base text-muted underline-offset-4 hover:text-ink hover:underline">
            {t("Skip the tour", "Passer la visite")}
          </button>
          <div className="flex items-center gap-2">
            {here && step > 0 && (
              <button type="button" onClick={back} aria-label={t("Previous step", "Étape précédente")} className="press grid size-12 place-items-center rounded-full text-ink hover:bg-surface">
                <Icon name="back" size={20} />
              </button>
            )}
            <Button ref={next} onClick={forward} className="min-h-12 gap-2 px-6 text-base">
              {action}
              {!last && <Icon name="arrow" size={20} />}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
