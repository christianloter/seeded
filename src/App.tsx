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

function LogoMark() {
  return (
    <svg
      className="logo-mark"
      viewBox="0 0 64 64"
      aria-hidden="true"
      role="img"
    >
      <title>Seed sprouting</title>
      {/* soil */}
      <ellipse cx="32" cy="50" rx="18" ry="6" fill="#6b4f2e" opacity="0.35" />
      {/* seed */}
      <ellipse cx="32" cy="44" rx="7" ry="5" fill="#6b4f2e" />
      {/* sprout stem */}
      <path
        d="M32 44 C32 36 32 28 32 18"
        stroke="#3f6b3a"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
      {/* leaves */}
      <path
        d="M32 28 C24 26 18 20 20 14 C28 16 32 22 32 28Z"
        fill="#3f6b3a"
      />
      <path
        d="M32 24 C40 22 46 16 44 10 C36 12 32 18 32 24Z"
        fill="#2f522c"
      />
    </svg>
  );
}

function pickMode(p: VerseProgress, verseId: string): {
  mode: Mode;
  skill: "text" | "reference";
} {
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

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i += 1) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

function buildQueue(
  progress: ProgressMap,
  deckFilter?: DeckId,
): QueueItem[] {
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

function modeLabel(mode: Mode): string {
  switch (mode) {
    case "encode":
      return "Meet this verse";
    case "cloze":
      return "Fill the missing words";
    case "initials":
      return "First letters — rebuild the verse";
    case "order":
      return "Tap the words in order";
    case "text":
      return "From the reference — type the words";
    case "listen":
      return "Hear the reference — write the verse";
    case "reference":
      return "From the words — the address";
    case "refbuild":
      return "Build book · chapter · verse";
  }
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

function gradeTextAttempt(answer: string, target: string): {
  feedback: { ok: boolean; detail: string };
  autoGrade: Grade;
} {
  const sim = textSimilarity(answer, target);
  const exact = textsMatch(answer, target);
  const ok = exact || sim >= 0.92;
  const hard = !ok && sim >= 0.75;
  return {
    feedback: {
      ok: ok || hard,
      detail: exact
        ? "Exact wording — well held."
        : ok
          ? "Close enough — the sense is true. Glance the precise KJV below."
          : hard
            ? "You have much of it. Compare with the verse, then grade honestly."
            : "Not yet. Read it once more, then try again next time.",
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
    const seeded = values.filter(isSeeded).length;
    const due = values.filter(
      (p) => isDue(p.text) || isDue(p.reference) || !p.introduced,
    ).length;
    const introduced = values.filter((p) => p.introduced).length;
    return { seeded, due, introduced, total: VERSES.length };
  }, [progress]);

  const current = queue[index];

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
    if (current?.mode === "listen") {
      speakReference(current.verse);
    }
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

  function startSession(deckId?: DeckId) {
    const q = buildQueue(progress, deckId);
    if (q.length === 0) return;
    setQueue(q);
    setIndex(0);
    resetCardState();
    setSessionStats({ reviewed: 0, seededGain: 0 });
    setScreen("session");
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

  function updateProgress(
    verseId: string,
    mut: (p: VerseProgress) => VerseProgress,
  ) {
    const before = progress[verseId];
    const after = mut(before);
    const next = { ...progress, [verseId]: after };
    persist(next);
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

  function onEncodeContinue() {
    if (!current) return;
    updateProgress(current.verse.id, (p) => markIntroduced(p));
    setSessionStats((s) => ({ ...s, reviewed: s.reviewed + 1 }));
    advance();
  }

  function finishCheck(
    okFeedback: { ok: boolean; detail: string },
    grade: Grade,
  ) {
    setFeedback(okFeedback);
    setAutoGrade(grade);
    setRevealed(true);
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
            ? "Those words are planted."
            : `Missing words: ${cloze.answers.join(" · ")}`,
        },
        ok ? "good" : "again",
      );
      return;
    }

    if (current.mode === "initials" || current.mode === "text" || current.mode === "listen") {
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
            ? "Right order — the verse holds together."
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
            ? "Book, chapter, and verse — locked in."
            : `The address is ${formatReference(v)}.`,
        },
        ok ? "good" : "again",
      );
      return;
    }

    if (current.mode === "refbuild") {
      const attempt = `${refBook} ${refChapter}:${refVerse}${
        v.verseEnd && v.verseEnd !== v.verse ? `-${v.verseEnd}` : ""
      }`;
      const bookOk = normalizeBook(refBook) === normalizeBook(v.book);
      const chapterOk = Number(refChapter) === v.chapter;
      const verseOk = Number(refVerse) === v.verse;
      const ok = bookOk && chapterOk && verseOk;
      finishCheck(
        {
          ok,
          detail: ok
            ? "Address built correctly."
            : `The address is ${formatReference(v)}.`,
        },
        ok ? "good" : "again",
      );
      // keep attempt for debugging clarity
      setAnswer(attempt);
    }
  }

  function submitGrade(grade: Grade) {
    if (!current) return;
    const seededBefore = isSeeded(progress[current.verse.id]);
    const { after } = updateProgress(current.verse.id, (p) =>
      applyGrade(p, current.skill, grade),
    );
    const seededAfter = isSeeded(after);
    setSessionStats((s) => ({
      reviewed: s.reviewed + 1,
      seededGain: s.seededGain + (!seededBefore && seededAfter ? 1 : 0),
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

  const showTextReveal =
    current &&
    (current.mode === "text" ||
      current.mode === "initials" ||
      current.mode === "listen" ||
      current.mode === "order");

  return (
    <div className="app-shell">
      {screen === "home" && (
        <>
          <header className="brand">
            <div className="brand-row">
              <LogoMark />
              <h1 className="brand-mark">Seeded</h1>
            </div>
            <p className="brand-line">
              Hide the Word in your heart — wording and address, until both come
              without looking.
            </p>
            <p className="brand-why">
              Named for planting Scripture (Psalm 119:11). The mark is a seed
              sprouting — olive for growth, soil brown for where it’s buried.
            </p>
          </header>

          <div className="ways-row" aria-label="Ways you will practice">
            <span className="way-pill">Fill blanks</span>
            <span className="way-pill">First letters</span>
            <span className="way-pill">Word order</span>
            <span className="way-pill">Type the verse</span>
            <span className="way-pill">Listen & write</span>
            <span className="way-pill">Build the address</span>
          </div>

          <div className="stats-row">
            <div className="stat">
              <strong>{stats.seeded}</strong>
              <span>living in memory</span>
            </div>
            <div className="stat">
              <strong>{stats.due}</strong>
              <span>ready today</span>
            </div>
            <div className="stat">
              <strong>
                {stats.introduced}/{stats.total}
              </strong>
              <span>verses met</span>
            </div>
          </div>

          <button
            type="button"
            className="primary-cta"
            onClick={() => startSession()}
          >
            Begin today’s handful
          </button>

          <div className="section-label">Paths</div>
          <div className="deck-list">
            {DECKS.map((deck) => {
              const verses = versesInDeck(deck.id);
              const seeded = verses.filter((v) =>
                isSeeded(progress[v.id]),
              ).length;
              return (
                <button
                  key={deck.id}
                  type="button"
                  className="deck-card"
                  onClick={() => startSession(deck.id)}
                >
                  <div>
                    <h3>{deck.name}</h3>
                    <p>{deck.blurb}</p>
                  </div>
                  <div className="deck-meta">
                    {seeded}/{verses.length} seeded
                  </div>
                </button>
              );
            })}
          </div>

          <p className="footnote">King James Version · public domain</p>
        </>
      )}

      {screen === "session" && current && (
        <div className="session">
          <div className="session-top">
            <button
              type="button"
              className="quiet-btn"
              onClick={() => setScreen("home")}
            >
              ← Home
            </button>
            <div className="progress-pip">
              {index + 1} of {queue.length}
            </div>
          </div>

          <div className="mode-chip">{modeLabel(current.mode)}</div>

          <div className="verse-stage">
            {current.mode === "encode" && (
              <>
                <p className="prompt-kicker">Read aloud once or twice</p>
                <h2 className="reference-hero">
                  {formatReference(current.verse)}
                </h2>
                <p className="verse-body">{current.verse.text}</p>
                <p className="hint">
                  Notice both the words and the address — you’ll need each
                  without the other.
                </p>
                <div className="encode-actions">
                  <button
                    type="button"
                    className="btn accent"
                    onClick={onEncodeContinue}
                  >
                    I’ve met this verse
                  </button>
                </div>
              </>
            )}

            {current.mode === "cloze" && cloze && (
              <>
                <p className="prompt-kicker">
                  {formatReference(current.verse)}
                </p>
                <p className="verse-body">{cloze.prompt}</p>
                <p className="hint">
                  Type the missing words in order, separated by commas.
                </p>
                {!revealed && (
                  <>
                    <textarea
                      className="field"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="word, word, word…"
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
                        className="btn"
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
                        Reveal
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "initials" && initials && (
              <>
                <p className="prompt-kicker">
                  {formatReference(current.verse)}
                </p>
                <p className="verse-body initials">{initials}</p>
                <p className="hint">
                  Use the first letters as a trail — type the full verse.
                </p>
                {!revealed && (
                  <>
                    <textarea
                      className="field"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="The full wording…"
                      autoFocus
                    />
                    <div className="actions">
                      <button
                        type="button"
                        className="btn accent"
                        onClick={checkAnswer}
                        disabled={!answer.trim()}
                      >
                        Check wording
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() =>
                          finishCheck(
                            { ok: false, detail: current.verse.text },
                            "again",
                          )
                        }
                      >
                        Reveal
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "order" && (
              <>
                <p className="prompt-kicker">
                  {formatReference(current.verse)}
                </p>
                <p className="hint">Build the verse by tapping words in order.</p>
                <div className="word-bank">
                  {orderPicked.map((w, i) => (
                    <span key={`${w}-${i}`} className="word-chip placed">
                      {w}
                    </span>
                  ))}
                </div>
                {!revealed && (
                  <>
                    <div className="word-bank">
                      {orderWords.map((w, i) => (
                        <button
                          key={`${w}-${i}`}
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
                        className="btn"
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
                        Check order
                      </button>
                      <button
                        type="button"
                        className="btn"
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
                        Reveal
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "text" && (
              <>
                <p className="prompt-kicker">Type the verse</p>
                <h2 className="reference-hero">
                  {formatReference(current.verse)}
                </h2>
                {!revealed && (
                  <>
                    <textarea
                      className="field"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="The words…"
                      autoFocus
                    />
                    <div className="actions">
                      <button
                        type="button"
                        className="btn accent"
                        onClick={checkAnswer}
                        disabled={!answer.trim()}
                      >
                        Check wording
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() =>
                          finishCheck(
                            { ok: false, detail: current.verse.text },
                            "again",
                          )
                        }
                      >
                        Reveal
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "listen" && (
              <>
                <p className="prompt-kicker">Ears first</p>
                <p className="hint">
                  Listen for the address, then write the verse from memory.
                </p>
                {!revealed && (
                  <>
                    <div className="actions">
                      <button
                        type="button"
                        className="btn accent"
                        onClick={() => speakReference(current.verse)}
                      >
                        Hear reference again
                      </button>
                    </div>
                    <textarea
                      className="field"
                      value={answer}
                      onChange={(e) => setAnswer(e.target.value)}
                      placeholder="The words…"
                      autoFocus
                    />
                    <div className="actions">
                      <button
                        type="button"
                        className="btn accent"
                        onClick={checkAnswer}
                        disabled={!answer.trim()}
                      >
                        Check wording
                      </button>
                      <button
                        type="button"
                        className="btn"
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
                        Reveal
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "reference" && (
              <>
                <p className="prompt-kicker">Where is this written?</p>
                <p className="verse-body">{current.verse.text}</p>
                <p className="hint">
                  Book, chapter, and verse — e.g. John 3:5 or Acts 2:38–39
                </p>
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
                        Check address
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() =>
                          finishCheck(
                            {
                              ok: false,
                              detail: `The address is ${formatReference(current.verse)}.`,
                            },
                            "again",
                          )
                        }
                      >
                        Reveal
                      </button>
                    </div>
                  </>
                )}
              </>
            )}

            {current.mode === "refbuild" && (
              <>
                <p className="prompt-kicker">Build the address</p>
                <p className="verse-body">{current.verse.text}</p>
                <p className="hint">
                  Choose book, then chapter, then verse number — not a guess
                  from a list of whole references.
                </p>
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
                        Check address
                      </button>
                      <button
                        type="button"
                        className="btn"
                        onClick={() =>
                          finishCheck(
                            {
                              ok: false,
                              detail: `The address is ${formatReference(current.verse)}.`,
                            },
                            "again",
                          )
                        }
                      >
                        Reveal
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
                  {showTextReveal && (
                    <p style={{ margin: "8px 0 0", opacity: 0.9 }}>
                      {current.verse.text}
                    </p>
                  )}
                </div>
                <p className="hint">How well did you know it?</p>
                <div className="grade-row">
                  <button
                    type="button"
                    className="btn"
                    onClick={() => submitGrade("again")}
                  >
                    Again
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => submitGrade("hard")}
                  >
                    Hard
                  </button>
                  <button
                    type="button"
                    className="btn accent"
                    onClick={() =>
                      submitGrade(autoGrade === "easy" ? "easy" : "good")
                    }
                  >
                    Good
                  </button>
                  <button
                    type="button"
                    className="btn"
                    onClick={() => submitGrade("easy")}
                  >
                    Easy
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {screen === "done" && (
        <div className="done-screen">
          <LogoMark />
          <h2>Seeded for today</h2>
          <p>
            You held {sessionStats.reviewed} card
            {sessionStats.reviewed === 1 ? "" : "s"}
            {sessionStats.seededGain > 0
              ? ` · ${sessionStats.seededGain} newly living in memory`
              : ""}
            . Different drills, same root — the Word growing quietly.
          </p>
          <button
            type="button"
            className="primary-cta"
            onClick={() => setScreen("home")}
          >
            Return home
          </button>
          <div style={{ height: 12 }} />
          <button
            type="button"
            className="primary-cta ghost"
            onClick={() => startSession()}
          >
            Another handful
          </button>
        </div>
      )}
    </div>
  );
}
