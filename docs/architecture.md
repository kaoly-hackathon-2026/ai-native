# Architecture

## Choices we can defend

| Need | Choice | Why | What we would say about the alternative |
|---|---|---|---|
| App and API | **Next.js, TypeScript strict** | One codebase for screens and API, types shared end to end, standard in the industry | A separate Python API doubles the work for two people |
| Hosting | **Vercel, Paris region**, on our own domain | HTTPS, one preview per pull request, instant rollback. Address: `coldflow.murte.dev` | A VPS works, but we would run updates, certificates and restarts ourselves today |
| Brévane's history | **Read-only files built by a script** | It is an export: it never changes. Loaded in memory, instant reads | In production: PostgreSQL, fed by connectors |
| Live actions | **Redis event log, append-only** | Shared by every server, who-did-what is kept, expires by itself | Memory alone would lie: each server has its own |
| Validation | **Zod** on every input | Nothing unknown gets in | |
| AI provider | **Mistral only**: Mistral Medium to understand and converse, Voxtral to listen and speak | One key and one bill for text, speech in and speech out; strong in French; a European company for a French customer. Not Mistral Large: it now always reasons, 5 to 20 s per answer against 0.7 s | Claude or GPT would also work for text, but we would add a second provider for voice. Switching means changing `lib/ai.ts` |
| AI method | **Structured output, then plain code** | The model understands, the code calculates. No amount ever comes from a model | Letting the model price jobs cannot be tested |
| Part prediction | **Logistic regression**, not an LLM | Trained on Brévane's history, measured on unseen months, instant and free | An LLM has no knowledge of their breakdowns |
| Map | **MapLibre** | Open source, no exposed key | |
| Tests | **Vitest**, plus real past invoices as test cases | The engine must match what Brévane really billed | |

## Flow

```mermaid
flowchart LR
    X[("Brévane exports<br/>Sellsy · Sage · EBP · app · paper")] -->|"cleaning script"| D["Read-only data"]
    V["Technician's voice"] --> U["Understand<br/>AI, structured output"]
    C["Customer call"] --> A["Assistant<br/>AI with tools"]
    D --> U & A
    U --> M["Engine<br/>rates, contract, warranty"]
    D --> M
    A --> P["Likely parts<br/>statistical model"]
    M --> H{"Human approves"}
    P --> E
    H --> E[("Event log<br/>Redis")]
    E --> S["Technician · Activity · Office · Monday"]
    E --> F["File for Sage or EBP"]
```
