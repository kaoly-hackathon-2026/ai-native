"use client";

import type { Invoice, Report, Warranty } from "@/lib/types";
import type { Language } from "@/lib/use-language";

/** What /api/report (package D) answers: what was understood, and the engine's invoice for it. Nothing is saved yet. */
export interface Understood {
  report: Report;
  invoice: Invoice;
}

/** A question the model asked, and the words it was about: the next words answer it. */
export interface Pending {
  transcript: string;
  question: string;
}

export class CallFailed extends Error {
  /** HTTP status, or 0 when the network did not answer. */
  readonly status: number;
  /** The server's own explanation, when it gives one. */
  readonly explanation: string | null;

  constructor(status: number, explanation: string | null) {
    super(explanation ?? (status === 0 ? "offline" : "failed"));
    this.status = status;
    this.explanation = explanation;
  }
}

async function call<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new CallFailed(0, null);
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new CallFailed(response.status, typeof body.error === "string" ? body.error : null);
  return body as T;
}

const json = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** The technician's words, typed or transcribed, about one stop. With `reply`, the words answer that question. */
export const understandReport = (stopId: string, text: string, language: Language, reply: Pending | null) =>
  call<Understood>("/api/report", json({ stopId, text, language, ...(reply ? { reply } : {}) }));

/** Saves the confirmed report; the server calculates the invoice again before saving. */
export const confirmReport = (stopId: string, author: string, report: Report, signature: string | null) =>
  call<unknown>("/api/report", json({ stopId, author, report, ...(signature ? { signature } : {}) }));

/** The manufacturer warranty on the parts of a report, from the engine. */
export const warrantyOf = async (technicianId: string, stopId: string, report: Report) =>
  (
    await call<{ warranty: Warranty | null }>(
      `/route/${encodeURIComponent(technicianId)}/warranty`,
      json({ stopId, machineId: report.machineId, refs: report.parts.map((part) => part.ref) }),
    )
  ).warranty;

export async function transcribe(audio: Blob, language: Language) {
  const form = new FormData();
  form.append("audio", audio);
  form.append("language", language);
  return (await call<{ text: string }>("/api/transcribe", { method: "POST", body: form })).text;
}
