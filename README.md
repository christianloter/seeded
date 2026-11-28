# The Decrease.

> He must increase, but I must decrease. — John 3:30 (NKJV)

A production website and CMS for a personal Christian ministry: devotionals, Scripture studies, journal reflections, and resources—designed as a long-term editorial home, not a personal brand.

## Architecture decisions

| Choice | Why |
| --- | --- |
| Next.js App Router + TypeScript | Long-term maintainability, SSR/SEO, single codebase for public site + admin |
| Postgres (+ PGlite locally) | Real durable content storage; Cursor Apps can provision Postgres; local zero-setup via PGlite on disk |
| TipTap | Comfortable long-form editing with headings, quotes, Scripture callouts, images, links |
| DB-stored media (base64) | Keeps images/PDFs exportable with site backups—no proprietary lock-in |
| Password admin sessions (JWT + hashed password) | Private CMS without exposing publishing APIs publicly |
| Collections → Markdown/DOCX | Supports multi-year book development without copy-paste |

## Stack

- **Next.js** (App Router) + TypeScript + Tailwind CSS
- **PostgreSQL** in production (`DATABASE_URL`); **PGlite** locally when unset
- TipTap rich-text editor
- Password-authenticated private admin dashboard
- Markdown / DOCX export and full JSON backup

## Local development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

1. Visit `/admin/setup` once to create the administrator account.
2. Sign in at `/admin/login`.
3. Sample content is labeled **Sample** and is for layout demonstration only.

Optional bootstrap via environment:

- `AUTH_SECRET` — signing secret for admin sessions (required in production)
- `ADMIN_EMAIL` / `ADMIN_PASSWORD` — optional one-time admin bootstrap when seeding
- `NEXT_PUBLIC_SITE_URL` — canonical site URL for SEO metadata and sitemap

## Admin capabilities

- Create, edit, draft, preview, publish, schedule, unpublish/archive, delete, duplicate
- Optional article sections (context, reflection, application, questions, prayer)
- Categories, tags, series, Scripture book filters
- Media library (images/PDFs stored in the database)
- Collections for book development with chapter ordering
- Export selected articles or collections to Markdown / DOCX
- Full-site JSON backup for ownership and migration

## Publishing notes

Publish as a **private** Cursor app so only you can open the site while writing, or **public** when ready. Set `AUTH_SECRET` (and optionally `ADMIN_PASSWORD`) as app secrets before relying on production auth.

The app declares Postgres via `cursor-app.json` / `migrations/`.
