import { useEffect, useMemo, useState } from "react";
import {
  DECKS,
  VERSES,
  formatReference,
  versesInDeck,
  type DeckId,
  type Verse,
} from "./data/verses";
import {
  applyGrade,
  isDue,
  isSeeded,
  markIntroduced,
  type Grade,
  type VerseProgress,
} from "./lib/srs";
import {
  buildCloze,
  buildInitials,
  clozeAnswersMatch,
  normalizeBook,
  referencesMatch,
  shuffleWords,
  textSimilarity,
  textsMatch,
  tokenizeWords,
  wordsInOrder,
} from "./lib/normalize";
import { loadProgress, saveProgress, type ProgressMap } from "./lib/storage";

type Screen = "home" | "session" | "done";
type Mode =
  | "encode"
  | "cloze"
  | "initials"
  | "order"
  | "text"
  | "listen"
  | "reference"
  | "refbuild";

type QueueItem = {
  verse: Verse;
  mode: Mode;
  skill: "text" | "reference";
};

const SESSION_SIZE = 8;
const BOOKS = Array.from(new Set(VERSES.map((v) => v.book))).sort();

function LogoMark({ className = "logo-mark" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="50" rx="18" ry="6" fill="#6a5238" opacity="0.35" />
      <ellipse cx="32" cy="44" rx="7" ry="5" fill="#6a5238" />
      <path
        d="M32 44 C32 36 32 28 32 18"
        stroke="#2f5d32"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      <path
        d="M32 28 C24 26 18 20 20 14 C28 16 32 22 32 28Z"
        fill="#2f5d32"
      />
      <path
        d="M32 24 C40 22 46 16 44 10 C36 12 32 18 32 24Z"
        fill="#234826"
      />
    </svg>
  );
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

function pickMode(
  p: VerseProgress,
  verseId: string,
): { mode: Mode; skill: "text" | "reference" } {
  if (!p.introduced || p.level === 0) {
    return { mode: "encode", skill: "text" };
  }

  const textDue = isDue(p.text);
  const refDue = isDue(p.reference);
  const mix = Math.abs(hash(verseId + String(p.text.repetitions))) % 3;

  if (p.level < 2) {
    return {
      mode: mix === 0 ? "cloze" : mix === 1 ? "initials" : "order",
      skill: "text",
    };
  }

  if (refDue && !textDue) {
    return { mode: mix === 0 ? "refbuild" : "reference", skill: "reference" };
  }
  if (textDue && !refDue) {
    const textModes: Mode[] = ["text", "listen", "initials", "order", "cloze"];
    return { mode: textModes[mix % textModes.length], skill: "text" };
  }
  if (p.level >= 3 && refDue) {
    return { mode: mix === 0 ? "refbuild" : "reference", skill: "reference" };
  }
  if (textDue) return { mode: "text", skill: "text" };
  if (refDue) return { mode: "reference", skill: "reference" };

  if (p.text.repetitions <= p.reference.repetitions) {
    return {
      mode: p.level < 2 ? "cloze" : mix === 0 ? "listen" : "text",
      skill: "text",
    };
  }
  return { mode: "refbuild", skill: "reference" };
}

function buildQueue(progress: ProgressMap, deckFilter?: DeckId): QueueItem[] {
  const pool = deckFilter ? versesInDeck(deckFilter) : [...VERSES];
  const scored = pool.map((verse) => {
    const p = progress[verse.id];
    const { mode, skill } = pickMode(p, verse.id);
    const dueAt = Math.min(p.text.due, p.reference.due);
    const urgency =
      (isDue(p.text) ? 2 : 0) +
      (isDue(p.reference) ? 2 : 0) +
      (!p.introduced ? 3 : 0) +
      (Date.now() - dueAt > 0 ? 1 : 0);
    return { verse, mode, skill, urgency, dueAt };
  });

  scored.sort((a, b) => b.urgency - a.urgency || a.dueAt - b.dueAt);

  const selected: QueueItem[] = [];
  const newOnes = scored.filter((s) => !progress[s.verse.id].introduced);
  const dueOnes = scored.filter(
    (s) =>
      progress[s.verse.id].introduced &&
      (isDue(progress[s.verse.id].text) ||
        isDue(progress[s.verse.id].reference)),
  );
  const rest = scored.filter(
    (s) => !newOnes.includes(s) && !dueOnes.includes(s),
  );

  for (const s of [...dueOnes, ...newOnes.slice(0, 3), ...rest]) {
    if (selected.length >= SESSION_SIZE) break;
    if (selected.some((x) => x.verse.id === s.verse.id)) continue;
    selected.push({ verse: s.verse, mode: s.mode, skill: s.skill });
  }
  return selected;
}

function modeCopy(mode: Mode): { drill: string; doThis: string } {
  switch (mode) {
    case "encode":
      return {
        drill: "Read once",
        doThis: "Read it aloud once or twice. Notice the words and the address.",
      };
    case "cloze":
      return {
        drill: "Fill the blanks",
        doThis: "Type the missing words in order, separated by commas.",
      };
    case "initials":
      return {
        drill: "First letters",
        doThis: "Use the first letters as a trail. Type the full verse.",
      };
    case "order":
      return {
        drill: "Word order",
        doThis: "Tap the words below in the correct order.",
      };
    case "text":
      return {
        drill: "Type the verse",
        doThis: "Look only at the reference. Type the verse from memory.",
      };
    case "listen":
      return {
        drill: "Listen & write",
        doThis:
          "Hear the reference, then write the verse. No peeking at the address.",
      };
    case "reference":
      return {
        drill: "Name the address",
        doThis: "Type the book, chapter, and verse (example: John 3:5).",
      };
    case "refbuild":
      return {
        drill: "Build the address",
        doThis: "Choose the book, then enter chapter and verse numbers.",
      };
  }
}

function phaseChip(mode: Mode, skill: "text" | "reference"): string {
  if (mode === "encode") return "Plant";
  return skill === "text" ? "Practice · Wording" : "Practice · Address";
}

function sortDecks(progress: ProgressMap) {
  return [...DECKS].sort((a, b) => {
    const score = (id: DeckId) => {
      const verses = versesInDeck(id);
      const rooted = verses.filter((v) => isSeeded(progress[v.id])).length;
      const started = verses.filter((v) => progress[v.id]?.introduced).length;
      const due = verses.filter((v) => {
        const p = progress[v.id];
        return (
          p &&
          (isDue(p.text) || isDue(p.reference) || !p.introduced)
        );
      }).length;
      return due * 1000 + started * 10 + rooted;
    };
    return score(b.id) - score(a.id);
  });
}

function speakReference(verse: Verse) {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const end =
    verse.verseEnd && verse.verseEnd !== verse.verse
      ? ` through ${verse.verseEnd}`
      : "";
  const utter = new SpeechSynthesisUtterance(
    `${verse.book} chapter ${verse.chapter} verse ${verse.verse}${end}`,
  );
  utter.rate = 0.92;
  window.speechSynthesis.speak(utter);
}

function gradeTextAttempt(
  answer: string,
  target: string,
): { feedback: { ok: boolean; detail: string }; autoGrade: Grade } {
  const sim = textSimilarity(answer, target);
  const exact = textsMatch(answer, target);
  const ok = exact || sim >= 0.92;
  const hard = !ok && sim >= 0.75;
  return {
    feedback: {
      ok: ok || hard,
      detail: exact
        ? "Exact wording."
        : ok
          ? "Very close — check the precise KJV below."
          : hard
            ? "Partially there. Compare, then grade honestly."
            : "Not yet. Read it once, then continue.",
    },
    autoGrade: exact ? "easy" : ok ? "good" : hard ? "hard" : "again",
  };
}

export default function App() {
  const [progress, setProgress] = useState<ProgressMap>(() => loadProgress());
  const [screen, setScreen] = useState<Screen>("home");
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [revealed, setRevealed] = useState(false);
  const [autoGrade, setAutoGrade] = useState<Grade | null>(null);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    detail: string;
  } | null>(null);
  const [sessionStats, setSessionStats] = useState({
    reviewed: 0,
    seededGain: 0,
  });
  const [orderPicked, setOrderPicked] = useState<string[]>([]);
  const [orderUsed, setOrderUsed] = useState<boolean[]>([]);
  const [refBook, setRefBook] = useState("");
  const [refChapter, setRefChapter] = useState("");
  const [refVerse, setRefVerse] = useState("");

  const stats = useMemo(() => {
    const values = Object.values(progress);
    const rooted = values.filter(isSeeded).length;
    const introduced = values.filter((p) => p.introduced).length;
    const reviewDue = values.filter(
      (p) =>
        p.introduced && (isDue(p.text) || isDue(p.reference)),
    ).length;
    const unplanted = values.filter((p) => !p.introduced).length;
    const handful = buildQueue(progress).length;
    return {
      rooted,
      introduced,
      reviewDue,
      unplanted,
      handful,
      total: VERSES.length,
    };
  }, [progress]);

  const sortedDecks = useMemo(() => sortDecks(progress), [progress]);

  const current = queue[index];
  const copy = current ? modeCopy(current.mode) : null;
  const progressPct =
    queue.length === 0
      ? 0
      : Math.round(((index + 1) / queue.length) * 100);

  const cloze = useMemo(() => {
    if (!current || current.mode !== "cloze") return null;
    return buildCloze(
      current.verse.text,
      index * 97 + current.verse.chapter * 13,
    );
  }, [current, index]);

  const initials = useMemo(() => {
    if (!current || current.mode !== "initials") return null;
    return buildInitials(current.verse.text);
  }, [current]);

  const orderWords = useMemo(() => {
    if (!current || current.mode !== "order") return [];
    return shuffleWords(
      tokenizeWords(current.verse.text),
      index * 41 + current.verse.verse * 17,
    );
  }, [current, index]);

  useEffect(() => {
    setOrderPicked([]);
    setOrderUsed(orderWords.map(() => false));
  }, [orderWords, index]);

  useEffect(() => {
    if (current?.mode === "listen") speakReference(current.verse);
    if (current?.mode === "refbuild") {
      setRefBook("");
      setRefChapter("");
      setRefVerse("");
    }
  }, [current, index]);

  function persist(next: ProgressMap) {
    setProgress(next);
    saveProgress(next);
  }

  function resetCardState() {
    setAnswer("");
    setRevealed(false);
    setFeedback(null);
    setAutoGrade(null);
    setOrderPicked([]);
    setRefBook("");
    setRefChapter("");
    setRefVerse("");
  }

  function startSession(deckId?: DeckId) {
    const q = buildQueue(progress, deckId);
    if (q.length === 0) return;
    setQueue(q);
    setIndex(0);
    resetCardState();
    setSessionStats({ reviewed: 0, seededGain: 0 });
    setScreen("session");
  }

  function updateProgress(
    verseId: string,
    mut: (p: VerseProgress) => VerseProgress,
  ) {
    const before = progress[verseId];
    const after = mut(before);
    persist({ ...progress, [verseId]: after });
    return { before, after };
  }

  function advance() {
    resetCardState();
    if (index + 1 >= queue.length) {
      setScreen("done");
      return;
    }
    setIndex((i) => i + 1);
  }

  function finishCheck(
    okFeedback: { ok: boolean; detail: string },
    grade: Grade,
  ) {
    setFeedback(okFeedback);
    setAutoGrade(grade);
    setRevealed(true);
  }

  function onEncodeContinue() {
    if (!current) return;
    updateProgress(current.verse.id, (p) => markIntroduced(p));
    setSessionStats((s) => ({ ...s, reviewed: s.reviewed + 1 }));
    advance();
  }

  function checkAnswer() {
    if (!current) return;
    const v = current.verse;

    if (current.mode === "cloze" && cloze) {
      const ok = clozeAnswersMatch(answer, cloze.answers);
      finishCheck(
        {
          ok,
          detail: ok
            ? "Missing words restored."
            : `Missing words: ${cloze.answers.join(" · ")}`,
        },
        ok ? "good" : "again",
      );
      return;
    }

    if (
      current.mode === "initials" ||
      current.mode === "text" ||
      current.mode === "listen"
    ) {
      const result = gradeTextAttempt(answer, v.text);
      finishCheck(result.feedback, result.autoGrade);
      return;
    }

    if (current.mode === "order") {
      const expected = tokenizeWords(v.text);
      const ok = wordsInOrder(orderPicked, expected);
      finishCheck(
        {
          ok,
          detail: ok
            ? "Correct order."
            : `Order: ${expected.join(" · ")}`,
        },
        ok ? "good" : "again",
      );
      return;
    }

    if (current.mode === "reference") {
      const ok = referencesMatch(answer, v);
      finishCheck(
        {
          ok,
          detail: ok
            ? "Address correct."
            : `Correct address: ${formatReference(v)}`,
        },
        ok ? "good" : "again",
      );
      return;
    }

    if (current.mode === "refbuild") {
      const bookOk = normalizeBook(refBook) === normalizeBook(v.book);
      const chapterOk = Number(refChapter) === v.chapter;
      const verseOk = Number(refVerse) === v.verse;
      const ok = bookOk && chapterOk && verseOk;
      finishCheck(
        {
          ok,
          detail: ok
            ? "Address correct."
            : `Correct address: ${formatReference(v)}`,
        },
        ok ? "good" : "again",
      );
    }
  }

  function submitGrade(grade: Grade) {
    if (!current) return;
    const seededBefore = isSeeded(progress[current.verse.id]);
    const { after } = updateProgress(current.verse.id, (p) =>
      applyGrade(p, current.skill, grade),
    );
    setSessionStats((s) => ({
      reviewed: s.reviewed + 1,
      seededGain:
        s.seededGain + (!seededBefore && isSeeded(after) ? 1 : 0),
    }));
    advance();
  }

  function pickOrderWord(i: number) {
    if (orderUsed[i] || revealed) return;
    setOrderPicked((prev) => [...prev, orderWords[i]]);
    setOrderUsed((prev) => prev.map((u, idx) => (idx === i ? true : u)));
  }

  function undoOrderWord() {
    if (revealed || orderPicked.length === 0) return;
    const last = orderPicked[orderPicked.length - 1];
    setOrderPicked((prev) => prev.slice(0, -1));
    setOrderUsed((prev) => {
      const next = [...prev];
      for (let i = orderWords.length - 1; i >= 0; i -= 1) {
        if (next[i] && orderWords[i] === last) {
          next[i] = false;
          break;
        }
      }
      return next;
    });
  }

  const showVerseAfter =
    current &&
    (current.mode === "text" ||
      current.mode === "initials" ||
      current.mode === "listen" ||
      current.mode === "order" ||
      current.mode === "cloze");

  return (
    <div className="app-shell">
      {screen === "home" && (
        <>
          <div className="topbar">
            <div className="brand-lockup">
              <LogoMark className="logo-mark logo-mark-brand" />
              <h1 className="brand-word">Seeded</h1>
            </div>
            <span className="version-caption">King James Version</span>
          </div>

          <section className="hero">
            <h2>Planting Scripture in the heart</h2>
            <p>
              Learn each verse’s words and address — until they’re written on
              your heart and you can quote both without looking them up.
            </p>
          </section>

          <div className="summary">
            <div className="summary-main">
              <p className="label">Today’s handful</p>
              <p className="big">{stats.handful}</p>
              <p className="sub">
                {stats.handful === 0
                  ? "Nothing due — open a deck below to practice."
                  : stats.handful === 1
                    ? "One verse in this sitting"
                    : `Up to ${SESSION_SIZE} verses this sitting`}
              </p>
            </div>
            <div className="summary-side">
              <p className="label">Progress</p>
              <div className="row">
                <span className="sub">Rooted</span>
                <strong>{stats.rooted}</strong>
              </div>
              {stats.rooted === 0 ? (
                <p className="empty-hint">None rooted yet — plant your first.</p>
              ) : null}
              <div className="row">
                <span className="sub">In library</span>
                <strong>{stats.total}</strong>
              </div>
              <div className="row">
                <span className="sub">Started</span>
                <strong>
                  {stats.introduced}/{stats.total}
                </strong>
              </div>
            </div>
          </div>

          <div className="cta-stack">
            <button
              type="button"
              className="btn-primary"
              onClick={() => startSession()}
              disabled={stats.handful === 0}
            >
              {stats.introduced === 0
                ? "Start your first handful"
                : stats.handful === 0
                  ? "Nothing due right now"
                  : `Continue today’s handful · ${stats.handful}`}
            </button>
          </div>

          {stats.introduced === 0 ? (
            <div className="how">
              <p className="label">How it works</p>
              <ol>
                <li>
                  <strong>Plant</strong> a verse — read it once.
                </li>
                <li>
                  <strong>Practice</strong> with short drills (blanks, order,
                  typing, listening).
                </li>
                <li>
                  <strong>Root it</strong> — the wording and the
                  book/chapter/verse.
                </li>
              </ol>
            </div>
          ) : null}

          <p className="section-head">Decks</p>
          <div className="deck-list">
            {sortedDecks.map((deck) => {
              const verses = versesInDeck(deck.id);
              const rooted = verses.filter((v) =>
                isSeeded(progress[v.id]),
              ).length;
              const pct =
                verses.length === 0
                  ? 0
                  : Math.round((rooted / verses.length) * 100);
              return (
                <button
                  key={deck.id}
                  type="button"
                  className="deck-item"
                  onClick={() => startSession(deck.id)}
                >
                  <div className="deck-item-main">
                    <h3>{deck.name}</h3>
                    <p>{deck.blurb}</p>
                    <div className="deck-bar" aria-hidden="true">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  <div className="deck-meta">
                    <strong>
                      {rooted} of {verses.length}
                    </strong>
                    rooted
                  </div>
                </button>
              );
            })}
          </div>

          <p className="footnote">
            © {new Date().getFullYear()} Christian Loter. All rights reserved.
            <br />
            Scripture quotations: King James Version (public domain).
          </p>
        </>
      )}

      {screen === "session" && current && copy && (
        <div className="session">
          <div className="session-bar">
            <button
              type="button"
              className="link-btn"
              onClick={() => setScreen("home")}
            >
              ← Home
            </button>
            <div className="session-count">
              Today’s handful · {queue.length}{" "}
              {queue.length === 1 ? "verse" : "verses"} · {index + 1}/
              {queue.length}
            </div>
          </div>
          <div className="track" aria-hidden="true">
            <span style={{ width: `${Math.min(100, progressPct)}%` }} />
          </div>

          <div className="drill-card">
            <div className="drill-meta">
              <span className="chip">
                {phaseChip(current.mode, current.skill)}
              </span>
              <span className="chip quiet">{copy.drill}</span>
            </div>
            <p className="instruction">{copy.doThis}</p>

            {current.mode === "encode" && (
              <>
                <h2 className="reference-hero">
                  {formatReference(current.verse)}
                </h2>
                <p className="verse-body">{current.verse.text}</p>
                <div className="actions">
                  <button
                    type="button"
                    className="btn accent"
                    onClick={onEncodeContinue}
                  >
                    Plant this verse
                  </button>
                </div>
              </>
            )}

            {current.mode === "cloze" && cloze && (
              <>
                <p className="reference-hero" style={{ fontSize: "1.2rem" }}>
                  {formatReference(current.verse)}
                </p>
                <p className="verse-body">{cloze.prompt}</p>
                {!revealed && (
                  <>
                    <textarea
                      className="field"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="missing, words, here…"
                      autoFocus
                    />
                    <div className="actions">
                      <button
                        type="button"
                        className="btn accent"
                        onClick={checkAnswer}
                        disabled={!answer.trim()}
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() =>
                          finishCheck(
                            {
                              ok: false,
                              detail: `Missing words: ${cloze.answers.join(" · ")}`,
                            },
                            "again",
                          )
                        }
                      >
                        Show answer
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "initials" && initials && (
              <>
                <p className="reference-hero" style={{ fontSize: "1.2rem" }}>
                  {formatReference(current.verse)}
                </p>
                <p className="verse-body initials">{initials}</p>
                {!revealed && (
                  <>
                    <textarea
                      className="field"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="Type the full verse…"
                      autoFocus
                    />
                    <div className="actions">
                      <button
                        type="button"
                        className="btn accent"
                        onClick={checkAnswer}
                        disabled={!answer.trim()}
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() =>
                          finishCheck(
                            { ok: false, detail: current.verse.text },
                            "again",
                          )
                        }
                      >
                        Show answer
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "order" && (
              <>
                <p className="reference-hero" style={{ fontSize: "1.2rem" }}>
                  {formatReference(current.verse)}
                </p>
                <div className="word-bank">
                  {orderPicked.map((w, i) => (
                    <span key={`${w}-p-${i}`} className="word-chip placed">
                      {w}
                    </span>
                  ))}
                </div>
                {!revealed && (
                  <>
                    <div className="word-bank">
                      {orderWords.map((w, i) => (
                        <button
                          key={`${w}-b-${i}`}
                          type="button"
                          className={`word-chip ${orderUsed[i] ? "used" : ""}`}
                          onClick={() => pickOrderWord(i)}
                          disabled={orderUsed[i]}
                        >
                          {w}
                        </button>
                      ))}
                    </div>
                    <div className="actions">
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={undoOrderWord}
                        disabled={orderPicked.length === 0}
                      >
                        Undo
                      </button>
                      <button
                        type="button"
                        className="btn accent"
                        onClick={checkAnswer}
                        disabled={
                          orderPicked.length !==
                          tokenizeWords(current.verse.text).length
                        }
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() =>
                          finishCheck(
                            {
                              ok: false,
                              detail: tokenizeWords(current.verse.text).join(
                                " · ",
                              ),
                            },
                            "again",
                          )
                        }
                      >
                        Show answer
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "text" && (
              <>
                <h2 className="reference-hero">
                  {formatReference(current.verse)}
                </h2>
                {!revealed && (
                  <>
                    <textarea
                      className="field"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="Type the verse…"
                      autoFocus
                    />
                    <div className="actions">
                      <button
                        type="button"
                        className="btn accent"
                        onClick={checkAnswer}
                        disabled={!answer.trim()}
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() =>
                          finishCheck(
                            { ok: false, detail: current.verse.text },
                            "again",
                          )
                        }
                      >
                        Show answer
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "listen" && (
              <>
                {!revealed && (
                  <>
                    <div className="actions">
                      <button
                        type="button"
                        className="btn accent"
                        onClick={() => speakReference(current.verse)}
                      >
                        Play reference
                      </button>
                    </div>
                    <textarea
                      className="field"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="Type the verse…"
                      autoFocus
                    />
                    <div className="actions">
                      <button
                        type="button"
                        className="btn accent"
                        onClick={checkAnswer}
                        disabled={!answer.trim()}
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() =>
                          finishCheck(
                            {
                              ok: false,
                              detail: `${formatReference(current.verse)} — ${current.verse.text}`,
                            },
                            "again",
                          )
                        }
                      >
                        Show answer
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "reference" && (
              <>
                <p className="verse-body">{current.verse.text}</p>
                {!revealed && (
                  <>
                    <input
                      className="field single"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="Book chapter:verse"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Enter") checkAnswer();
                      }}
                    />
                    <div className="actions">
                      <button
                        type="button"
                        className="btn accent"
                        onClick={checkAnswer}
                        disabled={!answer.trim()}
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() =>
                          finishCheck(
                            {
                              ok: false,
                              detail: `Correct address: ${formatReference(current.verse)}`,
                            },
                            "again",
                          )
                        }
                      >
                        Show answer
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "refbuild" && (
              <>
                <p className="verse-body">{current.verse.text}</p>
                {!revealed && (
                  <>
                    <div className="ref-builder">
                      <label>
                        Book
                        <select
                          className="field single"
                          value={refBook}
                          onChange={(e) => setRefBook(e.target.value)}
                        >
                          <option value="">Select…</option>
                          {BOOKS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Chapter
                        <input
                          className="field single"
                          inputMode="numeric"
                          value={refChapter}
                          onChange={(e) => setRefChapter(e.target.value)}
                          placeholder="#"
                        />
                      </label>
                      <label>
                        Verse
                        <input
                          className="field single"
                          inputMode="numeric"
                          value={refVerse}
                          onChange={(e) => setRefVerse(e.target.value)}
                          placeholder="#"
                        />
                      </label>
                    </div>
                    <div className="actions">
                      <button
                        type="button"
                        className="btn accent"
                        onClick={checkAnswer}
                        disabled={!refBook || !refChapter || !refVerse}
                      >
                        Check
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() =>
                          finishCheck(
                            {
                              ok: false,
                              detail: `Correct address: ${formatReference(current.verse)}`,
                            },
                            "again",
                          )
                        }
                      >
                        Show answer
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {revealed && feedback && (
              <>
                <div className={`feedback ${feedback.ok ? "" : "miss"}`}>
                  {feedback.detail}
                  {(current.mode === "reference" ||
                    current.mode === "refbuild" ||
                    current.mode === "listen") && (
                    <div className="ref-line">
                      {formatReference(current.verse)}
                    </div>
                  )}
                  {showVerseAfter && (
                    <p style={{ margin: "8px 0 0", opacity: 0.92 }}>
                      {current.verse.text}
                    </p>
                  )}
                </div>
                <p className="grade-prompt">How well did you know it?</p>
                <div className="grade-row">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => submitGrade("again")}
                  >
                    Again
                    <small>Missed</small>
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => submitGrade("hard")}
                  >
                    Hard
                    <small>Struggled</small>
                  </button>
                  <button
                    type="button"
                    className="btn accent"
                    onClick={() =>
                      submitGrade(autoGrade === "easy" ? "easy" : "good")
                    }
                  >
                    Good
                    <small>Knew it</small>
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => submitGrade("easy")}
                  >
                    Easy
                    <small>Instant</small>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {screen === "done" && (
        <div className="done">
          <LogoMark />
          <h2>Session complete</h2>
          <p>
            {sessionStats.reviewed} practiced
            {sessionStats.seededGain > 0
              ? ` · ${sessionStats.seededGain} newly in memory`
              : ""}
            . Come back when the next handful is due.
          </p>
          <div className="cta-stack">
            <button
              type="button"
              className="btn-primary"
              onClick={() => setScreen("home")}
            >
              Back to home
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => startSession()}
            >
              Practice another handful
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
