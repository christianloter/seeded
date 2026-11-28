import { nanoid } from "nanoid";
import { hashPassword } from "./auth";
import { sql, sqlOne } from "./db";
import { estimateReadingTime, slugify } from "./utils";

/**
 * Seeds taxonomy + clearly labeled SAMPLE content only.
 * Sample pieces are marked is_sample = true and titled as examples.
 */
export async function seedIfEmpty(options?: {
  adminEmail?: string;
  adminPassword?: string;
  adminName?: string;
}): Promise<{ seeded: boolean; message: string }> {
  const count = await sqlOne<{ count: string }>(
    "select count(*)::text as count from articles",
  );
  if (Number(count?.count ?? 0) > 0) {
    return { seeded: false, message: "Content already exists." };
  }

  const adminCount = await sqlOne<{ count: string }>(
    "select count(*)::text as count from admins",
  );
  const bootstrapPassword =
    options?.adminPassword || process.env.ADMIN_PASSWORD?.trim() || "";
  if (Number(adminCount?.count ?? 0) === 0 && bootstrapPassword) {
    const email =
      options?.adminEmail ||
      process.env.ADMIN_EMAIL?.trim() ||
      "admin@thedecrease.local";
    const name = options?.adminName || "Administrator";
    await sql(
      `insert into admins (id, email, name, password_hash) values ($1,$2,$3,$4)`,
      [nanoid(), email.toLowerCase(), name, await hashPassword(bootstrapPassword)],
    );
  }

  const categories = [
    {
      id: nanoid(),
      name: "Humility",
      slug: "humility",
      description: "Walking in the way of decrease.",
      content_type: "devotional",
    },
    {
      id: nanoid(),
      name: "Discipleship",
      slug: "discipleship",
      description: "Following Christ day by day.",
      content_type: "devotional",
    },
    {
      id: nanoid(),
      name: "Word Studies",
      slug: "word-studies",
      description: "Careful attention to biblical language.",
      content_type: "scripture",
    },
    {
      id: nanoid(),
      name: "Prayer Guides",
      slug: "prayer-guides",
      description: "Practical helps for prayer.",
      content_type: "resource",
    },
  ];

  for (const c of categories) {
    await sql(
      `insert into categories (id, name, slug, description, content_type)
       values ($1,$2,$3,$4,$5)`,
      [c.id, c.name, c.slug, c.description, c.content_type],
    );
  }

  const tags = ["Surrender", "Christ", "Scripture", "Growth", "Prayer"].map(
    (name) => ({ id: nanoid(), name, slug: slugify(name) }),
  );
  for (const t of tags) {
    await sql(`insert into tags (id, name, slug) values ($1,$2,$3)`, [
      t.id,
      t.name,
      t.slug,
    ]);
  }

  const seriesId = nanoid();
  await sql(
    `insert into series (id, title, slug, description, content_type)
     values ($1,$2,$3,$4,$5)`,
    [
      seriesId,
      "Sample Series: The Way of Decrease",
      "sample-way-of-decrease",
      "Example series structure for organizing related writing.",
      "devotional",
    ],
  );

  const sampleDevotionalBody = `
<p><em>This is sample content for demonstration only. It is not published ministry writing.</em></p>
<p>The Christian life is not a project of self-enlargement. It is a quiet, daily turning toward Jesus Christ—the One who must increase.</p>
<p>John the Baptist spoke these words not as a slogan, but as a settled conviction. His joy was complete as attention shifted away from himself and toward the Bridegroom.</p>
<p>To decrease is not self-hatred. It is the glad surrender of centrality. It is learning to live as a witness rather than as the center of the story.</p>
`;

  const samples = [
    {
      content_type: "devotional" as const,
      title: "Sample: He Must Increase",
      subtitle: "An example of the reading layout for devotionals",
      excerpt:
        "A demonstration piece on John 3:30 showing how devotionals appear on The Decrease.",
      primary_scripture:
        "He must increase, but I must decrease. — John 3:30 (NKJV)",
      bible_book: "John",
      testament: "new" as const,
      category_id: categories[0].id,
      series_id: seriesId,
      featured: true,
      biblical_context:
        "John the Baptist responds to concerns that Jesus is drawing more disciples. His answer reveals a heart aligned with God's purpose rather than personal platform.",
      personal_reflection:
        "Sample reflection text: when ambition quietly seeks attention, this verse reorders desire.",
      practical_application:
        "Sample application: begin the day by asking where Christ can increase in your speech, priorities, and relationships.",
      reflection_questions:
        "Where am I seeking increase for myself?\nWhat would it look like for Christ to increase in this season?\nHow does joy grow when attention shifts toward Him?",
      closing_prayer:
        "Lord Jesus, increase in me. Teach me the freedom of decrease. Amen.",
      tags: [tags[0].id, tags[1].id, tags[2].id],
    },
    {
      content_type: "devotional" as const,
      title: "Sample: Less of Me",
      subtitle: "Example layout for a shorter reflection",
      excerpt:
        "A second sample entry illustrating archive cards, filters, and related content.",
      primary_scripture:
        "I have been crucified with Christ; it is no longer I who live, but Christ lives in me. — Galatians 2:20 (NKJV)",
      bible_book: "Galatians",
      testament: "new" as const,
      category_id: categories[1].id,
      series_id: seriesId,
      featured: false,
      biblical_context: "",
      personal_reflection: "",
      practical_application:
        "Sample application: notice one place today where self can step aside so Christ can be seen.",
      reflection_questions: "What does 'Christ lives in me' mean in ordinary hours?",
      closing_prayer: "Father, form Christ in me. Amen.",
      tags: [tags[1].id, tags[3].id],
    },
    {
      content_type: "scripture" as const,
      title: "Sample Study: John 3:22–36",
      subtitle: "Example verse study structure",
      excerpt:
        "A sample Scripture study showing how biblical teaching pages are organized.",
      primary_scripture:
        "He must increase, but I must decrease. — John 3:30 (NKJV)",
      bible_book: "John",
      testament: "new" as const,
      category_id: categories[2].id,
      series_id: null,
      featured: false,
      biblical_context:
        "Sample context notes would explore Judean ministry, baptism, and John's witness.",
      personal_reflection: "",
      practical_application: "",
      reflection_questions: "How does John's humility instruct the church today?",
      closing_prayer: "",
      tags: [tags[2].id],
    },
    {
      content_type: "journal" as const,
      title: "Sample Journal: Learning to Step Aside",
      subtitle: "Example personal reflection tone",
      excerpt:
        "A sample journal entry demonstrating the quieter, personal voice of this section.",
      primary_scripture: "John 3:30",
      bible_book: "John",
      testament: "new" as const,
      category_id: null,
      series_id: null,
      featured: false,
      biblical_context: "",
      personal_reflection:
        "Sample note: decrease is often practiced in unnoticed choices—listening longer, speaking less of self, pointing elsewhere.",
      practical_application: "",
      reflection_questions: "",
      closing_prayer: "Lord, make me content to be small if You are made much of. Amen.",
      tags: [tags[0].id, tags[4].id],
    },
    {
      content_type: "resource" as const,
      title: "Sample Resource: Seven-Day Decrease Reading Plan",
      subtitle: "Example resource listing",
      excerpt:
        "A sample resource entry. Replace with your own guides, PDFs, and discipleship materials.",
      primary_scripture: "John 3:30",
      bible_book: "John",
      testament: "new" as const,
      category_id: categories[3].id,
      series_id: null,
      featured: false,
      biblical_context: "",
      personal_reflection: "",
      practical_application:
        "Sample plan structure: one passage per day focused on humility and discipleship.",
      reflection_questions: "",
      closing_prayer: "",
      tags: [tags[3].id],
      resource_type: "reading-plan",
    },
  ];

  for (const sample of samples) {
    const id = nanoid();
    const slug = slugify(sample.title);
    const body_html = sampleDevotionalBody;
    const reading = estimateReadingTime(
      [
        body_html,
        sample.biblical_context,
        sample.personal_reflection,
        sample.practical_application,
        sample.reflection_questions,
        sample.closing_prayer,
      ].join(" "),
    );
    await sql(
      `insert into articles (
        id, content_type, title, slug, subtitle, excerpt, body_html, body_json,
        status, published_at, author_name, reading_time_minutes, featured,
        category_id, series_id, primary_scripture, scripture_translation,
        biblical_context, personal_reflection, practical_application,
        reflection_questions, closing_prayer, testament, bible_book,
        resource_type, seo_title, seo_description, is_sample
      ) values (
        $1,$2,$3,$4,$5,$6,$7,$8,
        'published', now(), '', $9, $10,
        $11,$12,$13,'NKJV',
        $14,$15,$16,
        $17,$18,$19,$20,
        $21,$22,$23,true
      )`,
      [
        id,
        sample.content_type,
        sample.title,
        slug,
        sample.subtitle,
        sample.excerpt,
        body_html,
        "",
        reading,
        sample.featured,
        sample.category_id,
        sample.series_id,
        sample.primary_scripture,
        sample.biblical_context,
        sample.personal_reflection,
        sample.practical_application,
        sample.reflection_questions,
        sample.closing_prayer,
        sample.testament,
        sample.bible_book,
        sample.resource_type ?? "",
        sample.title,
        sample.excerpt,
      ],
    );
    for (const tagId of sample.tags) {
      await sql(
        `insert into article_tags (article_id, tag_id) values ($1,$2)`,
        [id, tagId],
      );
    }
  }

  await sql(
    `insert into site_settings (key, value) values ($1,$2)
     on conflict (key) do update set value = excluded.value`,
    ["seeded_at", new Date().toISOString()],
  );

  return {
    seeded: true,
    message:
      "Sample taxonomy and labeled sample content created. Replace with your own writing.",
  };
}
