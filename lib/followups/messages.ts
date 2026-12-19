// Sentence templates filled with facts. No model writes here, and no amount is computed outside the code.
import type { Language } from "@/lib/use-language";
import type { Plan } from "@/lib/types";
import type { ContractFollowUp, OverdueInvoice, Tone, WaitingQuote } from "./types";

type Text = { french: string; english: string };

/** Plain spaces instead of the narrow ones Intl uses, so that the text stays easy to edit by hand. */
export const money = (amount: number, language: Language) =>
  new Intl.NumberFormat(language === "fr" ? "fr-FR" : "en-GB", { style: "currency", currency: "EUR", trailingZeroDisplay: "stripIfInteger" })
    .format(amount)
    .replace(/[\u202f\u00a0]/g, " ");

/** "5 April 2026", or "5 avril 2026". */
export const dayText = (date: string, language: Language = "en") =>
  new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date));

/** French typography: a non-breaking space before : ? ! and inside « », so that a line never starts with one. */
const frenchSpaces = (text: string) => text.replace(/ ([:?!»])/g, "\u00a0$1").replace(/« /g, "«\u00a0");

const both = (build: (language: Language) => string): Text => ({ french: frenchSpaces(build("fr")), english: build("en") });

const SIGNATURE = { accounts: { fr: "Le service comptable Brévane", en: "Brévane accounts" }, team: { fr: "L'équipe Brévane", en: "The Brévane team" } };
const sign = (language: Language, who: keyof typeof SIGNATURE) =>
  language === "fr" ? `Bien cordialement,\n${SIGNATURE[who].fr}` : `Kind regards,\n${SIGNATURE[who].en}`;

/** The quotes file is in French: each subject is translated once, here. */
export const QUOTE_SUBJECTS: Record<string, string> = {
  "Remplacement équipement": "Equipment replacement",
  "Contrat de maintenance": "Maintenance contract",
  "Réparation lourde": "Major repair",
  "Extension / ajout matériel": "Extension or added equipment",
  "Installation chambre froide / cuisine complète": "Cold room or full kitchen installation",
  "Remplacement vitrine réfrigérée": "Refrigerated display replacement",
  "Remplacement armoire réfrigérée": "Refrigerated cabinet replacement",
  "Remplacement saladette / table réfrigérée": "Refrigerated prep table replacement",
  "Remplacement groupe de condensation": "Condensing unit replacement",
  "Remplacement cellule de refroidissement": "Blast chiller replacement",
  "Remplacement chambre froide négative": "Freezer room replacement",
  "Remplacement chambre froide positive": "Cold room replacement",
};

/** What each plan includes, from the 2026 contract terms. */
const PLAN_INCLUDES: Record<Plan, Record<Language, string>> = {
  Essentiel: { fr: "une visite préventive par an, les déplacements et le contrôle d'étanchéité inclus", en: "one preventive visit a year, travel and leak checks included" },
  Confort: { fr: "deux visites préventives par an, les déplacements et la main d'œuvre inclus", en: "two preventive visits a year, travel and labour included" },
  Premium: { fr: "deux visites préventives par an, les déplacements, la main d'œuvre et les pièces inclus", en: "two preventive visits a year, travel, labour and parts included" },
};

