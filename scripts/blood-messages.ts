/**
 * Gera blood/ui/messages.blood a partir de messages/pt-BR/*.json.
 * Os JSON continuam sendo a fonte.
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "messages", "pt-BR");
const outFile = path.join(root, "blood", "ui", "messages.blood");

type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

function flatten(prefix: string, value: Json, out: [string, string][]) {
  if (typeof value === "string") {
    out.push([prefix, value]);
    return;
  }
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [key, child] of Object.entries(value)) {
      flatten(prefix ? `${prefix}.${key}` : key, child, out);
    }
  }
}

function bloodString(value: string): string {
  return `"${value
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "\\r")}"`;
}

const entries: [string, string][] = [];
for (const file of readdirSync(srcDir).filter((name) => name.endsWith(".json")).sort()) {
  const ns = file.replace(/\.json$/, "");
  const data = JSON.parse(readFileSync(path.join(srcDir, file), "utf8")) as Json;
  flatten(ns, data, entries);
}

const lines = [
  "namespace archive.ui",
  "",
  "/// Catálogo pt-BR gerado de messages/pt-BR/*.json. Não editar à mão.",
  "pub fn message(key: str) -> str {",
  "    match key {",
];

for (const [key, value] of entries) {
  lines.push(`        ${bloodString(key)} => ${bloodString(value)},`);
}
lines.push("        _ => key.clone(),");
lines.push("    }");
lines.push("}");
lines.push("");
lines.push('test "generated catalog has common.cancel" {');
lines.push('    assert message("common.cancel") == "Cancelar"');
lines.push("    assert message(\"nav.categories.ship.label\") == \"Naves\"");
lines.push("    assert message(\"missing.key\") == \"missing.key\"");
lines.push("}");
lines.push("");

writeFileSync(outFile, lines.join("\n"));
console.log(`wrote ${entries.length} keys to ${path.relative(root, outFile)}`);
