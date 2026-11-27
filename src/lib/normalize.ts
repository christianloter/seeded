/** Normalize Scripture text for forgiving comparison (KJV quirks + typing). */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/—|–/g, "-")
    .replace(/[^a-z0-9'\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function textsMatch(a: string, b: string): boolean {
  return normalizeText(a) === normalizeText(b);
}

/** Similarity 0–1 using token overlap + length (good enough for grading). */
export function textSimilarity(attempt: string, target: string): number {
  const a = normalizeText(attempt);
  const b = normalizeText(target);
  if (!a || !b) return 0;
  if (a === b) return 1;

  const aTokens = a.split(" ");
  const bTokens = b.split(" ");
  const bSet = new Set(bTokens);
  let hit = 0;
  for (const t of aTokens) {
    if (bSet.has(t)) hit += 1;
  }
  const coverage = hit / bTokens.length;
  const lengthRatio =
    Math.min(aTokens.length, bTokens.length) /
    Math.max(aTokens.length, bTokens.length);
  return coverage * 0.75 + lengthRatio * 0.25;
}

export type RefParts = {
  book: string;
  chapter: number;
  verse: number;
  verseEnd?: number;
};

const BOOK_ALIASES: Record<string, string> = {
  ps: "psalm",
  psalm: "psalm",
  psalms: "psalm",
  prv: "proverbs",
  prov: "proverbs",
  proverb: "proverbs",
  proverbs: "proverbs",
  mt: "matthew",
  matt: "matthew",
  matthew: "matthew",
  mk: "mark",
  mark: "mark",
  lk: "luke",
  luke: "luke",
  jn: "john",
  joh: "john",
  john: "john",
  "1 jn": "1 john",
  "1 john": "1 john",
  "1john": "1 john",
  ac: "acts",
  act: "acts",
  acts: "acts",
  ro: "romans",
  rom: "romans",
  roman: "romans",
  romans: "romans",
  tt: "titus",
  tit: "titus",
  titus: "titus",
  isa: "isaiah",
  is: "isaiah",
  isaiah: "isaiah",
  eph: "ephesians",
  ephesians: "ephesians",
  heb: "hebrews",
  hebrews: "hebrews",
  jas: "james",
  jam: "james",
  james: "james",
  hab: "habakkuk",
  habakkuk: "habakkuk",
  php: "philippians",
  phil: "philippians",
  philippians: "philippians",
  "1 th": "1 thessalonians",
  "1 thess": "1 thessalonians",
  "1 thessalonians": "1 thessalonians",
  "1thessalonians": "1 thessalonians",
  jer: "jeremiah",
  jeremiah: "jeremiah",
  col: "colossians",
  colossians: "colossians",
  jos: "joshua",
  josh: "joshua",
  joshua: "joshua",
  "2 ti": "2 timothy",
  "2 tim": "2 timothy",
  "2 timothy": "2 timothy",
  "2timothy": "2 timothy",
  "1 pe": "1 peter",
  "1 pet": "1 peter",
  "1 peter": "1 peter",
  "1peter": "1 peter",
  dan: "daniel",
  daniel: "daniel",
  jl: "joel",
  joel: "joel",
  "2 co": "2 corinthians",
  "2 cor": "2 corinthians",
  "2 corinthians": "2 corinthians",
  "2corinthians": "2 corinthians",
  "1 co": "1 corinthians",
  "1 cor": "1 corinthians",
  "1 corinthians": "1 corinthians",
  "1corinthians": "1 corinthians",
};

export function normalizeBook(book: string): string {
  const key = book.toLowerCase().replace(/\./g, "").trim();
  return BOOK_ALIASES[key] ?? key;
}

/** Parse "John 3:5", "Psalm 23:1-6", "Acts 2:38–39", etc. */
export function parseReference(input: string): RefParts | null {
  const cleaned = input
    .trim()
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ");
  const m = cleaned.match(
    /^((?:\d+\s+)?[A-Za-z]+(?:\s+[A-Za-z]+)?)\s+(\d+)\s*:\s*(\d+)(?:\s*-\s*(\d+))?$/,
  );
  if (!m) return null;
  const book = normalizeBook(m[1].replace(/\s+/g, " "));
  const chapter = Number(m[2]);
  const verse = Number(m[3]);
  const verseEnd = m[4] ? Number(m[4]) : undefined;
  if (!book || !chapter || !verse) return null;
  return { book, chapter, verse, verseEnd };
}

export function referencesMatch(
  attempt: string,
  expected: RefParts & { book: string },
): boolean {
  const parsed = parseReference(attempt);
  if (!parsed) return false;
  if (normalizeBook(parsed.book) !== normalizeBook(expected.book)) return false;
  if (parsed.chapter !== expected.chapter) return false;
  if (parsed.verse !== expected.verse) return false;
  const expEnd = expected.verseEnd ?? expected.verse;
  const gotEnd = parsed.verseEnd ?? parsed.verse;
  return gotEnd === expEnd;
}

/** Build cloze: hide ~35% of content words, keep first/last visible-ish. */
export function buildCloze(text: string, seed: number): {
  prompt: string;
  answers: string[];
} {
  const words = text.split(/(\s+)/);
  const contentIdx: number[] = [];
  words.forEach((w, i) => {
    if (/[A-Za-z]/.test(w) && w.replace(/[^A-Za-z]/g, "").length > 2) {
      contentIdx.push(i);
    }
  });

  const hideCount = Math.max(2, Math.min(6, Math.floor(contentIdx.length * 0.35)));
  const picks = new Set<number>();
  let x = seed % 2147483647 || 1;
  while (picks.size < hideCount && picks.size < contentIdx.length) {
    x = (x * 48271) % 2147483647;
    picks.add(contentIdx[x % contentIdx.length]);
  }

  const answers: string[] = [];
  const promptParts = words.map((w, i) => {
    if (!picks.has(i)) return w;
    const bare = w.replace(/[^A-Za-z']/g, "");
    answers.push(bare);
    const punct = w.slice(bare.length);
    return `____${punct}`;
  });

  return { prompt: promptParts.join(""), answers };
}

export function clozeAnswersMatch(attempt: string, answers: string[]): boolean {
  const parts = attempt
    .split(/[,\n|/]+/)
    .map((p) => normalizeText(p))
    .filter(Boolean);
  if (parts.length !== answers.length) {
    // Also allow space-separated if count matches token guess
    const spaceParts = normalizeText(attempt).split(" ").filter(Boolean);
    if (spaceParts.length === answers.length) {
      return answers.every(
        (a, i) => normalizeText(a) === normalizeText(spaceParts[i]),
      );
    }
    return false;
  }
  return answers.every((a, i) => normalizeText(a) === parts[i]);
}

/** First-letter skeleton: "T L i m s; I s n w." */
export function buildInitials(text: string): string {
  return text
    .split(/(\s+)/)
    .map((chunk) => {
      if (!/[A-Za-z]/.test(chunk)) return chunk;
      const letters = chunk.match(/[A-Za-z']/g) ?? [];
      if (letters.length === 0) return chunk;
      const first = letters[0];
      const rest = letters
        .slice(1)
        .map((ch) => (/[A-Za-z]/.test(ch) ? "_" : ch))
        .join("");
      const punct = chunk.replace(/[A-Za-z']/g, "");
      return first + rest + punct;
    })
    .join("");
}

export function tokenizeWords(text: string): string[] {
  return text.match(/[A-Za-z']+/g) ?? [];
}

/** Deterministic shuffle for word-order puzzles. */
export function shuffleWords(words: string[], seed: number): string[] {
  const arr = [...words];
  let x = seed % 2147483647 || 1;
  for (let i = arr.length - 1; i > 0; i -= 1) {
    x = (x * 48271) % 2147483647;
    const j = x % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  // Avoid accidental identity shuffle on short lists
  if (arr.length > 1 && arr.every((w, i) => w === words[i])) {
    [arr[0], arr[arr.length - 1]] = [arr[arr.length - 1], arr[0]];
  }
  return arr;
}

export function wordsInOrder(attempt: string[], expected: string[]): boolean {
  if (attempt.length !== expected.length) return false;
  return attempt.every(
    (w, i) => normalizeText(w) === normalizeText(expected[i]),
  );
}
