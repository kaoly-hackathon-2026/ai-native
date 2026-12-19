# Key figures

Single reference for the pitch, the video, the README and the interface, most important first.
Everything comes from Brévane's exports unless stated otherwise. **Never round up, never invent another one.**

**Reliability**: ✅ measured · 🟡 measured, say it with its caveat · 🔶 our estimate or assumption

## 1. The five to remember

| # | Figure | Ready-to-say line | What it supports | | Source |
|---|---|---|---|---|---|
| 1 | **€718 fitted, €86 billed** | "A technician replaces a €718 compressor. Brévane sends an €86 invoice." Job LY26-3228, Self Les Glycines Nord 46; €804.11 excl. VAT was owed | Report by voice | ✅ | `audit_losses.py` |
| 2 | **€185k a year** | "€185,000 of finished work never gets billed, every year." Lyon 74, Paris 48, forgotten parts 63 | The whole project | ✅ | `audit_levers.py`, H |
| 3 | **46% of Lyon visits** | "In Lyon, almost one visit in two does not say which machine was repaired." Paris: 5%. Total: 3,809 visits a year | QR code on every machine | ✅ | `qr_and_sales.py` |
| 4 | **68%** | "Two times out of three, the customer's own words are enough to predict the right part." In our top 3, on 1,535 breakdowns stuck for a missing part that the model had never seen | Phone assistant, parts to load | 🟡 synthetic data, and the part must be in stock | `predict_part.py` |
| 5 | **9.2% → 1.6%** | "When Paris moved from paper to an app, forgotten invoices fell more than fivefold." | "Technicians do use a tool that helps them" | 🟡 before/after, other causes possible | `audit_levers.py`, A |

## 2. By product idea

### Technician screen
| Figure | What to say | | Source |
|---|---|---|---|
| 1 day vs 15-16 days | Median time from visit to invoice, Paris app vs Lyon paper | ✅ | `audit_losses.py`, 3 |
| 600 jobs, €121k | Part written down by the technician, missing from the invoice, Lyon, 22.5 months | ✅ | `audit_losses.py`, 4b |
| 8.6% | Billable visits never invoiced in Lyon | ✅ | `audit_levers.py`, A |
| 22% | Lyon jobs signed with initials shared by two technicians | ✅ | `audit_levers.py`, G |
| 111 requests in 24 months, under 0.5% | Use of the Paris customer portal: "yet another tool nobody opens" | ✅ | `interventions_idf.csv`, `canal` |
| 30% | Answered after-sales calls with no reason logged: "too many clicks" | ✅ | `call_center_load.py` |

### The replayed day
| Figure | What to say | | Source |
|---|---|---|---|
| **€1,690 on 27 July 2026** | Finished work never billed that day: 106 visits, 28 named technicians, including the €718 compressor. The average weekday is about €770: never present this one as typical | ✅ chosen day | `build_replay.py` (package K) |

### Before the van leaves
| Figure | What to say | | Source |
|---|---|---|---|
| **23 of 75** | Paris return visits scheduled for 1-5 December whose repair an earlier return already reported as done. 15 of those earlier returns were invoiced. Lyon does not link a return to its job: Paris only | ✅ the report names the same part | `build_trip_checks.py` (package M) |

### QR code
| Figure | What to say | | Source |
|---|---|---|---|
| 44% of machines | Seen within 12 months, so labelled with no extra trip. A minimum: 46% of Lyon visits are not linked to a machine | ✅ | `qr_and_sales.py` |
| 28,580 machines, 856 with no installation date | No date, no verifiable warranty | ✅ | `qr_and_sales.py` |
| 96% | Customers with two machines or more: knowing which one matters | ✅ | `qr_and_sales.py` |

