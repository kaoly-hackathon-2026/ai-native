"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Level } from "@/components/ui/Light";
import { Notice } from "@/components/ui/Notice";
import { IconBadge, Tag } from "@/components/ui/Tag";
import { euros, longDate } from "@/lib/format";
import { play } from "@/lib/sound";
import type { Invoice, InvoiceLine, Warranty } from "@/lib/types";
import type { Language } from "@/lib/use-language";

type T = (english: string, french: string) => string;

const calm = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Time between two lines of the receipt appearing: the crafted moment of this screen. */
const LINE_EVERY = 150;

const number = (value: number, language: Language) => value.toLocaleString(language === "fr" ? "fr-FR" : "en-GB");

/** What a line that costs nothing is: the contract's, or a rule of the rate card. Read from the engine's own rule. */
const freeBecause = (line: InvoiceLine, t: T) =>
  /^Included in the .* contract/.test(line.rule) ? t("Covered by the contract", "Couvert par le contrat") : t("Not billed", "Non facturé");

function Line({ line, free, shown, language, t }: { line: InvoiceLine; free: boolean; shown: boolean; language: Language; t: T }) {
  return (
    <li className={`flex flex-col gap-1.5 border-b border-dashed border-line py-3.5 last:border-b-0 ${shown ? "animate-rise" : "opacity-0"}`}>
      <div className="flex items-baseline justify-between gap-4 text-lg">
        <span className="min-w-0 text-pretty">
          {line.label}
          {line.quantity !== 1 && <span className="text-muted"> × {number(line.quantity, language)}</span>}
        </span>
        {free ? (
          <span className="shrink-0 tabular-nums">
            <s className="text-muted">{euros(line.unitPrice, language)}</s> <span className="font-medium text-kept">{euros(line.total, language)}</span>
          </span>
        ) : (
          <span className="shrink-0 font-medium tabular-nums">{euros(line.total, language)}</span>
        )}
      </div>
      {free && (
        <Tag tone="kept" icon="shield" className="self-start">
          {freeBecause(line, t)}
        </Tag>
      )}
    </li>
  );
}

/**
 * The invoice as the paper slip it replaces: a white sheet with a torn edge, its lines arriving one by one.
 * Every line and the total are on the page from the start: only their entrance is staged, so nothing waits for it.
 */
export function Receipt({ invoice, warranty, language, t }: { invoice: Invoice; warranty: Warranty | null | "unknown"; language: Language; t: T }) {
  const lines = [...invoice.lines.map((line) => ({ line, free: false })), ...invoice.covered.map((line) => ({ line, free: true }))];
  const [shown, setShown] = useState(() => (calm() ? lines.length : 0));

  useEffect(() => {
    if (shown >= lines.length) return;
    const timer = setTimeout(() => {
      setShown((n) => n + 1);
      play("tick");
    }, LINE_EVERY);
    return () => clearTimeout(timer);
  }, [shown, lines.length]);

  return (
    <div className="flex flex-col gap-4">
      <section aria-label={t("Invoice", "Facture")} className="relative mx-1.5 drop-shadow-[0_18px_22px_rgb(40_83_107/0.22)]">
        <div className="rounded-t-block bg-page px-4 pt-4 pb-2">
          <p className="flex items-center justify-between gap-3 text-sm font-medium text-muted">
            <span>{t("Invoice", "Facture")}</span>
            <span>{t("excl. VAT", "HT")}</span>
          </p>
          <ul className="mt-1">
            {lines.map(({ line, free }, i) => (
              <Line key={i} line={line} free={free} shown={i < shown} language={language} t={t} />
            ))}
          </ul>
          <div className="mt-3 border-t-2 border-ink pt-4">
            <p className="text-lg">{t("Total excl. VAT", "Total HT")}</p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <span className="figure text-6xl">{euros(invoice.totalExclVat, language)}</span>
              <span className="text-sm text-muted">{t(`${euros(invoice.totalInclVat, language)} incl. VAT`, `${euros(invoice.totalInclVat, language)} TTC`)}</span>
            </div>
            <Level value={lines.length ? shown / lines.length : 1} className="mt-3 mb-2 h-3" />
          </div>
        </div>
        {/* The torn bottom edge of the paper slip. */}
        <svg aria-hidden viewBox="0 0 120 6" preserveAspectRatio="none" className="block h-3 w-full fill-page">
          <path d="M0 0H120V0L117 6 114 0 111 6 108 0 105 6 102 0 99 6 96 0 93 6 90 0 87 6 84 0 81 6 78 0 75 6 72 0 69 6 66 0 63 6 60 0 57 6 54 0 51 6 48 0 45 6 42 0 39 6 36 0 33 6 30 0 27 6 24 0 21 6 18 0 15 6 12 0 9 6 6 0 3 6 0 0Z" />
        </svg>
      </section>

      {/* The engine's rule for every line, with its source: there for anyone who asks why. */}
      <details className="group mx-1.5">
        <summary className="press flex min-h-14 cursor-pointer list-none items-center gap-2 rounded-full text-lg text-live [&::-webkit-details-marker]:hidden">
          <Icon name="down" size={20} className="transition-transform group-open:rotate-180" />
          {t("How it is calculated", "Comment c'est calculé")}
        </summary>
        <ul className="flex flex-col gap-3 pb-2">
          {lines.map(({ line }, i) => (
            <li key={i} className="text-sm text-pretty">
              <span className="font-medium">{line.label}</span>
              <span className="text-muted"> · {line.rule}</span>
            </li>
          ))}
        </ul>
      </details>

      {warranty === "unknown" && <Notice>{t("The warranty could not be checked. The office will check it.", "La garantie n'a pas pu être vérifiée. Le bureau la vérifiera.")}</Notice>}
      {warranty && warranty !== "unknown" && (
        <div className="flex items-start gap-3.5">
          <IconBadge name="shield" tone={warranty.eligible ? "kept" : "plain"} />
          <div className="min-w-0 pt-1">
            {warranty.eligible ? (
              <Tag tone="kept" icon="check">
                {t(`Under ${warranty.manufacturer} warranty`, `Sous garantie ${warranty.manufacturer}`)}
              </Tag>
            ) : (
              <Tag>{t("No warranty", "Pas de garantie")}</Tag>
            )}
            <p className="mt-2 text-lg text-pretty">
              {warranty.eligible && warranty.claimBefore
                ? t(
                    `${euros(warranty.expectedAmount, language)} back if claimed before ${longDate(warranty.claimBefore, language)}.`,
                    `${euros(warranty.expectedAmount, language)} récupérés si réclamé avant le ${longDate(warranty.claimBefore, language)}.`,
                  )
                : warranty.reason}
            </p>
          </div>
        </div>
      )}

      {invoice.toCheck.length > 0 && (
        <div className="-mx-2 flex items-start gap-3.5 rounded-block bg-wait-soft p-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-block bg-page text-wait">
            <Icon name="user" />
          </span>
          <div className="min-w-0">
            <p className="flex min-h-8 items-center text-sm font-medium">{t("The office will check", "Le bureau vérifiera")}</p>
            <ul className="mt-1 flex list-disc flex-col gap-1 pl-5 text-lg text-pretty">
              {invoice.toCheck.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
