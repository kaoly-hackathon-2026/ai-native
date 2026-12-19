# Work packages

Read `AGENTS.md`, then [`contract.md`](contract.md), then your package. Recommended model and effort: table in [`ORCHESTRATION.md`](../../ORCHESTRATION.md).
Status lives in GitHub pull requests, not here.

Package A is done: the app, its data, the shared state, the interface kit and the live site are in place.

| Who | First | Then | Last |
|---|---|---|---|
| **Lenny**, session 1 | [D Voice](d-voice.md) | [E Phone assistant](e-assistant.md) | [H Polish](h-polish.md) |
| **Lenny**, session 2 | [K A real day, replayed](k-demo-day.md) | Plug K into B | Footage for the video |
| **Greg** | [B Engine](b-engine.md) | [G Follow-ups](g-followups.md) | [J Video and pitch](j-video-pitch.md) |
| **Greg 2** | [C Technician](c-technician.md) | Plug C into B and D, test on a real phone | [J](j-video-pitch.md): footage |
| **Greg 3** | [F Live activity](f-activity.md) | Plug F into the technician page | [I Verification](i-verification.md), in a fresh session |

**Added at 13:00.** Each package starts once its owner's current pull request is merged:

| Who | Package | Branch | Builds on |
|---|---|---|---|
| **Greg** | [N Credit notes, biggest unpaid invoices, beliefs vs exports](n-credit-notes-and-beliefs.md) | `feat/credit-notes` | G (#14) |
| **Greg 2** | [M Before the van leaves](m-before-the-van.md) | `feat/trip-check` | C (#13), then F (#12) |
| **Greg 3** | [L Proof the jury can run](l-proof.md), then I | `feat/proof` | the engine, on `main` |

| Package | Branch | Needs | Slot |
|---|---|---|---|
| B Engine | `feat/engine` | nothing | 11:50 - 12:30 |
| C Technician | `feat/technician` | B and D to plug in | 11:50 - 13:00 |
| D Voice | `feat/voice` | Mistral key; B to plug in | 11:50 - 12:40 |
| E Phone assistant | `feat/assistant` | Mistral key | 12:10 - 13:10 |
| F Live activity | `feat/activity` | nothing | 11:50 - 13:10 |
| G Follow-ups | `feat/followups` | B | 12:30 - 13:20 |
| H Polish | `feat/polish` | C to K merged | 13:15 - 13:50 |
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
    C & D & E[E Assistant] & F[F Activity] & G & K --> H[H Polish] & I[I Verification]
    H & I --> J[J Video and pitch]
```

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
