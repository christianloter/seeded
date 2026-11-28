import { notFound } from "next/navigation";
import { ArticleEditor } from "@/components/admin/ArticleEditor";
import { getArticleTagIds } from "@/lib/articles-admin";
import {
  getArticleById,
  listCategories,
  listSeries,
  listTags,
} from "@/lib/content";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const article = await getArticleById(id);
  if (!article) notFound();
  const [categories, tags, series, tagIds] = await Promise.all([
    listCategories(),
    listTags(),
    listSeries(),
    getArticleTagIds(id),
  ]);
  return (
    <ArticleEditor
      article={article}
      tagIds={tagIds}
      categories={categories}
      tags={tags}
      series={series}
    />
  );
}
