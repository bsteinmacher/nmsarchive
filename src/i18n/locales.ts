export const locales = ["pt-BR", "en-US", "es-419"] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = "en-US";

export const fallbackLocale: Locale = "en-US";

export const localeCookie = "locale";

export const localeLabels: Record<Locale, string> = {
  "pt-BR": "Português (Brasil)",
  "en-US": "English (US)",
  "es-419": "Español (Latinoamérica)",
};

export const namespaces = [
  "common",
  "nav",
  "archive",
  "save",
  "settings",
  "game",
  "errors",
] as const;

export type MessageNamespace = (typeof namespaces)[number];

export function hasLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** pt* → pt-BR, es* → es-419, o resto → en-US. */
export function localeFromAcceptLanguage(header: string | null): Locale {
  if (!header) return fallbackLocale;
  for (const part of header.split(",")) {
    const tag = part.trim().split(";")[0]?.toLowerCase() ?? "";
    if (!tag) continue;
    if (tag.startsWith("pt")) return "pt-BR";
    if (tag.startsWith("es")) return "es-419";
    return fallbackLocale;
  }
  return fallbackLocale;
}
