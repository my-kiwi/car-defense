export type TargetMode = 'first' | 'strong' | 'close';

export type VehicleShape = 'gt' | 'buggy' | 'racer' | 'van' | 'truck';

export type TurretId = 'rapid' | 'frost' | 'cannon' | 'tesla' | 'laser';

export type GameMode = 'start' | 'menu' | 'playing' | 'won' | 'lost';

export interface LevelDef {
  id: number;
  name: string;
  tag: 'Easy' | 'Normal' | 'Hard' | 'Expert' | 'Extreme';
  way: Array<[number, number]>;
  waves: number;
  cash: number;
  lives: number;
  hp: number;
  grow: number;
  groundA: string;
  groundB: string;
  shoulder: string;
  sky: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  accent: string;
}

export interface TurretDef {
  id: TurretId;
  name: string;
  color: string;
  cost: number;
  dmg: number;
  rate: number;
  range: number;
  shotColor: number;
  muzzleHeight: number;
  muzzleForward: number;
  badgeTop: number;
  slow?: number;
  splash?: number;
  chain?: number;
  beam?: boolean;
  size?: number;
  role: string;
}

export interface VehicleKind {
  id: string;
  name: string;
  shape: VehicleShape;
  hp: number;
  sp: number;
  sc: number;
  lane: number;
  pay: number;
  dmg: number;
  color: string;
  nofrost?: boolean;
  heals?: boolean;
  armor?: number;
}

export interface SongDef {
  bpm: number;
  root: number;
  lead: OscillatorType;
  wave: OscillatorType;
  cut: number;
  chords: number[][];
  kick: string;
  snare: string;
  hat: string;
  bass: string;
  arp: string;
  mel: Array<number | undefined>;
}

export interface SelectedTowerInfo {
  key: string;
  id: TurretId;
  name: string;
  color: string;
  lv: number;
  maxLv: number;
  dmg: number;
  range: number;
  rate: number;
  kills: number;
  totalSpent: number;
  upgradeCost: number | null;
  sellRefund: number;
  targetMode: TargetMode;
  beam?: boolean;
  slow?: number;
  splash?: number;
  chain?: number;
}

export interface NextWavePreview {
  wave: number;
  count: number;
  hasBoss: boolean;
  label: string;
}

export interface HudSnapshot {
  mode: GameMode;
  canReturn: boolean;
  returnTarget: 'start' | 'playing';
  allUnlocked: boolean;
  resultText: string;
  levelIndex: number;
  levelName: string;
  levelTag: string;
  cash: number;
  lives: number;
  maxLives: number;
  wave: number;
  totalWaves: number;
  enemiesRemaining: number;
  active: boolean;
  paused: boolean;
  speed: 1 | 2 | 3;
  selectedBuildIndex: number;
  selectedTower: SelectedTowerInfo | null;
  musicMuted: boolean;
  sfxMuted: boolean;
  musicVolume: number;
  sfxVolume: number;
  notice: string;
  nextWave: NextWavePreview | null;
  totalKills: number;
  score: number;
  webglError: string | null;
  progress: LevelProgressMap;
}

export interface LevelProgress {
  bestWave: number;
  won: boolean;
  bestScore: number;
}

export type LevelProgressMap = Record<number, LevelProgress>;
