import { useEffect, useRef, useState } from 'react';
import { BuildDock } from './components/BuildDock';
import { LevelModal } from './components/LevelModal';
import { StartScreen } from './components/StartScreen';
import { TopHud } from './components/TopHud';
import { LEVELS } from './game/constants';
import type { HudSnapshot } from './game/types';
import { VesperEngine } from './game/VesperEngine';

const ALL_UNLOCKED_INITIAL =
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).has('test');

const INITIAL_HUD: HudSnapshot = {
  mode: 'start',
  canReturn: false,
  returnTarget: 'start',
  allUnlocked: ALL_UNLOCKED_INITIAL,
  resultText: 'Pick a circuit to defend your garage.',
  levelIndex: 0,
  levelName: LEVELS[0].name,
  levelTag: LEVELS[0].tag,
  cash: LEVELS[0].cash,
  lives: LEVELS[0].lives,
  maxLives: LEVELS[0].lives,
  wave: 0,
  totalWaves: LEVELS[0].waves,
  enemiesRemaining: 0,
  active: false,
  paused: false,
  speed: 1,
  selectedBuildIndex: 0,
  selectedTower: null,
  musicMuted: false,
  sfxMuted: false,
  musicVolume: 0.5,
  sfxVolume: 1,
  notice: '',
  nextWave: { wave: 1, count: 8, hasBoss: false, label: 'Vesper GTs' },
  totalKills: 0,
  score: 0,
  webglError: null,
  progress: {},
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VesperEngine | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new VesperEngine(el, setHud);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (hud.mode === 'start') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          engine.startGame();
        }
        return;
      }
      if (hud.mode !== 'playing') {
        if (e.key === 'Escape' && hud.canReturn) {
          engine.returnToGame();
        }
        return;
      }
      if (e.key >= '1' && e.key <= '5') {
        engine.selectBuildType(Number(e.key) - 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        engine.startWave();
      } else if (e.key === 'p' || e.key === 'P') {
        engine.togglePause();
      } else if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        engine.clearSelectedTower();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hud.mode, hud.canReturn]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0e131b]">
      {/* Dedicated WebGL viewport container */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {hud.webglError && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#0e131b] p-6 text-center text-slate-200">
          <div className="max-w-md rounded-2xl border border-white/15 bg-[#161c28] p-6">
            <h1 className="font-display text-xl text-white">Car Defense</h1>
            <p className="mt-3 text-sm text-slate-300">{hud.webglError}</p>
          </div>
        </div>
      )}

      {!hud.webglError && hud.mode === 'start' && (
        <StartScreen
          hud={hud}
          onPlay={() => engineRef.current?.startGame()}
          onOpenLevels={() => engineRef.current?.openLevelMenu()}
        />
      )}

      {!hud.webglError && hud.mode === 'playing' && (
        <>
          <TopHud
            hud={hud}
            onTogglePause={() => engineRef.current?.togglePause()}
            onCycleSpeed={() => engineRef.current?.cycleSpeed()}
            onToggleMusic={() => engineRef.current?.toggleMusic()}
            onToggleSfx={() => engineRef.current?.toggleSfx()}
            onMusicVolume={(v) => engineRef.current?.setMusicVolume(v)}
            onSfxVolume={(v) => engineRef.current?.setSfxVolume(v)}
            onOpenLevels={() => engineRef.current?.openLevelMenu()}
          />
          <BuildDock
            hud={hud}
            collapsed={dockCollapsed}
            onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
            onSelectBuild={(i) => engineRef.current?.selectBuildType(i)}
            onStartWave={() => engineRef.current?.startWave()}
            onUpgradeTower={() => engineRef.current?.upgradeSelectedTower()}
            onSellTower={() => engineRef.current?.sellSelectedTower()}
            onTargetMode={(mode) => engineRef.current?.setSelectedTargetMode(mode)}
            onClearTower={() => engineRef.current?.clearSelectedTower()}
          />
        </>
      )}

      {!hud.webglError && (hud.mode === 'menu' || hud.mode === 'won' || hud.mode === 'lost') && (
        <LevelModal
          hud={hud}
          onSelectLevel={(i) => engineRef.current?.loadLevel(i, true)}
          onReturn={() => engineRef.current?.returnToGame()}
          onGoStart={() => engineRef.current?.openStartScreen()}
        />
      )}
    </div>
  );
}
