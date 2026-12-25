import * as THREE from 'three';
import type { LevelDef, LevelProgressMap, SongDef, TurretDef, VehicleKind } from './types';

export const COLS = 15;
export const ROWS = 9;
export const TILE_SIZE = 2;

export function gridToWorld(c: number, r: number, out = new THREE.Vector3()): THREE.Vector3 {
  return out.set((c - 7) * TILE_SIZE, 0, (r - 4) * TILE_SIZE);
}

export const LEVELS: LevelDef[] = [
  {
    id: 0,
    name: 'Meadow Loop',
    tag: 'Easy',
    way: [
      [-2, 1], [3, 1], [7, 2], [11, 1], [13, 2.5], [11, 4], [7, 3.5],
      [3, 4], [1.5, 5.5], [3, 7], [7, 6], [11, 7.5], [14, 7],
    ],
    waves: 8,
    cash: 240,
    lives: 20,
    hp: 0.85,
    grow: 1.25,
    groundA: '#3f6b52',
    groundB: '#4a7a5c',
    shoulder: '#cbb98a',
    sky: '#b8cde0',
    fogDensity: 0.011,
    sunColor: '#fff5e0',
    sunIntensity: 1.8,
    hemiSky: '#a8d1f7',
    hemiGround: '#3d5440',
    hemiIntensity: 0.9,
    accent: '#4fae5a',
  },
  {
    id: 1,
    name: 'Switchback',
    tag: 'Normal',
    way: [
      [-2, 7], [2, 7], [3.5, 5], [2, 2], [4.5, 1], [6.5, 3],
      [7, 6.5], [9.5, 7], [10.5, 5], [9.5, 2], [11.5, 1], [14, 2],
    ],
    waves: 10,
    cash: 220,
    lives: 20,
    hp: 1.0,
    grow: 1.27,
    groundA: '#2f6672',
    groundB: '#37747f',
    shoulder: '#d8d4c4',
    sky: '#9ec0cc',
    fogDensity: 0.0115,
    sunColor: '#f5f8ff',
    sunIntensity: 1.75,
    hemiSky: '#98c7d8',
    hemiGround: '#24474f',
    hemiIntensity: 0.95,
    accent: '#3ca3b0',
  },
  {
    id: 2,
    name: 'Desert Run',
    tag: 'Hard',
    way: [
      [-2, 4], [1, 4], [3, 1.5], [6, 1], [8, 3], [6, 6],
      [8, 7.5], [11, 6], [12, 4], [14, 4],
    ],
    waves: 12,
    cash: 260,
    lives: 15,
    hp: 1.05,
    grow: 1.25,
    groundA: '#b98a55',
    groundB: '#c6975f',
    shoulder: '#e2b676',
    sky: '#e6c8a2',
    fogDensity: 0.0105,
    sunColor: '#ffe7be',
    sunIntensity: 2.0,
    hemiSky: '#ffd9aa',
    hemiGround: '#7a542f',
    hemiIntensity: 0.85,
    accent: '#e0893d',
  },
  {
    id: 3,
    name: 'Frozen Pass',
    tag: 'Expert',
    way: [
      [-2, 2], [3, 2], [7, 3], [9, 5.5], [7, 7.5], [4.5, 6],
      [5.5, 3], [8, 1], [11, 1.5], [12, 4], [11, 6], [14, 6.5],
    ],
    waves: 12,
    cash: 290,
    lives: 15,
    hp: 1.15,
    grow: 1.24,
    groundA: '#a9c1d6',
    groundB: '#bbd0e2',
    shoulder: '#eef6ff',
    sky: '#c9dceb',
    fogDensity: 0.013,
    sunColor: '#eef6ff',
    sunIntensity: 1.65,
    hemiSky: '#dceeff',
    hemiGround: '#6b8399',
    hemiIntensity: 1.05,
    accent: '#4da8e8',
  },
  {
    id: 4,
    name: 'Night Sprint',
    tag: 'Extreme',
    way: [
      [-2, 6], [1, 6.5], [4, 2], [7, 6.5], [10, 2], [12, 5], [14, 4],
    ],
    waves: 15,
    cash: 340,
    lives: 10,
    hp: 1.2,
    grow: 1.2,
    groundA: '#2c2a4a',
    groundB: '#36335a',
    shoulder: '#4a4a78',
    sky: '#111226',
    fogDensity: 0.015,
    sunColor: '#b7c4ff',
    sunIntensity: 0.75,
    hemiSky: '#444b8f',
    hemiGround: '#1a1830',
    hemiIntensity: 0.65,
    accent: '#ff4fa3',
  },
];

export function isLevelUnlocked(index: number, progress: LevelProgressMap, allUnlocked: boolean): boolean {
  if (index <= 0) return true;
  if (allUnlocked) return true;
  const prev = LEVELS[index - 1];
  return Boolean(prev && progress[prev.id]?.won);
}

