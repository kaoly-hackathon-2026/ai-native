# The jury pass: list of lots

Asked by Lenny on 19 December at 16:00, after trying the site as a judge would. **Nothing here is started: this is the list to split.**
Read `AGENTS.md`, then [the final look](final-look.md) (its world, its meaning colours and its honesty rules all stay), then your lot.

## What the jury could not see

- The demo's captions hold too long. A judge gives the site **two minutes at most**.
- Nobody sees what the customer, the technician and the office each **do**, nor what coldflow.ai does in their place.
- The demo is about vans on roads. The product is also the call, the parts, the invoice, the follow-ups and Marion's message.
- The office needs scrolling and explaining. Marion's page does not say what is automated, what waits for her and what is urgent.
- `/labels` shows 190 codes at once.
- Nothing guides a judge who opens the app alone.

## Rules shared by every lot

1. **The technician's and the customer's screens are clean: add to them, never redraw them.** The office and Marion's page are redrawn.
2. **Three lanes, the same on every management screen**, in this order and with these tones:

   | Lane | Tone | Holds |
   |---|---|---|
   | **Done by coldflow.ai** | `kept` | What ran with nobody: calls answered, reports read, invoices calculated, drafts written. Counted from the events and the data |
   | **For you to approve** | `wait` | One click from a person: anything that commits the company |
   | **For you to do** | plain, `lost` when urgent | What no software does: a call to make, a dispute, a decision |

   A screen that needs a sentence to explain it is not done. No scrolling to find the first thing to do at 1440×900.
3. **References**: the seven images are on the `design-references` branch. Read them from git into a scratch folder, never into the working tree:
   `git fetch origin design-references`, then `git show origin/design-references:docs/moodboard/references/2-delivery-map.webp > <scratch>/2.webp`. They never appear in the app, the video or the README.
4. **The `ui-ux-pro-max` skill** (lot 0) is used as a UX checklist before each screenshot round. It never replaces our tokens, type or colours: [`docs/moodboard/README.md`](../moodboard/README.md) wins.
5. **Time is shown as steps removed, not as minutes saved.** "No slip to retype", "invoice the next day instead of 15 days later" (a figure of [`key-figures.md`](../key-figures.md)). Hours and kilometres saved are not measurable in this data: never shown.
6. **A model or code, said honestly.** Only two things are a model: Mistral Medium (reads reports, talks on the phone) and Voxtral (listens, speaks). Prices, parts, slots, priorities and drafts are code. Every "done by coldflow.ai" line and every node of the agents map carries `AI`, `Code` or `A person`, as `/proof` does.
7. Frozen for everyone: `app/globals.css`, `components/ui/`, `lib/types.ts`, `components/Logo.tsx`. Every figure comes from the data. EN / FR, keyboard, reduced motion and `lite` as today.
8. Screenshots at 1440×900, 1020×800, 768×1024 and 390×844, two rounds, then `npm run check`.

## The lots

| # | Lot | Model | Effort | Screens | Folders | Needs |
|---|---|---|---|---|---|---|
| **0** | Toolbox: import the skill | Sonnet 5.5 | medium | none | `.claude/skills/ui-ux-pro-max/` | nothing |
| **1** | **The demo, from A to Z** | **Fable 5.2** | **high** | `/` | `app/page.tsx`, `components/demo/`, `lib/replay/`, `tests/replay/` | nothing |
| **2** | **Entrance and guided tour** | **Fable 5.2** | **high** | `/app`, every screen | `components/tour/` (new), `app/layout.tsx`, `app/app/`, `components/Doors.tsx`, `components/Entrance.tsx`, `components/entrance/` | nothing |
| **3** | Technician: the day as a strip and a map | Opus 5.5 | high | `/route/…` | `components/technician/`, `app/route/`, `tests/technician/` | nothing |
| **4** | The call: an intervention card | Opus 5.5 | high | `/call` | `lib/assistant/`, `app/call/`, `app/api/assistant/`, `tests/assistant/` | Mistral key |
| **5** | The office: finance and sales desks | Opus 5.5 | high | `/office` | `app/office/` | nothing |
| **6** | Marion: three lanes and the agents map | Opus 5.5 | high | `/monday` | `app/monday/`, `components/agents/` (new) | nothing |
| **7** | Logistics: load the vans | Opus 5.5 | high | `/logistics` (new), `/activity` | `app/logistics/` (new), `components/logistics/` (new), `components/activity/` (anchors only) | nothing |
| **8** | Labels: one machine to scan | Sonnet 5.5 | high | `/labels` | `app/labels/`, `components/machine/` (read only) | nothing |
| **9** | Last look, docs, deploy | Opus 5.5 | high | all | `ORCHESTRATION.md`, `README.md`, `docs/`, `tests/journeys/` | all merged |