### The technician spots, the office sells
| Figure | What to say | | Source |
|---|---|---|---|
| **40% vs 33%** | Quotes born from a visit are signed more often | 🟡 correlation | `qr_and_sales.py` |
| **1 visit in 100** | 275 quotes for 26,292 completed visits in a year | ✅ | `qr_and_sales.py` |
| 88 of 190 visits | Have a good reason to suggest something, 1-5 December, leak checks excluded | ✅ by our rules | `qr_and_sales.py` |
| €7,573 vs about €5,260 | Median quote born from a visit, vs an inbound request | 🟡 correlation | `qr_and_sales.py` |
| 671 machines | 3+ breakdowns in a year, median age 15. 420 sit with customers who got no works quote | ✅ | `hidden_findings.py`, 4 |

### Phone assistant
| Figure | What to say | | Source |
|---|---|---|---|
| **32%** | Calls lost on Mondays from 8 to 10 am, 15% on average | ✅ | `audit_losses.py`, 10 |
| **31 December** | The call centre's temp leaves; renewal was refused | ✅ | email "Recrutements plateau et ADV : refusés" |
| 41% | "When is the technician coming?" among calls with a specific reason | 🟡 excludes "other" and blanks | `call_center_load.py` |
| 44% | Lost calls followed by another call within the hour | ✅ | `call_center_load.py` |
| Up to 1.5 jobs | About 2,400 hours a year. Marion asks for two: say so | 🔶 durations declared in interviews | `call_center_load.py`, interviews |
| 73% vs 15% | Right part in the top 3, all part breakdowns, vs always suggesting the most common | 🟡 synthetic data | `predict_part.py` |

### Routes and parts
| Figure | What to say | | Source |
|---|---|---|---|
| **24 of 43** | Visits "waiting for a part" whose part is already in the company, 9 of the 17 urgent ones: 14 in their branch's warehouse, 3 in the other branch's, 7 in another technician's van of the same branch; 19 nowhere. Rule: returns already scheduled are served first, then P1, P2, P3; one unit serves one visit; a van only gives what it holds above its kit target. The activity view shows the same 24, naming the colleague whose van gives the part; 17 of them are in a warehouse | ✅ 1 December snapshot | `hidden_findings.py`, 1 |
| **80%** | Visits in a postcode another technician visits the same day | ✅ | `hidden_findings.py`, 2 |
| 175 of 190 | Stops this week that share their postcode with another | ✅ | `hidden_findings.py`, 2 |
| 1 in 4 | Breakdown visits stopped by a missing part. Fixed first time: 69% Paris, 68% Lyon | ✅ | `audit_losses.py`, 4 |
| 5,705 return visits, €285k | Time spent on returns per year, at most €103k avoidable | 🟡 time, not cash | `audit_levers.py`, B |
| 26 of 378 references | Cover half of the missing parts | ✅ | `audit_losses.py`, 4 |

