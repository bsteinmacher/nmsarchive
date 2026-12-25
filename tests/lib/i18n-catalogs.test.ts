import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { fallbackLocale, locales, namespaces } from "@/i18n/locales";
import { localeFromAcceptLanguage } from "@/i18n/locales";
import { deepMerge } from "@/i18n/messages";
import { errorKey, parseErrorKey } from "@/i18n/errors";

const ROOT = path.join(process.cwd(), "messages");

type Json = Record<string, unknown>;

function load(locale: string, ns: string): Json {
  return JSON.parse(
    readFileSync(path.join(ROOT, locale, `${ns}.json`), "utf8"),
  ) as Json;
}

function flatten(value: unknown, prefix = ""): Map<string, string> {
  const out = new Map<string, string>();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, nested] of Object.entries(value as Json)) {
      const next = prefix ? `${prefix}.${key}` : key;
      for (const [flatKey, flatValue] of flatten(nested, next)) {
        out.set(flatKey, flatValue);
      }
    }
    return out;
  }
  out.set(prefix, String(value ?? ""));
  return out;
}

function placeholders(text: string): string[] {
  return [...text.matchAll(/\{([a-zA-Z0-9_]+)(?:,[^}]*)?\}/g)]
    .map((match) => match[1]!)
    .sort();
}

describe("i18n catalogs", () => {
  it("tem os namespaces em cada locale", () => {
    for (const locale of locales) {
      const files = readdirSync(path.join(ROOT, locale)).filter((name) =>
        name.endsWith(".json"),
      );
      expect(files.sort()).toEqual(
        [...namespaces].map((ns) => `${ns}.json`).sort(),
      );
    }
  });

  it("repete as chaves e os placeholders do fallback", () => {
    for (const ns of namespaces) {
      const fallback = flatten(load(fallbackLocale, ns));
      for (const locale of locales) {
        const current = flatten(load(locale, ns));
        expect([...current.keys()].sort()).toEqual([...fallback.keys()].sort());
        for (const [key, text] of fallback) {
          expect(placeholders(current.get(key) ?? "")).toEqual(
            placeholders(text),
          );
        }
      }
    }
  });
});

describe("localeFromAcceptLanguage", () => {
  it("mapeia pt, es e o resto", () => {
    expect(localeFromAcceptLanguage("pt-BR,pt;q=0.9")).toBe("pt-BR");
    expect(localeFromAcceptLanguage("es-MX,es;q=0.8")).toBe("es-419");
    expect(localeFromAcceptLanguage("fr-FR,fr;q=0.9")).toBe("en-US");
    expect(localeFromAcceptLanguage(null)).toBe("en-US");
  });
});

describe("deepMerge e errorKey", () => {
  it("preenche chave ausente com o fallback", () => {
    expect(deepMerge({ a: "en", b: { c: "en" } }, { b: { c: "pt" } })).toEqual({
      a: "en",
      b: { c: "pt" },
    });
  });

  it("serializa valores da chave", () => {
    const raw = errorKey("frigateLimit", { limit: 30 });
    expect(parseErrorKey(raw)).toEqual({
      key: "frigateLimit",
      values: { limit: 30 },
    });
  });
});
