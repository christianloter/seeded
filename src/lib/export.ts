import {
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  TextRun,
} from "docx";
import { stripHtml } from "./utils";
import type { Article, Collection, CollectionChapter, CollectionItem } from "./types";

function articleToMarkdown(article: Article): string {
  const lines: string[] = [];
  lines.push(`# ${article.title}`);
  if (article.subtitle) lines.push(`\n*${article.subtitle}*\n`);
  if (article.primary_scripture) {
    lines.push(`\n> ${article.primary_scripture}`);
    if (article.scripture_translation) {
      lines.push(`>\n> — ${article.scripture_translation}`);
    }
  }
  lines.push("");
  lines.push(htmlToMarkdownish(article.body_html));
  if (article.biblical_context) {
    lines.push("\n## Biblical Context\n");
    lines.push(article.biblical_context);
  }
  if (article.personal_reflection) {
    lines.push("\n## Reflection\n");
    lines.push(article.personal_reflection);
  }
  if (article.practical_application) {
    lines.push("\n## Application\n");
    lines.push(article.practical_application);
  }
  if (article.reflection_questions) {
    lines.push("\n## Reflection Questions\n");
    lines.push(article.reflection_questions);
  }
  if (article.closing_prayer) {
    lines.push("\n## Closing Prayer\n");
    lines.push(article.closing_prayer);
  }
  if (article.supporting_scripture) {
    lines.push("\n## Supporting Scripture\n");
    lines.push(article.supporting_scripture);
  }
  lines.push("\n---\n");
  return lines.join("\n");
}

function htmlToMarkdownish(html: string): string {
  return html
    .replace(/<h1[^>]*>(.*?)<\/h1>/gi, "# $1\n\n")
    .replace(/<h2[^>]*>(.*?)<\/h2>/gi, "## $1\n\n")
    .replace(/<h3[^>]*>(.*?)<\/h3>/gi, "### $1\n\n")
    .replace(/<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi, (_, inner) => {
      return (
        stripHtml(inner)
          .split("\n")
          .map((l) => `> ${l}`)
          .join("\n") + "\n\n"
      );
    })
    .replace(/<li[^>]*>(.*?)<\/li>/gi, "- $1\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function exportArticlesMarkdown(articles: Article[]): string {
  return articles.map(articleToMarkdown).join("\n");
}

export function exportCollectionMarkdown(
  collection: Collection,
  chapters: CollectionChapter[],
  items: CollectionItem[],
  articlesById: Record<string, Article>,
): string {
  const parts: string[] = [];
  parts.push(`# ${collection.title}\n`);
  if (collection.introduction) {
    parts.push(`${collection.introduction}\n`);
  }
  if (chapters.length === 0) {
    for (const item of items) {
      const article = articlesById[item.article_id];
      if (article) parts.push(articleToMarkdown(article));
    }
  } else {
    for (const chapter of chapters) {
      parts.push(`\n# ${chapter.title}\n`);
      if (chapter.introduction) parts.push(`${chapter.introduction}\n`);
      const chapterItems = items
        .filter((i) => i.chapter_id === chapter.id)
        .sort((a, b) => a.sort_order - b.sort_order);
      for (const item of chapterItems) {
        const article = articlesById[item.article_id];
        if (article) parts.push(articleToMarkdown(article));
      }
    }
    const unassigned = items.filter((i) => !i.chapter_id);
    for (const item of unassigned) {
      const article = articlesById[item.article_id];
      if (article) parts.push(articleToMarkdown(article));
    }
  }
  return parts.join("\n");
}

function paragraphsFromText(text: string): Paragraph[] {
  const cleaned = stripHtml(text);
  if (!cleaned) return [];
  return cleaned.split(/\n+/).map(
    (line) =>
      new Paragraph({
        children: [new TextRun({ text: line, size: 22, font: "Times New Roman" })],
        spacing: { after: 200 },
      }),
  );
}

export async function exportArticlesDocx(articles: Article[]): Promise<Buffer> {
  const children: Paragraph[] = [];
  for (const article of articles) {
    children.push(
      new Paragraph({
        text: article.title,
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 200 },
      }),
    );
    if (article.subtitle) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: article.subtitle,
              italics: true,
              size: 22,
              font: "Times New Roman",
            }),
          ],
          spacing: { after: 200 },
        }),
      );
    }
    if (article.primary_scripture) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({
              text: article.primary_scripture,
              italics: true,
              size: 22,
              font: "Times New Roman",
            }),
          ],
          spacing: { after: 300 },
        }),
      );
    }
    children.push(...paragraphsFromText(article.body_html));
    if (article.biblical_context) {
      children.push(
        new Paragraph({
          text: "Biblical Context",
          heading: HeadingLevel.HEADING_2,
        }),
      );
      children.push(...paragraphsFromText(article.biblical_context));
    }
    if (article.personal_reflection) {
      children.push(
        new Paragraph({
          text: "Reflection",
          heading: HeadingLevel.HEADING_2,
        }),
      );
      children.push(...paragraphsFromText(article.personal_reflection));
    }
    if (article.practical_application) {
      children.push(
        new Paragraph({
          text: "Application",
          heading: HeadingLevel.HEADING_2,
        }),
      );
      children.push(...paragraphsFromText(article.practical_application));
    }
    if (article.reflection_questions) {
      children.push(
        new Paragraph({
          text: "Reflection Questions",
          heading: HeadingLevel.HEADING_2,
        }),
      );
      children.push(...paragraphsFromText(article.reflection_questions));
    }
    if (article.closing_prayer) {
      children.push(
        new Paragraph({
          text: "Closing Prayer",
          heading: HeadingLevel.HEADING_2,
        }),
      );
      children.push(...paragraphsFromText(article.closing_prayer));
    }
    children.push(new Paragraph({ text: "" }));
  }

  const doc = new Document({
    sections: [{ children }],
  });
  return Packer.toBuffer(doc);
}

