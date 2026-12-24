"use client";

import { SaveCategoryPanel } from "@/components/items/save-category-panel";
import { useCategoryCopy } from "@/i18n/format";
import type { ArchiveView } from "@/lib/archive-url";
import type { Category } from "@/types/nms";

export function CategoryView({
  category,
  storedView,
}: {
  category: Category;
  storedView?: ArchiveView;
}) {
  const categories = useCategoryCopy();

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div>
        <h1 className="font-heading text-2xl font-medium tracking-tight">
          {categories.label(category)}
        </h1>
      </div>
      <SaveCategoryPanel category={category} storedView={storedView} />
    </div>
  );
}
