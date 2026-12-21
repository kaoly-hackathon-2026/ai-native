<div align="center">

<a href="https://coldflow.murte.dev"><img src="assets/readme/hero.webp" width="100%" alt="coldflow.ai. Every repair, all the way to the invoice. The technician says what they did, the invoice writes itself."></a>

<br>

**A Lyon technician fits a €718 compressor. The customer gets an €86 invoice.**<br>
**coldflow.ai** turns what the technician says into the right invoice, with the same 150 people: nobody hired, nobody fired.<br>
*4th place at the Kaoly Hackathon 2026.*

<br>

[<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/button-live-dark.svg"><img src="assets/readme/button-live-light.svg" height="50" alt="Open the live app"></picture>](https://coldflow.murte.dev)
&nbsp;[<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/button-video-dark.svg"><img src="assets/readme/button-video-light.svg" height="50" alt="Watch the demo"></picture>][video]
&nbsp;[<picture><source media="(prefers-color-scheme: dark)" srcset="assets/readme/button-proof-dark.svg"><img src="assets/readme/button-proof-light.svg" height="50" alt="Check our numbers"></picture>](https://coldflow.murte.dev/proof)

<a href="https://coldflow.murte.dev"><img src="assets/readme/badge-login.svg" height="26" alt="Login: none needed"></a>
<a href="package.json"><img src="assets/readme/badge-next.svg" height="26" alt="Next.js 16"></a>
<a href="tsconfig.json"><img src="assets/readme/badge-typescript.svg" height="26" alt="TypeScript strict"></a>
<a href="lib/ai.ts"><img src="assets/readme/badge-mistral.svg" height="26" alt="Mistral Medium and Voxtral"></a>
<a href="https://coldflow.murte.dev"><img src="assets/readme/badge-vercel.svg" height="26" alt="Hosted on Vercel, Paris"></a>
<a href=".github/workflows/ci.yml"><img src="assets/readme/badge-ci.svg" height="26" alt="CI: types, lint, tests, build"></a>

</div>

<br>

| | |
|---|---|
| **Result** | 🏆 **4th place** at the [Kaoly Hackathon 2026](https://github.com/abhinxx/kaoly-hackathon-2026) |
| **Team** | coldflow.ai |
| **Builders** | Lenny Murte ([GitHub](https://github.com/MINTYdv)) · Greg ([GitHub](https://github.com/gregdespa)) |
| **Live app** | **[coldflow.murte.dev](https://coldflow.murte.dev)**: one click, no login, works on a phone |
| **Demo** | **[Watch it here][video]** |
| **AI workflow diagram** | [How we built it with AI](#ai-workflow), and in detail in [ORCHESTRATION.md](ORCHESTRATION.md) |

<br>

<!--
  VIDEO. Two ways to add it:
  1. YouTube or Loom: replace the address after "[video]:" just below. The picture, the button and the table all follow.
  2. Player inside this page: on github.com, edit this file and drop the .mp4 here. GitHub writes an address on its own line.
     Keep that line, delete the picture line under this comment, and put the same address after "[video]:".
-->
[video]: https://coldflow.murte.dev/video

[<img src="assets/readme/demo.webp" width="100%" alt="Watch the demo: one real breakdown in Givors, from the customer's call to the invoice the office approves">][video]

<br>

<a id="problem"></a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/title-problem-dark.svg">
  <img src="assets/readme/title-problem-light.svg" width="100%" alt="The problem">
</picture>

Brévane Froid & Cuisine repairs the cold rooms and kitchens of 5,259 customers, from Paris and Lyon. It is under court protection, loses money, and can neither hire nor fire.

<img src="assets/readme/figures.webp" width="100%" alt="€718 fitted, €86 billed, on one compressor in Givors. €185k of finished work never billed, every year. 46% of Lyon visits do not say which machine was repaired.">

**Everyone told us how the company works. Their own exports disagree.**

| Who | What they say | What the files show |
|---|---|---|
| Marion, CEO | "I'm sure we bill everything we do." | 609 billable visits with no invoice six weeks later, **€185k in a year** |
| Paris dispatcher | "On the first visit we fix 9 breakdowns out of 10." | **69%** |
| Collections officer | "I follow up on the large amounts first." | **42%** of overdue invoices above €5,000 never got a reminder, as many as below €300 |
| Lyon dispatcher | "We sometimes bill the call-out fee to Confort customers and they complain." | **339 invoices** charged for what the contract includes, and not one credit note |

Each line is recalculated by [`audit_beliefs.py`](scripts/audit_beliefs.py). Every figure we quote has its source in [key figures](docs/key-figures.md).

**Why not a dashboard or a chatbot?** Marion has had enough of "yet another tool that nobody opens". The Paris customer portal got 111 requests in two years. But when Paris technicians moved from paper to a phone, forgotten invoices fell from 9.2% to 1.6%: people do use what helps them finish the day.

<br>

<a id="product"></a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/title-product-dark.svg">
  <img src="assets/readme/title-product-light.svg" width="100%" alt="What we built">
</picture>

<a href="https://coldflow.murte.dev/app"><img src="assets/readme/app.webp" width="100%" alt="The app's entrance: who are you today? A customer, a technician and the management stand along one blue route through a small city"></a>

**Three doors, no login.** Every repair follows the same route: a customer calls, a technician goes, the management sees it.

**For the person in the van, with cold hands and no time.** They see their next stop and one big button. They say what they did, in their own words.

<img src="assets/readme/loop.webp" width="100%" alt="Three steps. 1: the technician says the pump was changed in 45 minutes. 2: it becomes an invoice of €176.03, line by line. 3: the office approves it and Marion sees it on her page.">

1. **They say it.** "Pompe changée, trois quarts d'heure, ça refait des glaçons." If something is missing, they get one question, not a form.
2. **It becomes an invoice.** Labour, parts, contract and warranty are worked out from Brévane's own rules, and every line says why.
3. **The office approves.** The draft waits on the finance desk, and Marion's page already counts it.

**For the people who run the company, every page says the same three things**: what was done alone, what waits for a yes, what only a person can do. Marion sees the whole company, then opens the [finance desk](https://coldflow.murte.dev/office?desk=finance) or the [sales desk](https://coldflow.murte.dev/office?desk=sales) to see it as the person who approves.

Everything around the visit draws on the same shared memory:

<table>
  <tr>
    <td width="50%"><a href="https://coldflow.murte.dev/call"><img src="assets/readme/screen-call.webp" width="100%" alt="A customer asks when the technician is coming and gets the real time slot"></a><br><br><b><a href="https://coldflow.murte.dev/call">The phone is answered</a></b><br>Customers get their real time slot, or report a breakdown. The office gets one card: machine, symptom, access, likely parts.</td>
    <td width="50%"><a href="https://coldflow.murte.dev/labels"><img src="assets/readme/screen-machine.webp" width="100%" alt="An ice machine drawn in 3D with its last repair, contract, parts and warranty around it"></a><br><br><b><a href="https://coldflow.murte.dev/labels">Every machine has a memory</a></b><br>Scan its label: the technician sees its history, the customer calls for help.</td>
  </tr>
  <tr>
    <td width="50%"><a href="https://coldflow.murte.dev/activity"><img src="assets/readme/screen-activity.webp" width="100%" alt="Live map of Paris with the visits of the day and the decisions to take"></a><br><br><b><a href="https://coldflow.murte.dev/activity">Fewer wasted trips</a></b><br>The office sees repairs that may already be done, and visits worth grouping.</td>
    <td width="50%"><a href="https://coldflow.murte.dev/logistics"><img src="assets/readme/screen-vans.webp" width="100%" alt="Load the vans: what is ready, what to take from a colleague, what to order, then the parts for each van"></a><br><br><b><a href="https://coldflow.murte.dev/logistics">The right part is in the van</a></b><br>The evening before, the parts to load are listed, each tied to its visit.</td>
  </tr>
  <tr>
    <td width="50%"><a href="https://coldflow.murte.dev/monday"><img src="assets/readme/screen-marion.webp" width="100%" alt="Marion's page in three columns: done by coldflow.ai, for you to approve, for you to do"></a><br><br><b><a href="https://coldflow.murte.dev/monday">Marion knows what to do on Monday</a></b><br>Three decisions only she can take, each with its amount and its calculation.</td>
    <td width="50%"><a href="https://coldflow.murte.dev/proof"><img src="assets/readme/screen-proof.webp" width="100%" alt="Proof page: 119 of 120 real Paris invoices reproduced to the euro"></a><br><br><b><a href="https://coldflow.murte.dev/proof">Numbers you can check</a></b><br>Press a button: real invoices are priced again in front of you.</td>
  </tr>
</table>

<br>

<a id="try"></a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/title-try-dark.svg">
  <img src="assets/readme/title-try-light.svg" width="100%" alt="Try it in 60 seconds">
</picture>

On a phone or a laptop. You get your own private demo space, so you cannot break anything. In a hurry? **[Take the tour](https://coldflow.murte.dev/call?tour=1)**: eight stops, from the call to Marion's page.

1. **Report a repair.** Open **[Laurent's next stop](https://coldflow.murte.dev/route/E097)**, press **Report this visit** and speak, or choose **Type instead** and paste:

   ```text
   Pompe changée, trois quarts d'heure, ça refait des glaçons.
   ```

2. **See the invoice appear: €176.03.** To be sure nothing is written in advance, press **Fix something**, change `trois quarts d'heure` to `deux heures`, and send again: **€262.03**.
3. **Press Looks right, sign or send without a signature, then follow it.** It is waiting in the **[office](https://coldflow.murte.dev/office)** and counted on **[Marion's page](https://coldflow.murte.dev/monday)**.

**One more minute?** Press **Run the checks** on the **[proof page](https://coldflow.murte.dev/proof)**: the server prices 300 of Brévane's real invoices again. In Paris, when the contract is known, it lands within €1 for 119 of 120. Every gap is explained, including the 62 Lyon invoices that charged customers for what their contract already covers.

<br>

<a id="value"></a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/title-value-dark.svg">
  <img src="assets/readme/title-value-light.svg" width="100%" alt="What it is worth">
</picture>

| What changes | What is at stake | How sure we are |
|---|---|---|
| Finished work reaches an invoice | **€185k a year** | Measured on the last 12 closed months |
| Overdue invoices get a reminder | **€804k** incl. VAT never chased | Measured. It is cash, not profit |
| Customers charged by mistake get a credit note | **353 invoices, €50,244** | Measured |
| The phone answers itself | **32%** of calls are lost on Monday mornings, and the temp leaves on 31 December | Measured. Up to 1.5 jobs of work, by our estimate |

**€185k a year is proven.** With cautious assumptions on the rest we reach about €590k, and we do not promise Marion the million she is looking for.

**Usable on Monday.** Lyon's 18 vans go first, on the phones technicians already have. It replaces paper and the Paris app instead of adding to them, and accounting stays in Sage and EBP.

**Beyond Brévane.** Lift repair, plumbing, heating, medical equipment: wherever work happens away from a desk, part of it never reaches the invoice. The rate card, the contracts and the exports change from one company to the next. The way of working stays: say it once, where it happens, and the whole company knows.

<br>

<a id="ai-workflow"></a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/title-ai-workflow-dark.svg">
  <img src="assets/readme/title-ai-workflow-light.svg" width="100%" alt="How we built it with AI">
</picture>

<img src="assets/readme/ai-workflow.png" width="100%" alt="Our AI workflow. 1 Understand: Claude Opus 5.5 reads Brévane's rules and audits the losses in Python. 2 Decide: Lenny and Greg choose the problem and the scope, written in one shared context and one shared contract. 3 Build in parallel: each directs Claude Code agents, one pull request per package. 4 Verify and ship: 300 real invoices, 25 reports and 20 calls on the real model, CI and browser checks, then people merge and go live. A gap corrects the code, and what we learn goes back to every agent.">

- **The right model for each job.** Claude Opus 5.5 where money, rules or judgement are at stake, Sonnet 5.5 for a well-specified map. Inside the product, only Mistral: one European provider that listens, understands and speaks, and reads a report in 0.7 s.
- **Two people, parallel agents, no collisions.** The work was cut into packages, each with its own folders, branch and acceptance criteria, around [one shared contract](docs/work-packages/contract.md).
- **Nothing is believed, everything is checked.** Our first audit said Lyon had €437k of unbilled work. Checking it against the invoices showed that most had only lost their job number. We quote what is left.

The full story, hour by hour, with what went wrong: **[ORCHESTRATION.md](ORCHESTRATION.md)**.

<details>
<summary>The same diagram as text</summary>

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
        L["Lenny directs<br/>voice, phone assistant, demo film,<br/>look and 3D machines"]
        G["Greg directs<br/>billing engine, technician screen,<br/>live activity, office and Marion's page"]
    end
    subgraph V["4. Verify and ship"]
        I["300 real invoices<br/>priced again"]
        M["25 reports and 20 calls<br/>on the real Mistral models"]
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

</details>

<br>

<a id="architecture"></a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/title-architecture-dark.svg">
  <img src="assets/readme/title-architecture-light.svg" width="100%" alt="How it works">
</picture>

<img src="assets/readme/architecture.webp" width="100%" alt="How the product works. The technician speaks, Voxtral listens, Mistral Medium understands, the engine prices, the office approves. The customer calls, Voxtral listens and speaks, Mistral Medium answers with tools, code finds the slot and the parts, the office books the visit.">

**No amount ever comes from a model.** The AI fills in a strict form: machine, result, time, parts. Plain, tested code turns it into euros. If an answer cannot be trusted, the screen says so and offers to try again.

| To check | Look at |
|---|---|
| The AI calls, with the exact model names | [`lib/ai.ts`](lib/ai.ts) |
| From words to a report | [`lib/voice/understand.ts`](lib/voice/understand.ts) |
| Prices, contracts, warranties | [`lib/engine/`](lib/engine) |
| The phone assistant and its tools | [`lib/assistant/`](lib/assistant) |
| 25 spoken reports on the real model | [results](tests/voice/results.md) |
| 20 phone conversations, traps included | [results](tests/assistant/results.md) |
| 300 real invoices against the engine | [results](tests/engine/README.md) |

**Hosted on** Vercel, in Paris, with Redis for what happens live. The reasons behind each choice are in [architecture](docs/architecture.md).

<br>

<a id="honesty"></a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/title-honesty-dark.svg">
  <img src="assets/readme/title-honesty-light.svg" width="100%" alt="What is real">
</picture>

| Runs for real, each time | Prepared from Brévane's files | Not there |
|---|---|---|
| Speech, understanding and phone answers | Customers, machines, contracts and the schedule of 1 to 5 December 2026 | Nothing is sent: Brévane's customers are fictional |
| Every invoice and every warranty check | Reminders, credit notes and renewals, drafted from the rules | Sage and EBP get a file to import, not a live link |
| The checks on the proof page | The film: a real job of 27 July 2026, with the steps coldflow.ai would have taken. Roads and positions are approximate | The data is synthetic: part predictions must be measured again in the field |

A person approves anything that commits the company. No timer, no score, no ranking of technicians.

<br>

<a id="team"></a>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/readme/title-team-dark.svg">
  <img src="assets/readme/title-team-light.svg" width="100%" alt="Team and credits">
</picture>

**Lenny Murte** and **Greg**, Paris, 19 December 2026.

**Built with** [Next.js](https://nextjs.org), [React](https://react.dev), [Tailwind CSS](https://tailwindcss.com), [MapLibre](https://maplibre.org), [three.js](https://threejs.org), [Zod](https://zod.dev), [node-qrcode](https://github.com/soldair/node-qrcode), [Vitest](https://vitest.dev), [scikit-learn](https://scikit-learn.org) and [Geist](https://vercel.com/font).
**Services:** [Mistral](https://mistral.ai), [Upstash](https://upstash.com), [Vercel](https://vercel.com), roads by [OSRM](https://project-osrm.org), addresses by [Géoplateforme](https://geoservices.ign.fr) and [geo.api.gouv.fr](https://geo.api.gouv.fr), map by [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://openmaptiles.org), data from [OpenStreetMap](https://www.openstreetmap.org/copyright). Badge icons by [Simple Icons](https://simpleicons.org).
**Licence:** all rights reserved, see [LICENSE](LICENSE). You can read and run the project; the code, the UI and the design may not be copied or reused without permission.
**Data:** fictional, from the [organizers' repository](https://github.com/abhinxx/kaoly-hackathon-2026). Their agent skills are in [`.agents/skills`](.agents/skills).

<details>
<summary>Run our checks yourself</summary>

<br>

The live app needs no setup. To go further:

```bash
npm ci && npm run check
```

```bash
uv run --with pandas python scripts/audit_losses.py
```

How we work in this repository: [CONTRIBUTING.md](CONTRIBUTING.md).

</details>
