import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleView } from "@/components/ArticleView";
import { getPublishedArticle, getRelatedArticles } from "@/lib/content";
import { stripHtml, truncate } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedArticle("devotional", slug);
  if (!article) return { title: "Not found" };
  return {
    title: article.seo_title || article.title,
    description:
      article.seo_description ||
      article.excerpt ||
      truncate(stripHtml(article.body_html), 155),
    alternates: { canonical: `/devotionals/${article.slug}` },
    openGraph: {
      title: article.seo_title || article.title,
      description: article.seo_description || article.excerpt,
      type: "article",
      publishedTime: article.published_at || undefined,
    },
  };
}

export default async function DevotionalPage({ params }: Props) {
  const { slug } = await params;
  const article = await getPublishedArticle("devotional", slug);
  if (!article) notFound();
  const related = await getRelatedArticles(article);
  return <ArticleView article={article} related={related} />;
}
