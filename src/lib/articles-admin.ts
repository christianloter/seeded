import { nanoid } from "nanoid";
import { z } from "zod";
import { sql, sqlOne } from "./db";
import type { Article, ArticleStatus, ContentType } from "./types";
import { estimateReadingTime, slugify } from "./utils";

export const articleInputSchema = z.object({
  content_type: z.enum(["devotional", "scripture", "journal", "resource"]),
  title: z.string().min(1).max(300),
  slug: z.string().max(320).optional(),
  subtitle: z.string().max(500).optional().default(""),
  excerpt: z.string().max(1000).optional().default(""),
  body_html: z.string().optional().default(""),
  body_json: z.string().optional().default(""),
  status: z
    .enum(["draft", "published", "scheduled", "archived"])
    .optional()
    .default("draft"),
  published_at: z.string().nullable().optional(),
  scheduled_for: z.string().nullable().optional(),
  author_name: z.string().max(200).optional().default(""),
  featured: z.boolean().optional().default(false),
  featured_image_id: z.string().nullable().optional(),
  category_id: z.string().nullable().optional(),
  series_id: z.string().nullable().optional(),
  series_order: z.number().int().optional().default(0),
  primary_scripture: z.string().optional().default(""),
  scripture_translation: z.string().optional().default("NKJV"),
  supporting_scripture: z.string().optional().default(""),
  biblical_context: z.string().optional().default(""),
  personal_reflection: z.string().optional().default(""),
  practical_application: z.string().optional().default(""),
  reflection_questions: z.string().optional().default(""),
  closing_prayer: z.string().optional().default(""),
  testament: z.enum(["", "old", "new"]).optional().default(""),
  bible_book: z.string().optional().default(""),
  resource_file_id: z.string().nullable().optional(),
  resource_type: z.string().optional().default(""),
  seo_title: z.string().optional().default(""),
  seo_description: z.string().optional().default(""),
  og_image_id: z.string().nullable().optional(),
  tag_ids: z.array(z.string()).optional().default([]),
  is_sample: z.boolean().optional().default(false),
});

export type ArticleInput = z.infer<typeof articleInputSchema>;

async function uniqueSlug(
  contentType: ContentType,
  base: string,
  excludeId?: string,
): Promise<string> {
  let candidate = slugify(base) || "untitled";
  let i = 2;
  for (;;) {
    const existing = await sqlOne<{ id: string }>(
      `select id from articles where content_type = $1 and slug = $2`,
      [contentType, candidate],
    );
    if (!existing || existing.id === excludeId) return candidate;
    candidate = `${slugify(base)}-${i}`;
    i += 1;
  }
}

function resolvePublishFields(input: ArticleInput) {
  let status: ArticleStatus = input.status;
  let published_at = input.published_at || null;
  let scheduled_for = input.scheduled_for || null;

  if (status === "published" && !published_at) {
    published_at = new Date().toISOString();
  }
  if (status === "scheduled") {
    if (!scheduled_for) {
      status = "draft";
    } else if (new Date(scheduled_for) <= new Date()) {
      status = "published";
      published_at = scheduled_for;
    }
  }
  if (status === "draft" || status === "archived") {
    // keep published_at history if previously published
  }
  return { status, published_at, scheduled_for };
}

export async function createArticle(raw: ArticleInput): Promise<Article> {
  const input = articleInputSchema.parse(raw);
  const id = nanoid();
  const slug = await uniqueSlug(
    input.content_type,
    input.slug || input.title,
  );
  const reading = estimateReadingTime(
    [
      input.body_html,
      input.biblical_context,
      input.personal_reflection,
      input.practical_application,
      input.reflection_questions,
      input.closing_prayer,
    ].join(" "),
  );
  const pub = resolvePublishFields(input);

  await sql(
    `insert into articles (
      id, content_type, title, slug, subtitle, excerpt, body_html, body_json,
      status, published_at, scheduled_for, author_name, reading_time_minutes,
      featured, featured_image_id, category_id, series_id, series_order,
      primary_scripture, scripture_translation, supporting_scripture,
      biblical_context, personal_reflection, practical_application,
      reflection_questions, closing_prayer, testament, bible_book,
      resource_file_id, resource_type, seo_title, seo_description, og_image_id,
      is_sample
    ) values (
      $1,$2,$3,$4,$5,$6,$7,$8,
      $9,$10,$11,$12,$13,
      $14,$15,$16,$17,$18,
      $19,$20,$21,
      $22,$23,$24,
      $25,$26,$27,$28,
      $29,$30,$31,$32,$33,
      $34
    )`,
    [
      id,
      input.content_type,
      input.title,
      slug,
      input.subtitle,
      input.excerpt,
      input.body_html,
      input.body_json,
      pub.status,
      pub.published_at,
      pub.scheduled_for,
      input.author_name,
      reading,
      input.featured,
      input.featured_image_id ?? null,
      input.category_id ?? null,
      input.series_id ?? null,
      input.series_order,
      input.primary_scripture,
      input.scripture_translation,
      input.supporting_scripture,
      input.biblical_context,
      input.personal_reflection,
      input.practical_application,
      input.reflection_questions,
      input.closing_prayer,
      input.testament,
      input.bible_book,
      input.resource_file_id ?? null,
      input.resource_type,
      input.seo_title || input.title,
      input.seo_description || input.excerpt,
      input.og_image_id ?? null,
      input.is_sample,
    ],
  );

  for (const tagId of input.tag_ids) {
    await sql(
      `insert into article_tags (article_id, tag_id) values ($1,$2)
       on conflict do nothing`,
      [id, tagId],
    );
  }

  const article = await sqlOne<Article>(`select * from articles where id = $1`, [
    id,
  ]);
  return article!;
}

