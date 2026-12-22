import { ArrowUp, Trash2, X } from 'lucide-react';
import type { SelectedTowerInfo, TargetMode } from '../game/types';

interface TowerInspectorProps {
  tower: SelectedTowerInfo;
  cash: number;
  onUpgrade: () => void;
  onSell: () => void;
  onTargetMode: (mode: TargetMode) => void;
  onClose: () => void;
}

const TARGET_MODES: Array<{ id: TargetMode; label: string }> = [
  { id: 'first', label: 'First' },
  { id: 'strong', label: 'Strong' },
  { id: 'close', label: 'Close' },
];

export function TowerInspector({
  tower,
  cash,
  onUpgrade,
  onSell,
  onTargetMode,
  onClose,
}: TowerInspectorProps) {
  const canUpgrade = tower.upgradeCost !== null && cash >= tower.upgradeCost;

  return (
    <div className="pointer-events-auto mx-auto flex w-full max-w-[min(860px,94vw)] flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/15 bg-[#141a26]/95 px-3.5 py-2.5 text-xs text-slate-100 shadow-xl">
      <div className="flex items-center gap-3">
        <span
          className="h-3.5 w-3.5 shrink-0 rounded-sm border border-white/30"
          style={{ backgroundColor: tower.color }}
          aria-hidden="true"
        />
        <div className="flex flex-col">
          <div className="flex items-center gap-2">
            <span className="font-display text-xs text-white">{tower.name}</span>
            <span className="text-[11px] font-medium text-slate-400">
              Lv {tower.lv}/{tower.maxLv}
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-300 tabular-nums">
            <span>DMG {tower.dmg}{tower.beam ? '+' : ''}</span>
            <span aria-hidden="true">·</span>
            <span>RNG {tower.range}</span>
            <span aria-hidden="true">·</span>
            <span>KOs {tower.kills}</span>
          </div>
        </div>
      </div>

      {/* Target priority selector */}
      <div className="flex items-center gap-1 rounded-lg bg-black/30 p-0.5">
        {TARGET_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onTargetMode(m.id)}
            className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
              tower.targetMode === m.id
                ? 'bg-slate-200 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Upgrade / Sell / Close actions */}
      <div className="flex items-center gap-1.5">
        {tower.upgradeCost !== null ? (
          <button
            type="button"
            onClick={onUpgrade}
            disabled={!canUpgrade}
            className={`flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 ${
              canUpgrade
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 cursor-pointer'
                : 'bg-white/10 text-slate-400 cursor-not-allowed'
            }`}
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>Upgrade ${tower.upgradeCost}</span>
          </button>
        ) : (
          <span className="px-2 text-[11px] font-medium text-amber-300 whitespace-nowrap">Max level</span>
        )}

        <button
          type="button"
          onClick={onSell}
          className="flex h-9 items-center gap-1 rounded-lg border border-rose-400/30 bg-rose-500/15 px-2.5 text-xs font-medium text-rose-200 tabular-nums transition-colors hover:bg-rose-500/25 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>${tower.sellRefund}</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          title="Close inspector (Esc)"
          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/10 hover:text-white shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
