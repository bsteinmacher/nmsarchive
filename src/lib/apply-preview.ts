import {
  FLEET_FRIGATE_LIMIT,
  SPACE_STATION_BASE_LIMIT,
} from "@/lib/nms/extract";
import type { ExtractedSlot } from "@/lib/nms/extract/types";
import type { Category } from "@/types/nms";

export type ApplyPreview =
  | { kind: "exosuit" }
  | { kind: "slot"; slot: string }
  | { kind: "replace"; name: string; slot: string }
  | { kind: "append" }
  | { kind: "blocked"; reason: "noEmpty" | "stationLimit" | "frigateLimit" };

function slotName(slot: ExtractedSlot): string {
  return slot.slotLabel ?? String(slot.index + 1);
}

function usableSlots(category: Category, slots: ExtractedSlot[]): ExtractedSlot[] {
  return slots.filter(
    (slot) =>
      !slot.readonly &&
      slot.group !== "automatic" &&
      !(category === "freighter" && slot.index !== 0),
  );
}

/** Destino de um apply sem escolha de slot, no mesmo critério do insert. */
export function previewDirectApply(
  category: Category,
  slots: ExtractedSlot[],
  seed: string,
): ApplyPreview {
  if (category === "exosuit") return { kind: "exosuit" };

  const usable = usableSlots(category, slots);
  const filled = usable.filter((slot) => !slot.empty);

  if (category === "frigate" && filled.length >= FLEET_FRIGATE_LIMIT) {
    return { kind: "blocked", reason: "frigateLimit" };
  }
  if (
    category === "spacestation" &&
    filled.length >= SPACE_STATION_BASE_LIMIT
  ) {
    return { kind: "blocked", reason: "stationLimit" };
  }

  const empty = usable.find((slot) => slot.empty);
  if (empty) return { kind: "slot", slot: slotName(empty) };

  const needle = seed.trim().toLowerCase();
  if (needle && needle !== "0x0") {
    const match = filled.find((slot) => slot.seed.toLowerCase() === needle);
    if (match) {
      return { kind: "replace", name: match.name, slot: slotName(match) };
    }
  }

  if (
    category === "frigate" ||
    category === "deepspace" ||
    category === "spacestation"
  ) {
    return { kind: "append" };
  }

  return { kind: "blocked", reason: "noEmpty" };
}
