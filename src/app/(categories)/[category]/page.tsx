import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { CategoryView } from "@/components/items/category-view";
import {
  ARCHIVE_VIEW_COOKIE,
  parseArchiveViewCookie,
} from "@/lib/archive-view";
import { CATEGORIES, isCategory } from "@/types/nms";

export function generateStaticParams() {
  return CATEGORIES.map((category) => ({ category }));
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (!isCategory(category)) {
    notFound();
  }

  const jar = await cookies();
  const storedView = parseArchiveViewCookie(jar.get(ARCHIVE_VIEW_COOKIE)?.value);
  return <CategoryView category={category} storedView={storedView} />;
}
