/** Simplified SM-2 style scheduling for dual skills: text + reference. */

export type SkillState = {
  ease: number;
  interval: number; // days
  repetitions: number;
  due: number; // epoch ms
};

export type VerseProgress = {
  verseId: string;
  /** 0 encode visible → 1 cloze → 2 produce text → 3 produce ref → 4 both cold */
  level: number;
  text: SkillState;
  reference: SkillState;
  introduced: boolean;
};

export type Grade = "again" | "hard" | "good" | "easy";

const DAY = 24 * 60 * 60 * 1000;

export function freshSkill(now = Date.now()): SkillState {
  return {
    ease: 2.5,
    interval: 0,
    repetitions: 0,
    due: now,
  };
}

export function freshProgress(verseId: string, now = Date.now()): VerseProgress {
  return {
    verseId,
    level: 0,
    text: freshSkill(now),
    reference: freshSkill(now),
    introduced: false,
  };
}

function schedule(skill: SkillState, grade: Grade, now: number): SkillState {
  const next = { ...skill };

  if (grade === "again") {
    next.repetitions = 0;
    next.interval = 0;
    next.due = now + 10 * 60 * 1000; // 10 minutes
    next.ease = Math.max(1.3, next.ease - 0.2);
    return next;
  }

  if (next.repetitions === 0) {
    next.interval = grade === "easy" ? 3 : grade === "hard" ? 0.5 : 1;
  } else if (next.repetitions === 1) {
    next.interval = grade === "easy" ? 6 : grade === "hard" ? 2 : 3;
  } else {
    const factor =
      grade === "hard" ? 1.2 : grade === "easy" ? next.ease + 0.15 : next.ease;
    next.interval = Math.round(next.interval * factor * 10) / 10;
  }

  next.repetitions += 1;
  if (grade === "hard") next.ease = Math.max(1.3, next.ease - 0.15);
  if (grade === "easy") next.ease = next.ease + 0.1;

  next.due = now + next.interval * DAY;
  return next;
}

export function applyGrade(
  progress: VerseProgress,
  skill: "text" | "reference",
  grade: Grade,
  now = Date.now(),
): VerseProgress {
  const updated = {
    ...progress,
    [skill]: schedule(progress[skill], grade, now),
    introduced: true,
  };

  if (grade === "good" || grade === "easy") {
    // Advance level when the practiced skill succeeds
    if (skill === "text" && progress.level < 2) {
      updated.level = Math.max(updated.level, progress.level + 1);
    }
    if (skill === "reference" && progress.level >= 2) {
      updated.level = Math.min(4, Math.max(updated.level, progress.level + 1));
    }
    if (skill === "text" && progress.level >= 2) {
      updated.level = Math.max(updated.level, 2);
    }
  }

  return updated;
}

export function markIntroduced(
  progress: VerseProgress,
  now = Date.now(),
): VerseProgress {
  return {
    ...progress,
    introduced: true,
    level: Math.max(progress.level, 1),
    text: { ...progress.text, due: now },
    reference: { ...progress.reference, due: now + DAY }, // ref after text foothold
  };
}

export function isDue(skill: SkillState, now = Date.now()): boolean {
  return skill.due <= now;
}

export function nextDueAt(progress: VerseProgress): number {
  return Math.min(progress.text.due, progress.reference.due);
}

/** A verse is "living in memory" when both skills have ≥2 successful reps and level ≥3. */
export function isSeeded(progress: VerseProgress): boolean {
  return (
    progress.level >= 3 &&
    progress.text.repetitions >= 2 &&
    progress.reference.repetitions >= 2
  );
}
