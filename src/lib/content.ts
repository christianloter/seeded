import { sql, sqlOne } from "./db";
import type {
  Article,
  Category,
  Collection,
  CollectionChapter,
  CollectionItem,
  ContentType,
  Media,
  Series,
  Tag,
} from "./types";

const ARTICLE_SELECT = `
  a.*,
  c.name as category_name,
  c.slug as category_slug,
  s.title as series_title,
  s.slug as series_slug,
  (
    select string_agg(t.name, ',' order by t.name)
    from article_tags at
    join tags t on t.id = at.tag_id
    where at.article_id = a.id
  ) as tag_names,
  (
    select string_agg(t.slug, ',' order by t.name)
    from article_tags at
    join tags t on t.id = at.tag_id
    where at.article_id = a.id
  ) as tag_slugs
`;

export async function listPublishedArticles(options: {
  contentType?: ContentType;
  categorySlug?: string;
  tagSlug?: string;
  seriesSlug?: string;
  bibleBook?: string;
  testament?: string;
  q?: string;
  featured?: boolean;
  limit?: number;
  offset?: number;
}): Promise<{ items: Article[]; total: number }> {
  const where: string[] = [
    `a.status = 'published'`,
    `(a.published_at is null or a.published_at <= now())`,
  ];
  const params: unknown[] = [];
  const add = (clause: string, value: unknown) => {
    params.push(value);
    where.push(clause.replace("?", `$${params.length}`));
  };

  if (options.contentType) add("a.content_type = ?", options.contentType);
  if (options.featured) where.push("a.featured = true");
  if (options.categorySlug) {
    add("c.slug = ?", options.categorySlug);
  }
  if (options.seriesSlug) add("s.slug = ?", options.seriesSlug);
  if (options.bibleBook) add("a.bible_book = ?", options.bibleBook);
  if (options.testament) add("a.testament = ?", options.testament);
  if (options.tagSlug) {
    params.push(options.tagSlug);
    where.push(`exists (
      select 1 from article_tags at
      join tags t on t.id = at.tag_id
      where at.article_id = a.id and t.slug = $${params.length}
    )`);
  }
  if (options.q?.trim()) {
    const q = `%${options.q.trim()}%`;
    params.push(q, q, q, q, q);
    const i = params.length;
    where.push(`(
      a.title ilike $${i - 4}
      or a.excerpt ilike $${i - 3}
      or a.body_html ilike $${i - 2}
      or a.primary_scripture ilike $${i - 1}
      or a.bible_book ilike $${i}
    )`);
  }

  const whereSql = where.length ? `where ${where.join(" and ")}` : "";
  const countRow = await sqlOne<{ count: string }>(
    `select count(*)::text as count
     from articles a
     left join categories c on c.id = a.category_id
     left join series s on s.id = a.series_id
     ${whereSql}`,
    params,
  );

  const limit = options.limit ?? 12;
  const offset = options.offset ?? 0;
  params.push(limit, offset);
  const items = await sql<Article>(
    `select ${ARTICLE_SELECT}
     from articles a
     left join categories c on c.id = a.category_id
     left join series s on s.id = a.series_id
     ${whereSql}
     order by coalesce(a.published_at, a.created_at) desc
     limit $${params.length - 1} offset $${params.length}`,
    params,
  );

  return { items, total: Number(countRow?.count ?? 0) };
}

export async function getPublishedArticle(
  contentType: ContentType,
  slug: string,
): Promise<Article | null> {
  return sqlOne<Article>(
    `select ${ARTICLE_SELECT}
     from articles a
     left join categories c on c.id = a.category_id
     left join series s on s.id = a.series_id
     where a.content_type = $1 and a.slug = $2
       and a.status = 'published'
       and (a.published_at is null or a.published_at <= now())`,
    [contentType, slug],
  );
}

export async function getArticleById(id: string): Promise<Article | null> {
  return sqlOne<Article>(
    `select ${ARTICLE_SELECT}
     from articles a
     left join categories c on c.id = a.category_id
     left join series s on s.id = a.series_id
     where a.id = $1`,
    [id],
  );
}

export async function listAdminArticles(options: {
  contentType?: ContentType;
  status?: string;
  q?: string;
  limit?: number;
  offset?: number;
}): Promise<{ items: Article[]; total: number }> {
  const where: string[] = [];
  const params: unknown[] = [];
  const add = (clause: string, value: unknown) => {
    params.push(value);
    where.push(clause.replace("?", `$${params.length}`));
  };
  if (options.contentType) add("a.content_type = ?", options.contentType);
  if (options.status) add("a.status = ?", options.status);
  if (options.q?.trim()) {
    const q = `%${options.q.trim()}%`;
    params.push(q, q);
    where.push(
      `(a.title ilike $${params.length - 1} or a.slug ilike $${params.length})`,
    );
  }
  const whereSql = where.length ? `where ${where.join(" and ")}` : "";
  const countRow = await sqlOne<{ count: string }>(
    `select count(*)::text as count from articles a ${whereSql}`,
    params,
  );
  const limit = options.limit ?? 50;
  const offset = options.offset ?? 0;
  params.push(limit, offset);
  const items = await sql<Article>(
    `select ${ARTICLE_SELECT}
     from articles a
     left join categories c on c.id = a.category_id
     left join series s on s.id = a.series_id
     ${whereSql}
     order by a.updated_at desc
     limit $${params.length - 1} offset $${params.length}`,
    params,
  );
  return { items, total: Number(countRow?.count ?? 0) };
}

