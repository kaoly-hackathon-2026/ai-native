# Work packages

Read `AGENTS.md`, then [`contract.md`](contract.md), then your package. Recommended model and effort: table in [`ORCHESTRATION.md`](../../ORCHESTRATION.md).
Status lives in GitHub pull requests, not here.

Package A is done: the app, its data, the shared state, the interface kit and the live site are in place.

| Who | First | Then | Last |
|---|---|---|---|
| **Lenny**, session 1 | [D Voice](d-voice.md) | [E Phone assistant](e-assistant.md) | [H Polish](h-polish.md) |
| **Lenny**, session 2 | [K A real day, replayed](k-demo-day.md), merged | [O New look](o-new-look.md), then [P The demo](p-demo.md) and [Q The app's entrance](q-app-entrance.md) | Footage for the video |
| **Greg** | [B Engine](b-engine.md) | [G Follow-ups](g-followups.md) | [J Video and pitch](j-video-pitch.md) |
| **Greg 2** | [C Technician](c-technician.md) | Plug C into B and D, test on a real phone | [J](j-video-pitch.md): footage |
| **Greg 3** | [F Live activity](f-activity.md) | Plug F into the technician page | [I Verification](i-verification.md), in a fresh session |

**Added at 13:00.** Each package starts once its owner's current pull request is merged:

| Who | Package | Branch | Builds on |
|---|---|---|---|
| **Greg** | [N Credit notes, biggest unpaid invoices, beliefs vs exports](n-credit-notes-and-beliefs.md) | `feat/credit-notes` | G (#14) |
| **Greg 2** | [M Before the van leaves](m-before-the-van.md) | `feat/trip-check` | C (#13), then F (#12) |
| **Greg 3** | [L Proof the jury can run](l-proof.md), then I | `feat/proof` | the engine, on `main` |

**Added at 15:05**, from a second pass over the data. Four packages that share no file section, to run at the same time. After the 14:00 freeze: scripts and docs freely, a filmed screen only with Lenny's OK.

| Package | Branch | Touches the app? | Merge order |
|---|---|---|---|
| [R Refrigerant compliance](r-refrigerant-compliance.md) | `fix/leak-check-rule` | Optional, one rule in the engine | any |
| [S The part is already in the company](s-parts-in-vans.md) | `feat/parts-in-vans` | Optional, a third stock tier | any |
| [T Contracts, late payers, data traps](t-contracts-and-cash.md) | `docs/contracts-and-cash` | No | any |
| [U The road to €1M](u-bridge-to-the-million.md) | `docs/bridge-to-million` | No | last, after R and T |

| Package | Branch | Needs | Slot |
|---|---|---|---|
| B Engine | `feat/engine` | nothing | 11:50 - 12:30 |
| C Technician | `feat/technician` | B and D to plug in | 11:50 - 13:00 |
| D Voice | `feat/voice` | Mistral key; B to plug in | 11:50 - 12:40 |
| E Phone assistant | `feat/assistant` | Mistral key | 12:10 - 13:10 |
| F Live activity | `feat/activity` | nothing | 11:50 - 13:10 |
| G Follow-ups | `feat/followups` | B | 12:30 - 13:20 |
| O New look | `feat/new-look` | nothing | 13:10 - 13:25 |
| P The demo | `feat/demo` | O; F merged for the trips | 13:25 - 13:55 |
| Q The app's entrance | `feat/app-entrance` | O | with P |
| H New look on every screen | `feat/polish` | O, and each screen merged | 13:25 - 13:55 |
| I Verification | `fix/…` | C to K merged | 13:15 - 14:00 |
| K A real day, replayed | `feat/replay` | nothing; B to compare amounts | 12:00 - 13:30 |
| J Video and pitch | `docs/submission` | text from 13:00, footage from 14:00 | 13:00 - 15:30 |

Why this split: D and E share the same AI client and key, G reuses the engine its author just wrote, C and F are two separate screens, and verification goes to someone who wrote neither the engine nor the voice.

```mermaid
flowchart LR
    B[B Engine] --> G[G Follow-ups]
    B -.->|plug in| C[C Technician] & D[D Voice]
    D -.->|plug in| C
    B -.->|compare| K[K Replay]
    K --> P[P Demo]
    O[O New look] --> P & H[H New look everywhere]
    P --> Q[Q App's entrance]
    F[F Activity] -->|trips| P
    C & D & E[E Assistant] & F & G --> H
    H & Q --> I[I Verification]
    I --> J[J Video and pitch]
```

## The redesign, decided at 13:00

The first interface was too plain, and nobody understood the demo's comparison. Lenny chose new [visual references](../moodboard/references/README.md).

1. **[O New look](o-new-look.md)** goes first and alone: colours, cards, buttons. Small, merged fast, because everything builds on it.
2. **[P The demo](p-demo.md)** then **[Q The app's entrance](q-app-entrance.md)**, by the same agent: they share the home page.
3. **[H](h-polish.md)** carries the new look to the other screens, in another session.

The site online today stays the safety net: each piece replaces it only once it is better. The 14:00 freeze does not move.

## Working in parallel

1. **One package, one branch, one session, one folder.** Several sessions on the same computer never share a checkout:
   `git worktree add ../ai-native-engine -b feat/engine origin/main`, then `npm ci` inside. Only touch the folders listed at the top of the package.
2. **Build screens with the kit** in `components/ui/` and follow `docs/moodboard/README.md`. A missing component: its own small pull request.
3. **`lib/types.ts` is shared.** A missing field: its own small pull request, announced to the other.
4. **A missing dependency never blocks**: code against the signatures in `contract.md`. Stubs stay in tests, never on `main`.
5. **Merge as soon as something works**, not at the end. Flow: [`CONTRIBUTING.md`](../../CONTRIBUTING.md).
6. Package done: set its door to `ready` in `components/Doors.tsx` and add a line to the journal in `ORCHESTRATION.md`.

## If we run late

Decide at **13:15**. L, M and N are cut first, whatever is not merged by 13:55 stays off the screen. Then cut in this order: G's accounting file, E's second conversation, K's 3D vans (flat dots instead), F's map (a list instead).
**Never cut** B + C + D: report, understand, bill correctly.

For the redesign, cut in this order: P's 3D buildings, H's office screens, P's second act (the current replay stays behind the play button).
**Never cut** O, the big play button, and the two maps showing today against coldflow.ai.