export function reminderText(invoice: OverdueInvoice, tone: Tone, daysLate: number): Text {
  return both((l) => {
    const fr = l === "fr";
    const facts = fr
      ? `la facture ${invoice.number} du ${dayText(invoice.issuedOn, l)}, d'un montant de ${money(invoice.inclVat, l)} TTC`
      : `invoice ${invoice.number} of ${dayText(invoice.issuedOn, l)}, for ${money(invoice.inclVat, l)} incl. VAT`;
    const greeting = fr ? "Bonjour," : "Hello,";
    if (tone === "gentle") {
      const body = fr
        ? `Sauf erreur de notre part, ${facts} était à régler le ${dayText(invoice.dueOn, l)}. Nous n'avons pas encore reçu le règlement.\n\nS'il est déjà parti, merci de ne pas tenir compte de ce message. Sinon, nous vous renvoyons volontiers la facture.`
        : `Unless we are mistaken, ${facts} was due on ${dayText(invoice.dueOn, l)}. We have not received payment yet.\n\nIf it is already on its way, please ignore this message. Otherwise, we will gladly send the invoice again.`;
      return `${greeting}\n\n${body}\n\n${sign(l, "accounts")}`;
    }
    const despite =
      invoice.reminders === 0 ? "" : fr ? (invoice.reminders === 1 ? ", malgré notre relance" : `, malgré nos ${invoice.reminders} relances`) : invoice.reminders === 1 ? ", despite our reminder" : `, despite our ${invoice.reminders} reminders`;
    const late = fr ? `${daysLate} jours après son échéance${despite}` : `${daysLate} days after its due date${despite}`;
    const opening = fr ? `${capitalise(facts)} reste impayée ${late}.` : `${capitalise(facts)} is still unpaid ${late}.`;
    const ask =
      tone === "firm"
        ? fr
          ? "Pouvez-vous nous indiquer la date de règlement prévue ? Si un point de la facture vous pose question, répondez simplement à ce message : nous regardons avec vous."
          : "Could you tell us when you plan to pay? If something on the invoice looks wrong, just reply to this message and we will look at it with you."
        : fr
          ? "Sans règlement ou nouvelle de votre part sous 8 jours, nous devrons transmettre le dossier à notre service recouvrement. Si vous rencontrez une difficulté, appelez-nous : un échéancier est possible."
          : "Without payment or news from you within 8 days, we will have to pass the file to our collections team. If you are facing a difficulty, call us: a payment plan is possible.";
    return `${greeting}\n\n${opening}\n\n${ask}\n\n${sign(l, "accounts")}`;
  });
}

export function quoteText(quote: WaitingQuote): Text {
  return both((l) => {
    const fr = l === "fr";
    const subject = fr ? quote.subject : (QUOTE_SUBJECTS[quote.subject] ?? quote.subject).toLowerCase();
    const visit = quote.jobId ? (fr ? ", suite au passage de notre technicien" : ", after our technician's visit") : "";
    const body = fr
      ? `Le ${dayText(quote.sentOn, l)}${visit}, nous vous avons envoyé notre devis ${quote.id} : « ${subject} », pour ${money(quote.exclVat, l)} HT. Avez-vous pu le regarder ?\n\nSi vous le souhaitez, nous vous appelons cette semaine pour en parler et l'ajuster si besoin. Dites-nous simplement quel moment vous arrange.`
      : `On ${dayText(quote.sentOn, l)}${visit}, we sent you our quote ${quote.id} for ${subject}, ${money(quote.exclVat, l)} excl. VAT. Have you had a chance to look at it?\n\nIf you like, we can call you this week to talk it through and adjust it if needed. Just tell us what time suits you.`;
    return `${fr ? "Bonjour," : "Hello,"}\n\n${body}\n\n${sign(l, "team")}`;
  });
}

export function renewalText(contract: ContractFollowUp, price: number): Text {
  return both((l) => {
    const fr = l === "fr";
    const machines = fr ? `${contract.machines} équipement${contract.machines > 1 ? "s" : ""}` : `${contract.machines} machine${contract.machines > 1 ? "s" : ""}`;
    const body = fr
      ? `Votre contrat de maintenance ${contract.plan} (${contract.id}, ${machines}) prend fin le ${dayText(contract.endsOn, l)}. Il ne se renouvelle pas tout seul : sans votre accord, vos équipements ne seront plus couverts après cette date.\n\nNous vous proposons de le reconduire pour un an au tarif 2026 : ${money(price, l)} HT par an, avec ${PLAN_INCLUDES[contract.plan].fr}. Répondez « oui » à ce message et nous vous envoyons le contrat à signer.`
      : `Your ${contract.plan} maintenance contract (${contract.id}, ${machines}) ends on ${dayText(contract.endsOn, l)}. It does not renew by itself: without your agreement, your machines will no longer be covered after that date.\n\nWe suggest renewing it for a year at 2026 prices: ${money(price, l)} excl. VAT a year, with ${PLAN_INCLUDES[contract.plan].en}. Reply "yes" to this message and we will send you the contract to sign.`;
    return `${fr ? "Bonjour," : "Hello,"}\n\n${body}\n\n${sign(l, "team")}`;
  });
}

