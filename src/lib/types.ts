export type ContentType = "devotional" | "scripture" | "journal" | "resource";
export type ArticleStatus = "draft" | "published" | "scheduled" | "archived";
export type Testament = "" | "old" | "new";

export interface Article {
  id: string;
  content_type: ContentType;
  title: string;
  slug: string;
  subtitle: string;
  excerpt: string;
  body_html: string;
  body_json: string;
  status: ArticleStatus;
  published_at: string | null;
  scheduled_for: string | null;
  author_name: string;
  reading_time_minutes: number;
  featured: boolean;
  featured_image_id: string | null;
  category_id: string | null;
  series_id: string | null;
  series_order: number;
  primary_scripture: string;
  scripture_translation: string;
  supporting_scripture: string;
  biblical_context: string;
  personal_reflection: string;
  practical_application: string;
  reflection_questions: string;
  closing_prayer: string;
  testament: Testament;
  bible_book: string;
  resource_file_id: string | null;
  resource_type: string;
  seo_title: string;
  seo_description: string;
  og_image_id: string | null;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
  category_name?: string | null;
  category_slug?: string | null;
  series_title?: string | null;
  series_slug?: string | null;
  featured_image_mime?: string | null;
  tag_names?: string | null;
  tag_slugs?: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  content_type: string;
  sort_order: number;
  created_at: string;
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  created_at: string;
}

export interface Series {
  id: string;
  title: string;
  slug: string;
  description: string;
  content_type: string;
  sort_order: number;
  created_at: string;
}

export interface Media {
  id: string;
  filename: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  alt_text: string;
  caption: string;
  data_base64?: string;
  created_at: string;
}

export interface Collection {
  id: string;
  title: string;
  slug: string;
  introduction: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface CollectionChapter {
  id: string;
  collection_id: string;
  title: string;
  introduction: string;
  sort_order: number;
}

export interface CollectionItem {
  id: string;
  collection_id: string;
  chapter_id: string | null;
  article_id: string;
  sort_order: number;
  article_title?: string;
  article_slug?: string;
  content_type?: string;
}

export interface Admin {
  id: string;
  email: string;
  name: string;
  password_hash: string;
  created_at: string;
  updated_at: string;
}

export const CONTENT_TYPE_LABELS: Record<ContentType, string> = {
  devotional: "Devotional",
  scripture: "Scripture",
  journal: "Journal",
  resource: "Resource",
};

export const CONTENT_TYPE_PATHS: Record<ContentType, string> = {
  devotional: "devotionals",
  scripture: "scripture",
  journal: "journal",
  resource: "resources",
};

export const BIBLE_BOOKS = {
  old: [
    "Genesis",
    "Exodus",
    "Leviticus",
    "Numbers",
    "Deuteronomy",
    "Joshua",
    "Judges",
    "Ruth",
    "1 Samuel",
    "2 Samuel",
    "1 Kings",
    "2 Kings",
    "1 Chronicles",
    "2 Chronicles",
    "Ezra",
    "Nehemiah",
    "Esther",
    "Job",
    "Psalms",
    "Proverbs",
    "Ecclesiastes",
    "Song of Solomon",
    "Isaiah",
    "Jeremiah",
    "Lamentations",
    "Ezekiel",
    "Daniel",
    "Hosea",
    "Joel",
    "Amos",
    "Obadiah",
    "Jonah",
    "Micah",
    "Nahum",
    "Habakkuk",
    "Zephaniah",
    "Haggai",
    "Zechariah",
    "Malachi",
  ],
  new: [
    "Matthew",
    "Mark",
    "Luke",
    "John",
    "Acts",
    "Romans",
    "1 Corinthians",
    "2 Corinthians",
    "Galatians",
    "Ephesians",
    "Philippians",
    "Colossians",
    "1 Thessalonians",
    "2 Thessalonians",
    "1 Timothy",
    "2 Timothy",
    "Titus",
    "Philemon",
    "Hebrews",
    "James",
    "1 Peter",
    "2 Peter",
    "1 John",
    "2 John",
    "3 John",
    "Jude",
    "Revelation",
  ],
} as const;
