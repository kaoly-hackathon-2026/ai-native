"use client";

import type { Invoice, Report, Suggestion, Warranty } from "@/lib/types";

/**
 * What /api/report (package D) answers: what was understood, and what the engine (package B) calculated from it.
 * Nothing is saved until the technician confirms.
 */
export interface ReportResult {
  report: Report;
  invoice: Invoice;
  warranty: Warranty | null;
  suggestion: Suggestion | null;
}

export class CallFailed extends Error {}

async function call<T>(url: string, init: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch {
    throw new CallFailed("offline");
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new CallFailed(typeof body.error === "string" ? body.error : "failed");
  return body as T;
}

const json = (body: unknown): RequestInit => ({ method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/** The technician's words, typed or transcribed, about one stop. An answer to a question is sent with the words before it. */
export const understandReport = (stopId: string, text: string) => call<ReportResult>("/api/report", json({ stopId, text }));

/** Saves the confirmed report; the server calculates the invoice again before saving. */
export const confirmReport = (stopId: string, report: Report) => call<unknown>("/api/report", json({ stopId, report, confirm: true }));

export async function transcribe(audio: Blob, language: "en" | "fr") {
  const form = new FormData();
  form.append("audio", audio);
  form.append("language", language);
  return (await call<{ text: string }>("/api/transcribe", { method: "POST", body: form })).text;
}
