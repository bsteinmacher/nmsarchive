"use client";

import { useTranslations } from "next-intl";

export const GAME_SECTIONS = [
  "shipType",
  "multitoolType",
  "freighterType",
  "frigateClass",
  "race",
  "wonderType",
  "applyPart",
  "companionStat",
  "currency",
  "galaxy",
  "baseType",
  "pilotRank",
  "gameMode",
  "exosuitType",
] as const;

export type GameSection = (typeof GAME_SECTIONS)[number];

export function useGameTerm() {
  const t = useTranslations("game");
  return (raw: string, section?: GameSection) => {
    const trimmed = raw.trim();
    if (!trimmed) return raw;
    if (section) {
      const key = `${section}.${trimmed}`;
      return t.has(key) ? t(key) : raw;
    }
    for (const name of GAME_SECTIONS) {
      const key = `${name}.${trimmed}`;
      if (t.has(key)) return t(key);
    }
    return raw;
  };
}
