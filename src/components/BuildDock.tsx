import { ChevronDown, ChevronUp, Play } from 'lucide-react';
import { TURRET_TYPES } from '../game/constants';
import type { HudSnapshot, TargetMode } from '../game/types';
import { TowerInspector } from './TowerInspector';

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
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 flex flex-col items-center gap-2 px-3 pb-3 sm:px-5 sm:pb-4">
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

      <div className="pointer-events-auto flex flex-col items-center">
        <button
          type="button"
          onClick={onToggleCollapse}
          className="mb-1 flex items-center gap-1 rounded-t-lg border border-b-0 border-white/10 bg-[#121722]/90 px-3 py-1 text-[11px] font-medium text-slate-300 transition-colors hover:text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
        >
          {collapsed ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          <span>{collapsed ? 'Show controls' : 'Hide controls'}</span>
        </button>

        {!collapsed && (
          <div className="flex max-w-[96vw] flex-wrap items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#121722]/92 p-1.5 shadow-xl sm:flex-nowrap sm:gap-2">
            <div className="flex flex-wrap items-center justify-center gap-1 sm:flex-nowrap sm:gap-1.5">
              {TURRET_TYPES.map((t, i) => {
                const isSelected = hud.selectedBuildIndex === i;
                const affordable = hud.cash >= t.cost;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onSelectBuild(i)}
                    title={`${t.name} ($${t.cost}) — ${t.role}. Press ${i + 1}`}
                    aria-pressed={isSelected}
                    className={`flex h-11 items-center gap-2 rounded-lg border px-2.5 text-left transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:px-3 ${
                      isSelected
                        ? 'border-white/70 bg-white/14 text-white'
                        : 'border-transparent bg-white/5 text-slate-200 hover:bg-white/10'
                    } ${!affordable ? 'opacity-55' : ''}`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-sm border border-white/25"
                      style={{ backgroundColor: t.color }}
                      aria-hidden="true"
                    />
                    <span className="flex flex-col leading-tight">
                      <span className="flex items-center gap-1 text-xs font-semibold">
                        <span>{t.name}</span>
                        <span className="hidden text-[10px] font-normal text-slate-400 md:inline">
                          {i + 1}
                        </span>
                      </span>
                      <span className="text-[11px] tabular-nums text-amber-300">
                        ${t.cost}
                        {t.size ? ' · 2×2' : ''}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <span className="hidden h-7 w-px bg-white/15 sm:inline-block" aria-hidden="true" />

            <button
              type="button"
              onClick={onStartWave}
              disabled={hud.active || hud.wave >= hud.totalWaves}
              className={`flex h-11 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
                hud.active || hud.wave >= hud.totalWaves
                  ? 'bg-white/10 text-slate-400 cursor-not-allowed'
                  : 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
              }`}
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              <span className="flex flex-col items-start leading-tight">
                <span>
                  {hud.active
                    ? 'Wave in progress'
                    : hud.nextWave
                      ? `Start wave ${hud.nextWave.wave}`
                      : 'Complete'}
                </span>
                {!hud.active && hud.nextWave && (
                  <span className="text-[10px] font-medium text-slate-900/75">
                    {hud.nextWave.count} cars · {hud.nextWave.label}
                  </span>
                )}
              </span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
