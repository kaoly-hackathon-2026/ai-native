"use client";

import { useSyncExternalStore } from "react";
import { recall, remember } from "./storage";

export type Language = "en" | "fr";

const KEY = "language";
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function read(): Language {
  return recall(KEY) === "fr" ? "fr" : "en";
}

function setLanguage(language: Language) {
  remember(KEY, language);
  document.documentElement.lang = language;
  listeners.forEach((listener) => listener());
}

/** English by default, French on request. Usage: const { t } = useLanguage(); t("Report", "Raconter") */
export function useLanguage() {
  const language = useSyncExternalStore(subscribe, read, () => "en" as const);
  return { language, setLanguage, t: (english: string, french: string) => (language === "fr" ? french : english) };
}
