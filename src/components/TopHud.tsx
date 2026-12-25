import { useEffect, useRef, useState } from 'react';
import { FastForward, Heart, Map as MapIcon, Music, Pause, Play, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface TopHudProps {
  hud: HudSnapshot;
  onTogglePause: () => void;
  onCycleSpeed: () => void;
  onToggleMusic: () => void;
  onToggleSfx: () => void;
  onMusicVolume: (volume: number) => void;
  onSfxVolume: (volume: number) => void;
  onOpenLevels: () => void;
}

export function TopHud({
  hud,
  onTogglePause,
  onCycleSpeed,
  onToggleMusic,
  onToggleSfx,
  onMusicVolume,
  onSfxVolume,
  onOpenLevels,
}: TopHudProps) {
  const [mixerOpen, setMixerOpen] = useState(false);
  const mixerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mixerOpen) return;
    const onOutside = (e: PointerEvent) => {
      if (mixerRef.current && !mixerRef.current.contains(e.target as Node)) {
        setMixerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMixerOpen(false);
    };
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [mixerOpen]);

  const musicPct = hud.musicMuted ? 0 : Math.round(hud.musicVolume * 100);
  const sfxPct = hud.sfxMuted ? 0 : Math.round(hud.sfxVolume * 100);
  const lowLives = hud.lives <= Math.max(3, Math.floor(hud.maxLives * 0.25));

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-10 flex flex-col gap-1.5 px-2 pt-2 sm:px-3 sm:pt-2.5">
      <div className="flex flex-nowrap items-center justify-between gap-1.5">
        {/* Core game counters */}
        <div className="pointer-events-auto flex h-9 min-w-0 items-center gap-2 rounded-xl border border-white/10 bg-[#121722]/90 px-2.5 text-xs text-slate-100 shadow-lg sm:gap-3.5 sm:px-3.5">
          <div className="flex items-center gap-1 whitespace-nowrap">
            <span className="hidden text-[10px] font-medium text-slate-400 sm:inline">Cash</span>
            <span className="font-display text-[11px] tabular-nums text-amber-300 sm:text-xs">${hud.cash}</span>
          </div>
          <span className="h-3.5 w-px shrink-0 bg-white/15" aria-hidden="true" />
          <div className="flex items-center gap-1 whitespace-nowrap" title={`Lives: ${hud.lives}`}>
            <Heart
              className={`h-3 w-3 shrink-0 sm:hidden ${lowLives ? 'text-rose-400' : 'text-emerald-300'}`}
              fill="currentColor"
              aria-hidden="true"
            />
            <span className="hidden text-[10px] font-medium text-slate-400 sm:inline">Lives</span>
            <span
              className={`font-display text-[11px] tabular-nums sm:text-xs ${
                lowLives ? 'text-rose-400' : 'text-emerald-300'
              }`}
            >
              {hud.lives}
            </span>
          </div>
          <span className="h-3.5 w-px shrink-0 bg-white/15" aria-hidden="true" />
          <div className="flex items-center gap-1 whitespace-nowrap" title={`Wave ${hud.wave} of ${hud.totalWaves}`}>
            <span className="text-[10px] font-medium text-slate-400 sm:hidden">W</span>
            <span className="hidden text-[10px] font-medium text-slate-400 sm:inline">Wave</span>
            <span className="font-display text-[11px] tabular-nums text-white sm:text-xs">
              {hud.wave}/{hud.totalWaves}
            </span>
          </div>
          {hud.active && (
            <>
              <span className="hidden h-3.5 w-px shrink-0 bg-white/15 sm:inline-block" aria-hidden="true" />
              <div className="hidden items-center gap-1 whitespace-nowrap sm:flex">
                <span className="text-[10px] font-medium text-slate-400">Left</span>
                <span className="font-display text-xs tabular-nums text-sky-300">{hud.enemiesRemaining}</span>
              </div>
            </>
          )}
        </div>

        {/* Utility controls */}
        <div className="pointer-events-auto relative flex h-9 shrink-0 items-center gap-0.5 rounded-xl border border-white/10 bg-[#121722]/90 p-1 shadow-lg sm:gap-1">
          <button
            type="button"
            onClick={onTogglePause}
            title={hud.paused ? 'Resume (P)' : 'Pause (P)'}
            className={`flex h-7 items-center justify-center gap-1 rounded-lg px-1.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:px-2 ${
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
            className={`flex h-7 items-center gap-1 rounded-lg px-1.5 text-[11px] font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:px-2 ${
              hud.speed > 1
                ? 'bg-sky-500/25 text-sky-200 ring-1 ring-inset ring-sky-400/50'
                : 'text-slate-200 hover:bg-white/10'
            }`}
          >
            <FastForward className="h-3 w-3" />
            <span>{hud.speed}×</span>
          </button>

          <div ref={mixerRef} className="relative flex items-center gap-0.5 sm:gap-1">
            <button
              type="button"
              onClick={onToggleMusic}
              title={hud.musicMuted ? 'Unmute music' : 'Mute music'}
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                musicPct === 0 ? 'text-slate-500 hover:bg-white/10' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              <Music className="h-3.5 w-3.5" />
            </button>

            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={musicPct}
              onChange={(e) => onMusicVolume(Number(e.target.value) / 100)}
              aria-label="Music volume"
              title={`Music volume: ${musicPct}%`}
              className="hidden h-1.5 w-16 cursor-pointer appearance-none rounded-lg bg-white/20 accent-amber-400 md:block"
            />

            <button
              type="button"
              onClick={onToggleSfx}
              title={hud.sfxMuted ? 'Unmute sound effects' : 'Mute sound effects'}
              className={`flex h-7 w-7 items-center justify-center rounded-lg transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                sfxPct === 0 ? 'text-slate-500 hover:bg-white/10' : 'text-slate-200 hover:bg-white/10'
              }`}
            >
              {sfxPct === 0 ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => setMixerOpen((open) => !open)}
              aria-expanded={mixerOpen}
              aria-label="Audio settings"
              title="Audio settings"
              className={`hidden h-7 w-7 items-center justify-center rounded-lg transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:flex ${
                mixerOpen
                  ? 'bg-white/15 text-white'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
            </button>

            {mixerOpen && (
              <div className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-white/15 bg-[#121722]/96 p-3.5 text-xs text-slate-100 shadow-2xl">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-semibold text-white">Volume</span>
                  <span className="text-[11px] text-slate-400">Saved automatically</span>
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={onToggleMusic}
                        className="flex items-center gap-1.5 font-medium text-slate-200 hover:text-white cursor-pointer"
                      >
                        <Music className="h-3.5 w-3.5" />
                        <span>Music</span>
                      </button>
                      <span className="tabular-nums text-slate-300">{musicPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={musicPct}
                      onChange={(e) => onMusicVolume(Number(e.target.value) / 100)}
                      aria-label="Music volume slider"
                      className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/20 accent-amber-400"
                    />
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={onToggleSfx}
                        className="flex items-center gap-1.5 font-medium text-slate-200 hover:text-white cursor-pointer"
                      >
                        {sfxPct === 0 ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                        <span>Effects</span>
                      </button>
                      <span className="tabular-nums text-slate-300">{sfxPct}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={sfxPct}
                      onChange={(e) => onSfxVolume(Number(e.target.value) / 100)}
                      aria-label="Sound effects volume slider"
                      className="h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-white/20 accent-sky-400"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <span className="h-4 w-px shrink-0 bg-white/15" aria-hidden="true" />

          <button
            type="button"
            onClick={onOpenLevels}
            title="Levels"
            className="flex h-7 items-center gap-1 rounded-lg px-1.5 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:px-2"
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Levels</span>
          </button>
        </div>
      </div>

      {/* Transient contextual message */}
      {hud.notice && hud.mode === 'playing' && (
        <div className="flex justify-center">
          <div className="rounded-lg border border-white/10 bg-[#121722]/90 px-3 py-1 text-center text-[11px] font-medium text-slate-100 shadow-md">
            {hud.notice}
          </div>
        </div>
      )}
    </div>
  );
}
