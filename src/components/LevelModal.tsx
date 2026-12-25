import { ArrowLeft, ArrowRight, Lock, RotateCcw, Trophy } from 'lucide-react';
import { isLevelUnlocked, LEVELS } from '../game/constants';
import type { HudSnapshot } from '../game/types';

interface LevelModalProps {
  hud: HudSnapshot;
  onSelectLevel: (index: number) => void;
  onReturn: () => void;
  onGoStart: () => void;
}

export function LevelModal({ hud, onSelectLevel, onReturn, onGoStart }: LevelModalProps) {
  const isEndScreen = hud.mode === 'won' || hud.mode === 'lost';
  const heading =
    hud.mode === 'won'
      ? 'Victory'
      : hud.mode === 'lost'
        ? 'Garage Breached'
        : 'Levels';

  const nextLevelIndex = hud.levelIndex + 1 < LEVELS.length ? hud.levelIndex + 1 : null;
  const canAdvance = hud.mode === 'won' && nextLevelIndex !== null;

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/55 p-4">
      <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/15 bg-[#121722]/96 p-6 text-slate-100 shadow-2xl sm:p-7">
        <div className="mb-5">
          <h1 className="font-display text-2xl tracking-wide text-white sm:text-3xl">
            {heading}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            {hud.resultText}
          </p>
          {isEndScreen && (
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-300 tabular-nums">
              <span>Score {hud.score.toLocaleString()}</span>
              <span aria-hidden="true">·</span>
              <span>Cars stopped {hud.totalKills}</span>
              <span aria-hidden="true">·</span>
              <span>Wave {hud.wave}/{hud.totalWaves}</span>
            </div>
          )}

          {isEndScreen && (
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              {canAdvance && (
                <button
                  type="button"
                  onClick={() => onSelectLevel(nextLevelIndex)}
                  className="flex h-10 items-center gap-2 rounded-lg bg-amber-400 px-4 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200"
                >
                  <span>Next: {LEVELS[nextLevelIndex].name}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectLevel(hud.levelIndex)}
                className={`flex h-10 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-200 ${
                  canAdvance
                    ? 'border border-white/20 bg-white/10 text-white hover:bg-white/20'
                    : 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                }`}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{hud.mode === 'won' ? 'Replay' : 'Retry'}</span>
              </button>
            </div>
          )}
        </div>

        <div className="grid gap-2">
          {LEVELS.map((level, i) => {
            const p = hud.progress[level.id];
            const unlocked = isLevelUnlocked(i, hud.progress, hud.allUnlocked);
            const isCurrent = hud.canReturn && hud.returnTarget === 'playing' && hud.levelIndex === i;
            const prevName = i > 0 ? LEVELS[i - 1].name : '';

            return (
              <button
                key={level.id}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectLevel(i)}
                className={`group flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                  !unlocked
                    ? 'cursor-not-allowed border-white/5 bg-white/[0.02] opacity-55'
                    : isCurrent
                      ? 'cursor-pointer border-amber-400/70 bg-amber-400/10 hover:bg-amber-400/15'
                      : 'cursor-pointer border-white/10 bg-white/5 hover:border-white/30 hover:bg-white/10'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="h-8 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: unlocked ? level.accent : '#475569' }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-display text-xs sm:text-sm ${
                          unlocked ? 'text-white' : 'text-slate-400'
                        }`}
                      >
                        {i + 1}. {level.name}
                      </span>
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-400 tabular-nums">
                      <span>{level.tag}</span>
                      <span aria-hidden="true">·</span>
                      <span>{level.waves} waves</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {unlocked ? `$${level.cash} start` : `Clear ${prevName} to unlock`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2 text-xs tabular-nums">
                  {!unlocked ? (
                    <span className="flex items-center gap-1 text-slate-500">
                      <Lock className="h-3.5 w-3.5" />
                      <span>Locked</span>
                    </span>
                  ) : p?.won ? (
                    <span className="flex items-center gap-1 font-medium text-amber-300">
                      <Trophy className="h-3.5 w-3.5" />
                      <span>Cleared</span>
                    </span>
                  ) : p && p.bestWave > 0 ? (
                    <span className="text-slate-400">
                      Best W{p.bestWave}
                    </span>
                  ) : (
                    <span className="text-slate-500 group-hover:text-slate-200">Play</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4 text-xs text-slate-400">
          <span>
            {hud.allUnlocked
              ? 'Test mode active: all levels unlocked'
              : 'Keys 1–5 select turrets · Space launches wave · P pauses'}
          </span>
          <div className="flex items-center gap-2">
            {hud.canReturn ? (
              <button
                type="button"
                onClick={onReturn}
                className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{hud.returnTarget === 'playing' ? 'Back to game' : 'Back'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onGoStart}
                className="flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/20 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Title</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
