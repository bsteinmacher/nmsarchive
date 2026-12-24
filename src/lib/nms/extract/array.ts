import { getPlayerState, missingPlayerMessage, type SaveContext } from "../player";
import { remapSlotIndex, reorderSlots } from "../reorder";
import { asArray, asNumber, asRecord } from "../value";
import type { InsertResult, WriteResult } from "./types";

const MISSING_ARRAY: Record<string, string> = {
  ShipOwnership: "Nenhuma nave neste save.",
  Multitools: "Nenhuma multi-ferramenta neste save.",
  Pets: "Nenhum companheiro neste save.",
  FleetFrigates: "Nenhuma fragata neste save.",
  SquadronPilots: "Nenhum piloto neste save.",
  PersistentPlayerBases: "Nenhuma base neste save.",
  FreighterFleet: "Nenhuma cargueira neste save.",
  WonderCustomRecords: "Nenhuma maravilha neste save.",
};

function missingArrayMessage(arrayKey: string): string {
  return MISSING_ARRAY[arrayKey] ?? "Este save não tem essa lista.";
}

export function clonePlayer(
  mappedJson: unknown,
  context: SaveContext = "main",
): { json: unknown; player: Record<string, unknown> } | { error: string } {
  const json = structuredClone(mappedJson);
  const player = getPlayerState(json, context);
  if (!player) return { error: missingPlayerMessage(context) };
  return { json, player };
}

export function insertAtFirstEmpty(
  mappedJson: unknown,
  arrayKey: string,
  payload: unknown,
  isEmpty: (slot: unknown) => boolean,
  emptyError: string,
  context: SaveContext = "main",
): InsertResult {
  const cloned = clonePlayer(mappedJson, context);
  if ("error" in cloned) return { ok: false, error: cloned.error };
  const arr = asArray(cloned.player[arrayKey]);
  if (!arr) {
    return { ok: false, error: missingArrayMessage(arrayKey) };
  }
  const index = arr.findIndex(isEmpty);
  if (index < 0) return { ok: false, error: emptyError };
  arr[index] = structuredClone(payload);
  return { ok: true, json: cloned.json, index };
}

export function emptySlotAt(
  mappedJson: unknown,
  arrayKey: string,
  index: number,
  isEmpty: (slot: unknown) => boolean,
  fallback: unknown,
  context: SaveContext = "main",
): InsertResult {
  const cloned = clonePlayer(mappedJson, context);
  if ("error" in cloned) return { ok: false, error: cloned.error };
  const arr = asArray(cloned.player[arrayKey]);
  if (!arr) {
    return { ok: false, error: missingArrayMessage(arrayKey) };
  }
  if (!Number.isInteger(index) || index < 0 || index >= arr.length) {
    return { ok: false, error: "Slot fora da lista." };
  }
  const template = arr.find((slot, i) => i !== index && isEmpty(slot));
  arr[index] = structuredClone(template ?? fallback);
  return { ok: true, json: cloned.json, index };
}

export function replaceAtIndex(
  mappedJson: unknown,
  arrayKey: string,
  index: number,
  payload: unknown,
  context: SaveContext = "main",
): InsertResult {
  const cloned = clonePlayer(mappedJson, context);
  if ("error" in cloned) return { ok: false, error: cloned.error };
  const arr = asArray(cloned.player[arrayKey]);
  if (!arr) {
    return { ok: false, error: missingArrayMessage(arrayKey) };
  }
  if (!Number.isInteger(index) || index < 0 || index >= arr.length) {
    return { ok: false, error: "Slot fora da lista." };
  }
  arr[index] = structuredClone(payload);
  return { ok: true, json: cloned.json, index };
}

export function reorderPlayerArray(
  mappedJson: unknown,
  arrayKey: string,
  from: number,
  to: number,
  parallelKeys: readonly string[] = [],
  indexKeys: readonly string[] = [],
  context: SaveContext = "main",
): WriteResult {
  const cloned = clonePlayer(mappedJson, context);
  if ("error" in cloned) return { ok: false, error: cloned.error };
  const arr = asArray(cloned.player[arrayKey]);
  if (!arr) {
    return { ok: false, error: missingArrayMessage(arrayKey) };
  }
  try {
    cloned.player[arrayKey] = reorderSlots(arr, from, to);
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Não foi possível reordenar.",
    };
  }
  const length = arr.length;
  for (const key of parallelKeys) {
    const parallel = asArray(cloned.player[key]);
    if (parallel && parallel.length === length) {
      cloned.player[key] = reorderSlots(parallel, from, to);
    }
  }
  for (const key of indexKeys) {
    const current = asNumber(cloned.player[key]);
    if (current == null) continue;
    if (current < 0 || current >= length) continue;
    cloned.player[key] = remapSlotIndex(current, from, to);
  }
  return { ok: true, json: cloned.json };
}

export function inventoryClass(container: unknown): string {
  const rec = asRecord(container);
  const cls = asRecord(rec?.Class);
  return typeof cls?.InventoryClass === "string" ? cls.InventoryClass : "";
}
