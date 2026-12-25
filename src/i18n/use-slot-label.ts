"use client";

import { useTranslations } from "next-intl";

export function useSlotLabel() {
  const t = useTranslations("common");
  return (slotLabel: string | undefined, index: number) => {
    if (!slotLabel) return String(index + 1);
    if (slotLabel === "Current") return t("currentSlot");
    const fleet = /^Fleet (\d+)$/.exec(slotLabel);
    if (fleet) return t("fleetSlot", { n: fleet[1] });
    return slotLabel;
  };
}

export function useItemName() {
  const t = useTranslations("common");
  return (item: { empty?: boolean; name: string; index: number }) => {
    if (item.empty) return t("emptySlotNamed", { slot: item.index + 1 });
    if (item.name === "Empty slot") return t("emptySlotNamed", { slot: item.index + 1 });
    if (item.name === "Empty current Freighter") return t("emptyCurrentFreighter");
    if (item.name === "Exosuit layout") return t("exosuitLayout");
    return item.name;
  };
}
