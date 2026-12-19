import type { Connector } from "./connector";

const CRLF = "\r\n";
const BOM = "\uFEFF";

/** Neither export ever quotes a field: a separator inside a value is replaced rather than escaped. */
const clean = (value: string, separator: string) => value.replaceAll(separator, " ").replace(/[\r\n]+/g, " ");

/** Each line as a lookup by column name. A missing column is an error, not an empty value. */
function table(file: string, separator: string): ((column: string) => string)[] {
  const [header = "", ...lines] = file.replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  const columns = header.split(separator);
  return lines.map((line) => {
    const values = line.split(separator);
    return (column) => {
      const i = columns.indexOf(column);
      if (i < 0) throw new Error(`Column ${column} is missing`);
      return values[i] ?? "";
    };
  });
}

const rounded = (n: number) => Math.round(n * 100) / 100;

/** Python's float repr, as in the Sage export: 217.0, 43.4, 145.34. */
function pythonFloat(n: number): string {
  const text = String(rounded(n));
  return text.includes(".") ? text : `${text}.0`;
}

/** EBP's French number: 1 140,00. */
function frenchNumber(n: number): string {
  const [whole = "0", decimals = "00"] = rounded(n).toFixed(2).split(".");
  return `${whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ")},${decimals}`;
}
const readFrenchNumber = (text: string) => Number(text.replace(/[\s\u00a0\u202f]/g, "").replace(",", "."));

/** 01/12/2026 from 2026-12-01. */
const frenchDate = (date: string) => date.split("-").reverse().join("/");

/** EBP mixes 01/12/2026 and 01/12/26. */
function readFrenchDate(text: string): string {
  const [day = "", month = "", year = ""] = text.split("/");
  return `${year.length === 2 ? `20${year}` : year}-${month}-${day}`;
}

const SAGE_COLUMNS = ["numero", "date_facture", "client_ref", "client_libelle", "nature", "intervention_id", "contrat_id", "montant_ht", "tva", "montant_ttc", "date_echeance", "date_reglement", "nb_relances"];

/** Paris: Sage, like finance/factures_idf_sage.csv. Comma, ISO dates, decimal point. */
export const sage: Connector = {
  software: "Sage",
  branch: "Paris",
  label: "File for Sage",
  fileName: (rows) => `coldflow-sage-${rows.map((row) => row.number).join("_")}.csv`,
  write: (rows) =>
    [
      SAGE_COLUMNS.join(","),
      ...rows.map((row) =>
        [
          row.number,
          row.issuedOn,
          row.customerId,
          row.customerLabel,
          row.nature,
          row.jobId,
          row.contractId,
          pythonFloat(row.exclVat),
          pythonFloat(row.vat),
          pythonFloat(row.inclVat),
          row.dueOn,
          row.paidOn ?? "",
          String(row.reminders),
        ]
          .map((value) => clean(value, ","))
          .join(","),
      ),
    ].join(CRLF) + CRLF,
  read: (file) =>
    table(file, ",").map((r) => ({
      number: r("numero"),
      issuedOn: r("date_facture"),
      customerId: r("client_ref"),
      customerLabel: r("client_libelle"),
      nature: r("nature"),
      jobId: r("intervention_id"),
      contractId: r("contrat_id"),
      exclVat: Number(r("montant_ht")),
      vat: Number(r("tva")),
      inclVat: Number(r("montant_ttc")),
      dueOn: r("date_echeance"),
      paidOn: r("date_reglement") || null,
      reminders: Number(r("nb_relances") || 0),
    })),
};

const EBP_COLUMNS = ["N° pièce", "Date", "Code client", "Nature", "Réf. bon", "Total HT", "Total TTC", "Echéance", "Réglée le", "Relances"];

/** Lyon: EBP, like finance/factures_lyon_ebp.csv. Semicolon, UTF-8 BOM, decimal comma, French dates, capitals. */
export const ebp: Connector = {
  software: "EBP",
  branch: "Lyon",
  label: "File for EBP",
  fileName: (rows) => `coldflow-ebp-${rows.map((row) => row.number).join("_")}.csv`,
  write: (rows) =>
    BOM +
    [
      EBP_COLUMNS.join(";"),
      ...rows.map((row) =>
        [
          row.number,
          frenchDate(row.issuedOn),
          row.customerId,
          row.nature.toUpperCase(),
          row.jobId,
          frenchNumber(row.exclVat),
          frenchNumber(row.inclVat),
          frenchDate(row.dueOn),
          row.paidOn ? frenchDate(row.paidOn) : "",
          row.reminders ? String(row.reminders) : "",
        ]
          .map((value) => clean(value, ";"))
          .join(";"),
      ),
    ].join(CRLF) +
    CRLF,
  read: (file) =>
    table(file, ";").map((r) => {
      const exclVat = readFrenchNumber(r("Total HT"));
      const inclVat = readFrenchNumber(r("Total TTC"));
      return {
        number: r("N° pièce"),
        issuedOn: readFrenchDate(r("Date")),
        customerId: r("Code client"),
        customerLabel: "",
        nature: r("Nature").toLowerCase(),
        jobId: r("Réf. bon"),
        contractId: "",
        exclVat,
        vat: rounded(inclVat - exclVat),
        inclVat,
        dueOn: readFrenchDate(r("Echéance")),
        paidOn: r("Réglée le") ? readFrenchDate(r("Réglée le")) : null,
        reminders: Number(r("Relances") || 0),
      };
    }),
};
