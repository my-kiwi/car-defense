import { FastForward, Map as MapIcon, Music, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface TopHudProps {
  hud: HudSnapshot;
  onTogglePause: () => void;
  onCycleSpeed: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onOpenLevels: () => void;
}

export function TopHud({
  hud,
  onTogglePause,
  onCycleSpeed,
  onToggleMusic,
  onToggleSfx,
  onOpenLevels,
}: TopHudProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-10 flex flex-col gap-2 px-3 pt-3 sm:px-5 sm:pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Core game counters */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-xl border border-white/10 bg-[#121722]/90 px-4 py-2 text-xs text-slate-100 shadow-lg sm:gap-5 sm:text-sm">
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-[11px] font-medium text-slate-400">Cash</span>
            <span className="font-display tabular-nums text-amber-300">${hud.cash}</span>
          </div>
          <span className="h-4 w-px bg-white/15" aria-hidden="true" />
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-[11px] font-medium text-slate-400">Lives</span>
            <span
              className={`font-display tabular-nums ${
                hud.lives <= Math.max(3, Math.floor(hud.maxLives * 0.25)) ? 'text-rose-400' : 'text-emerald-300'
              }`}
            >
              {hud.lives}
            </span>
          </div>
          <span className="h-4 w-px bg-white/15" aria-hidden="true" />
          <div className="flex items-baseline gap-1.5 whitespace-nowrap">
            <span className="text-[11px] font-medium text-slate-400">Wave</span>
            <span className="font-display tabular-nums text-white">
              {hud.wave}/{hud.totalWaves}
            </span>
          </div>
          {hud.active && (
            <>
              <span className="hidden h-4 w-px bg-white/15 sm:inline-block" aria-hidden="true" />
              <div className="hidden items-baseline gap-1.5 whitespace-nowrap sm:flex">
                <span className="text-[11px] font-medium text-slate-400">Left</span>
                <span className="font-display tabular-nums text-sky-300">{hud.enemiesRemaining}</span>
              </div>
            </>
          )}
        </div>

        {/* Utility controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#121722]/90 p-1 shadow-lg">
          <button
            type="button"
            onClick={onTogglePause}
            title={hud.paused ? 'Resume (P)' : 'Pause (P)'}
            className={`flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
              hud.paused
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            {hud.paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            <span className="hidden md:inline">{hud.paused ? 'Resume' : 'Pause'}</span>
          </button>

          <button
            type="button"
            onClick={onCycleSpeed}
            title="Cycle simulation speed"
            className={`flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
              hud.speed > 1
                ? 'bg-sky-500/25 text-sky-200 ring-1 ring-inset ring-sky-400/50'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <FastForward className="h-3.5 w-3.5" />
            <span>{hud.speed}×</span>
          </button>

          <button
            type="button"
            onClick={onToggleMusic}
            title={hud.musicMuted ? 'Unmute music' : 'Mute music'}
            className={`flex h-9 items-center gap-1 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
              hud.musicMuted ? 'text-slate-500 hover:bg-white/10' : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <Music className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{hud.musicMuted ? 'Off' : 'Music'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleSfx}
            title={hud.sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
            className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
              hud.sfxMuted ? 'text-slate-500 hover:bg-white/10' : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            {hud.sfxMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <span className="h-5 w-px bg-white/15" aria-hidden="true" />

          <button
            type="button"
            onClick={onOpenLevels}
            className="flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Levels</span>
          </button>
        </div>
      </div>

      {/* Transient contextual message */}
      {hud.notice && hud.mode === 'playing' && (
        <div className="flex justify-center">
          <div className="rounded-lg border border-white/10 bg-[#121722]/90 px-3.5 py-1.5 text-center text-xs font-medium text-slate-100 shadow-md">
            {hud.notice}
          </div>
        </div>
      )}
    </div>
  );
}
