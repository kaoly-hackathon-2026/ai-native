# Shared contract

The boundary between packages. **`lib/types.ts` is the reference for types**; this page explains the rest. Technical choices: [`architecture.md`](../architecture.md).

## Ground rules

- **"Now" is 1 December 2026, 9:30 am**, the time of the export: `NOW` and `TODAY` in `lib/clock.ts`. Never `new Date()` in business logic.
- **The model understands, the code calculates.** No amount, deadline or right comes from a model.
- History is read on the server only. Live actions are events, append-only.
- English interface, EN / FR switch on technician and customer pages. Customers' words stay in French, next to their translation.

## Ready to use

| Need | Use |
|---|---|
| Buttons, cards, header, choices, errors | `components/ui/`, `components/Logo.tsx` |
| English and French | `const { t } = useLanguage()`, then `t("Report", "Raconter")` |
| Amounts, dates, slots | `lib/format.ts` |
| Call a model | `askStructured` and `mistral()` in `lib/ai.ts`. Model names only there |
| Map style and views | `lib/map.ts`. `maplibre-gl`, `three` and `qrcode` are already installed |
| Check live services | `GET /api/health` |
| Protect a paid route | `limitCalls(request, space)` first, inside `answer(…)` from `lib/http.ts` |

## Demo spaces

Each visitor gets their own space, in a `demo` cookie, so two judges never disturb each other. `?demo=stage` joins a shared space: it links the jury's phones to the screen in the final.
A discreet button resets the space. Spaces expire after 24 h.

## Shared functions

| Function | File | Package |
|---|---|---|
| `getStop, getMachine, machineByToken, getCustomer, visitsOfMachine, visitsOfCustomer, stopsOn, searchParts, vanStock`… | `lib/data.ts` | A |
| `readEvents(space)`, `addEvent(space, author, content)`, `resetSpace(space)`; in pages, `useLiveEvents(author)` | `lib/state.ts`, `lib/use-live-events.ts` | A |
| `calculateInvoice({ stop, report, machine, contract, parts }): Invoice` | `lib/engine/invoice.ts` | B |
| `checkWarranty({ machine, part, date }): Warranty` | `lib/engine/warranty.ts` | B |
| `chooseSuggestion({ machine, customer, contracts, visits }): Suggestion \| null` | `lib/engine/suggestion.ts` | B |
| `understand({ text, stop }): Promise<Report>`, `transcribe(audio): Promise<string>`, `translate(text): Promise<string>` | `lib/voice/` | D |
| `predictParts({ symptom, type, brand }): { ref: string; score: number }[]` | `lib/parts/predict.ts` | E |
| `suggestGroups(stops): StopGroup[]` | `lib/planning/group.ts` | F |
| `applyEvents(stops, events): Stop[]`: the schedule once accepted groups and scheduled returns are applied. **The technician's route must read stops through it**, so that an accepted group shows up there | `lib/planning/plan.ts` | F |

## Pages and routes

| Address | For | Package |
|---|---|---|
| `/` | The demo: today against coldflow.ai | K, then P |
| `/app` | The app's entrance: one door per person | Q |
| `/route/[technicianId]` | Technician: next stop | C |
| `/m/[token]` | QR code of a machine: customer view, or technician view during a route | C |
| `/labels` | Printable QR codes | C |
| `/call` | Customer: talk to the assistant | E |
| `/activity` | Scheduler, management | F |
| `/office` | Invoices and reminders (accounts and collections) | G |
| `/monday` | Marion's message | G |
| `POST /api/report`, `/api/transcribe` | | D |
| `POST /api/assistant`, `/api/assistant/speech` | Start a call or say something; speak the last answer | E |
| `GET` and `DELETE /api/state`, `POST /api/events` | Read every 2 s, validated writes | A |

A `reported` event carries an invoice, so it cannot be written through `/api/events`: only `/api/report` saves it, after recalculating on the server.

Public pages call paid models: every AI route starts with `limitCalls`.

## Reference cases

For tests, demo and video. Never hard-code them in the app.

| Case | Expected |
|---|---|
| **LY26-3228**, Self Les Glycines Nord 46, return visit, no contract, 55 min, compressor `COMP-KAL-114` | 86 + 718.11 = **€804.11 excl. VAT**. Real invoice: €86 |
| **PLAN-2026-0012**, Laurent Maillard, Grand Hôtel des Voyageurs Sud 49, Lyon, 13:30. Ice machine from 2008, return visit, no contract, pump `POMPE-FRI-128` | 45 min reported: 86 + 90.03 = **€176.03 excl. VAT**. Suggestion: replacement (3 breakdowns in a year, 18 years old) |
| **PLAN-2026-0064**, Mathieu Chevalier, Le Saigon Bis 8, Paris, return visit, Essentiel contract, `ELECV-POL-107` | Return labour not owed: **€55.78 excl. VAT**. Warranty: 41 months old, **expired** |

Laurent Maillard is also one of Lyon's two "LMA": he illustrates the initials problem.
