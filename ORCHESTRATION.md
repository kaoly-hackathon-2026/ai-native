# How we work with AI

Two people direct agents. Humans choose the problem, decide and approve. Agents read, calculate, code and check.

## Diagram

![Our AI workflow: understand, decide, build in parallel, verify and ship](assets/readme/ai-workflow.png)

The same, as text:

```mermaid
flowchart LR
    subgraph U["1. Understand"]
        F[("Brévane's files<br/>Paris and Lyon exports,<br/>15 interviews, 13 memos")]
        A1["Claude Opus 5.5<br/>reads the rules"]
        A2["Claude Opus 5.5<br/>audits the losses in Python"]
        F --> A1
        F --> A2
    end
    subgraph C["2. Decide"]
        H["Lenny and Greg<br/>problem, scope, cuts"]
        X["AGENTS.md<br/>one shared context"]
        K["contract.md, types.ts<br/>one shared contract"]
        H --> X
        H --> K
    end
    subgraph B["3. Build in parallel, in Claude Code"]
        L["Lenny directs<br/>voice, phone assistant, replayed day,<br/>look and 3D machines"]
        G["Greg directs<br/>billing engine, technician screen,<br/>live activity, office and Monday"]
    end
    subgraph V["4. Verify and ship"]
        I["300 real invoices<br/>priced again"]
        M["25 reports and 15 calls<br/>on the real Mistral models"]
        S["CI and browser<br/>on every change"]
        P["Lenny and Greg merge<br/>live on Vercel, Paris"]
        I --> P
        M --> P
        S --> P
    end
    A1 --> H
    A2 --> H
    X --> L
    X --> G
    K --> L
    K --> G
    L --> M
    L --> S
    G --> I
    G --> S
    P -.->|"a gap corrects the code,<br/>what we learn goes back"| X
```

## Our choices

- **One shared, versioned context.** Both computers read the same `AGENTS.md`: goal, rules, verified figures, decisions.
- **The model understands, the code calculates.** No figure comes from a model's memory: they all come from `scripts/`.
- **Words are checked against data.** Interview claims are tested before we repeat them.
- **Parallel work without collisions.** Work packages, each with its own folders, branch and acceptance criteria, around one shared contract.

## Plan: one model per kind of work

Starting plan, corrected later with what was really used. Packages: [`docs/work-packages/`](docs/work-packages/README.md).

| Package | Suggested model | Effort | Why |
|---|---|---|---|
| A Foundations | Opus 5.5 | high | Everyone builds on it |
| B Engine | Opus 5.5 | high | Money and rules written in French: accuracy first |
| C Technician screen | Opus 5.5 | high | The screen the jury remembers |
| D Voice | Opus 5.5 | medium | Clear scope, judged by a test set |
| E Phone assistant | Opus 5.5 | high | Open conversation, many traps |
| F Live activity | Sonnet 5.5 | high | Well-specified map and algorithm, testable |
| G Follow-ups | Sonnet 5.5 | medium | Simple rules, a lot of ordinary code |
| O, P, Q, H New look, demo, app's entrance, every screen | Fable 5.2 | high | Visual judgement from reference images, one hand for one style |
| R to Z The final look: city, demo, technician, office, entrance, call | Fable 5.2 | high | Four sessions at once, one per account, each from a blank page with the same brief |
| I Verification | Opus 5.5 | high | A fresh eye, different from the model that drew the screens |
| J Video and pitch | Sonnet 5.5 | medium | Guided writing, decided by humans |

Work is shared between four parallel agents, each on its own branch and folder: see the [assignment](docs/work-packages/README.md).

In the product, one provider covers everything: **Mistral Medium** understands reports and runs the phone assistant, **Voxtral** listens and speaks. Neither calculates an amount. Claude Code builds; Mistral runs.

## What verification corrected

