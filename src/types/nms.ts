export const CATEGORIES = [
  "exosuit",
  "multitool",
  "companion",
  "ship",
  "freighter",
  "frigate",
  "squadron",
  "base",
  "deepspace",
  "spacestation",
  "wonder",
] as const;

export type Category = (typeof CATEGORIES)[number];

/** Naves, MTs, pets e esquadrão: lista com slots vazios + drag-and-drop. */
export const REORDERABLE_CATEGORIES = [
  "ship",
  "multitool",
  "companion",
  "squadron",
] as const;

export type ReorderableCategory = (typeof REORDERABLE_CATEGORIES)[number];

/** Itens do menu. Deep Space e Space Station continuam dentro de Bases. */
export const SIDEBAR_CATEGORIES = [
  "exosuit",
  "multitool",
  "companion",
  "ship",
  "freighter",
  "frigate",
  "squadron",
  "base",
  "wonder",
] as const satisfies readonly Category[];

export const CATEGORY_META: Record<
  Category,
  { label: string; href: `/${Category}`; description: string }
> = {
  ship: {
    label: "Ships",
    href: "/ship",
    description:
      "Slots from the open save (empty ones visible, drag to reorder) and ships in the archive.",
  },
  multitool: {
    label: "Multi Tools",
    href: "/multitool",
    description: "Multi-tools from the save (including empty slots) and from the personal archive.",
  },
  freighter: {
    label: "Freighters",
    href: "/freighter",
    description:
      "Current freighter and the interior base.",
  },
  frigate: {
    label: "Frigates",
    href: "/frigate",
    description:
      "Fleet in the game list order: role, then class (S, A, B, C), then name. Up to 30.",
  },
  squadron: {
    label: "Squadron",
    href: "/squadron",
    description:
      "Four pilots. Drag to reorder. Archiving takes the pilot, the ship, and whether the slot is unlocked.",
  },
  companion: {
    label: "Companions",
    href: "/companion",
    description: "Pets from the save (including empty slots) and from the personal archive.",
  },
  wonder: {
    label: "Wonders",
    href: "/wonder",
    description: "Personal wonders chosen by the player.",
  },
  exosuit: {
    label: "Exosuit",
    href: "/exosuit",
    description:
      "Only unlocked slots and technology positions — not item contents.",
  },
  base: {
    label: "Bases",
    href: "/base",
    description:
      "Planetary bases, deep space, and space stations. The freighter base is under Freighters.",
  },
  deepspace: {
    label: "Deep Space Bases",
    href: "/deepspace",
    description:
      "Free orbital bases (COSMOS). Same array as planetary bases; there is no separate JSON limit.",
  },
  spacestation: {
    label: "Space Stations",
    href: "/spacestation",
    description:
      "Claimed space station (COSMOS). Up to 20 per save; the 21st is refused when applying.",
  },
};

export function isCategory(value: string): value is Category {
  return (CATEGORIES as readonly string[]).includes(value);
}

export function isReorderableCategory(
  value: string,
): value is ReorderableCategory {
  return (REORDERABLE_CATEGORIES as readonly string[]).includes(value);
}

export function archiveHref(
  category?: Category,
): "/" | `/archive/${Category}` {
  if (!category) return "/";
  if (category === "deepspace" || category === "spacestation") {
    return "/archive/base";
  }
  return `/archive/${category}`;
}

export function saveHref(category: Category): `/${Category}` {
  if (category === "deepspace" || category === "spacestation") return "/base";
  return CATEGORY_META[category].href;
}

export function isSavePath(pathname: string): boolean {
  if (pathname === "/save" || pathname.startsWith("/save/")) return true;
  const slug = pathname.startsWith("/") ? pathname.slice(1).split("/")[0] : "";
  return isCategory(slug);
}