```mermaid
flowchart LR
    Z[0 Skill] --> A[1 Demo] & T[2 Entrance and tour] & C[3 Technician] & D[4 Call] & E[5 Office] & F[6 Marion] & G[7 Logistics] & H[8 Labels]
    A & T & C & D & E & F & G & H --> I[9 Last look]
    A -.->|ends on| T
    F -.->|opens| E & G
```

Lots 1 to 8 share no folder and run at the same time. Routes and anchor names below are fixed now, so nobody waits for anybody.

### The roles, from the org chart

| Who | Opens | Lot |
|---|---|---|
| Customer who calls | `/call` | 4 |
| Technician, a day of several stops | `/route/E097` | 3 |
| Marion, CEO | `/monday` | 6 |
| Chief Financial Officer | `/office?desk=finance` | 5 |
| Sales Director | `/office?desk=sales` | 5 |
| Operations Director | `/activity` | 7 |
| Logistics and purchasing manager | `/logistics` | 7 |
| Lyon Branch Director | `/activity?branch=lyon` | 7, cut first |

**The entrance has three doors: the customer, the technician, the management.** The management door opens Marion's page, and **Marion's agents map is the only place where a profile is switched**. Every management screen has one quiet link back to it.

### The tour's anchors

Each lot puts these `data-tour` attributes on its screen; lot 2 reads them and never edits those files.

`call-talk`, `call-card` (4) · `route-strip`, `route-report` (3) · `logistics-van` (7) · `office-approve` (5) · `ceo-lanes`, `ceo-agents` (6)

## Each lot in a few lines

### 0 · Toolbox
Import [`ui-ux-pro-max`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) into `.claude/skills/`. It is somebody else's text and scripts: **read all of it first**, keep its licence file, run none of its scripts unread, drop anything that asks for network access or keys. One journal line in `ORCHESTRATION.md`.
**Done when** a session lists the skill, and the pull request says what was read and what was left out.

### 1 · The demo, from A to Z
From an empty file again. **One breakdown, from the call to the cash**, in 75 seconds at most, on the scene of R.
- Six beats of 8 to 12 seconds: the customer calls and the assistant frames the breakdown · the part is loaded before the van leaves · the van drives its stops and the technician says the report · the code prices it (€86 sent, €804.11 owed, the real job `LY26-3228`) · the office approves in one click · Marion's Monday.
- **A log of actions runs beside the scene**: who, what they did, what coldflow.ai did in their place, each line tagged `AI`, `Code` or `A person`, with its before and after ("slip retyped on Friday" against "invoice ready at 10:42").
- **Pacing**: a caption never holds more than 2.5 seconds once readable; nothing waits for a click; "Skip" and the chapter dots always there.
- Each beat is read from the data. If no single job covers the six beats, the film changes case openly: never one stitched story.
- Ends on one black pill, **"Take the tour"**, which starts lot 2, and a text button "Explore alone".

**Done when** a stranger can say after one viewing what each of the four people does and what coldflow.ai does for them; the test of every amount still passes; under 75 s; still version for reduced motion.

### 2 · Entrance and guided tour
- `/app`: three doors, as above.
- **The tour**: the page is dimmed, one thing is lit, one line of at most ten words says what it is, one black pill says "Next". Eight stops along a repair's life, across the pages, in the order of the anchors. The lit area stays usable: a judge may press the real button.
- "Skip the tour" on every step. At the end, the agents map: from there they walk freely. Remembered in the browser; `?tour=1` starts it again; Escape and arrow keys; no animation with reduced motion.

**Done when** someone who has never seen the product reaches the agents map in under 60 seconds without reading more than eight lines.

