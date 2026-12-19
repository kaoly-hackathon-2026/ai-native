# Shared team context

Read this in full before working here. It is the common reference for Lenny, Greg and their agents.
A decision changes? Update this file through a pull request so the other teammate sees it.

## 1. Goal

**Finish first** at the Kaoly Hackathon (Paris, Saturday 19 December 2026, about 50 teams of two). Not second.

We make an old-school company AI-native with a fixed headcount: **nobody is hired, nobody is fired**.
The project must be the most concrete, the most original and the most polished. **The jury works in English: so does everything here.**

## 2. Schedule

| Time | Milestone |
|---|---|
| 11:20 | Build starts, see [`docs/work-packages/`](docs/work-packages/README.md) |
| 13:15 | Decision point: what we cut |
| **14:00** | **Feature freeze**: the filmed screens no longer change |
| 14:00 - 15:30 | Motion design video, README, AI diagram |
| **15:30** | **Everything is finished** |
| 15:30 - 17:00 | Rehearsals and jury questions, minor fixes |
| 17:00 | Final check, submission on BuilderBase |
| **17:30** | **Hard deadline** |
| 17:35 - 19:00 | Round 1: verification agents, then pairs of judges |
| 19:00 | Final: 8 to 10 teams, 3 min live demo + 2 min questions |

## 3. Scoring (100 points, each criterion graded 1 to 5)

| Weight | Criterion | What judges look for | What it means for us |
|---:|---|---|---|
| **35** | Demo, Clarity & Live Proof | Hosted product, crystal-clear problem and vision, real execution on Brévane data | Understood in 20 s, "wow" in under 60 s, no login |
| **30** | Real Business Value | Moves the needle for Brévane and its non-technical field staff, or for real SMB owners and Kaoly | Verifiable euros, usable on Monday |
| **25** | Creativity and Vision | Reimagines the company: second brain, effortless field capture, new communication or revenue | Never a CSV chatbot or a dashboard |
| **10** | AI Workflow Flowchart and Code Architecture | Mandatory diagram, then a code check: real execution, real understanding | `ORCHESTRATION.md` kept up to date |

Agents first inspect the repo and the URL (real or mocked, accurate figures, honest diagram) and write a brief. Judges read it, watch the video, click the URL and grade.

Jury: Yanis Grigy (Fleuret AI), Ludovic Granger (Leadbay, YC F25), Amaury de Thibault (Stakha), Julien Chiboune (JAB), Tom Voire and Abhinav Singh (Kaoly). Founders: talk product, customer, money.

**Instant disqualification**: runs only locally; hard-coded or simulated results shown as real; project started before 10:00; unable to explain our own system. **Both teammates must be able to explain everything.**

## 4. Submission on [BuilderBase](https://builderbase.com/event/kaoly-hackathon)

- [ ] Team name
- [ ] Live UI / demo link: public, one click
- [ ] GitHub repo: **public** by then (private for now)
- [ ] Video demo or presentation link: no access request, under 2 min
- [ ] Project name
- [ ] Very brief description
- [ ] AI architecture flow: image, also in the README

The demo includes a 20-second commercial slide, not graded: what Marion gets on Monday, our real cost vs our price, why she signs.

## 5. Brévane Froid & Cuisine

Fictional 150-person French company installing and repairing commercial refrigeration and professional kitchens.
5,259 customers, 62 vans, 2 branches never merged.

- **1994** founded in Gennevilliers. **2015** Marion takes over from her father. **2023** buys Rhône Froid Service in Lyon on credit.
- **14 Oct 2026** court safeguard: the bank cut the €800k overdraft.
- **Hard rules**: no hiring, no firing, no capex above €10k without Me Dorval's approval.
- **Target**: about **€1M better result per year**, cash in the first half, plan due 30 June 2027.

| | Paris (44 vans) | Lyon (18 vans) |
|---|---|---|
| Customers / invoices | Sellsy / Sage | EBP / EBP |
| Reports | App since June 2025 | **Paper**, photographed or brought back on Friday, then re-typed |
| Files | `,` ISO dates, decimal point | `;` UTF-8 BOM, decimal comma, mixed dates |
| Technician | ID `E111` | 3 initials, **2 pairs of namesakes: LMA and DDE** |
| Machine | `EQ-xxxxxx` | Free text on 46% of visits ("la vitrine réserve") |

**Marion, CEO**: "I don't want yet another tool that nobody opens. My technicians are 45 on average and have a phone." · "I want to be told where we lose money, with a number, and what I do on Monday." ·
"If AI can do the work of the two people I'm not allowed to recruit, I'll sign tomorrow."