### Follow-ups and contracts
| Figure | What to say | | Source |
|---|---|---|---|
| **€804k incl. VAT** | Overdue invoices with no recorded reminder, out of €1.94M overdue. Paris alone: €645k | ✅ cash, not profit | `audit_levers.py`, D; `hidden_findings.py`, 8 |
| €1.24M of €1.89M | Paris unpaid invoices with no reminder that are not due yet: never say "€1.9M never chased" | ✅ | `hidden_findings.py`, 8 |
| **1,472 invoices, €355k** | Paris invoices under €500 incl. VAT that are overdue, out of 2,361 unpaid (€575k). 605 of them, €145k, never got a reminder | ✅ | `hidden_findings.py`, 8 |
| **102 vs 35 days** | Median time to pay, Paris invoices of customers with a chain name vs independents. Paris only: Lyon has no chain field | ✅ | `hidden_findings.py`, 8 |
| **0 follow-ups** | Found in 1,946 emails sent from the quotes mailbox | 🟡 emails only | `hidden_findings.py`, 5 |
| €12.5M | Unanswered quotes in 12 months | 🟡 quoted, not lost | `audit_levers.py`, F |
| 42% vs 24% | Quotes signed when sent within 2 days vs after 20 days | 🟡 correlation | `audit_losses.py`, 7 |
| 80 contracts, €106k a year | Expire within 90 days | ✅ | `audit_losses.py`, 6 |
| **223 of 508, €306k a year** | Contracts on the 2023 model, renewed only if the customer signs, that lapsed: 44%. Tacit contracts lose fewer, by cancellation: 129 of 1,167, 11%. The renewal drafts in the office answer it | ✅ | `hidden_findings.py`, 7 |
| 97 contracts, €127k a year | Lapsed in 2026, after 109 in 2025 | ✅ | `hidden_findings.py`, 7 |
| 0.92 vs 1.21 | Preventive visits per year of contract, Paris lapsed vs active contracts. No preventive visit at all from December to February | 🟡 correlation, Paris only | `hidden_findings.py`, 7 |
| 131 contracts, €131k a year | Paris contracts without a single preventive visit in a year | ✅ | `hidden_findings.py`, 3 |
| 38% vs 91% | Lapsed vs renewed contracts with a proposal found by email | 🟡 emails only | `audit_levers.py`, E |
| **66 of 2,012 reminders, €879k** | Installation and deposit invoices: 51% of the money the reminders cover (€878,730 of €1,714,568 incl. VAT). 29 of them, €368k, never got a reminder | ✅ | `build_followups.py` |
| 72 invoices, 48% | All overdue installation and deposit invoices, disputes and chains included: €927,729 of €1.94M. 32 never chased | ✅ | `build_followups.py` |

### Credit notes
| Figure | What to say | | Source |
|---|---|---|---|
| **353 invoices, €50,244** | Contract customers billed for travel, labour or parts their contract includes, 24 months excl. VAT. Lyon 339, Paris 14. Each credit is the invoice minus what `calculateInvoice` says was owed: the engine gives €50,243.69, the script €50,243.70 | ✅ | `build_followups.py`, `audit_losses.py`, 2 |
| **0 credit notes** | Issued by Brévane in 24 months of Sage and EBP exports, against 421 dispute emails to the accounts mailbox | ✅ | `build_followups.py` |
| 182 of 353 | Overcharged invoices the customer complained about by email. 41 are still unpaid: they get a credit note, not a reminder | ✅ | `build_followups.py` |

### Warranties and checks
| Figure | What to say | | Source |
|---|---|---|---|
| 70% | Eligible warranties never claimed: 161 of 230, €37k in two years | ✅ | `audit_losses.py`, 5 |
| 18 cases, €4.7k | Still within the 60-day window | ✅ | `audit_losses.py`, 5 |
| **€658,845 a year at most** | Leak checks owed by machines without a contract: 4,112 of the 5,424 machines subject, at €145 Paris, €135 Lyon, twice a year above 50 t CO₂e (QHSE memo). At least: 37% of Lyon fluorinated machines have no charge on record | 🔶 ceiling, never a gain | `audit_losses.py`, 9 |
| **302 contract machines** | Leak check overdue although the contract includes it: 258 Paris, 44 Lyon. At least, same Lyon caveat | 🟡 legal and contractual risk, not a gain | `audit_losses.py`, 9 |
| 1,117 R404A machines | At 40 t CO₂e or more. EU Regulation 2024/573 on F-gases, Article 13(3), forbids servicing them with new gas of GWP 2,500 or more; reclaimed or recycled gas stays allowed until 1 January 2030. A pipeline of replacement quotes, no amount. At least, same Lyon caveat | 🟡 the rule is the EU regulation, not Brévane's memo | `audit_losses.py`, 9 |

## 3. Company context

- 150 staff, 5,259 customers, 62 vans, 2 branches never merged (organizers).
- 2025: €13.08M revenue, **−€410k**. 2026 forecast: €14.15M, **−€660k**.
- From 2024 to 2026 revenue grows by €1.94M and costs by €2.09M: **the more Brévane sells, the more it loses**.
- Marion's target: €1M better result per year. No hiring, no firing, under €10k capex without approval.
- Our answer: **€185k proven, about €590k** with cautious assumptions 🔶. We do not promise the million.
- Our price: **€13 per technician per month**, €9,672 for the whole first year with 62 technicians, setup included. Costs and margin: [`video/pricing.md`](video/pricing.md).
- The current app costs €39 per technician per month: €2,418 a month for 62 technicians at the same assumed price 🔶.

