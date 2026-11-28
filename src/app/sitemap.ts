import type { MetadataRoute } from "next";
import { ensureBootstrap } from "@/lib/bootstrap";
import { listPublishedArticles } from "@/lib/content";
import { CONTENT_TYPE_PATHS } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await ensureBootstrap();
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const { items } = await listPublishedArticles({ limit: 5000 });

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/devotionals",
    "/scripture",
    "/journal",
    "/resources",
    "/about",
    "/search",
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.7,
  }));

  const articleRoutes: MetadataRoute.Sitemap = items.map((item) => ({
    url: `${base}/${CONTENT_TYPE_PATHS[item.content_type]}/${item.slug}`,
    lastModified: new Date(item.updated_at),
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  return [...staticRoutes, ...articleRoutes];
}
