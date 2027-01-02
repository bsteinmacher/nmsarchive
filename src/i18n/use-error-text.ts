"use client";

import { useTranslations } from "next-intl";
import { parseErrorKey } from "@/i18n/errors";

export function useErrorText() {
  const t = useTranslations("errors");
  return (err: unknown, fallback?: string) => {
    const raw =
      err instanceof Error
        ? err.message
        : typeof err === "string"
          ? err
          : "";
    const parsed = parseErrorKey(raw);
    if (parsed && t.has(parsed.key)) {
      return t(parsed.key, parsed.values);
    }
    if (raw) return raw;
    return fallback ?? "";
  };
}
