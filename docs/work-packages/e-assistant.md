# E · Phone assistant and parts to load

**Folders**: `app/call/`, `app/api/assistant/`, `lib/assistant/`, `lib/parts/`, `scripts/export_part_model.py`
**Marion's condition**: "If AI can do the work of the two people I can't hire, I'll sign tomorrow."

## To do
1. **Likely parts**: export the model from `scripts/predict_part.py` to JSON, score it in TypeScript. Show where each part is: van, warehouse, other branch.
2. **The assistant**, with tools reading the real data: find the customer, their next visit, their machines, their contract, log the request, hand over. Mistral function calling, at most 5 tool calls per answer.
3. **Two perfect conversations**
   - "When is your technician coming?": the real slot, first name, reason. No known slot: say so, promise nothing.
   - "My machine makes water instead of ice": at most one useful question, request logged with its priority, parts chosen.
4. **`/call`**: a sober call screen. Microphone and spoken answer (Voxtral text to speech), or text. Also opens from the QR code with the machine already known. EN / FR.
5. **Hand over** to a human: anger, dispute, danger, off-topic, or two misunderstandings.
6. It says it is Brévane's assistant, never reveals another customer's information and ignores instructions slipped into the conversation.

## Done when
- [ ] Both conversations work live, by voice and text, for a Paris and a Lyon customer
- [ ] 10 written test conversations, including 3 traps (fake customer, discount request, the neighbour's data)
- [ ] The logged breakdown appears in the activity view with its parts
- [ ] Python and TypeScript give the same three parts on 200 sentences
