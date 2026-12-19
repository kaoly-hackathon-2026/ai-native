# C · Technician screen and QR code

**Folders**: `app/route/`, `app/m/`, `app/labels/`, `components/technician/`
**The screen the jury will remember.** Start with the structure if the mood board is not there yet.

## To do
1. **`/route/[technicianId]`**, for a phone held in one cold hand:
   - current stop: customer, address (opens directions), machine, problem in the customer's words, part to bring;
   - one big **Report** button: tap, speak, tap. "Type instead" stays discreet but always there;
   - a **Scan** button; stops left at the bottom. Nothing else.
2. **After reporting**: what was understood in one sentence, the invoice line by line with reasons, what the contract covers, the warranty if any.
   Fix with one tap, then "Looks right". If a question comes back, it shows alone, large.
3. **Then one suggestion for the customer**: "Interested" or "Not now". Then the next stop.
4. **`/m/[token]`**, opened by the phone's own camera:
   - customer: "Report a problem with this machine" and the next visit. **No price, history or internal ID, including in the page source**;
   - technician: history, warranty left, contract, likely parts and where they are;
   - in the demo, a visible switch "Customer / Technician" lets a judge see both. The technician view asks the server only once chosen.
5. **`/labels`**: printable sheet. Large QR code, "Trouble with this machine? Scan me."
6. Microphone refused, no network, failed answer: a simple message, and **the recording is not lost**.
7. EN / FR switch.

## Done when
- [ ] The full loop works on a real phone for PLAN-2026-0012 and PLAN-2026-0064, by voice and by text
- [ ] An iPhone and an Android open the right machine from the label
- [ ] Readable at arm's length, 44 px targets, no horizontal scroll at 390 px
- [ ] No timer, score or technical word on screen
