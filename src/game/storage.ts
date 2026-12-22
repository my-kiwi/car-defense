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

export interface AudioPrefs {
  musicVolume: number;
  sfxVolume: number;
  musicMuted: boolean;
  sfxMuted: boolean;
}

const AUDIO_STORAGE_KEY = 'vesper_defense_audio_v1';

const DEFAULT_AUDIO_PREFS: AudioPrefs = {
  musicVolume: 0.5,
  sfxVolume: 1,
  musicMuted: false,
  sfxMuted: false,
};

function clamp01(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

export function loadAudioPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AUDIO_PREFS };
    const parsed = JSON.parse(raw) as Partial<AudioPrefs> | null;
    if (!parsed || typeof parsed !== 'object') return { ...DEFAULT_AUDIO_PREFS };
    return {
      musicVolume: clamp01(parsed.musicVolume, DEFAULT_AUDIO_PREFS.musicVolume),
      sfxVolume: clamp01(parsed.sfxVolume, DEFAULT_AUDIO_PREFS.sfxVolume),
      musicMuted: Boolean(parsed.musicMuted),
      sfxMuted: Boolean(parsed.sfxMuted),
    };
  } catch {
    return { ...DEFAULT_AUDIO_PREFS };
  }
}

export function saveAudioPrefs(prefs: AudioPrefs): void {
  try {
    localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
