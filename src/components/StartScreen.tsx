import { Map as MapIcon, Play } from 'lucide-react';
import { getContinueLevelIndex, isLevelUnlocked, LEVELS } from '../game/constants';
import type { HudSnapshot } from '../game/types';

interface StartScreenProps {
  hud: HudSnapshot;
  onPlay: () => void;
  onOpenLevels: () => void;
}

export function StartScreen({ hud, onPlay, onOpenLevels }: StartScreenProps) {
  const nextIndex = getContinueLevelIndex(hud.progress, hud.allUnlocked);
  const nextLevel = LEVELS[nextIndex];
  const unlockedCount = LEVELS.filter((_, i) =>
    isLevelUnlocked(i, hud.progress, hud.allUnlocked),
  ).length;
  const hasAnyProgress = LEVELS.some((l) => (hud.progress[l.id]?.bestWave ?? 0) > 0);
  const allCleared = LEVELS.every((l) => hud.progress[l.id]?.won);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between bg-gradient-to-b from-[#0b1019]/70 via-[#0b1019]/35 to-[#0b1019]/80 px-6 py-10 text-center sm:py-14">
      <div className="h-4" aria-hidden="true" />

      <div className="pointer-events-auto flex max-w-xl flex-col items-center">
        <h1 className="font-display text-4xl tracking-wide text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.65)] sm:text-5xl md:text-6xl">
          Car Defense
        </h1>
        <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-200 drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)] sm:text-base">
          Build turrets along winding circuits to stop waves of Vesper GTs from reaching your garage.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onPlay}
            className="flex h-12 items-center gap-2.5 rounded-xl bg-amber-400 px-8 text-sm font-bold text-slate-950 shadow-xl transition-colors hover:bg-amber-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1019]"
          >
            <Play className="h-4 w-4 fill-current" />
            <span>{allCleared ? 'Play again' : hasAnyProgress ? 'Continue' : 'Play'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            className="flex h-12 items-center gap-2 rounded-xl border border-white/25 bg-[#121722]/90 px-5 text-sm font-semibold text-white shadow-lg transition-colors hover:border-white/45 hover:bg-[#1a2232] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1019]"
          >
            <MapIcon className="h-4 w-4" />
            <span>Levels</span>
            <span className="text-xs font-medium text-slate-400 tabular-nums">
              {unlockedCount}/{LEVELS.length}
            </span>
          </button>
        </div>

        <p className="mt-4 text-xs text-slate-300/90 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
          Up next: {nextIndex + 1}. {nextLevel.name} · {nextLevel.tag} · {nextLevel.waves} waves
          {hud.allUnlocked && ' · All unlocked'}
        </p>
      </div>

      <p className="text-xs text-slate-300/80 drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)]">
        Keys 1–5 select turrets · Space launches wave · P pauses
      </p>
    </div>
  );
}
