/** Who does what, in the order a visit goes through the system. Shown on /proof and kept in step with docs/architecture.md. */
export interface Step {
  step: string;
  by: "AI" | "Code";
  reads: string;
  writes: string;
  person: string;
}

export const STEPS: Step[] = [
  { step: "Translate the customer's words", by: "AI", reads: "The French symptom typed by the customer", writes: "The same words in English, for the screen", person: "Nobody: it only helps reading" },
  { step: "Listen", by: "AI", reads: "The technician's voice", writes: "The words, as text", person: "The technician reads them next" },
  { step: "Understand", by: "AI", reads: "Those words, the visit, the customer's machines", writes: "A draft report: machine, result, time spent, parts named", person: "The technician confirms or corrects it" },
  { step: "Ask what is missing", by: "Code", reads: "The draft report", writes: "At most one question", person: "The technician answers" },
  { step: "Price the visit", by: "Code", reads: "The report, rates, contract, parts prices", writes: "An invoice draft and what a person must check", person: "The office approves it. Nothing is sent" },
  { step: "Check the warranty", by: "Code", reads: "Machine age, brand, part family", writes: "Covered or not, with the reason", person: "The office files the claim" },
  { step: "Suggest one thing", by: "Code", reads: "The machine's breakdowns and age, the customer's contracts", writes: "One suggestion, or none", person: "The customer answers the technician" },
  { step: "Save the report", by: "Code", reads: "The confirmed report", writes: "One line in the live log", person: "The technician confirmed it" },
  { step: "Check our numbers", by: "Code", reads: "300 real invoices and the files the server holds", writes: "Nothing: this page", person: "You, by pressing the button" },
];