export async function getRelatedArticles(
  article: Article,
  limit = 3,
): Promise<Article[]> {
  const tagged = await sql<Article>(
    `select ${ARTICLE_SELECT}
     from articles a
     left join categories c on c.id = a.category_id
     left join series s on s.id = a.series_id
     where a.id != $1
       and a.status = 'published'
       and (a.published_at is null or a.published_at <= now())
       and (
         a.category_id = $2
         or a.series_id = $3
         or a.bible_book = $4
         or a.content_type = $5
         or exists (
           select 1 from article_tags at1
           join article_tags at2 on at2.tag_id = at1.tag_id
           where at1.article_id = a.id and at2.article_id = $1
         )
       )
     order by
       case when a.series_id is not null and a.series_id = $3 then 0 else 1 end,
       case when a.bible_book != '' and a.bible_book = $4 then 0 else 1 end,
       coalesce(a.published_at, a.created_at) desc
     limit $6`,
    [
      article.id,
      article.category_id,
      article.series_id,
      article.bible_book,
      article.content_type,
      limit,
    ],
  );
  return tagged;
}

export async function listCategories(contentType?: string): Promise<Category[]> {
  if (contentType) {
    return sql<Category>(
      `select * from categories
       where content_type = $1 or content_type = 'all'
       order by sort_order, name`,
      [contentType],
    );
  }
  return sql<Category>(`select * from categories order by sort_order, name`);
}

export async function listTags(): Promise<Tag[]> {
  return sql<Tag>(`select * from tags order by name`);
}

export async function listSeries(contentType?: string): Promise<Series[]> {
  if (contentType) {
    return sql<Series>(
      `select * from series where content_type = $1 or content_type = 'all'
       order by sort_order, title`,
      [contentType],
    );
  }
  return sql<Series>(`select * from series order by sort_order, title`);
}

export async function listMedia(): Promise<Media[]> {
  return sql<Media>(
    `select id, filename, original_name, mime_type, size_bytes, alt_text, caption, created_at
     from media order by created_at desc`,
  );
}

export async function getMedia(id: string): Promise<Media | null> {
  return sqlOne<Media>(`select * from media where id = $1`, [id]);
}

export async function searchSite(q: string, limit = 40) {
  const query = q.trim();
  if (!query) {
    return {
      devotionals: [] as Article[],
      scripture: [] as Article[],
      journal: [] as Article[],
      resources: [] as Article[],
    };
  }
  const like = `%${query}%`;
  const items = await sql<Article>(
    `select ${ARTICLE_SELECT}
     from articles a
     left join categories c on c.id = a.category_id
     left join series s on s.id = a.series_id
     where a.status = 'published'
       and (a.published_at is null or a.published_at <= now())
       and (
         a.title ilike $1 or a.excerpt ilike $1 or a.body_html ilike $1
         or a.primary_scripture ilike $1 or a.bible_book ilike $1
       )
     order by coalesce(a.published_at, a.created_at) desc
     limit $2`,
    [like, limit],
  );
  return {
    devotionals: items.filter((i) => i.content_type === "devotional"),
    scripture: items.filter((i) => i.content_type === "scripture"),
    journal: items.filter((i) => i.content_type === "journal"),
    resources: items.filter((i) => i.content_type === "resource"),
  };
}

export async function listCollections(): Promise<Collection[]> {
  return sql<Collection>(
    `select * from collections order by updated_at desc`,
  );
}

export async function getCollection(id: string): Promise<Collection | null> {
  return sqlOne<Collection>(`select * from collections where id = $1`, [id]);
}

export async function getCollectionChapters(
  collectionId: string,
): Promise<CollectionChapter[]> {
  return sql<CollectionChapter>(
    `select * from collection_chapters
     where collection_id = $1 order by sort_order, title`,
    [collectionId],
  );
}

export async function getCollectionItems(
  collectionId: string,
): Promise<CollectionItem[]> {
  return sql<CollectionItem>(
    `select ci.*, a.title as article_title, a.slug as article_slug, a.content_type
     from collection_items ci
     join articles a on a.id = ci.article_id
     where ci.collection_id = $1
     order by ci.sort_order`,
    [collectionId],
  );
}

export async function publishDueScheduled(): Promise<number> {
  const rows = await sql<{ id: string }>(
    `update articles
     set status = 'published',
         published_at = coalesce(published_at, scheduled_for, now()),
         updated_at = now()
     where status = 'scheduled'
       and scheduled_for is not null
       and scheduled_for <= now()
     returning id`,
  );
  return rows.length;
}
