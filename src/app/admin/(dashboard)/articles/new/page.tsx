import { ArticleEditor } from "@/components/admin/ArticleEditor";
import { listCategories, listSeries, listTags } from "@/lib/content";

export default async function NewArticlePage() {
  const [categories, tags, series] = await Promise.all([
    listCategories(),
    listTags(),
    listSeries(),
  ]);
  return (
    <ArticleEditor categories={categories} tags={tags} series={series} />
  );
}
