# Product spec

Built from the team's ideas, the data, and the explicit demands of Marion, the executive committee and the staff.

**One shared memory. The technician gets one screen, "my next stop". The office gets one view. Everyone else keeps their habits.**

**Automation rule**: the tool prepares everything; a human approves whatever commits the company.
Nothing is sent to the contacts in the dataset: they are fictional, and the interface says so.

## "Yet another tool nobody opens"

Marion is right, and her own data proves it: the Premium portal got 111 requests in two years. Yet **every Paris technician has used the field app since June 2025**.
A tool gets opened when it saves its user time and they need it to work.

**Test for every screen: does it replace something, and does the person need it to finish their day? If not, remove it.**

| Who | Where they are today | What changes | What they stop doing |
|---|---|---|---|
| Technician | Phone | One screen: next stop, one big button to report | Paper slips or the current app, calls to the warehouse, Friday photos |
| Customer | Phone, email | Someone answers and gives them their slot | Calling back |
| Scheduler, management | Excel, whiteboard, Teams | One live view: who is where, what is stuck, what is suggested | Hunting for who is free, answering "when is he coming?" |
| Quotes, accounting, collections | Outlook | Drafts ready to approve | Writing follow-ups one by one |
| Marion | Outlook, 120 emails a day | **One Monday message: where money leaks, how much, what to do** | Consolidating figures |

Accounting stays in Sage and EBP. Adoption is measured by the share of visits reported the same day, not by logins.

## What Brévane asks for, and our answer

| Demand | Answer | Status |
|---|---|---|
| Marion: "tell me where we lose money, with a number, and what I do on Monday" | Monday message: three amounts, three decisions | Core |
| Marion: "if AI does the work of the two people I can't hire, I sign tomorrow" | Phone assistant answers and logs breakdowns | Core |
| Marion: "not another tool nobody opens" | One screen replacing two | Core |
| Committee: what can change from January without hiring | Lyon first, 18 technicians | Covered |
| Committee: absorb customer service **and** quoting | Assistant, then replacement quotes drafted from the technician's words | Quotes come after the core |
| Me Dorval: consolidated receivables, contract expiries | Generated from the shared memory | After the core |
| Under €10k, no hiring, no firing | Subscription, no migration | Covered |
| Senior technician: right parts in the van | 3 parts to load | Core |
| Scheduler: "I never know when the part arrives" | Alert as soon as it is in stock | Core |
| Lyon: the app, and no more duplicate customers | Voice instead of paper, one customer record | Core |
| €1M a year | About €590k with our assumptions, €185k proven | **Partial, say it honestly** |

## Scope, frozen at 14:00

| Core module | What it does |
|---|---|
| **1. My next stop** | The stop, what to know, one big button to report. AI finds the machine and parts; code applies rates, contract and warranty. QR scan and **one** suggestion for the customer |
| **2. The assistant answers** | "When is he coming?": the real slot. "My display no longer cools": request logged, 3 parts chosen |
| **3. Live activity** | Map of the day. Groups nearby stops, checks parts and skills, flags parts that have arrived |
| **4. Nothing left unchased** | Overdue invoices, quotes and contracts drafted, sorted by money at stake, plus Marion's Monday message |

**Then, in this order**: warranty claims, replacement quotes, job timeline, collection files (always approved by hand), file for Me Dorval, WhatsApp as a second way to report, 3D wall display.

## The first minute on the site

The home page is the app's entrance. One sentence states the leak with its figures (Brévane billed €86 instead of €804.11; €185,000 a year), read from the same data as the film. The one big action is **Take the tour**, eight stops along one repair; three doors (customer, technician, management) stay below for those who want to walk alone. Judges have already seen the film in the video: on the site they get the live product first.

