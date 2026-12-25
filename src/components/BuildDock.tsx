import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Play } from 'lucide-react';
import { TURRET_TYPES } from '../game/constants';
import type { HudSnapshot, TargetMode } from '../game/types';
import { TowerInspector } from './TowerInspector';
import { TurretIcon } from './TurretIcon';

interface BuildDockProps {
  hud: HudSnapshot;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectBuild: (index: number) => void;
  onStartWave: () => void;
  onUpgradeTower: () => void;
  onSellTower: () => void;
  onTargetMode: (mode: TargetMode) => void;
  onClearTower: () => void;
}

export function BuildDock({
  hud,
  collapsed,
  onToggleCollapse,
  onSelectBuild,
  onStartWave,
  onUpgradeTower,
  onSellTower,
  onTargetMode,
  onClearTower,
}: BuildDockProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollHints = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) {
      setCanScrollLeft(false);
      setCanScrollRight(false);
      return;
    }
    setCanScrollLeft(el.scrollLeft > 2);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 2);
  }, []);

  useEffect(() => {
    if (collapsed) return;
    updateScrollHints();
    const el = scrollerRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth) return;
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        el.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    };

    const ro = new ResizeObserver(updateScrollHints);
    ro.observe(el);
    el.addEventListener('scroll', updateScrollHints, { passive: true });
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('resize', updateScrollHints);

    return () => {
      ro.disconnect();
      el.removeEventListener('scroll', updateScrollHints);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', updateScrollHints);
    };
  }, [collapsed, updateScrollHints]);

  useEffect(() => {
    if (collapsed) return;
    const el = scrollerRef.current;
    const activeBtn = el?.querySelector<HTMLButtonElement>(`[data-turret-index="${hud.selectedBuildIndex}"]`);
    if (activeBtn && el && el.scrollWidth > el.clientWidth) {
      activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
  }, [collapsed, hud.selectedBuildIndex]);

  const waveDisabled = hud.active || hud.wave >= hud.totalWaves;
  const waveTooltip = hud.active
    ? 'Wave in progress'
    : hud.nextWave
      ? `Start wave ${hud.nextWave.wave}: ${hud.nextWave.count} cars (${hud.nextWave.label}) [Space]`
      : 'All waves complete';

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex flex-col items-center gap-1.5 px-2 pb-2 sm:px-3 sm:pb-2.5">
      {!collapsed && hud.selectedTower && (
        <TowerInspector
          tower={hud.selectedTower}
          cash={hud.cash}
          onUpgrade={onUpgradeTower}
          onSell={onSellTower}
          onTargetMode={onTargetMode}
          onClose={onClearTower}
        />
      )}

      {collapsed ? (
        <div className="pointer-events-auto flex items-center gap-1 rounded-lg border border-white/10 bg-[#121722]/90 p-1 shadow-lg">
          <button
            type="button"
            onClick={onToggleCollapse}
            title="Show controls (H)"
            className="flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <ChevronUp className="h-3.5 w-3.5" />
            <span>Build</span>
          </button>
          {!waveDisabled && (
            <>
              <span className="h-4 w-px bg-white/15" aria-hidden="true" />
              <button
                type="button"
                onClick={onStartWave}
                title={waveTooltip}
                className="flex h-8 items-center gap-1 rounded-md bg-amber-400 px-2.5 text-[11px] font-semibold text-slate-950 transition-colors hover:bg-amber-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>{hud.nextWave ? `Wave ${hud.nextWave.wave}` : 'Go'}</span>
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="pointer-events-auto flex max-w-[calc(100vw-1rem)] items-center gap-1 rounded-xl border border-white/10 bg-[#121722]/92 p-1 shadow-xl sm:max-w-[calc(100vw-1.5rem)] sm:gap-1.5">
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Hide controls"
            title="Hide controls (H)"
            className="flex h-10 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          <span className="h-6 w-px shrink-0 bg-white/12" aria-hidden="true" />

          <div
            ref={scrollerRef}
            role="toolbar"
            aria-label="Turret selection"
            style={{
              WebkitMaskImage:
                canScrollLeft && canScrollRight
                  ? 'linear-gradient(to right, transparent 0, black 18px, black calc(100% - 18px), transparent 100%)'
                  : canScrollLeft
                    ? 'linear-gradient(to right, transparent 0, black 18px, black 100%)'
                    : canScrollRight
                      ? 'linear-gradient(to right, black 0, black calc(100% - 18px), transparent 100%)'
                      : undefined,
              maskImage:
                canScrollLeft && canScrollRight
                  ? 'linear-gradient(to right, transparent 0, black 18px, black calc(100% - 18px), transparent 100%)'
                  : canScrollLeft
                    ? 'linear-gradient(to right, transparent 0, black 18px, black 100%)'
                    : canScrollRight
                      ? 'linear-gradient(to right, black 0, black calc(100% - 18px), transparent 100%)'
                      : undefined,
            }}
            className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto scroll-smooth py-0.5 sm:gap-1.5"
          >
            {TURRET_TYPES.map((t, i) => {
              const isSelected = hud.selectedBuildIndex === i;
              const affordable = hud.cash >= t.cost;
              return (
                <button
                  key={t.id}
                  data-turret-index={i}
                  type="button"
                  onClick={() => onSelectBuild(i)}
                  title={`${t.name} ($${t.cost}) — ${t.role}. Press ${i + 1}`}
                  aria-pressed={isSelected}
                  className={`flex h-10 shrink-0 items-center gap-2 rounded-lg border px-2 text-left whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                    isSelected
                      ? 'border-white/75 bg-white/15 text-white'
                      : 'border-transparent bg-white/5 text-slate-200 hover:bg-white/10'
                  } ${!affordable ? 'opacity-55' : ''}`}
                >
                  <TurretIcon id={t.id} color={t.color} />
                  <span className="flex flex-col justify-center gap-0.5 leading-none">
                    <span className="flex items-center gap-1 text-[11px] font-semibold">
                      <span>{t.name}</span>
                      <span className="hidden text-[9px] font-normal text-slate-400 md:inline">
                        {i + 1}
                      </span>
                    </span>
                    <span className="text-[10px] tabular-nums text-amber-300">
                      ${t.cost}
                      {t.size ? ' · 2×2' : ''}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <span className="h-6 w-px shrink-0 bg-white/12" aria-hidden="true" />

          <button
            type="button"
            onClick={onStartWave}
            disabled={waveDisabled}
            title={waveTooltip}
            className={`flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
              waveDisabled
                ? 'bg-white/10 text-slate-400 cursor-not-allowed'
                : 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
            }`}
          >
            <Play className="h-3.5 w-3.5 shrink-0 fill-current" />
            <span className="flex flex-col items-start gap-0.5 leading-none">
              <span className="text-[11px]">
                {hud.active
                  ? 'Running'
                  : hud.nextWave
                    ? `Wave ${hud.nextWave.wave}`
                    : 'Done'}
              </span>
              {!hud.active && hud.nextWave && (
                <span className="hidden text-[9px] font-medium text-slate-900/75 sm:inline">
                  {hud.nextWave.count} cars
                </span>
              )}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}