- **False losses in Lyon.** The first calculation gave €437k of unbilled work. 1,721 invoices had simply lost their job reference. After matching on customer, date and amount, €139k is left.
- **Duplicates in Paris.** 326 identical rows were counted twice.
- **A leak invisible in the tables.** Free text on Lyon slips names parts missing from the invoices: 600 cases, €121k.
- **A figure that flattered us.** The two-year average gave €250k lost per year. Isolating the effect of the Paris app, the current leak is €185k.
- **Warranties our own calculation forgot.** The equipment file mixes two date formats; reading both moved unclaimed warranties from 140 to 161.
- **A plan that contradicted the customer.** We were preparing three screens to open for a CEO who refuses "yet another tool". Reviewing each demand moved the phone assistant into the core and cut the rest.
- **Nothing lost in translation.** When the analysis scripts moved to English, every printed figure was compared before and after: identical.
- **Invoices with no customer.** 961 Sage invoices carry only a name and a contract number. Read as they are, 51 overdue ones had no customer to remind or to protect from a reminder during a dispute. The contract, or else a name held by a single account, now gives the customer.

## Journal

| Time | Led by | Tool | Work | Check |
|---|---|---|---|---|
| 10:15 | Lenny | Claude Code, Opus 5.5 | Reading rules, site, memos and interviews | Site, official repo and BuilderBase cross-checked |
| 10:25 | Lenny | Claude Code, Opus 5.5 | Export profiling and loss audit | Rules replayed on existing invoices |
| 10:30 | Lenny | Claude Code, Opus 5.5 | Shared context | Figures traced to scripts |
| 10:40 | Lenny | Claude Code, Opus 5.5 | Paper vs app, lever ranking, identity duplicates | Second script, which corrected the first |
| 10:50 | Lenny | Claude Code, Opus 5.5 | Spec, hidden findings, part prediction (logistic regression, scikit-learn) | Tested on five unseen months, against a naive rule |
| 10:57 | Lenny | Claude Code, Opus 5.5 | Plan reviewed against Marion's demands | Each quoted demand linked to a module |
| 11:06 | Lenny | Claude Code, Opus 5.5 | Web page or WhatsApp, QR code, sales by technicians: Lenny's ideas, tested on the data | `qr_and_sales.py`, WhatsApp documentation |
| 11:12 | Lenny | Claude Code, Opus 5.5 | Ten work packages and the shared contract | Reference cases recalculated from the exports |
| 11:30 | Lenny | Claude Code, Opus 5.5 | Everything moved to English, pull request workflow | Script outputs compared before and after |
| 11:30 | Lenny | Claude Code, Opus 5.5 | Package A: data files, shared state, CI, home page | 12 tests, then events exchanged between two demo spaces on the built app |
| 11:32 | Lenny | Claude Code, Opus 5.5 | Name and visual direction chosen by Lenny from a board comparing five names; logo, icons and tokens | Contrast calculated, screens checked on desktop and phone |
| 11:45 | Lenny | Claude Code, Opus 5.5 | Site online, interface kit from the brand, single AI client, work shared between four agents | Public URL checked; types, lint, tests and build |
| 11:58 | Lenny | Claude Code, Opus 5.5 | Lenny's idea of a replayed day: found a real one to replay instead of inventing it | Losses recalculated for each of 231 working days |
| 12:12 | Greg | Claude Code | Package B: invoice, warranty and suggestion engine, pure functions in cents | The three reference cases; 300 real invoices, 119 of 120 in Paris and 30 of 30 in Lyon without a contract, every other gap explained |
| 12:16 | Lenny | Claude Code, Opus 5.5; Mistral Medium, Voxtral | Package D: voice to report. The model names the machine, part family and time; code picks the reference, the question and the invoice | 25 spoken sentences on the real model, failures included: [results](tests/voice/results.md). The same test exposed two unusable model names in our AI client |
| 12:20 | Greg | Claude Code, Sonnet 5.5 | Package F: live map, parts already in the warehouse, groups of visits in one trip, accepting writes to the shared state | 9 tests (17 of 43 returns as in `hidden_findings.py`; every constraint checked on all five days), then select, accept and schedule clicked through in a browser at four sizes |
| 12:20 | Greg | Claude Code, Opus 5.5 | Package C: route page, report flow, machine page behind the QR label, printable labels. Coded against the `/api/report` and `/api/transcribe` contract, B and D not merged yet | Types, lint, 17 tests (no internal code in the customer view); built app checked at 390 px in EN and FR, report answer mocked in the browser only for the visual check |
| 12:30 | Greg | Claude Code, Opus 5.5 | Package C plugged into B and D: D's report and answer format, warranty and suggestion from the engine, customer's words translated, warranty end on the machine page | Reference cases as tests (PLAN-2026-0064 €55.78 and warranty expired at 41 months, PLAN-2026-0012 replacement); full loop on the built app at 390 px, only the model's answer mocked in the browser, saving and warranty real |
| 12:35 | Greg | Claude Code | Package G: office drafts (reminders by tone, quotes, renewals at 2026 prices), Monday message, files for Sage and EBP | Totals equal `audit_levers.py` (€1,935,922 overdue, €804,455 never chased); no reminder for 18 disputing customers; both files read back by the export readers in TypeScript and in Python; flow clicked from report to file |
| 12:46 | Lenny | Claude Code, Opus 5.5 | Package K: 27 July 2026 replayed on two live maps, with 3D vans and six real visits | All 106 visits run through the engine: every euro between its total and Brévane's is explained in `tests/replay`. It also corrected our own "29 technicians": 28 are named. 60 images a second on a laptop, checked at four sizes, without WebGL and with reduced motion |
| 12:46 | Lenny | Claude Code; Mistral Medium, Voxtral | Package E: phone assistant with seven tools on Brévane's data, and the part model exported from Python. The model picks tools and words; code keeps each call on one account, chooses the priority and the parts, and refuses a time that is not in the schedule | Python and TypeScript rank the same three parts on 200 breakdowns; 15 tests on the tools and the answer loop, with a scripted model; call screen tried at four sizes. The 12 written conversations, 4 of them traps, are not run on the real model yet: the build session had no key |
| 13:10 | Lenny | Claude Code, Opus 5.5 | First interface judged too plain by Lenny: seven visual references, three new packages (O, P, Q), demo rebuilt around today against coldflow.ai | Before and after trips (187 and 135) measured by running the planning code of #12, not estimated |
| 13:10 | Greg | Claude Code, Opus 5.5 | Package M, steps 1-3: "this repair may already be done" on my next stop and in the activity view, where the office answers "repair confirmed" or "keep the trip"; the colleague who has the missing part in their van. Code only, no model; nothing cancels or hides a stop, a person decides | Script reread against the earlier reports: 23 of 75 Paris returns, 15 invoiced, the same in `trip-checks.json`, `key-figures.md` and the tests; Lyon left out (returns not linked to their job). Office answer to technician screen run in the browser on PLAN-2026-0064, 390 px EN and FR, 1440 px. Step 4 not started |
| 13:15 | Lenny | Claude Code, Opus 5.5; Mistral Medium, Voxtral | Package E: phone assistant with tools on the real data, likely parts scored in TypeScript from the Python model. The model talks; code decides who the caller is, the slot's words, priority, parts and hand-over | Python and TypeScript rank the same three parts on 200 unseen breakdowns. 15 live conversations, 5 traps among them: [results](tests/assistant/results.md). The first run found two bugs, now fixed: a slot misread aloud, and a guess between two alike ice machines that logged the wrong one. Logged breakdown seen in the activity view |
| 13:15 | Greg | Claude Code, Opus 5.5 | Package N: credit notes for overcharged contract customers, the large invoices first in Marion's first decision, `audit_beliefs.py` (seven interview quotes against the exports) | The engine prices all 353 overcharged invoices on its own and lands within €1 of the script (€50,243.69 vs €50,243.70); a test proves no credit-noted invoice gets a reminder; every quote is asserted against its interview file; 66 invoices / €878,730 equal in script and test; Monday and office checked at 390 and 1440 wide |
| 13:20 | Greg | Claude Code, Opus 5.5 | Package L: `/proof` runs 300 real invoices, 3 reference cases and 5 data traps on the server at each click; gap classifier shared with the engine test. Package I: first verification pass, issues in `tests/journeys/README.md` | 14 of 14 checks pass, and raising Lyon's hourly rate to €90 makes 4 fail; page at four sizes; every page at 1440 and 390, 10 random technicians, malformed API calls, history searched for keys. Live: the AI refuses an injection, but the site still runs PR #16 |
| 13:20 | Lenny | Claude Code, Opus 5.5 | Two versions of package E existed: the first on `main` (12:46) replaced by the second (13:15) | Each run on the real model with its own conversations: 10 of 12 against 15 of 15. The first did not log a breakdown from a QR label when a visit was already planned |
| 13:24 | Greg | Claude Code, Opus 5.5 | Package M, step 4: the customer signs with a finger at the end of the report, saved with it; the office sees "Signed by the customer at 13:24" on the invoice to approve. The contract field went in its own pull request, as the package asks | Types, lint, tests; on the dev server at 390 px, signature drawn, report saved and invoice recalculated by the server, signature and time shown in the office pile at 1440 px. Only the model's reading of the report was mocked in the browser, as there is no key here |
| 13:50 | Lenny | Claude Code | Packages O, P, Q: one kit for the whole app (cold light, glass, click sounds made in the browser, a plain mode for old devices), the scanned machine drawn in 3D for all 12 types with its facts pinned to it, every screen restyled, the demo opened by one play button and closed on a door into the app. Four agents restyled the screens in parallel, each on its own files | Types, lint and 118 tests pass. Every screen opened at four sizes with no page error and no sideways scroll; the 12 models and the demo looked at one by one. Not checked in the build session: live map tiles (host blocked there), answers from the real model (no key), camera scan, print and sound on real devices |
| 14:35 | Lenny | Claude Code | The 13:50 redesign rejected by Lenny: it kept the old layouts. Nine packages (R to Z) and one shared brief to rebuild every screen from a blank page in one isometric world, split over four accounts running at once. Meaning colours, a status tag and icons added to the kit first, so no session edits shared files | Every current screen opened and screenshotted on the built app before writing; five of the seven references viewed; contrast of each meaning colour calculated (4.76 to 5.8 on its soft shade); the new icons rendered and looked at; types, lint and tests |
| 14:40 | Lenny | Claude Code, Opus 5.5 | README and its pictures, drawn by `scripts/build_readme_assets.py`. Its screens are captured by using the live site | The 60-second try-out done on the live site with the real model: €176.03, then €262.03 with two hours; 14 of 14 checks on `/proof`; every figure traced to `key-figures.md`; links opened, and the page GitHub renders looked at in light, dark and phone width |
| 14:46 | Lenny | Claude Code, Opus 5.5 | The suggestion to the customer vanished as soon as the report was saved: the screen now keeps the stop until the technician presses "Next stop" | Found while trying the README's 60 seconds on the live site. New test; whole day of E097 reported in a browser with the real model, suggestion still there after 8 s |
| 14:52 | Lenny | Claude Code, Opus 5.5 | Film brief for the motion design agent, voice-over script and our price, €13 per technician a month, decided by Lenny | The two acted lines sent to the live app and its answers kept; AI cost measured on 12 reports and 15 calls with the real model; drop and tempo measured on the music file; every line timed against its window with a computer voice |
| 15:00 | Greg | Claude Code, Opus 5.5 | Package R: `<IsoScene>`, Brévane's day as an isometric model drawn by three.js from our own road paths, with no map tile: Snow ground with a dot grid, white streets, one thick Glacier route with sliding chevrons, pucks whose top says the visit's state with a colour and a mark, a redrawn van, the depot with the snowflake on its roof, the customer's building rising from its puck, low blocks along the roads when the camera comes close. `<IsoStill>` draws the same picture as an SVG on the server and stays for old devices, reduced motion and no WebGL | A scratch page (deleted, never merged) showed Lyon on 27 July, wide then close on van LMA driving to Givors, at 1440, 1020, 768 and 390 px, live and still side by side; the same image with colours removed still tells a lost stop (halo) from a billed one (check). Types, lint, tests. Not measured on a real laptop's GPU: the build machine draws in software, under 30 images a second, so its live shots used a steady clock and the slow-device fallback was seen to hand over to the still |
| 15:21 | Greg | Claude Code, Opus 5.5 | Package S: the home page rewritten from an empty file as a 48-second film over `<IsoScene>`. Van LMA drives to Givors; the paper slip names a €718 compressor and the invoice Brévane sent says €86; the same report through coldflow.ai gives €804.11, waiting for the office's approval; then Lyon's whole day (€1,690 never billed, €0 in Paris) turns green and the page ends on €185k a year and "Open the app". The old two-map replay (`components/replay/`) is deleted. Still pictures for reduced motion, no WebGL and slow devices | A new test checks every amount the film shows against the data and the engine (€86, €718, €804.11, €1,690, €0 in Paris) and that it lasts under 60 s. Screenshots of every chapter at 1440, 1020, 768 and 390 px, judged in three rounds: the invoice card covered the header at 1020 and hid the building on a phone, both fixed. No page error, no sideways scroll, first text in under 0.4 s; still version checked with reduced motion and with WebGL turned off. Types, lint, tests. 60 images a second not measured: the build machine draws in software, so its live shots used a steady clock |
| 15:45 | Account 3 | Claude Code, Opus 5.5 | Package X, without R's scene (not merged, on no branch): the live view rewritten from an empty file around the current map. The map fills the window; one glass panel floats bottom left (a sheet on a phone) with the branch and day, "to decide" and "visits" as figures, the week's trips in one `live` line, then one card per decision in its tone (logged breakdown `lost`, may already be done `wait`, part in stock `kept`, group `live`). Pucks are coloured by state, never by technician; selecting a visit draws that technician's day as the thick blue route with a name bubble; selecting a group draws the receiving route and the trips that would go, dashed | Built and run with `next start`; map tiles are blocked in this cloud session, so every screenshot shows the fallback field, now drawing the same pucks, routes and bubble. On the built app: a breakdown logged through `/api/events` came up first as urgent; a group shown then accepted, a return scheduled, a repair confirmed, each folded to a line once saved; a visit selected from the list. Screenshots at the four sizes over two rounds (fixed: a crash when a group was selected, a bubble cut at the edge, coral on every P1 visit instead of the 3 breakdowns nobody started, the phone head wrapping). Types, lint, 138 tests |
| 14:55 | Account 2 | Claude Code | Package T: "My next stop" written again from an empty file. The day is one thick blue route line down the left edge, a node per stop (reported in green, the van for now, rings for later); the stop in focus hangs from it as one card whose time, address and part to bring each have their icon and meaning colour; the next stop tucks under it; one black "Report this visit" pill and the scan button stay at the bottom; the report opens inside the same card. The machine page rebuilt the same way around the 3D machine: the next visit as a ticket, contract, warranty and parts as tags, past visits on a thin route line | Types, lint and tests; built app screenshotted at 390×844, 768×1024, 1020×800 and 1440×900 in EN and FR on PLAN-2026-0012 (E097, part ready), PLAN-2026-0064 (E085, urgent, may already be done, office answer), a day with one stop reported and a finished day, reports saved through the real server route; no sideways scroll or page error. Not checked: the wait and lost tones of "Bring" (no stop of 1 December has its part missing), the translation of the customer's words (no key here), the camera scan |
| 14:55 | Greg | Claude Code | Package Y: the app's entrance drawn again from an empty file. Brévane as a small isometric model in SVG: a restaurant, the van, the office and Marion's desk stand along one blue route in the order of a repair's life, each with its bubble; on a phone the same four hang from a vertical route. No model involved | Built app opened at 1440, 1020, 768 and 390 wide, two rounds of screenshots looked at one by one; keyboard order and the spoken name of each link read in the browser; hover thickens the route under the place; hints still read from the data (13:30 · Grand Hôtel des Voyageurs Sud 49, 51 visits); types, lint and 137 tests |
| 15:15 | Account 3 | Claude Code, Opus 5.5 | Package W: the office rewritten from an empty file, in small files. The pile on the left (most money first, one icon per kind, the selected row lifted over the document, handled rows folded to their result), the draft on the right as a sheet of paper with why it exists in tags, and Approve, Edit, Dismiss fixed under it; the next draft lifts by itself once the decision is saved. Disputes and chains sit in the pile as "for a person", with nothing to approve; one file per branch for Sage and EBP at the end | Built and run with `next start`; screenshots at the four sizes over two rounds (fixed: the phone column overflowing, the letter's head squeezed at 1020, a blank right side once a filter is done). On the built app: a signed report posted to `/api/report` came up as an invoice with its signature, approved, then in the EBP file; a reminder approved, a draft edited then cancelled, one dismissed, every quote approved to an empty filter, a dispute opened, the phone sheet opened. Types, lint, tests (including `followups` and `accounting`) |
| 14:45 | Account 3 | Claude Code, Opus 5.5 | Package V: Marion's Monday message rewritten from an empty file. A message she received: the sender line, the title and the three amounts as its summary in a left column that stays put, then one card per decision with its own tone (two waiting, one lost: coral once on the page), what to decide with one link, what the team said facing what the exports say, and the calculation one tap away | Built and run with `next start`; screenshots at 1440, 1020, 768 and 390 px looked at over two rounds (fixed: thin figures, the believes / exports link, the phone summary, the page colour below the fold); one reminder approved in the office, then the message showed it at the top; types, lint and tests. Every amount still comes from `mondayPoints()` |
| 15:10 | Greg | Claude Code | Package Z, the labels: `/labels` on screen is now a sheet of white stickers on Snow, each with its code, the machine's name and the customer, the first one larger with "Try this one"; the title says what to do. On paper nothing changes. No model involved | Print output captured in Chromium before and after the change with print styles on: same height for the 190 labels (48,258 px) and the first sheet identical pixel for pixel; a PDF of each kept during the session. Screen looked at in 1440, 1020, 768 and 390; types, lint and tests. Not checked: a real printer, scanning a code from a phone |
| 15:05 | Greg | Claude Code | Package Z, the proof: `/proof` written again from an empty file as evidence, not a test log. One black pill runs the checks on the server; the count comes first, very large, green when all pass and red otherwise; each check is a line with its tag, expected and got side by side, and a failing line opens by itself; the steps of a visit are the blue route with one node per step, tagged AI, Code, A person. No model involved, every figure and sentence as the code returns it | Run in Chromium on the built app at 1440, 1020, 768 and 390: 14 of 14 from the server. A failure forced in the browser test only (two answers changed on the way back) shows 12 of 14 in red with the two lines open. Two rounds of screenshots: the count wrapped on two lines at 390 and 1020, fixed. `tests/proof` green with types, lint and the other tests |
| 15:00 | Greg | Claude Code; Mistral Medium, Voxtral | Package Z, the call: `/call` written again from an empty file, in small files. The snowflake is the assistant and says its state by motion, colour and a tag (a blue ring that follows the microphone's real loudness, turning, three rings while the voice plays). A confirmed time slot stands out as a ticket and a logged breakdown as a card with its priority and three parts. The model still only talks: the ticket's values are read from the schedule by code, and it appears when the answer holds the slot words that code wrote | Real calls played in Chromium against the real model on the built app, not mocked: "when is he coming?" ends on the ticket (Laurent, 13:30 to 15:30) and "my display no longer cools" on a logged urgent breakdown with three parts, at 390×844 in EN and FR, and at 768, 1020 and 1440. A request cut in the browser shows the error, keeps the typed words and "Try again" works; an angry caller is handed to a person. Not checked: a real microphone and loudspeaker, Safari |
