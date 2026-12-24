import { describe, expect, it } from "vitest";
import { previewDirectApply } from "@/lib/apply-preview";
import type { ExtractedSlot } from "@/lib/nms/extract/types";

function slot(
  index: number,
  extra: Partial<ExtractedSlot> = {},
): ExtractedSlot {
  return {
    category: "companion",
    index,
    name: extra.empty ? "Slot vazio" : `Pet ${index + 1}`,
    seed: extra.empty ? "" : `0x${index + 1}`,
    className: "",
    itemType: "",
    filename: "",
    empty: false,
    extra: {},
    payload: {},
    ...extra,
  };
}

describe("previewDirectApply", () => {
  it("manda o exotraje substituir o layout", () => {
    expect(previewDirectApply("exosuit", [], "0x1")).toEqual({
      kind: "exosuit",
    });
  });

  it("usa o primeiro slot vazio do companheiro", () => {
    const slots = [
      slot(0),
      slot(1, { empty: true, name: "Slot vazio", seed: "" }),
    ];
    expect(previewDirectApply("companion", slots, "0xabc")).toEqual({
      kind: "slot",
      slot: "2",
    });
  });

  it("substitui o companheiro com o mesmo seed quando a lista está cheia", () => {
    const slots = [slot(0, { seed: "0xabc", name: "Rex" })];
    expect(previewDirectApply("companion", slots, "0xABC")).toEqual({
      kind: "replace",
      name: "Rex",
      slot: "1",
    });
  });

  it("acrescenta fragata no fim quando não há vazio", () => {
    const slots = [
      slot(0, { category: "frigate", name: "Normandy", seed: "0x1" }),
    ];
    expect(previewDirectApply("frigate", slots, "0x2")).toEqual({
      kind: "append",
    });
  });

  it("bloqueia estação quando o save já tem 20", () => {
    const slots = Array.from({ length: 20 }, (_, index) =>
      slot(index, { category: "spacestation", seed: `0x${index + 1}` }),
    );
    expect(previewDirectApply("spacestation", slots, "0x99")).toEqual({
      kind: "blocked",
      reason: "stationLimit",
    });
  });
});
