/**
 * Seeds clearly labeled SAMPLE content for local development.
 * Never presents invented writing as genuine published ministry content.
 */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

// Dynamic import of compiled seed via tsx alternative: run through next API instead.
console.log(
  "Seed via: npm run dev, then POST /api/admin/seed (authenticated) or visit /admin/setup",
);
