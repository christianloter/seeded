import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/ArticleView";
import { getPublishedArticle, getRelatedArticles } from "@/lib/content";
import { stripHtml, truncate } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticle("scripture", slug);
  if (!article) return { title: "Not found" };
  return {
    title: article.seo_title || article.title,
    description:
      article.seo_description ||
      article.excerpt ||
      truncate(stripHtml(article.body_html), 155),
    alternates: { canonical: `/scripture/${article.slug}` },
  };
}

export default async function ScriptureArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = await getPublishedArticle("scripture", slug);
  if (!article) notFound();
  const related = await getRelatedArticles(article);
  return <ArticleView article={article} related={related} />;
}
