# Work packages

Read `AGENTS.md`, then [`contract.md`](contract.md), then your package. Recommended model and effort: table in [`ORCHESTRATION.md`](../../ORCHESTRATION.md).
**No package starts before Lenny says go.** Status lives in GitHub pull requests, not here.

| Package | Content | Owner | Needs | Slot | Branch |
|---|---|---|---|---|---|
| [A](a-foundations.md) | Foundations: live site, data, shared state | Lenny | nothing | 11:20 - 11:50 | `feat/foundations` |
| [B](b-engine.md) | Engine: invoice, warranty, suggestion | Greg | `contract.md` only | 11:20 - 12:10 | `feat/engine` |
| [C](c-technician.md) | Technician screen and QR code | Lenny | A, mood board | 11:50 - 13:00 | `feat/technician` |
| [D](d-voice.md) | Voice: words become a report | Lenny, 2nd session | A | 11:50 - 12:50 | `feat/voice` |
| [E](e-assistant.md) | Phone assistant and parts to load | Greg | A | 12:10 - 13:15 | `feat/assistant` |
| [F](f-activity.md) | Live activity and grouping | Greg, 2nd session | A, mood board | 11:50 - 13:15 | `feat/activity` |
| [G](g-followups.md) | Follow-ups, Monday message, accounting file | Lenny, after D | A, B | 12:50 - 13:30 | `feat/followups` |
| [H](h-polish.md) | Visual polish | Lenny | C to G | 13:15 - 13:50 | `feat/polish` |
| [I](i-verification.md) | Full verification | Greg | C to G | 13:15 - 14:00 | `fix/…` |
| [J](j-video-pitch.md) | Video, README, diagram, pitch | Both | 14:00, texts from 13:00 | 13:00 - 15:30 | `docs/submission` |

```mermaid
flowchart LR
    A[A Foundations] --> C[C Technician] & D[D Voice] & E[E Assistant] & F[F Activity] & G[G Follow-ups]
    B[B Engine] --> G
    M([Mood board]) --> C & F
    B -.->|plug in| C
    D -.->|plug in| C
    C & D & E & F & G --> H[H Polish] & I[I Verification]
    H & I --> J[J Video and pitch]
```

## Working in parallel

1. **One package, one branch, one session.** Only touch the folders listed at the top of the package.
2. **`lib/types.ts` is shared.** A missing field: its own small pull request, announced to the other.
3. **A missing dependency never blocks**: code against the signatures in `contract.md`. Stubs stay in tests, never on `main`.
4. **Merge as soon as something works**, not at the end. Flow: [`CONTRIBUTING.md`](../../CONTRIBUTING.md).
5. Package done: add a line to the journal in `ORCHESTRATION.md`.

## If we run late

Decide at **13:15**. Cut in this order: F's map (a list instead), G's accounting file, E's second conversation.
**Never cut** B + C + D: report, understand, bill correctly.