export async function exportCollectionDocx(
  collection: Collection,
  chapters: CollectionChapter[],
  items: CollectionItem[],
  articlesById: Record<string, Article>,
): Promise<Buffer> {
  const ordered: Article[] = [];
  if (chapters.length === 0) {
    for (const item of items) {
      const a = articlesById[item.article_id];
      if (a) ordered.push(a);
    }
  } else {
    for (const chapter of chapters) {
      const chapterItems = items
        .filter((i) => i.chapter_id === chapter.id)
        .sort((a, b) => a.sort_order - b.sort_order);
      for (const item of chapterItems) {
        const a = articlesById[item.article_id];
        if (a) ordered.push(a);
      }
    }
  }
  const preface = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: collection.title,
            heading: HeadingLevel.TITLE,
          }),
          ...paragraphsFromText(collection.introduction),
          ...(await (async () => {
            const buf = await exportArticlesDocx(ordered);
            void buf;
            return [] as Paragraph[];
          })()),
        ],
      },
    ],
  });
  void preface;
  // Build a single document with title + articles
  const children: Paragraph[] = [
    new Paragraph({
      text: collection.title,
      heading: HeadingLevel.TITLE,
      spacing: { after: 400 },
    }),
    ...paragraphsFromText(collection.introduction),
  ];
  for (const chapter of chapters) {
    children.push(
      new Paragraph({
        text: chapter.title,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 400, after: 200 },
      }),
    );
    children.push(...paragraphsFromText(chapter.introduction));
    const chapterItems = items
      .filter((i) => i.chapter_id === chapter.id)
      .sort((a, b) => a.sort_order - b.sort_order);
    for (const item of chapterItems) {
      const article = articlesById[item.article_id];
      if (!article) continue;
      children.push(
        new Paragraph({
          text: article.title,
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 300, after: 200 },
        }),
      );
      if (article.primary_scripture) {
        children.push(
          new Paragraph({
            children: [
              new TextRun({
                text: article.primary_scripture,
                italics: true,
                size: 22,
                font: "Times New Roman",
              }),
            ],
            spacing: { after: 200 },
          }),
        );
      }
      children.push(...paragraphsFromText(article.body_html));
    }
  }
  if (chapters.length === 0) {
    for (const article of ordered) {
      children.push(
        new Paragraph({
          text: article.title,
          heading: HeadingLevel.HEADING_1,
          spacing: { before: 400, after: 200 },
        }),
      );
      children.push(...paragraphsFromText(article.body_html));
    }
  }
  const doc = new Document({ sections: [{ children }] });
  return Packer.toBuffer(doc);
}

export function exportSiteBackup(payload: unknown): string {
  return JSON.stringify(payload, null, 2);
}
