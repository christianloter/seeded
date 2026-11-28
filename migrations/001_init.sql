-- The Decrease CMS schema

create table if not exists admins (
  id text primary key,
  email text not null unique,
  name text not null default 'Administrator',
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists site_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create table if not exists categories (
  id text primary key,
  name text not null unique,
  slug text not null unique,
  description text not null default '',
  content_type text not null default 'all',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists tags (
  id text primary key,
  name text not null unique,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists series (
  id text primary key,
  title text not null,
  slug text not null unique,
  description text not null default '',
  content_type text not null default 'devotional',
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists media (
  id text primary key,
  filename text not null,
  original_name text not null,
  mime_type text not null,
  size_bytes integer not null default 0,
  alt_text text not null default '',
  caption text not null default '',
  data_base64 text not null,
  created_at timestamptz not null default now()
);

create table if not exists articles (
  id text primary key,
  content_type text not null check (content_type in ('devotional', 'scripture', 'journal', 'resource')),
  title text not null,
  slug text not null,
  subtitle text not null default '',
  excerpt text not null default '',
  body_html text not null default '',
  body_json text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'scheduled', 'archived')),
  published_at timestamptz,
  scheduled_for timestamptz,
  author_name text not null default '',
  reading_time_minutes integer not null default 1,
  featured boolean not null default false,
  featured_image_id text references media(id) on delete set null,
  category_id text references categories(id) on delete set null,
  series_id text references series(id) on delete set null,
  series_order integer not null default 0,
  primary_scripture text not null default '',
  scripture_translation text not null default 'NKJV',
  supporting_scripture text not null default '',
  biblical_context text not null default '',
  personal_reflection text not null default '',
  practical_application text not null default '',
  reflection_questions text not null default '',
  closing_prayer text not null default '',
  testament text not null default '' check (testament in ('', 'old', 'new')),
  bible_book text not null default '',
  resource_file_id text references media(id) on delete set null,
  resource_type text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  og_image_id text references media(id) on delete set null,
  is_sample boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (content_type, slug)
);

create index if not exists articles_status_published_idx on articles (status, published_at desc);
create index if not exists articles_type_status_idx on articles (content_type, status);
create index if not exists articles_bible_book_idx on articles (bible_book);
create index if not exists articles_featured_idx on articles (featured) where featured = true;

create table if not exists article_tags (
  article_id text not null references articles(id) on delete cascade,
  tag_id text not null references tags(id) on delete cascade,
  primary key (article_id, tag_id)
);

create table if not exists related_articles (
  article_id text not null references articles(id) on delete cascade,
  related_id text not null references articles(id) on delete cascade,
  sort_order integer not null default 0,
  primary key (article_id, related_id)
);

create table if not exists collections (
  id text primary key,
  title text not null,
  slug text not null unique,
  introduction text not null default '',
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists collection_chapters (
  id text primary key,
  collection_id text not null references collections(id) on delete cascade,
  title text not null,
  introduction text not null default '',
  sort_order integer not null default 0
);

create table if not exists collection_items (
  id text primary key,
  collection_id text not null references collections(id) on delete cascade,
  chapter_id text references collection_chapters(id) on delete set null,
  article_id text not null references articles(id) on delete cascade,
  sort_order integer not null default 0
);

create table if not exists sessions (
  id text primary key,
  admin_id text not null references admins(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists sessions_expires_idx on sessions (expires_at);
