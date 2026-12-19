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
| Marion | Outlook, 120 emails a day | **One page on Monday: what ran alone, what waits for her, what to decide** | Consolidating figures |

Accounting stays in Sage and EBP. Adoption is measured by the share of visits reported the same day, not by logins.

## What Brévane asks for, and our answer

| Demand | Answer | Status |
|---|---|---|
| Marion: "tell me where we lose money, with a number, and what I do on Monday" | Her page: what ran alone, what waits for her yes, three decisions with their amount | Core |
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
| **2. The assistant answers** | "When is he coming?": the real slot. "My display no longer cools": request logged on one card, 3 parts chosen |
| **3. Live activity** | Map of the day. Groups nearby stops, checks parts and skills, flags parts that have arrived |
| **4. Nothing left unchased** | Overdue invoices, quotes and contracts drafted, sorted by money at stake, plus Marion's page |

**Then, in this order**: warranty claims, replacement quotes, job timeline, collection files (always approved by hand), file for Me Dorval, WhatsApp as a second way to report, 3D wall display.

## The first minute on the site

The home page is the app's entrance. One sentence states the leak (Brévane billed €86 instead of €804.11; €185,000 a year), read from the film's own facts. The one big action is **Take the tour**; three doors stay below for those who want to walk alone. Judges have already seen the film in the video: on the site they get the live product first.

The film lives at `/film`, linked as "Watch the film": 57 seconds that start by themselves, **one breakdown, from the call to the cash**. It is a real job, `LY26-3228`, in Givors on 27 July 2026, told in six beats over an isometric model drawn from the data:
the customer calls, the part is loaded, the technician repairs, the code prices it (€86 sent by Brévane, €804.11 owed), the office approves, Marion reads her Monday. A log beside it says who acts, tagged AI, Code or A person.
Pause, skip and six chapters stay on screen; with reduced motion or without WebGL the same story is one still page. The call, the slip and Brévane's invoice are the job's own records; the coldflow.ai steps show how the same job would run, and the page says so.

It ends on "Take the tour": eight stops across the real pages, one thing lit at a time, from the call to Marion's page. "Explore alone" opens the home page; the old `/app` address redirects there.

## Who opens what

The home page has three doors: the customer, the technician, the management. The management door opens Marion's page, and its map of what runs opens every other desk.

| Who | Page | What they find |
|---|---|---|
| Customer | `/call` | The real slot, or a breakdown logged on one card: machine, symptom, since when, access, likely parts |
| Technician | `/route/E097` | The day as a strip with a van that moves at each report, the next stop, one big button |
| Marion, CEO | `/monday` | Three lanes, her three decisions, the map of what runs |
| Chief Financial Officer | `/office?desk=finance` | Invoices from the field, reminders, credit notes, the Sage and EBP files |
| Sales Director | `/office?desk=sales` | Quotes to chase, contracts ending, suggestions accepted on site |
| Operations Director | `/activity` | The day's visits, trips to group, breakdowns to book |
| Logistics manager | `/logistics` | What to put in each van, what to move, what to order |

**The three lanes** are the same on Marion's page, the office and logistics: done by coldflow.ai, for you to approve, for you to do.

Not built: ordering or moving a part from `/logistics` (it lists, a person acts), the map of the technician's own day, and opening `/activity` directly on Lyon.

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
