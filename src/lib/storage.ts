import { VERSES } from "../data/verses";
import {
  freshProgress,
  type VerseProgress,
} from "./srs";

const KEY = "seeded.progress.v1";

export type ProgressMap = Record<string, VerseProgress>;

export function loadProgress(): ProgressMap {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return seedMap();
    const parsed = JSON.parse(raw) as ProgressMap;
    return hydrate(parsed);
  } catch {
    return seedMap();
  }
}

function seedMap(): ProgressMap {
  const map: ProgressMap = {};
  for (const v of VERSES) {
    map[v.id] = freshProgress(v.id);
  }
  return map;
}

function hydrate(parsed: ProgressMap): ProgressMap {
  const map = seedMap();
  for (const id of Object.keys(map)) {
    if (parsed[id]) map[id] = { ...map[id], ...parsed[id] };
  }
  return map;
}

export function saveProgress(map: ProgressMap): void {
  localStorage.setItem(KEY, JSON.stringify(map));
}
