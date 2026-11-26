import { useMemo, useState } from "react";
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
  clozeAnswersMatch,
  referencesMatch,
  textSimilarity,
  textsMatch,
} from "./lib/normalize";
import { loadProgress, saveProgress, type ProgressMap } from "./lib/storage";

type Screen = "home" | "session" | "done";
type Mode = "encode" | "cloze" | "text" | "reference";

type QueueItem = {
  verse: Verse;
  mode: Mode;
  skill: "text" | "reference";
};

const SESSION_SIZE = 8;

function pickMode(p: VerseProgress): { mode: Mode; skill: "text" | "reference" } {
  if (!p.introduced || p.level === 0) {
    return { mode: "encode", skill: "text" };
  }
  if (p.level === 1 || (isDue(p.text) && p.level < 2)) {
    return { mode: "cloze", skill: "text" };
  }
  // Prefer whichever skill is due; if both, alternate by level
  const textDue = isDue(p.text);
  const refDue = isDue(p.reference);

  if (p.level < 2) return { mode: "cloze", skill: "text" };
  if (textDue && !refDue) return { mode: "text", skill: "text" };
  if (refDue && !textDue) return { mode: "reference", skill: "reference" };
  if (p.level >= 3 && refDue) return { mode: "reference", skill: "reference" };
  if (textDue) return { mode: "text", skill: "text" };
  if (refDue) return { mode: "reference", skill: "reference" };
  // Nothing due but user started a deck — practice weakest
  if (p.text.repetitions <= p.reference.repetitions) {
    return { mode: p.level < 2 ? "cloze" : "text", skill: "text" };
  }
  return { mode: "reference", skill: "reference" };
}

function buildQueue(
  progress: ProgressMap,
  deckFilter?: DeckId,
): QueueItem[] {
  const pool = deckFilter
    ? versesInDeck(deckFilter)
    : [...VERSES];

  const scored = pool.map((verse) => {
    const p = progress[verse.id];
    const { mode, skill } = pickMode(p);
    const dueAt = Math.min(p.text.due, p.reference.due);
    const urgency =
      (isDue(p.text) ? 2 : 0) +
      (isDue(p.reference) ? 2 : 0) +
      (!p.introduced ? 3 : 0) +
      (Date.now() - dueAt > 0 ? 1 : 0);
    return { verse, mode, skill, urgency, dueAt };
  });

  scored.sort((a, b) => b.urgency - a.urgency || a.dueAt - b.dueAt);

  // Prefer a mix: introduce a few new, then due reviews
  const selected: QueueItem[] = [];
  const newOnes = scored.filter((s) => !progress[s.verse.id].introduced);
  const dueOnes = scored.filter(
    (s) =>
      progress[s.verse.id].introduced &&
      (isDue(progress[s.verse.id].text) ||
        isDue(progress[s.verse.id].reference)),
  );
  const rest = scored.filter(
    (s) =>
      !newOnes.includes(s) && !dueOnes.includes(s),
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
    case "text":
      return "From the reference — the words";
    case "reference":
      return "From the words — the address";
  }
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
    return buildCloze(current.verse.text, index * 97 + current.verse.chapter * 13);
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
    setAnswer("");
    setRevealed(false);
    setFeedback(null);
    setAutoGrade(null);
    setSessionStats({ reviewed: 0, seededGain: 0 });
    setScreen("session");
  }

  function updateProgress(verseId: string, mut: (p: VerseProgress) => VerseProgress) {
    const before = progress[verseId];
    const after = mut(before);
    const next = { ...progress, [verseId]: after };
    persist(next);
    return { before, after };
  }

  function advance() {
    setAnswer("");
    setRevealed(false);
    setFeedback(null);
    setAutoGrade(null);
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

  function checkAnswer() {
    if (!current) return;
    const v = current.verse;

    if (current.mode === "cloze" && cloze) {
      const ok = clozeAnswersMatch(answer, cloze.answers);
      setFeedback({
        ok,
        detail: ok
          ? "Those words are planted."
          : `Missing words: ${cloze.answers.join(" · ")}`,
      });
      setAutoGrade(ok ? "good" : "again");
      setRevealed(true);
      return;
    }

    if (current.mode === "text") {
      const sim = textSimilarity(answer, v.text);
      const exact = textsMatch(answer, v.text);
      const ok = exact || sim >= 0.92;
      const hard = !ok && sim >= 0.75;
      setFeedback({
        ok: ok || hard,
        detail: exact
          ? "Exact wording — well held."
          : ok
            ? "Close enough — the sense is true. Glance the precise KJV below."
            : hard
              ? "You have much of it. Compare with the verse, then grade honestly."
              : "Not yet. Read it once more, then try again next time.",
      });
      setAutoGrade(exact ? "easy" : ok ? "good" : hard ? "hard" : "again");
      setRevealed(true);
      return;
    }

    if (current.mode === "reference") {
      const ok = referencesMatch(answer, v);
      setFeedback({
        ok,
        detail: ok
          ? "Book, chapter, and verse — locked in."
          : `The address is ${formatReference(v)}.`,
      });
      setAutoGrade(ok ? "good" : "again");
      setRevealed(true);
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

  return (
    <div className="app-shell">
      {screen === "home" && (
        <>
          <header className="brand">
            <div className="brand-mark">
              Seed<span>ed</span>
            </div>
            <p className="brand-line">
              Hide the Word in your heart — wording and address, until both come
              without looking.
            </p>
          </header>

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
              const seeded = verses.filter((v) => isSeeded(progress[v.id])).length;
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
                <p className="prompt-kicker">{formatReference(current.verse)}</p>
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
                        onClick={() => {
                          setFeedback({
                            ok: false,
                            detail: `Missing words: ${cloze.answers.join(" · ")}`,
                          });
                          setAutoGrade("again");
                          setRevealed(true);
                        }}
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
                <p className="prompt-kicker">Speak or type the verse</p>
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
                        onClick={() => {
                          setFeedback({
                            ok: false,
                            detail: current.verse.text,
                          });
                          setAutoGrade("again");
                          setRevealed(true);
                        }}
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
                        onClick={() => {
                          setFeedback({
                            ok: false,
                            detail: `The address is ${formatReference(current.verse)}.`,
                          });
                          setAutoGrade("again");
                          setRevealed(true);
                        }}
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
                  {(current.mode === "text" || current.mode === "reference") && (
                    <div className="ref-line">
                      {formatReference(current.verse)}
                    </div>
                  )}
                  {current.mode === "text" && (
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
          <h2>Seeded for today</h2>
          <p>
            You held {sessionStats.reviewed} card
            {sessionStats.reviewed === 1 ? "" : "s"}
            {sessionStats.seededGain > 0
              ? ` · ${sessionStats.seededGain} newly living in memory`
              : ""}
            . Come back when the next handful is due — the Word grows quietly.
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
