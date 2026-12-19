# G · Follow-ups, Monday message, accounting file

**Folders**: `app/office/`, `app/monday/`, `lib/followups/`, `lib/accounting/`, `scripts/build_followups.py`

## To do
1. **`/office`**: one pile of drafts, most useful first. Approve, edit or dismiss.
   - **Overdue invoices**: tone by lateness and past reminders. Chains and invoices disputed by email are never chased automatically.
   - **Unanswered quotes**: recall the subject, offer a call.
   - **Contracts**: expiring within 90 days or lapsed, renewal at 2026 prices.
   Sentence templates filled with real facts. No AI model needed, and none provides an amount.
   Drafts to customers are in French, with an English version for the jury.
2. **Reported invoices** land there too, ready to approve.
3. **`/monday`**: Marion's message, read in 30 seconds. **Three amounts, three decisions**, each with its calculation one tap away. It reflects what just happened in the demo.
   Written like a message, not a dashboard.
4. **Accounting file**: approved invoice in the column format of the Sage (Paris) or EBP (Lyon: semicolon, decimal comma, French dates) exports. Label: "File for Sage" or "File for EBP". Separate `Connector` interface.
5. Nothing is sent: fictional customers. The page says it once, simply.

## Done when
- [ ] Totals match `scripts/audit_levers.py`: €1.94M overdue incl. VAT, €804k never chased
- [ ] A customer with an open dispute gets no reminder
- [ ] The invoice reported in the demo reaches the office, then the Monday message
- [ ] Both files can be read back with the same functions as the original exports
