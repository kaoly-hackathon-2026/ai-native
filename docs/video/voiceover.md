# Voice-over script

95 seconds, three voices. The voice tells the story and explains the figures; the screen proves them and adds the detail.
Times are seconds from the start of the film. They are windows: a take may run from 0.95 to 1.08 speed to fit.

| Voice | ElevenLabs name | Direction |
|---|---|---|
| **Narrator** | Ava - Eager, Helpful and Understanding | Serious and clear until the logo, then bright and confident. Stability 0.45, similarity 0.8, style 0.2 |
| **Customer** | Grandfather Joe - Gentle, warm & wise | On the phone, a little worried, not a joke. Phone filter in the mix |
| **Technician** | Mark - Casual and Conversational | Fast, hands busy, one breath. Slight room tone |

## Lines

| # | In | Out | Voice | Say exactly |
|---|---:|---:|---|---|
| | | | | **The problem, no music** |
| 1 | 0.40 | 6.10 | Narrator | Brévane repairs professional kitchens. Last year, it lost four hundred and ten thousand euros. |
| 2 | 6.30 | 14.60 | Narrator | In Lyon, almost half the visits don't say which machine was repaired. And every year, a hundred and eighty-five thousand euros of work is never billed. |
| | 14.60 | 15.50 | | *Silence. Black.* |
| 3 | 15.50 | 17.40 | Narrator | Introducing… coldflow A.I. |
| | 18.00 | | | ***The drop*** |
| | | | | **Before the van leaves** |
| 4 | 19.00 | 30.20 | Narrator | Before a van even leaves, the day is already optimised. Nearby visits are grouped: a hundred and eighty-seven trips become a hundred and thirty-five. And parts already in stock are found. |
| | | | | **The call** |
| 5 | 30.90 | 36.90 | **Customer** | Hello? The ice machine in the back of the shop makes water, not ice. When is your technician coming? |
| 6 | 37.10 | 43.50 | Narrator | The assistant answers at once, with the real time slot. New breakdown? Logged, with the likely parts. |
| | | | | **On site** |
| 7 | 43.80 | 49.40 | Narrator | On site, one screen says it all: the next stop, the problem, and the part to bring. |
| 8 | 49.90 | 55.70 | Narrator | One scan, and the machine tells its story: its age, its breakdowns, its warranty. |
| 9 | 56.10 | 58.20 | Narrator | No paperwork. Just talk. |
| 10 | 58.60 | 63.20 | **Technician** | Pump was dead. Swapped it, forty-five minutes. It's making ice again. |
| 11 | 63.50 | 68.50 | Narrator | Part, time, result: all captured. The invoice is ready, to the cent. |
| | | | | **The office and the CEO** |
| 12 | 69.00 | 74.30 | Narrator | The office just approves. Reminders, quotes, renewals: already drafted. |
| 13 | 74.50 | 77.80 | Narrator | On Monday, the CEO gets three numbers to act on. |
| 14 | 78.00 | 81.90 | Narrator | AI understands. Code calculates. People decide. |
| | | | | **The offer** |
| 15 | 82.10 | 88.30 | Narrator | Thirteen euros a month per technician. Under ten thousand a year, against a leak of a hundred and eighty-five. |
| 16 | 88.80 | 93.60 | Narrator | Now try it yourself. Scan this machine, and see what it needs. |

Say "coldflow A.I." as three beats: cold-flow, A, I. In ElevenLabs, write `cold flow A.I.` if the name comes out wrong.

## What is true behind the lines

- **1**: 2025 net result, −€410k, from the simplified accounts. The 2026 forecast is −€660k.
- **2**: 46% of Lyon visits name no machine. €185k a year of work never billed, Paris and Lyon together.
- **4**: 187 trips planned from 1 to 5 December, 135 if the office accepts every group: 52 fewer, as `/activity` says. 17 of the 43 missing parts are already in the warehouse.
- **5**: sent to the live app on 19 December at 14:28 as Grand Hôtel des Voyageurs Sud 49. Answer: "Laurent is coming today between 1:30 pm and 3:30 pm to finish a repair on the ice machine in the back of the shop."
- **10**: same, on visit PLAN-2026-0012. Result: fixed, 45 minutes, drain pump Frigonord 128. Labour €86.00, part €90.03, return travel not billed, **€176.03 excl. VAT**.
- **15**: 62 × €13 × 12 = €9,672: see [`pricing.md`](pricing.md). €185k is the leak we measured, not a saving we guarantee.