## 4. What people say vs what the data shows

From `scripts/audit_beliefs.py`, which checks each quote against its interview in `data/context-en/entretiens/`.

| Who, interview | They say | The exports say | |
|---|---|---|---|
| Marion, `01` | "I'm sure we bill everything we do." | 609 billable visits with no invoice six weeks later, €185k in a year | ✅ |
| CFO, `02` | "Our DSO is around 50 days." | 67 days: unpaid on 1 Dec 2026 over 12 months of invoicing, incl. VAT | 🟡 our method |
| Paris dispatcher, `06` | "On the first visit we fix 9 breakdowns out of 10." | 69% Paris, 68% Lyon | ✅ |
| Lyon branch director, `15` | "We have half as many return visits as Paris." | 36 return visits per 100 breakdowns in Lyon, 34 in Paris, last 12 months | ✅ |
| Warranty buyer, `10` | "I feel like we miss half of them." | Worse: 70%, 161 of 230 eligible parts never claimed | ✅ |
| Collections officer, `11` | "I follow up on the large amounts first." | 42% of the 80 overdue invoices above €5,000 have no reminder, as many as below €300 | ✅ |
| Lyon dispatcher, `07` | "We sometimes bill the call-out fee to Confort customers and they complain." | 339 Lyon invoices, and 0 credit notes issued | ✅ |
| Sales | "Quotes go out in 48 hours" | 5 to 7 days, median | ✅ `audit_losses.py`, 7 |

## 5. Do not use

| Figure | Why |
|---|---|
| €14.2M and −€410k in the same year (slides) | The accounts disagree: two years mixed up |
| €250k or €473k lost per year | €473k covers 22.5 months, partly before the Paris app |
| €437k or €635k not billed | Gross, before matching invoices without a reference |
| "50% of Lyon visits" | It is 46% |
| €565k of late-payment fees | Theoretical and harsh on customers |
| Hours or kilometres saved by routing | Not measurable in this data |
| "AI replaces two people" | Our estimate is 1.5 jobs at most, and nobody leaves |
| "€1.9M never chased" | €1.24M of the €1.89M Paris unpaid with no reminder is not due yet. Overdue and never chased: €645k Paris, €804k both sites |
| 0.98 vs 2.23 preventive visits, lapsed vs active contracts | Active contracts lived longer in the export: per year of contract it is 0.92 vs 1.21, and still a correlation |
| "Tacit contracts lost none" | They lose fewer: 11%, by cancellation, against 44% lapsed on the 2023 model |

## 6. Data traps we handle

| Trap | What we do | | Source |
|---|---|---|---|
| 37 SIRET numbers | In both the Paris and the Lyon customer files: the same customer created once per branch. Never add the two files up as distinct customers | ✅ | `hidden_findings.py`, 9; `audit_levers.py`, G |
| 3,083 decimal commas | `charge_kg` in `parc_equipements.csv`, all in Lyon: every Lyon charge with decimals uses a comma, the other Lyon rows are blank or 0. `to_number()` reads both | ✅ | `hidden_findings.py`, 9 |
| 50 of 160 employees | Share their initials with someone. Among active Lyon technicians, the only ones who sign with initials, it is two pairs: LMA and DDE | ✅ | `hidden_findings.py`, 9 |
| 10 leavers, 32 of 35 | Leavers in the two years before the export, all technicians. The Inoxa portal credentials left with an employee in 2024, who is not even in the HR file; 32 of the 35 Inoxa parts under warranty were never claimed, against 161 of 230 for all brands | ✅ | `hidden_findings.py`, 10; `garanties_fabricants.md` |
