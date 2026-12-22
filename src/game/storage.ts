import type { LevelProgressMap } from './types';

const STORAGE_KEY = 'vesper_defense_progress_v1';

export function loadProgress(): LevelProgressMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as LevelProgressMap;
  } catch {
    return {};
  }
}

export function saveLevelProgress(
  current: LevelProgressMap,
  levelId: number,
  wave: number,
  won: boolean,
  score: number,
): LevelProgressMap {
  const prev = current[levelId];
  const next: LevelProgressMap = {
    ...current,
    [levelId]: {
      bestWave: Math.max(prev?.bestWave ?? 0, wave),
      won: Boolean(prev?.won || won),
      bestScore: Math.max(prev?.bestScore ?? 0, score),
    },
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  return next;
}