**The technician** speaks French, rarely uses a computer, has cold or greasy hands and poor signal in basements.

### Figures and data traps

**All figures we may quote: [`docs/key-figures.md`](docs/key-figures.md).** They come from `scripts/`, never from memory.

- `interventions_idf.csv` has 326 duplicate rows: deduplicate on the ID.
- 1,721 Lyon visit invoices have no job reference: match them before saying "never invoiced".
- `parc_equipements.csv` mixes `2010-11-04` and `11/04/12` dates: use `mixed_date()`.
- `CLI-30xxx` Sellsy accounts are duplicates: 64 of 122 are linked to their original with proof, the others stay separate.
- A job not invoiced within six weeks never is. We mostly **stop the leak**.
- Export date: 1 Dec 2026. Real schedule for 1-5 December: 190 visits.
- Email attachments are file names only. Never contact a phone number or email from the data.

## 6. The product

> **Rule number one is Marion's: "not yet another tool that nobody opens".**
> Every screen must replace something and be needed to finish the day. Otherwise it goes.

1. **Field**: a web page, "my next stop", with one big button to report. Replaces paper and the Paris app. Scans the machine's QR code, gives **one** suggestion for the customer.
2. **Phone assistant**: answers customers, gives the real slot, logs breakdowns, chooses the parts to load.
3. **Office**: one live activity view, plus drafts (invoices, follow-ups, renewals) a human approves.
4. **Marion**: one Monday message.

**The model understands, the code calculates.** A human approves anything that commits the company. Nothing is sent to fictional contacts.

Details and decisions: [`docs/product-spec.md`](docs/product-spec.md). Technical choices: [`docs/architecture.md`](docs/architecture.md).

## 7. Quality bar

**Product**: Paris **and** Lyon. No login. A text input whenever there is a microphone. No dead button, no fake loading, no invented figure: unfinished things leave the screen.
No raw code on screen (`piece_a_commander`, `null`, `411LY0580`): human words. A failed AI answer is visible and recoverable, never quietly replaced.

**Design**: the product is called **coldflow.ai**. Before any screen, slide or video frame, read the settled direction in [`docs/moodboard/README.md`](docs/moodboard/README.md): logo, colours, type, rules, and look at the images in [`references/`](docs/moodboard/references/README.md). One primary action per screen. Avoid purple gradients, neon on black, widget grids, emojis in headings, template looks.
Check at 1440×900, 1020×800, 768×1024 and 390×844.

**Interface text**: simple, clear and intuitive like a consumer app, or minimal. Say what the screen or button does. Never list features or copy this document.

## 8. Working in this repo

Full rules: [`CONTRIBUTING.md`](CONTRIBUTING.md). In short:

- **Never push to `main`.** One branch, one pull request, one subject. CI green, then squash and merge.
- Commits and pull requests carry **only their author's git identity**: no co-author, no tool signature, no "generated with".
- AI usage is explained honestly and in detail in **`ORCHESTRATION.md`**. Add a journal line after each milestone: who, which tool or model, what for, how it was checked. Only what really happened.
- English everywhere except `data/`.
- Keys in environment variables, never in the repo, which will become public. No personal email either.
- Never edit `data/`: original exports. Derived files come from a script.

## 9. Map

| Path | Content |
|---|---|
| `docs/work-packages/` | **What to build, package by package, and the shared contract** |
| `docs/key-figures.md` | Every figure we may quote, ranked |
| `docs/product-spec.md`, `docs/architecture.md` | What we build and why |
| `docs/pitch-and-video.md` | Pitch, video and jury questions |
| `ORCHESTRATION.md` | How we work with AI, diagram and journal |
| `scripts/` | Analysis behind the figures, data preparation, submission check |
| `docs/moodboard/` | **Visual direction: name, logo, colours, type, rules, reference images** |
| `public/brand/` | Logo, snowflake, icon and cover, in SVG and PNG, built by `scripts/build_brand_assets.py` |
| `app/`, `components/`, `lib/`, `tests/` | The application |
| `app-data/` | Files the app reads, built by `scripts/build_app_data.py`. Never edit by hand |
| `data/` | Original exports. `SCHEMA.json` describes the columns, `context-en/` holds memos and interviews in English |
| `docs/organizers/` | Official rules: they win in case of doubt |
| `.agents/skills/` | The organizers' guides |

Sources: [organizers' repo](https://github.com/abhinxx/kaoly-hackathon-2026) and [kickoff deck](https://abhinxx.github.io/kaoly-hackathon-website/presentation.html).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