export async function updateArticle(
  id: string,
  raw: ArticleInput,
): Promise<Article> {
  const input = articleInputSchema.parse(raw);
  const slug = await uniqueSlug(
    input.content_type,
    input.slug || input.title,
    id,
  );
  const reading = estimateReadingTime(
    [
      input.body_html,
      input.biblical_context,
      input.personal_reflection,
      input.practical_application,
      input.reflection_questions,
      input.closing_prayer,
    ].join(" "),
  );
  const pub = resolvePublishFields(input);

  await sql(
    `update articles set
      content_type=$2, title=$3, slug=$4, subtitle=$5, excerpt=$6,
      body_html=$7, body_json=$8, status=$9, published_at=$10, scheduled_for=$11,
      author_name=$12, reading_time_minutes=$13, featured=$14,
      featured_image_id=$15, category_id=$16, series_id=$17, series_order=$18,
      primary_scripture=$19, scripture_translation=$20, supporting_scripture=$21,
      biblical_context=$22, personal_reflection=$23, practical_application=$24,
      reflection_questions=$25, closing_prayer=$26, testament=$27, bible_book=$28,
      resource_file_id=$29, resource_type=$30, seo_title=$31, seo_description=$32,
      og_image_id=$33, is_sample=$34, updated_at=now()
     where id=$1`,
    [
      id,
      input.content_type,
      input.title,
      slug,
      input.subtitle,
      input.excerpt,
      input.body_html,
      input.body_json,
      pub.status,
      pub.published_at,
      pub.scheduled_for,
      input.author_name,
      reading,
      input.featured,
      input.featured_image_id ?? null,
      input.category_id ?? null,
      input.series_id ?? null,
      input.series_order,
      input.primary_scripture,
      input.scripture_translation,
      input.supporting_scripture,
      input.biblical_context,
      input.personal_reflection,
      input.practical_application,
      input.reflection_questions,
      input.closing_prayer,
      input.testament,
      input.bible_book,
      input.resource_file_id ?? null,
      input.resource_type,
      input.seo_title || input.title,
      input.seo_description || input.excerpt,
      input.og_image_id ?? null,
      input.is_sample,
    ],
  );

  await sql(`delete from article_tags where article_id = $1`, [id]);
  for (const tagId of input.tag_ids) {
    await sql(
      `insert into article_tags (article_id, tag_id) values ($1,$2)`,
      [id, tagId],
    );
  }

  const article = await sqlOne<Article>(`select * from articles where id = $1`, [
    id,
  ]);
  return article!;
}

export async function duplicateArticle(id: string): Promise<Article> {
  const source = await sqlOne<Article>(`select * from articles where id = $1`, [
    id,
  ]);
  if (!source) throw new Error("Article not found");
  const tags = await sql<{ tag_id: string }>(
    `select tag_id from article_tags where article_id = $1`,
    [id],
  );
  return createArticle({
    content_type: source.content_type,
    title: `${source.title} (Copy)`,
    slug: `${source.slug}-copy`,
    subtitle: source.subtitle,
    excerpt: source.excerpt,
    body_html: source.body_html,
    body_json: source.body_json,
    status: "draft",
    published_at: null,
    scheduled_for: null,
    author_name: source.author_name,
    featured: false,
    featured_image_id: source.featured_image_id,
    category_id: source.category_id,
    series_id: source.series_id,
    series_order: source.series_order,
    primary_scripture: source.primary_scripture,
    scripture_translation: source.scripture_translation,
    supporting_scripture: source.supporting_scripture,
    biblical_context: source.biblical_context,
    personal_reflection: source.personal_reflection,
    practical_application: source.practical_application,
    reflection_questions: source.reflection_questions,
    closing_prayer: source.closing_prayer,
    testament: source.testament,
    bible_book: source.bible_book,
    resource_file_id: source.resource_file_id,
    resource_type: source.resource_type,
    seo_title: source.seo_title,
    seo_description: source.seo_description,
    og_image_id: source.og_image_id,
    tag_ids: tags.map((t) => t.tag_id),
    is_sample: source.is_sample,
  });
}

export async function deleteArticle(id: string): Promise<void> {
  await sql(`delete from articles where id = $1`, [id]);
}

export async function getArticleTagIds(articleId: string): Promise<string[]> {
  const rows = await sql<{ tag_id: string }>(
    `select tag_id from article_tags where article_id = $1`,
    [articleId],
  );
  return rows.map((r) => r.tag_id);
}