### 3 · Technician: the day as a strip and a map
Added above "my next stop", which does not change.
- **The strip**: a thick blue line across the top with one dot per stop of the day, done ones in `kept`, and a small flat van, side view, that drives from left to right and stops at each dot when its report is sent. "3 stops left" next to it.
- **The map**: the day's route on the scene of R (`<IsoScene>`, `<IsoStill>` as fallback), the van where the technician is, the stops left. Tapping a stop opens its card. Folded by default on a phone.
- The demo day has several stops and several reports in a row; "Start the day over" (#54) brings the van back to the depot.

**Done when** the position, the stops left and the next address are read in one second at 390 px, and the van moves when a report is saved on the real server route.

### 4 · The call: an intervention card
"My fridge is broken" is not enough to load a van.
- **Code chooses up to three questions** from the machine's type and what is still unknown: what it does exactly, since when, what the display or the error code says, what is at risk (food, service tonight), when the technician can get in. The model only words them and reads the answers.
- `log_breakdown` saves these fields; the screen shows **one intervention card**: machine, symptom, since when, reading, risk, access, priority, the three likely parts (today's model), and a labour time **only if** the visit history gives one for this type and symptom.
- The card is what logistics (lot 7) and the office see.
- Danger, anger, another account: today's rules, unchanged.

**Done when** the 15 live conversations still pass on the real model and five new ones end on a full card in four turns at most; results in `tests/assistant/results.md`.

### 5 · The office: finance and sales desks
One page, two desks, the three lanes. No scrolling at 1440×900.
- **Finance (CFO)**: invoices from the field, reminders, credit notes, the Sage and EBP files.
- **Sales (Sales Director)**: quotes to chase, contracts ending, suggestions customers accepted on site.
- Each lane's head says its count and its euros. The first thing to approve is already open, with its reason in tags and the black "Approve" pill; "Approve the 12 like this one" where the drafts are of one kind and nothing is disputed.
- Keep everything that calculates and saves, and #55's booking.

**Done when** a stranger says, without help, what was done for them, what they must approve and what they must do, and approves one draft in two clicks.

### 6 · Marion: three lanes and the agents map
Rule number one still holds: this replaces the Monday message, it is not one more screen.
- **Top, the three lanes** with their counts and euros; "for you to do" starts with what is urgent, in `lost`, with its deadline. Her three decisions of today go there, with their calculation one tap away.
- **Below, the agents map**: each thing that runs (phone assistant, report reader, invoice engine, parts model, trip grouping, follow-up writer), tagged `AI` or `Code`, linked to the department it serves and to the person who approves. Drawn in the product's world: nodes along the blue route, no org-chart boxes.
- **Clicking a department opens its screen as that person** (the roles table). It must match the diagram of `ORCHESTRATION.md`.

**Done when** the page answers in five seconds "what ran alone, what waits for me, what is urgent", and each node opens a working screen.

### 7 · Logistics: load the vans
A new screen for the logistics and purchasing manager, the evening before.
- **One van per technician of the day**, drawn from the side, with its route as dots. In it, the parts to load for its stops: `kept` "in the van", `live` "take from the warehouse", `wait` "in a colleague's van", `lost` "to order".
- Parts come from the visits' known needs and the parts model; stock from `lib/planning/stock.ts` and `lib/parts/where.ts`. The three lanes: loaded lists made by code, transfers to approve, orders to place.
- `/activity`: the two anchors and the Lyon preselection only.

**Done when** a warehouse clerk knows what to put in which van without opening anything else, and every part shown is traced to a visit.

### 8 · Labels: one machine to scan
- `/labels` on screen shows **one sticker**, large, drawn at random among the machines whose 3D model is good, with "Another machine". The full sheet stays behind "Print all labels"; paper output does not change.
- Look at the 12 models of `components/machine/` one by one, at phone size, and keep a list of the good ones in `app/labels/`. A type left out is named in the pull request.

**Done when** every code the page can show opens a machine page whose model looks finished.

### 9 · Last look, docs, deploy
A fresh session that wrote none of the above. The tour and every role on the live site at the four sizes; `/proof` at 14 of 14; `ORCHESTRATION.md` (diagram, model table, journal), `README.md`, `docs/product-spec.md` and `docs/pitch-and-video.md` say what is now online; deploy.

## If time runs out

It is 16:00 and the hard deadline is 17:30. **A lot is merged only if its screen is better than the one online**; the rest stays on its branch.
Order of value: **1, 2, 6, 5**, then 4, 3, 7, then 8. Cut first: the Lyon Branch Director, the map of lot 3 (keep the strip), the sales desk of lot 5, lot 8.
**Before starting**: #51 to #56 are merged, so every lot starts from `main` as it is. #55 turned the entrance's fourth door into "Accounts and collections": lot 2 replaces it with the management door. The video was filmed on the frozen screens: it will no longer match the site.