export function getContinueLevelIndex(progress: LevelProgressMap, allUnlocked: boolean): number {
  for (let i = 0; i < LEVELS.length; i++) {
    if (isLevelUnlocked(i, progress, allUnlocked) && !progress[LEVELS[i].id]?.won) {
      return i;
    }
  }
  return 0;
}

export const TURRET_TYPES: TurretDef[] = [
  {
    id: 'rapid',
    name: 'Rapid',
    color: '#d11525',
    cost: 60,
    dmg: 9,
    rate: 0.35,
    range: 3.8,
    shotColor: 0xffe066,
    muzzleHeight: 0.58,
    muzzleForward: 1.0,
    badgeTop: 1.35,
    role: 'Fast rotary cannon',
  },
  {
    id: 'frost',
    name: 'Frost',
    color: '#1263d6',
    cost: 90,
    dmg: 7,
    rate: 0.7,
    range: 3.8,
    slow: 1.6,
    shotColor: 0x77e4ff,
    muzzleHeight: 0.75,
    muzzleForward: 0.6,
    badgeTop: 2.0,
    role: 'Slows most vehicles 50%',
  },
  {
    id: 'cannon',
    name: 'Cannon',
    color: '#5b6b3c',
    cost: 220,
    dmg: 95,
    rate: 1.6,
    range: 6.0,
    splash: 2.4,
    shotColor: 0xff8a20,
    size: 2,
    muzzleHeight: 1.05,
    muzzleForward: 2.4,
    badgeTop: 2.4,
    role: '2×2 heavy splash shell',
  },
  {
    id: 'tesla',
    name: 'Tesla',
    color: '#7b3fd6',
    cost: 170,
    dmg: 24,
    rate: 0.9,
    range: 4.0,
    chain: 4,
    shotColor: 0xc9a0ff,
    muzzleHeight: 1.7,
    muzzleForward: 0,
    badgeTop: 2.3,
    role: 'Chains across 4 cars',
  },
  {
    id: 'laser',
    name: 'Laser',
    color: '#11a862',
    cost: 200,
    dmg: 7,
    rate: 0.2,
    range: 5.0,
    beam: true,
    shotColor: 0x3dff8a,
    muzzleHeight: 0.9,
    muzzleForward: 0.95,
    badgeTop: 1.65,
    role: 'Ramps damage on lock',
  },
];

export const VEHICLE_KINDS: VehicleKind[] = [
  { id: 'gt-red', name: 'Vesper GT', shape: 'gt', hp: 1, sp: 2.3, sc: 0.3, lane: 0.4, pay: 8, dmg: 1, color: '#d11525' },
  { id: 'gt-gold', name: 'Vesper GT-S', shape: 'gt', hp: 3, sp: 1.5, sc: 0.37, lane: -0.4, pay: 18, dmg: 2, color: '#f2b400' },
  { id: 'gt-boss', name: 'Apex Vesper', shape: 'gt', hp: 15, sp: 1.1, sc: 0.5, lane: 0, pay: 90, dmg: 10, color: '#17191d' },
  { id: 'buggy', name: 'Buggy', shape: 'buggy', hp: 0.5, sp: 3.3, sc: 0.27, lane: -0.45, pay: 5, dmg: 1, color: '#2fae4e' },
  { id: 'racer', name: 'Racer', shape: 'racer', hp: 1.2, sp: 3.0, sc: 0.3, lane: 0.15, pay: 14, dmg: 1, color: '#ff6a00', nofrost: true },
  { id: 'van', name: 'Repair Van', shape: 'van', hp: 2.5, sp: 1.6, sc: 0.34, lane: -0.15, pay: 22, dmg: 2, color: '#f2f2ee', heals: true },
  { id: 'truck', name: 'Armored Truck', shape: 'truck', hp: 4.0, sp: 1.2, sc: 0.36, lane: 0.3, pay: 30, dmg: 3, color: '#66704c', armor: 5 },
];

export const WAVE_NEWS: Record<number, string> = {
  2: 'New enemy: Buggies — fast but fragile',
  4: 'New enemy: Racers — immune to Frost slow',
  5: 'New enemy: Repair Vans — heal nearby cars',
  6: 'New enemy: Armored Trucks — use Cannons',
};

export function buildWaveQueue(wave: number, totalWaves: number): number[] {
  const queue: number[] = [];
  for (let i = 0; i < 6 + wave * 2; i++) {
    queue.push(
      wave > 4 && i % 9 === 7
        ? 5
        : wave > 5 && i % 7 === 5
          ? 6
          : wave > 2 && i % 4 === 3
            ? 1
            : wave > 3 && i % 6 === 4
              ? 4
              : wave > 1 && i % 5 === 2
                ? 3
                : 0,
    );
  }
  if (wave % 5 === 0 || wave === totalWaves) {
    queue.push(2);
  }
  return queue;
}

