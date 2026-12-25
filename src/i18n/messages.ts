import {
  fallbackLocale,
  namespaces,
  type Locale,
  type MessageNamespace,
} from "@/i18n/locales";

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

export function deepMerge(base: JsonObject, overlay: JsonObject): JsonObject {
  const out: JsonObject = { ...base };
  for (const [key, value] of Object.entries(overlay)) {
    const current = out[key];
    if (isObject(current) && isObject(value)) {
      out[key] = deepMerge(current, value);
    } else {
      out[key] = value;
    }
  }
  return out;
}

async function importNamespace(
  locale: Locale,
  ns: MessageNamespace,
): Promise<JsonObject> {
  const loaded = (await import(`../../messages/${locale}/${ns}.json`)) as {
    default: JsonObject;
  };
  return loaded.default;
}

export async function loadMessages(locale: Locale): Promise<JsonObject> {
  const fallback: JsonObject = {};
  const overlay: JsonObject = {};
  for (const ns of namespaces) {
    fallback[ns] = await importNamespace(fallbackLocale, ns);
    overlay[ns] =
      locale === fallbackLocale
        ? fallback[ns]
        : await importNamespace(locale, ns);
  }
  return locale === fallbackLocale ? fallback : deepMerge(fallback, overlay);
}
