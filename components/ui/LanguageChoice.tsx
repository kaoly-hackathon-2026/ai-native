"use client";

import { useLanguage, type Language } from "@/lib/use-language";
import { Choice } from "./Choice";

const OPTIONS: { value: Language; text: string }[] = [
  { value: "en", text: "EN" },
  { value: "fr", text: "FR" },
];

export function LanguageChoice() {
  const { language, setLanguage, t } = useLanguage();
  return <Choice label={t("Language", "Langue")} options={OPTIONS} value={language} onChange={setLanguage} />;
}