export function winBackText(contract: ContractFollowUp, price: number): Text {
  return both((l) => {
    const fr = l === "fr";
    const since =
      contract.visitsSince === 0
        ? ""
        : fr
          ? ` Depuis, nous sommes intervenus ${contract.visitsSince} fois chez vous hors contrat${contract.billedSince > 0 ? `, pour ${money(contract.billedSince, l)} HT` : ""}.`
          : ` Since then, we have come out ${contract.visitsSince === 1 ? "once" : `${contract.visitsSince} times`} without a contract${contract.billedSince > 0 ? `, for ${money(contract.billedSince, l)} excl. VAT` : ""}.`;
    const body = fr
      ? `Votre contrat de maintenance ${contract.plan} s'est arrêté le ${dayText(contract.endsOn, l)}.${since}\n\nLe reprendre coûte ${money(price, l)} HT par an au tarif 2026, avec ${PLAN_INCLUDES[contract.plan].fr}. Voulez-vous que nous vous envoyions la proposition ?`
      : `Your ${contract.plan} maintenance contract ended on ${dayText(contract.endsOn, l)}.${since}\n\nTaking it back costs ${money(price, l)} excl. VAT a year at 2026 prices, with ${PLAN_INCLUDES[contract.plan].en}. Shall we send you the proposal?`;
    return `${fr ? "Bonjour," : "Hello,"}\n\n${body}\n\n${sign(l, "team")}`;
  });
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const INCLUDED: Record<"travel" | "labour" | "parts" | "leak_check", Record<Language, string>> = {
  travel: { fr: "le déplacement", en: "travel" },
  labour: { fr: "la main d'œuvre", en: "labour" },
  parts: { fr: "les pièces", en: "parts" },
  leak_check: { fr: "le contrôle d'étanchéité", en: "the leak check" },
};

const listText = (items: string[], language: Language) =>
  items.length <= 1 ? (items[0] ?? "") : `${items.slice(0, -1).join(", ")} ${language === "fr" ? "et" : "and"} ${items.at(-1)}`;

/** A credit note for a contract customer billed for what the contract includes. Every amount comes from the engine. */
export function creditNoteText(
  note: { invoice: string; plan: Plan; visitDate: string; paid: boolean; invoicedExclVat: number; creditExclVat: number; included: (keyof typeof INCLUDED)[] },
): Text {
  return both((l) => {
    const fr = l === "fr";
    const what = listText(note.included.map((i) => INCLUDED[i][l]), l);
    const rest = money(Math.round((note.invoicedExclVat - note.creditExclVat) * 100) / 100, l);
    const credit = money(note.creditExclVat, l);
    const creditTtc = money(Math.round(note.creditExclVat * 120) / 100, l);
    if (fr) {
      const after = note.paid
        ? "Il sera déduit de votre prochaine facture, ou remboursé si vous le préférez."
        : note.invoicedExclVat - note.creditExclVat < 0.01
          ? "Cette facture est donc soldée : vous n'avez rien à régler."
          : `Il ne reste donc que ${rest} HT à régler sur cette facture.`;
      return `Bonjour,\n\nVotre contrat ${note.plan} inclut ${what}. Par erreur, notre facture ${note.invoice}, pour la visite du ${dayText(note.visitDate, l)}, ne l'a pas appliqué.\n\nVoici un avoir de ${credit} HT (${creditTtc} TTC). ${after}\n\nToutes nos excuses pour cette erreur.\n\n${sign(l, "accounts")}`;
    }
    const after = note.paid
      ? "It will come off your next invoice, or be refunded if you prefer."
      : note.invoicedExclVat - note.creditExclVat < 0.01
        ? "This invoice is therefore settled: there is nothing to pay."
        : `Only ${rest} excl. VAT is left to pay on this invoice.`;
    return `Hello,\n\nYour ${note.plan} contract includes ${what}. By mistake, our invoice ${note.invoice}, for the visit of ${dayText(note.visitDate, l)}, did not apply it.\n\nHere is a credit note for ${credit} excl. VAT (${creditTtc} incl. VAT). ${after}\n\nOur apologies for this mistake.\n\n${sign(l, "accounts")}`;
  });
}
