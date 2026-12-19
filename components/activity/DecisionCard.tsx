import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { IconBadge, Tag } from "@/components/ui/Tag";
import { longDate } from "@/lib/format";
import type { BookingOption } from "@/lib/planning/booking";
import { technicianName, WAREHOUSE, type PlanningContext } from "@/lib/planning/plan";
import type { Priority, Stop } from "@/lib/types";
import { LOOK, type Decision, type Lookup } from "./decisions";

const PRIORITY: Record<Priority, string> = { P1: "Urgent", P2: "Soon", P3: "Routine" };
const dayMonth = (date: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(date));
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const when = (stop: Stop, context: PlanningContext) => `${longDate(stop.date)}, ${stop.slot.replace("-", " to ")} · ${technicianName(context, stop.technicianId)}`;

/** One decision: an icon tile in its tone, one sentence, its buttons. Selected, it is lifted and the map shows what it changes. */
export function DecisionCard({
  decision,
  context,
  stops,
  lookup,
  open,
  busy,
  onToggle,
  onAccept,
  onAnswer,
}: {
  decision: Decision;
  context: PlanningContext;
  stops: Stop[];
  lookup: Lookup | undefined;
  open: boolean;
  busy: boolean;
  onToggle: () => void;
  /** For a breakdown just logged, the booking option the office chose. */
  onAccept: (option?: BookingOption) => void;
  onAnswer: (answer: "keep" | "already_done") => void;
}) {
  const look = LOOK[decision.kind];
  const [pick, setPick] = useState(0);
  const options = decision.kind === "logged" ? decision.options : [];
  const option = options[pick % Math.max(options.length, 1)];
  const { sentence, detail, tag } = words(decision, context, stops, lookup, open);
  const show = (
    <Button look="quiet" onClick={onToggle} aria-pressed={open} className="text-ink">
      <Icon name="map" size={18} />
      {open ? "Hide on the map" : "Show on the map"}
    </Button>
  );

  return (
    <div
      data-sound-on-show={decision.kind === "logged" ? "open" : undefined}
      className={`flex animate-rise flex-col gap-3 rounded-block p-4 transition-[transform,background-color,box-shadow] duration-300 ease-out-soft ${open ? "bg-page shadow-float min-[900px]:translate-x-2" : "bg-page/55 hover:bg-page/80"}`}
    >
      <button type="button" onClick={onToggle} aria-expanded={open} className="press flex items-start gap-3 rounded-block text-left">
        <IconBadge name={look.icon} tone={look.tone} size="sm" />
        <span className="flex min-w-0 flex-col gap-1.5">
          <Tag tone={look.tone} className="self-start">
            {tag}
          </Tag>
          <span className="text-lg leading-snug">{sentence}</span>
        </span>
      </button>
      {detail && <div className="flex flex-col gap-1 pl-12 text-muted max-[420px]:pl-0">{detail}</div>}
      {decision.kind === "logged" && (
        <div aria-live="polite" className="ml-12 flex items-start gap-3 rounded-block bg-live-soft px-3 py-2.5 text-ink max-[420px]:ml-0">
          <Icon name="calendar" size={20} className="mt-0.5 shrink-0 text-live" />
          {option ? (
            <span>
              <span className="font-medium">
                {longDate(option.date)}, {option.slot.replace("-", " to ")} · {technicianName(context, option.technicianId)}
              </span>
              <br />
              <span className="text-muted">
                {option.km === null ? "Free that day." : option.km <= 1 ? "Already working next door that day." : `Already working ${option.km} km away that day.`}
                {options.length > 1 ? ` Option ${(pick % options.length) + 1} of ${options.length}.` : ""}
              </span>
            </span>
          ) : (
            <span className="text-muted">{lookup ? "No free slot this week for the right technician. Call the customer back." : "Finding the customer…"}</span>
          )}
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 pl-12 max-[420px]:pl-0">
        {decision.kind === "check" ? (
          <>
            <Button look="secondary" onClick={() => onAnswer("already_done")} disabled={busy} className="min-h-11 px-4 text-base">
              {busy ? "Saving" : "Repair confirmed"}
            </Button>
            <Button look="secondary" onClick={() => onAnswer("keep")} disabled={busy} className="min-h-11 px-4 text-base">
              Keep the trip
            </Button>
          </>
        ) : decision.kind === "logged" ? (
          <>
            {option && (
              <Button look="primary" onClick={() => onAccept(option)} disabled={busy} className="min-h-11 px-4 text-base">
                {busy ? "Saving" : "Book this visit"}
              </Button>
            )}
            {options.length > 1 && (
              <Button look="quiet" onClick={() => setPick((n) => n + 1)} disabled={busy} className="text-ink">
                <Icon name="clock" size={18} />
                Another option
              </Button>
            )}
            {show}
          </>
        ) : (
          <>
            <Button look={open ? "primary" : "secondary"} onClick={() => onAccept()} disabled={busy} className="min-h-11 px-4 text-base">
              {busy ? "Saving" : decision.kind === "part" ? "Schedule the return" : "Accept the group"}
            </Button>
            {show}
          </>
        )}
      </div>
    </div>
  );
}

function words(decision: Decision, context: PlanningContext, stops: Stop[], lookup: Lookup | undefined, open: boolean) {
  switch (decision.kind) {
    case "logged": {
      const { event } = decision;
      const home = lookup?.customer.branch;
      return {
        tag: event.priority === "P1" ? "Urgent, not started" : "Just logged",
        sentence: `${lookup ? lookup.customer.name : "A customer"} just called: “${event.symptom}”`,
        detail: (
          <>
            <p>
              {PRIORITY[event.priority]}
              {lookup ? ` · ${lookup.customer.city}` : ""}
              {lookup?.machine ? ` · ${lookup.machine.type}` : ""}
            </p>
            {event.parts.length > 0 && (
              <ul className="flex flex-col gap-0.5">
                {event.parts.map((ref) => {
                  const units = context.warehouse[ref];
                  return (
                    <li key={ref} className="flex items-start gap-2">
                      <Icon name="box" size={18} className="mt-0.5" />
                      {context.partNames[ref] ?? "Part to check"}: {units && home ? `${units[home]} in ${WAREHOUSE[home]}` : "stock to check"}
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        ),
      };
    }
    case "check": {
      const { stop, earlier } = decision;
      return {
        tag: "May already be done",
        sentence: `${context.customers[stop.customerId]?.name}: ${technicianName(context, earlier.technicianId)} came back on ${dayMonth(earlier.date)} and reported it fixed${earlier.invoiced ? ", invoiced" : ""}. Another return is booked.`,
        detail: <p>{when(stop, context)}</p>,
      };
    }
    case "part": {
      const { item } = decision;
      const part = (context.partNames[item.part] ?? "part").toLowerCase();
      const customer = context.customers[item.stop.customerId]?.name;
      const place = item.from === item.stop.branch ? WAREHOUSE[item.from] : `${WAREHOUSE[item.from]}, at the other branch`;
      return {
        tag: item.van ? "Part in a van" : "Part in stock",
        sentence: item.van
          ? `${technicianName(context, item.van)} has a spare ${part} in their van, for ${customer}. Schedule the return.`
          : `The ${part} for ${customer} is in ${place}. Schedule the return.`,
        detail: (
          <p>
            {PRIORITY[item.stop.priority]} · {when(item.stop, context)}
          </p>
        ),
      };
    }
    case "group": {
      const { group } = decision;
      return {
        tag: `${plural(group.tripsAvoided, "trip")} avoided`,
        sentence: group.reason,
        detail: open ? (
          <ul className="flex flex-col gap-0.5">
            {group.moves.map((move) => {
              const stop = stops.find((s) => s.id === move.stopId);
              return (
                <li key={move.stopId}>
                  {context.customers[stop?.customerId ?? ""]?.name}: {longDate(move.fromDate)}, {technicianName(context, move.fromTechnicianId)}
                </li>
              );
            })}
          </ul>
        ) : null,
      };
    }
  }
}
