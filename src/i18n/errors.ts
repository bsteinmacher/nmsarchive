export type ErrorValues = Record<string, string | number>;

export function errorKey(key: string, values?: ErrorValues): string {
  const full = key.startsWith("errors.") ? key : `errors.${key}`;
  if (!values || Object.keys(values).length === 0) return full;
  return `${full}|${JSON.stringify(values)}`;
}

export function parseErrorKey(raw: string): {
  key: string;
  values?: ErrorValues;
} | null {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("errors.")) return null;
  const split = trimmed.indexOf("|");
  if (split < 0) return { key: trimmed.slice("errors.".length) };
  const key = trimmed.slice("errors.".length, split);
  try {
    const parsed: unknown = JSON.parse(trimmed.slice(split + 1));
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { key };
    }
    const values: ErrorValues = {};
    for (const [name, value] of Object.entries(parsed)) {
      if (typeof value === "string" || typeof value === "number") {
        values[name] = value;
      }
    }
    return { key, values };
  } catch {
    return { key };
  }
}