The film lives at `/film`, linked as "Watch the film": 48 seconds, started by one big play button, over a single isometric model of Lyon drawn from the data (no map tile).
It follows one van, LMA, to one repair in Givors on 27 July 2026, and tells it twice: the paper slip names a €718 compressor and Brévane sends an €86 invoice; then the same report through coldflow.ai gives €804.11, waiting for the office's approval.
It ends on the whole day in Lyon (€1,690 never billed, €0 in Paris, which already reports on a phone), every lost stop turning green, then €185k a year and "Open the app".
One picture at a time, with play, pause, a scrubber and six chapters; tapping a stop shows that visit. With reduced motion, without WebGL or on a slow device, the same story is shown as still pictures. See [package S](work-packages/s-demo.md).
Its "Open the app" button leads back to the home page through a short transition drawn from the logo; the old `/app` address redirects there. See [package Q](work-packages/q-app-entrance.md).

## Decisions

**Web page or WhatsApp.** A very simple web page for the technician; WhatsApp only as an optional way to report. A WhatsApp thread mixes route, parts and reports, and the useful
information scrolls away. It can show [three buttons](https://developers.facebook.com/docs/whatsapp/cloud-api/messages/interactive-reply-buttons-messages/) or a
[ten-row list](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/interactive-list-messages.md), not a route that stays current. The page is a link on the home screen: no app store, no password.

**Amazon.** One line in the pitch: "like a delivery driver, they only see their next stop". No more: Amazon also means driver surveillance, the opposite of Marion's "150 families".
No timer, no score, no ranking of technicians.

**Paris app.** Replaced, Lyon first. It cut forgotten invoices from 9.2% to 1.6%, so it stays on until ours does at least as well. It improved neither warranties nor first-visit fixes,
does not track van stock and is not linked to EBP.

**QR code.** Pre-numbered labels, all different, in every van. The technician sticks one at installation or on the next visit, scans it, picks the machine. No campaign, no extra trip.
The technician sees history, warranty, contract, likely parts. The customer sees "Report a problem with this machine" and the next visit, nothing internal. The code is random.
**In the final**, the jury scans a label with their own phones.

**The technician spots, the office sells.** One suggestion per visit, the one that helps the customer most, with its reason, **after** the repair. "Interested" or "Not now"; the office writes the quote.
No price to negotiate, no target.

| Suggestion | When | Visits this week |
|---|---|---:|
| Replacement | 10+ years old, 3+ breakdowns in a year | 13 |
| Win back a contract | Lapsed, never renewed | 11 |
| Contract | 3+ breakdowns in a year, no contract | 72 |
| Leak check | Subject to it, no recent check by us | 62 |

**Leak checks.** Sold, never billed automatically: the customer is legally responsible but ordered nothing. We offer it (€145 Paris, €135 Lyon) when a technician is already in the street.

**Reminders.** Tone follows the case. Chains go through a human. A customer disputing an invoice is never chased automatically.

**Accounting.** A separate connector produces a file ready to import into Sage or EBP. A live link exists through [Chift](https://docs.chift.eu/connectors/accounting/sage100.md) and a local agent:
Sage 100 v7+ on premise, [EBP Gestion Commerciale ELITE 24.2+](https://docs.chift.eu/connectors/invoicing/ebp.md), licence version. Brévane's versions and the price are unknown.
We never say "connected".

**Identity.** All 150 employees already have an ID; Lyon signs with initials. On first use the technician confirms "Is that you, Lucas?". Ambiguous past initials are flagged, never guessed.

## Language

The interface, code and documents are in **English**, for the jury. Brévane's people speak French, so:
- voice works in **French and English**;
- technician and customer pages have an EN / FR switch, English by default;
- customers' original words stay in French, with their translation.

## Known limits

- Time saved by grouping cannot be measured: in the data, mean travel is 48 min whether or not the technician is already nearby. Count trips, not hours.
- Addresses are invented: most map positions are approximate.
- Stock is a 1 December snapshot, and the data is synthetic: part prediction must be re-measured in the field.
- Teams and Outlook are not connected: drafts are shown in the page, and we say so.
