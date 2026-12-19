# W · The office: drafts to approve

**Folders**: `app/office/` · **Branch**: `feat/office-drafts` · **Account 3, after [V](v-monday.md)** · **Needs**: nothing
**Suggested**: Fable 5.2, high effort · Read [the shared brief](final-look.md) first.

Quotes, accounting and collections write follow-ups one by one in Outlook today. Here everything is already written: **a person reads one draft, decides, and the next one comes.**

## What goes away

A title, a counter box, then an endless column of identical white cards, each with a large amount. **Write `OfficePile.tsx` again from an empty file**, split into small files in `app/office/`.
Keep everything that calculates and saves: the drafts and their order, the live events (`useLiveEvents("Office")`), approve, edit, dismiss, the accounting files for Sage and EBP, the invoices coming from the technician with the customer's signature.

## The composition

Reference 1: a list with **one row lifted out of it**, and the work shown next to it.

**On a laptop, two parts that overlap, not two equal boxes:**
- **Left, the pile** (about 40%): compact rows, most money first. Each row: an icon tile for its kind (`receipt` invoice from the field, `bell` reminder, `euro` credit note, `doc` quote, `calendar` contract), the customer's name, one line saying what it is, the amount on the right in tabular figures.
  - The selected row is **lifted**: white, larger, shadowed, shifted a few pixels to the right so it reaches over the document. It is the only white row; the others sit on the page colour.
  - A handled row folds to one line with its result as a tag: `kept` "Approved", `kept` "Approved with your changes", plain "Dismissed".
  - Above the pile: the filter by kind (today's five choices), and the count: "150 waiting · 3 handled today" with a thin `<Level>` that fills as the pile goes down.
- **Right, the draft itself, as a sheet of paper** (about 60%): a white document with a letter's layout: who it goes to, the subject, the text as it would be sent, the amount. It is the largest thing on the page. For an invoice from the field: the lines, the total, and the customer's signature with "Signed by the customer at 13:24".
  - Above the text, **why this draft exists**, in tags and one sentence: `lost` "42 days overdue", `wait` "Contract ends on 14 February", `kept` "Signed by the customer", `wait` "To check: machine not identified".
    These are examples of tone: use only the facts each draft already carries, in today's words. Never invent a reason.
  - **Never chased automatically**: a customer disputing an invoice, or a chain, shows a `wait` soft block saying so instead of a reminder. Keep today's rule and words.
- **Bottom of the sheet, fixed**: the black pill **"Approve"**, then "Edit" and "Dismiss" as secondary buttons. After a decision the next row lifts by itself. `play("success")` only once the event is saved.

**On a phone**: the pile alone; tapping a row opens its sheet full screen with the same three buttons fixed at the bottom, and a back arrow.

**Top of the page**: the title "Invoices and reminders", one sentence, the link to Marion's message. And one calm line: **"Nothing is sent: Brévane's customers are fictional. Approved drafts stay here."** It must stay readable.

**The accounting files** (Sage for Paris, EBP for Lyon): one quiet row at the end of the pile with `<IconBadge name="doc">`, saying how many approved invoices each file holds, and its download. Never the word "connected".

## Rules

- Colour says the state of a draft, never its kind: a reminder is not red because it is a reminder.
- Amounts keep their "incl. VAT" or "excl. VAT" exactly as today.
- An error while saving stays visible with its retry; nothing looks approved before it is.
- English only.

## Done when

- [ ] One draft is read, approved, and the next one is ready, without scrolling, at 1440×900
- [ ] Shown: a reminder, a credit note, a renewal, a quote, an invoice from the field with its signature, a customer in dispute, an empty pile after filtering
- [ ] `tests/followups.test.ts` and `tests/accounting.test.ts` green; the flow from a technician's report to the pile still works on the built app
- [ ] Checked at the four sizes; `npm run check` green; one journal line in `ORCHESTRATION.md`
