import { Fragment } from "react";
import type { Language } from "@/lib/use-language";
import type { Line, T, Visit } from "./call";
import { Ticket } from "./Ticket";

/** The words of the call: the customer's on the right, on blue; the assistant's on the left, on white. A confirmed slot stands out as a ticket. */
export function Conversation({ lines, tickets, language, t }: { lines: Line[]; tickets: Map<number, Visit>; language: Language; t: T }) {
  return (
    <ol className="flex flex-col gap-3" aria-live="polite">
      {lines.map((line, i) => {
        const ticket = tickets.get(i);
        return (
          <Fragment key={i}>
            {line.who === "caller" ? (
              <li className="max-w-[85%] animate-rise self-end rounded-3xl rounded-br-lg bg-live-soft px-5 py-3 text-lg text-pretty">
                <span className="sr-only">{t("You: ", "Vous : ")}</span>
                {line.text}
              </li>
            ) : (
              <li className="max-w-[88%] animate-rise self-start rounded-3xl rounded-bl-lg bg-page px-5 py-3 text-lg text-pretty shadow-card">
                <span className="sr-only">{t("Assistant: ", "Assistant : ")}</span>
                {line.text}
              </li>
            )}
            {ticket && (
              <li className="px-1 py-3">
                <Ticket visit={ticket} language={language} t={t} />
              </li>
            )}
          </Fragment>
        );
      })}
    </ol>
  );
}