export function describeWave(wave: number, totalWaves: number): { count: number; hasBoss: boolean; label: string } {
  const q = buildWaveQueue(wave, totalWaves);
  const hasBoss = q.includes(2);
  const hasTruck = q.includes(6);
  const hasVan = q.includes(5);
  const hasRacer = q.includes(4);
  const hasBuggy = q.includes(3);
  const tags: string[] = [];
  if (hasBoss) tags.push('Apex Boss');
  if (hasTruck) tags.push('Armored');
  if (hasVan) tags.push('Repair Vans');
  if (hasRacer) tags.push('Racers');
  if (hasBuggy && tags.length < 2) tags.push('Buggies');
  return {
    count: q.length,
    hasBoss,
    label: tags.length ? tags.join(' · ') : 'Vesper GTs',
  };
}

export const SONGS: SongDef[] = [
  {
    bpm: 96,
    root: 60,
    lead: 'triangle',
    wave: 'triangle',
    cut: 2600,
    chords: [[0, 4, 7], [-5, -1, 2], [-3, 0, 4], [-7, -3, 0]],
    kick: 'x.......x.x.....',
    snare: '....x.......x...',
    hat: '..x...x...x...x.',
    bass: 'x.....x.x.....x.',
    arp: 'x..x..x.x..x..x.',
    mel: [4, undefined, 7, undefined, 12, undefined, 7, undefined, 11, undefined, 14, undefined, 11, undefined, 7, undefined, 12, undefined, 16, undefined, 12, 9, undefined, undefined, 9, undefined, 12, undefined, 9, 7, 4, 2],
  },
  {
    bpm: 112,
    root: 57,
    lead: 'square',
    wave: 'sawtooth',
    cut: 1800,
    chords: [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]],
    kick: 'x...x...x...x...',
    snare: '....x.......x...',
    hat: '..x...x...x...x.',
    bass: 'x.x.x.x.x.x.x.x.',
    arp: 'x.xx.x.xx.xx.x.x',
    mel: [12, undefined, undefined, 10, 12, undefined, 15, undefined, 15, undefined, 12, undefined, 8, undefined, undefined, undefined, 10, undefined, undefined, 7, 10, undefined, 15, undefined, 14, undefined, 10, undefined, 5, 7, 10],
  },
  {
    bpm: 102,
    root: 52,
    lead: 'square',
    wave: 'square',
    cut: 1300,
    chords: [[0, 4, 7], [1, 5, 8], [0, 4, 7], [-2, 1, 5]],
    kick: 'x.....x...x.....',
    snare: '....x.......x..x',
    hat: 'x.xxx.xxx.xxx.xx',
    bass: 'x..x..x.x..x..x.',
    arp: 'x..x.x..x.x..x..',
    mel: [7, undefined, 8, 7, 4, undefined, 1, 0, 5, undefined, 8, undefined, 5, 4, 1, undefined, 0, 1, 4, undefined, 7, undefined, 8, 7, 5, undefined, 1, undefined, -2, 1, 0],
  },
  {
    bpm: 82,
    root: 62,
    lead: 'sine',
    wave: 'sine',
    cut: 7000,
    chords: [[0, 3, 7, 14], [-4, 0, 3, 7], [-7, -4, 0, 3], [-2, 2, 5, 9]],
    kick: 'x.........x.....',
    snare: '........x.......',
    hat: '....x.......x...',
    bass: 'x.......x.......',
    arp: 'x.x.x.x.x.x.x.x.',
    mel: [14, undefined, undefined, undefined, 7, undefined, undefined, undefined, 10, undefined, undefined, undefined, 7, undefined, 3, undefined, 5, undefined, undefined, undefined, 8, undefined, undefined, undefined, 9, undefined, 5, undefined, 2],
  },
  {
    bpm: 138,
    root: 54,
    lead: 'sawtooth',
    wave: 'sawtooth',
    cut: 3200,
    chords: [[0, 3, 7], [0, 3, 7], [-4, 0, 3], [-2, 2, 5]],
    kick: 'x...x...x...x.x.',
    snare: '....x.......x...',
    hat: 'xxxxxxxxxxxxxxxx',
    bass: '.xxx.xxx.xxx.xxx',
    arp: 'xx.xx.xx.xx.xx.x',
    mel: [12, 12, undefined, 10, 12, undefined, 7, undefined, 12, 12, undefined, 15, 14, undefined, 10, undefined, 8, undefined, 12, undefined, 15, undefined, 12, undefined, 14, undefined, 10, undefined, 17, undefined, 14],
  },
];
