/**
 * Gera saídas de referência do TypeScript para o port Blood.
 * Saída de save real fica em blood/tests/golden/ e não entra no git.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { detect } from "../src/lib/nms/detect";
import { listShips } from "../src/lib/nms/extract/ships";
import { listMultitools } from "../src/lib/nms/extract/multitools";
import { listCompanions } from "../src/lib/nms/extract/companions";
import { listExosuit } from "../src/lib/nms/extract/exosuit";
import { listFreighters } from "../src/lib/nms/extract/freighters";
import { listFrigates } from "../src/lib/nms/extract/frigates";
import { listSquadronPilots } from "../src/lib/nms/extract/squadron";
import {
  listBases,
  listDeepSpaceBases,
  listFreighterBases,
  listSpaceStationBases,
} from "../src/lib/nms/extract/bases";
import { listWonders } from "../src/lib/nms/extract/wonders";
import {
  collectHighByteStrings,
  countHighBytes,
  parseJsonLatin1,
  stringifyJsonLatin1,
  stripTrailingNul,
} from "../src/lib/nms/json";
import { decodeHgDetailed } from "../src/lib/nms/lz4-blocks";
import { parseMappingFile } from "../src/lib/nms/mapping";
import { parseHg, writeHg } from "../src/lib/nms/parse";
import { sha256Hex } from "../src/lib/sha256";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "blood", "tests", "golden");
const mappingPath = path.join(root, "blood", "data", "mapping.json");
const save2Path = path.join(root, ".others", "save2.hg");
const savePath = path.join(root, ".others", "save.hg");

function writeJson(name: string, value: unknown) {
  writeFileSync(path.join(outDir, name), `${JSON.stringify(value, null, 2)}\n`);
}

async function saveSummary(label: string, filePath: string) {
  const bytes = new Uint8Array(readFileSync(filePath));
  const mapping = parseMappingFile(JSON.parse(readFileSync(mappingPath, "utf8")));
  const decoded = decodeHgDetailed(bytes);
  const stripped = stripTrailingNul(decoded.bytes);
  const parsed = parseHg(bytes, mapping);
  const rewritten = writeHg(parsed.json, mapping);
  const round = parseHg(rewritten, mapping);
  const highBefore = collectHighByteStrings(parseJsonLatin1(decoded.bytes));
  const highAfter = collectHighByteStrings(
    parseJsonLatin1(stringifyJsonLatin1(parseJsonLatin1(decoded.bytes))),
  );
  return {
    label,
    format: detect(bytes),
    sha256: await sha256Hex(bytes),
    blockCount: decoded.blockCount,
    jsonByteLength: stripped.length,
    highBytes: countHighBytes(stripped),
    highByteStrings: highBefore.length,
    highByteRoundTrip: highAfter.length === highBefore.length,
    gameVersion: parsed.summary.gameVersion,
    platform: parsed.summary.platform,
    gameMode: parsed.summary.gameMode,
    galaxy: parsed.summary.galaxy,
    galaxyLabel: parsed.summary.galaxyLabel,
    shipCount: parsed.summary.shipCount,
    shipSlots: parsed.summary.shipSlots,
    unknownKeys: parsed.unknownKeys,
    mappingVersion: parsed.mappingVersion,
    ships: listShips(parsed.json).map((s) => ({
      index: s.index,
      empty: s.empty,
      seed: s.seed,
      filename: s.filename,
      shipType: s.shipType,
    })),
    multitools: listMultitools(parsed.json).map((s) => ({
      index: s.index,
      empty: s.empty,
      itemType: s.itemType,
      className: s.className,
    })),
    companions: listCompanions(parsed.json).length,
    companionsFilled: listCompanions(parsed.json).filter((s) => !s.empty).length,
    exosuit: listExosuit(parsed.json).length,
    freighters: listFreighters(parsed.json).length,
    frigates: listFrigates(parsed.json).length,
    squadron: listSquadronPilots(parsed.json).map((s) => ({
      race: s.extra.race,
      className: s.className,
      itemType: s.itemType,
    })),
    bases: listBases(parsed.json).length,
    deepspace: listDeepSpaceBases(parsed.json).map((s) => s.index),
    spacestation: listSpaceStationBases(parsed.json).map((s) => s.index),
    freighterBases: listFreighterBases(parsed.json).length,
    wondersPersonal: listWonders(parsed.json).filter((w) => w.group !== "automatic")
      .length,
    wondersAutomatic: listWonders(parsed.json).filter((w) => w.group === "automatic")
      .length,
    roundTrip: {
      gameVersion: round.summary.gameVersion,
      shipSeeds: listShips(round.json).map((s) => s.seed),
      shipFilenames: listShips(round.json).map((s) => s.filename),
    },
    jsonSha256: createHash("sha256").update(stripped).digest("hex"),
  };
}

async function main() {
  mkdirSync(outDir, { recursive: true });
  const synthetic = {
    generatedAt: new Date().toISOString(),
    note: "Sintético. Pode ser versionado. Save real não entra no git.",
    detectJson: detect(new Uint8Array([0x7b, 0x7d])),
    mappingMini: {
      libMBIN_version: "test",
      Mapping: [
        { Key: "F2P", Value: "Version" },
        { Key: "6f=", Value: "PlayerStateData" },
      ],
    },
  };
  writeJson("synthetic.json", synthetic);

  const real: Record<string, unknown> = {
    generatedAt: new Date().toISOString(),
    note: "Gerado a partir de .others/. Não commitar.",
  };
  if (existsSync(mappingPath) && existsSync(save2Path)) {
    real.save2 = await saveSummary("save2.hg", save2Path);
  }
  if (existsSync(mappingPath) && existsSync(savePath)) {
    real.save = await saveSummary("save.hg", savePath);
  }
  writeJson("saves.local.json", real);
  console.log(`golden escrito em ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
