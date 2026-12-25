import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GameAudio } from './audio';
import {
  buildWaveQueue,
  COLS,
  describeWave,
  getContinueLevelIndex,
  gridToWorld,
  isLevelUnlocked,
  LEVELS,
  ROWS,
  TURRET_TYPES,
  VEHICLE_KINDS,
  WAVE_NEWS,
} from './constants';
import { createMaterials, createSharedGeometries, flatMat, type MaterialBank, type SharedGeometries } from './materials';
import { loadAudioPrefs, loadProgress, saveAudioPrefs, saveLevelProgress } from './storage';
import { createTurretRig, type TurretRig } from './turrets';
import type {
  GameMode,
  HudSnapshot,
  LevelProgressMap,
  SelectedTowerInfo,
  TargetMode,
  TurretDef,
  VehicleKind,
} from './types';
import { createVehicleFactory, type VehicleFactory } from './vehicles';
import { buildWorld, type BuiltWorld } from './world';

interface Foe {
  k: VehicleKind;
  g: THREE.Group;
  body: THREE.Group;
  rolls: THREE.Object3D[];
  ice: THREE.Mesh;
  bar: THREE.Group;
  fill: THREE.Mesh;
  hp: number;
  max: number;
  s: number;
  slow: number;
  dead: boolean;
}

interface Tower {
  key: string;
  cells: Array<[number, number]>;
  t: TurretDef;
  g: THREE.Group;
  rig: TurretRig;
  lv: number;
  range: number;
  dmg: number;
  rate: number;
  cd: number;
  kick: number;
  kills: number;
  totalSpent: number;
  targetMode: TargetMode;
  lock: Foe | null;
  heat: number;
  beam: THREE.Mesh | null;
}

interface Shot {
  m: THREE.Mesh;
  f: Foe;
  w: Tower;
  to: THREE.Vector3;
}

interface Boom {
  m: THREE.Mesh;
  a: number;
  bolt?: boolean;
}

interface Particle {
  m: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class VesperEngine {
  private container: HTMLElement;
  private onHud: (snap: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer | null = null;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera(35, 1, 0.5, 260);
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private rim: THREE.DirectionalLight;
  private mats!: MaterialBank;
  private geos!: SharedGeometries;
  private vehicleFactory!: VehicleFactory;
  private world: BuiltWorld | null = null;
  private audio = new GameAudio();

  private cursor: THREE.Mesh;
  private reach: THREE.Mesh;
  private selectedRing: THREE.Mesh;
  private raycaster = new THREE.Raycaster();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private mouseNdc = new THREE.Vector2();

  private isSoftwareGl = false;
  private frameId = 0;
  private clock = new THREE.Clock();
  private disposed = false;

  // Game state
  private mode: GameMode = 'start';
  private canReturn = false;
  private returnTarget: 'start' | 'playing' = 'start';
  private allUnlocked = false;
  private resultText = '';
  private levelIndex = 0;
  private cash = 240;
  private lives = 20;
  private maxLives = 20;
  private wave = 0;
  private totalKills = 0;
  private score = 0;
  private queue: number[] = [];
  private spawnTimer = 0;
  private active = false;
  private paused = false;
  private speed: 1 | 2 | 3 = 1;
  private selectedBuildIndex = 0;
  private selectedTower: Tower | null = null;
  private musicMuted = false;
  private sfxMuted = false;
  private musicVolume = 0.5;
  private sfxVolume = 1;
  private notice = '';
  private noticeTimer = 0;
  private webglError: string | null = null;
  private progress: LevelProgressMap = loadProgress();
  private lastHudPush = 0;
  private shakeIntensity = 0;
  private baseCamPos = new THREE.Vector3(0, 22, 13);

  // Entities
  private towers = new Map<string, Tower>();
  private uniqueTowers = new Set<Tower>();
  private foes: Foe[] = [];
  private shots: Shot[] = [];
  private booms: Boom[] = [];
  private particles: Particle[] = [];

  // Reusable math helpers (zero GC inside animation loop)
  private _v1 = new THREE.Vector3();
  private _v2 = new THREE.Vector3();
  private _v3 = new THREE.Vector3();
  private _hitPoint = new THREE.Vector3();
  private _mid = new THREE.Vector3();

  private handleResizeBound: () => void;
  private handlePointerMoveBound: (e: PointerEvent) => void;
  private handlePointerDownBound: (e: PointerEvent) => void;
  private handleVisibilityBound: () => void;
  private handleContextLostBound: (e: Event) => void;
  private handleContextRestoredBound: () => void;

  constructor(container: HTMLElement, onHud: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onHud = onHud;
    this.allUnlocked =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).has('test');

    const audioPrefs = loadAudioPrefs();
    this.musicMuted = audioPrefs.musicMuted;
    this.sfxMuted = audioPrefs.sfxMuted;
    this.musicVolume = audioPrefs.musicVolume;
    this.sfxVolume = audioPrefs.sfxVolume;
    this.audio.setMusicVolume(this.musicVolume);
    this.audio.setSfxVolume(this.sfxVolume);
    this.audio.setMusicMuted(this.musicMuted);
    this.audio.setSfxMuted(this.sfxMuted);

    this.sun = new THREE.DirectionalLight(0xfff5e0, 1.8);
    this.sun.position.set(14, 24, 16);
    this.hemi = new THREE.HemisphereLight(0xa8d1f7, 0x3d5440, 0.9);
    this.rim = new THREE.DirectionalLight(0x9bc4ff, 0.45);
    this.rim.position.set(-14, 10, -16);
    this.scene.add(this.sun, this.hemi, this.rim);

    // Cursor, range ring & selected tower ring
    const cursorGeo = new THREE.RingGeometry(1.16, 1.32, 4);
    cursorGeo.rotateX(-Math.PI / 2);
    cursorGeo.rotateY(Math.PI / 4);
    this.cursor = new THREE.Mesh(cursorGeo, flatMat(0xffffff, 0.85));
    this.cursor.visible = false;

    const reachGeo = new THREE.RingGeometry(0.975, 1.0, 64);
    reachGeo.rotateX(-Math.PI / 2);
    this.reach = new THREE.Mesh(reachGeo, flatMat(0xffffff, 0.65));
    this.reach.visible = false;

    const selGeo = new THREE.RingGeometry(0.92, 1.06, 32);
    selGeo.rotateX(-Math.PI / 2);
    this.selectedRing = new THREE.Mesh(selGeo, flatMat(0xffe066, 0.9));
    this.selectedRing.visible = false;

    this.scene.add(this.cursor, this.reach, this.selectedRing);

    this.handleResizeBound = () => this.resize();
    this.handlePointerMoveBound = (e) => this.onPointerMove(e);
    this.handlePointerDownBound = (e) => this.onPointerDown(e);
    this.handleVisibilityBound = () => this.audio.setPaused(this.paused);
    this.handleContextLostBound = (e) => {
      e.preventDefault();
      this.webglError = 'Graphics context was lost. Waiting to restore…';
      this.pushHud(true);
    };
    this.handleContextRestoredBound = () => {
      this.webglError = null;
      this.pushHud(true);
    };

    this.initRenderer();
  }

  private initRenderer(): void {
    try {
      this.isSoftwareGl = detectSoftwareGl();
      const renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
      renderer.shadowMap.enabled = !this.isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      if (!this.isSoftwareGl) {
        this.sun.castShadow = true;
        this.sun.shadow.mapSize.set(1024, 1024);
        this.sun.shadow.camera.near = 2;
        this.sun.shadow.camera.far = 70;
        const d = 22;
        this.sun.shadow.camera.left = -d;
        this.sun.shadow.camera.right = d;
        this.sun.shadow.camera.top = d;
        this.sun.shadow.camera.bottom = -d;
        this.sun.shadow.bias = -0.0005;
        this.sun.shadow.normalBias = 0.025;
      }

      this.renderer = renderer;
      renderer.domElement.style.display = 'block';
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.touchAction = 'none';
      this.container.appendChild(renderer.domElement);

      const pmrem = new THREE.PMREMGenerator(renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();

      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      this.mats = createMaterials(maxAniso);
      this.geos = createSharedGeometries();
      this.vehicleFactory = createVehicleFactory(this.mats, this.geos);

      window.addEventListener('resize', this.handleResizeBound);
      renderer.domElement.addEventListener('pointermove', this.handlePointerMoveBound);
      renderer.domElement.addEventListener('pointerdown', this.handlePointerDownBound);
      renderer.domElement.addEventListener('webglcontextlost', this.handleContextLostBound);
      renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestoredBound);
      document.addEventListener('visibilitychange', this.handleVisibilityBound);

      this.resize();
      const initialLevel = getContinueLevelIndex(this.progress, this.allUnlocked);
      this.loadLevel(initialLevel, false);
      this.mode = 'start';
      this.canReturn = false;
      this.returnTarget = 'start';
      this.resultText = 'Pick a circuit to defend your garage.';
      this.pushHud(true);

      if (!this.isSoftwareGl) {
        renderer.compile(this.scene, this.cam);
      }

      this.clock.start();
      this.scheduleNextFrame();
    } catch (err) {
      this.webglError = err instanceof Error ? err.message : 'Unable to initialize 3D WebGL view.';
      this.pushHud(true);
    }
  }

  private scheduleNextFrame(): void {
    if (this.disposed || !this.renderer) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      if (sync) {
        gl.flush();
        const poll = () => {
          if (this.disposed) {
            gl.deleteSync(sync);
            return;
          }
          const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 5);
          } else {
            gl.deleteSync(sync);
            this.frameId = window.setTimeout(() => this.tick(), 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
      } else {
        this.frameId = window.setTimeout(() => this.tick(), 80);
      }
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private resize(): void {
    if (!this.renderer) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    const a = w / Math.max(1, h);
    const k = Math.tan((17.5 * Math.PI) / 180);
    const tall = a < 1;
    this.cam.aspect = a;
    const d = tall ? Math.max(19 / k, 11 / (k * a)) : Math.max(12.2 / k, 16.5 / (k * a));
    this.baseCamPos.set(tall ? -d * 0.5 : 0, d * 0.87, tall ? 0 : d * 0.5);
    this.cam.position.copy(this.baseCamPos);
    this.cam.lookAt(0, 0, 0);
    this.cam.updateProjectionMatrix();
  }

  loadLevel(index: number, startMusic = true): void {
    if (index < 0 || index >= LEVELS.length) return;
    if (startMusic && !isLevelUnlocked(index, this.progress, this.allUnlocked)) return;
    this.levelIndex = index;
    const L = LEVELS[index];

    if (this.world) {
      this.scene.remove(this.world.group);
      this.world.dispose();
    }
    this.clearEntities();

    this.scene.background = new THREE.Color(L.sky);
    this.scene.fog = new THREE.FogExp2(L.sky, L.fogDensity);
    this.sun.color.set(L.sunColor);
    this.sun.intensity = L.sunIntensity;
    this.hemi.color.set(L.hemiSky);
    this.hemi.groundColor.set(L.hemiGround);
    this.hemi.intensity = L.hemiIntensity;
    this.rim.intensity = index === 4 ? 0.65 : 0.4;

    this.world = buildWorld(index, this.mats, this.geos);
    this.scene.add(this.world.group);

    this.cash = L.cash;
    this.lives = L.lives;
    this.maxLives = L.lives;
    this.wave = 0;
    this.totalKills = 0;
    this.score = 0;
    this.queue = [];
    this.active = false;
    this.paused = false;
    this.mode = 'playing';
    this.selectedTower = null;
    this.cursor.visible = false;
    this.reach.visible = false;
    this.selectedRing.visible = false;
    this.audio.setWaveActive(false);
    this.audio.setPaused(false);
    if (startMusic) {
      this.audio.playSong(index);
    }
    this.say('Tap an empty tile to build. Tap a turret to inspect or upgrade.', 5.5);
    this.pushHud(true);
  }

  private clearEntities(): void {
    this.uniqueTowers.forEach((w) => {
      this.scene.remove(w.g);
      if (w.beam) this.scene.remove(w.beam);
    });
    this.uniqueTowers.clear();
    this.towers.clear();
    this.selectedTower = null;

    for (const f of this.foes) this.scene.remove(f.g);
    this.foes.length = 0;
    for (const s of this.shots) this.scene.remove(s.m);
    this.shots.length = 0;
    for (const b of this.booms) {
      this.scene.remove(b.m);
      if (!b.bolt && b.m.material instanceof THREE.Material) b.m.material.dispose();
    }
    this.booms.length = 0;
    for (const p of this.particles) this.scene.remove(p.m);
    this.particles.length = 0;
  }

  private say(text: string, secs = 2.8): void {
    this.notice = text;
    this.noticeTimer = secs;
  }

  private isFree(c: number, r: number): boolean {
    if (!this.world) return false;
    return c >= 0 && c < COLS && r >= 0 && r < ROWS && !this.world.roadTiles.has(`${c},${r}`) && !this.towers.has(`${c},${r}`);
  }

  private fitCells(c: number, r: number, size?: number): Array<[number, number]> | null {
    if (!size) return this.isFree(c, r) ? [[c, r]] : null;
    for (const [x, y] of [[0, 0], [-1, 0], [0, -1], [-1, -1]] as const) {
      const list: Array<[number, number]> = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => [c + x + a, r + y + b]);
      if (list.every(([cc, rr]) => this.isFree(cc, rr))) return list;
    }
    return null;
  }

  private middleOf(cells: Array<[number, number]>): THREE.Vector3 {
    this._mid.set(0, 0, 0);
    for (const [c, r] of cells) {
      gridToWorld(c, r, this._v1);
      this._mid.add(this._v1);
    }
    return this._mid.divideScalar(cells.length);
  }

  private along(s: number, out: THREE.Vector3): THREE.Vector3 {
    if (!this.world) return out.set(0, 0, 0);
    return this.world.curve.getPointAt(Math.min(1, Math.max(0, s / this.world.totalLength)), out);
  }

  private pointerToGrid(e: PointerEvent): [number, number] | null {
    if (!this.renderer) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.mouseNdc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, 1 - ((e.clientY - rect.top) / rect.height) * 2);
    this.raycaster.setFromCamera(this.mouseNdc, this.cam);
    const hit = this.raycaster.ray.intersectPlane(this.groundPlane, this._hitPoint);
    if (!hit) return null;
    return [Math.round(hit.x / 2 + 7), Math.round(hit.z / 2 + 4)];
  }

  private onPointerMove(e: PointerEvent): void {
    if (this.mode !== 'playing') return;
    const cell = this.pointerToGrid(e);
    if (!cell) {
      this.cursor.visible = false;
      this.reach.visible = false;
      return;
    }
    const [c, r] = cell;
    const w = this.towers.get(`${c},${r}`);
    const t = TURRET_TYPES[this.selectedBuildIndex];
    const fit = w ? null : this.fitCells(c, r, t.size);

    const show = Boolean(w || fit);
    this.cursor.visible = show;
    this.reach.visible = Boolean(show || this.selectedTower);

    if (w) {
      this.cursor.scale.setScalar(w.t.size || 1);
      this.cursor.position.set(w.g.position.x, 0.06, w.g.position.z);
      (this.cursor.material as THREE.MeshBasicMaterial).color.set(0xffe066);
      this.reach.position.set(w.g.position.x, 0.07, w.g.position.z);
      this.reach.scale.setScalar(w.range);
      (this.reach.material as THREE.MeshBasicMaterial).color.set(w.t.color);
    } else if (fit) {
      const m = this.middleOf(fit);
      const canAfford = this.cash >= t.cost;
      this.cursor.scale.setScalar(t.size || 1);
      this.cursor.position.set(m.x, 0.06, m.z);
      (this.cursor.material as THREE.MeshBasicMaterial).color.set(canAfford ? 0xffffff : 0xff5555);
      this.reach.position.set(m.x, 0.07, m.z);
      this.reach.scale.setScalar(t.range);
      (this.reach.material as THREE.MeshBasicMaterial).color.set(canAfford ? 0xffffff : 0xff5555);
    } else if (this.selectedTower) {
      this.reach.position.set(this.selectedTower.g.position.x, 0.07, this.selectedTower.g.position.z);
      this.reach.scale.setScalar(this.selectedTower.range);
      (this.reach.material as THREE.MeshBasicMaterial).color.set(this.selectedTower.t.color);
    }
  }

  private onPointerDown(e: PointerEvent): void {
    if (this.mode !== 'playing') return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const cell = this.pointerToGrid(e);
    if (!cell) return;
    const [c, r] = cell;
    const existing = this.towers.get(`${c},${r}`);

    if (existing) {
      // Clicking already selected tower again clears selection, else selects for inspection
      if (this.selectedTower === existing) {
        this.selectedTower = null;
        this.selectedRing.visible = false;
      } else {
        this.selectTower(existing);
      }
      this.pushHud(true);
      this.onPointerMove(e);
      return;
    }

    const t = TURRET_TYPES[this.selectedBuildIndex];
    const fit = this.fitCells(c, r, t.size);
    if (!fit) {
      if (this.selectedTower) {
        this.selectedTower = null;
        this.selectedRing.visible = false;
        this.pushHud(true);
      } else if (t.size && this.isFree(c, r)) {
        this.say('The Cannon requires a clear 2×2 area');
      }
      return;
    }

    if (this.cash < t.cost) {
      this.say(`${t.name} costs $${t.cost}`);
      this.pushHud(true);
      return;
    }

    this.cash -= t.cost;
    const g = new THREE.Group();
    const mid = this.middleOf(fit);
    g.position.set(mid.x, 0, mid.z);
    this.scene.add(g);

    const rig = createTurretRig(t, this.mats, this.geos);
    g.add(rig.root);

    const tower: Tower = {
      key: `${c},${r}`,
      cells: fit,
      t,
      g,
      rig,
      lv: 1,
      range: t.range,
      dmg: t.dmg,
      rate: t.rate,
      cd: 0,
      kick: 0,
      kills: 0,
      totalSpent: t.cost,
      targetMode: 'first',
      lock: null,
      heat: 0,
      beam: null,
    };

    fit.forEach(([cc, rr]) => this.towers.set(`${cc},${rr}`, tower));
    this.uniqueTowers.add(tower);
    this.audio.playSfx('build');
    this.spawnBurst(mid.x, 0.4, mid.z, t.color, 8, 3.2);
    this.selectTower(tower);
    this.say('', 0);
    this.pushHud(true);
    this.onPointerMove(e);
  }

  private selectTower(w: Tower): void {
    this.selectedTower = w;
    this.selectedRing.visible = true;
    this.selectedRing.position.set(w.g.position.x, 0.08, w.g.position.z);
    this.selectedRing.scale.setScalar(w.t.size ? 2.15 : 1.05);
    this.reach.visible = true;
    this.reach.position.set(w.g.position.x, 0.07, w.g.position.z);
    this.reach.scale.setScalar(w.range);
    (this.reach.material as THREE.MeshBasicMaterial).color.set(w.t.color);
  }

  clearSelectedTower(): void {
    this.selectedTower = null;
    this.selectedRing.visible = false;
    this.reach.visible = false;
    this.pushHud(true);
  }

  upgradeSelectedTower(): void {
    const w = this.selectedTower;
    if (!w || this.mode !== 'playing') return;
    if (w.lv >= 3) {
      this.say(`${w.t.name} is already at max level`);
      this.pushHud(true);
      return;
    }
    const cost = w.t.cost * w.lv;
    if (this.cash < cost) {
      this.say(`Upgrade needs $${cost}`);
      this.pushHud(true);
      return;
    }
    this.cash -= cost;
    w.totalSpent += cost;
    w.lv += 1;
    w.range += 0.5;
    w.dmg *= 1.8;
    w.rig.setLevel(w.lv);
    this.selectTower(w);
    this.audio.playSfx('upgrade');
    this.spawnBurst(w.g.position.x, w.t.badgeTop, w.g.position.z, '#ffe066', 12, 4.0);
    this.say(`${w.t.name} upgraded to level ${w.lv}`);
    this.pushHud(true);
  }

  sellSelectedTower(): void {
    const w = this.selectedTower;
    if (!w || this.mode !== 'playing') return;
    const refund = Math.round(w.totalSpent * 0.7);
    this.cash += refund;
    w.cells.forEach(([cc, rr]) => this.towers.delete(`${cc},${rr}`));
    this.uniqueTowers.delete(w);
    this.scene.remove(w.g);
    if (w.beam) this.scene.remove(w.beam);
    this.spawnBurst(w.g.position.x, 0.5, w.g.position.z, w.t.color, 10, 3.5);
    this.selectedTower = null;
    this.selectedRing.visible = false;
    this.reach.visible = false;
    this.audio.playSfx('sell');
    this.say(`Sold ${w.t.name} for $${refund}`);
    this.pushHud(true);
  }

  setSelectedTargetMode(mode: TargetMode): void {
    if (!this.selectedTower) return;
    this.selectedTower.targetMode = mode;
    this.pushHud(true);
  }

  selectBuildType(index: number): void {
    if (index < 0 || index >= TURRET_TYPES.length) return;
    this.selectedBuildIndex = index;
    this.pushHud(true);
  }

  startWave(): void {
    if (this.active || this.mode !== 'playing') return;
    const L = LEVELS[this.levelIndex];
    if (this.wave >= L.waves) return;
    this.wave += 1;
    this.queue = buildWaveQueue(this.wave, L.waves);
    this.active = true;
    this.paused = false;
    this.spawnTimer = 0;
    this.audio.setWaveActive(true);
    this.audio.playSfx('wave');
    const news = WAVE_NEWS[this.wave];
    if (news) this.say(news, 4.2);
    else this.say('', 0);
    this.pushHud(true);
  }

  cycleSpeed(): void {
    this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 3 : 1;
    this.pushHud(true);
  }

  togglePause(): void {
    if (this.mode !== 'playing') return;
    this.paused = !this.paused;
    this.audio.setPaused(this.paused);
    this.pushHud(true);
  }

  private persistAudioPrefs(): void {
    saveAudioPrefs({
      musicVolume: this.musicVolume,
      sfxVolume: this.sfxVolume,
      musicMuted: this.musicMuted,
      sfxMuted: this.sfxMuted,
    });
  }

  toggleMusic(): void {
    this.musicMuted = !this.musicMuted;
    this.audio.setMusicMuted(this.musicMuted);
    this.persistAudioPrefs();
    this.pushHud(true);
  }

  toggleSfx(): void {
    this.sfxMuted = !this.sfxMuted;
    this.audio.setSfxMuted(this.sfxMuted);
    this.persistAudioPrefs();
    this.pushHud(true);
  }

  setMusicVolume(volume: number): void {
    const clamped = Math.min(1, Math.max(0, volume));
    this.musicVolume = clamped;
    if (clamped > 0 && this.musicMuted) {
      this.musicMuted = false;
      this.audio.setMusicMuted(false);
    }
    this.audio.setMusicVolume(clamped);
    this.persistAudioPrefs();
    this.pushHud(true);
  }

  setSfxVolume(volume: number): void {
    const clamped = Math.min(1, Math.max(0, volume));
    this.sfxVolume = clamped;
    if (clamped > 0 && this.sfxMuted) {
      this.sfxMuted = false;
      this.audio.setSfxMuted(false);
    }
    this.audio.setSfxVolume(clamped);
    this.persistAudioPrefs();
    this.pushHud(true);
  }

  startGame(): void {
    const target = getContinueLevelIndex(this.progress, this.allUnlocked);
    this.loadLevel(target, true);
  }

  openLevelMenu(): void {
    if (this.mode === 'playing') {
      this.canReturn = true;
      this.returnTarget = 'playing';
      this.resultText = 'Choose an unlocked circuit to restart, or return to battle.';
    } else if (this.mode === 'start') {
      this.canReturn = true;
      this.returnTarget = 'start';
      this.resultText = this.allUnlocked
        ? 'All circuits unlocked (test mode).'
        : 'Clear a circuit to unlock the next one.';
    } else {
      this.canReturn = false;
    }
    this.mode = 'menu';
    this.pushHud(true);
  }

  openStartScreen(): void {
    this.canReturn = false;
    this.returnTarget = 'start';
    this.mode = 'start';
    this.pushHud(true);
  }

  returnToGame(): void {
    if (!this.canReturn) return;
    this.mode = this.returnTarget;
    this.pushHud(true);
  }

  private spawnFoe(kindIndex: number): void {
    const k = VEHICLE_KINDS[kindIndex];
    const g = new THREE.Group();
    const body = this.vehicleFactory.create(k, this.levelIndex === 4);
    const rolls: THREE.Object3D[] = [];
    body.traverse((o) => {
      if (o.name === 'roll') rolls.push(o);
    });
    g.add(body);

    const iceGeo = new THREE.RingGeometry(k.sc * 2.4, k.sc * 2.9, 24);
    iceGeo.rotateX(-Math.PI / 2);
    const ice = new THREE.Mesh(iceGeo, this.mats.iceRing);
    ice.position.y = 0.08;
    ice.visible = false;
    g.add(ice);

    if (k.heals) {
      const hGeo = new THREE.RingGeometry(2.4, 2.5, 48);
      hGeo.rotateX(-Math.PI / 2);
      const hRing = new THREE.Mesh(hGeo, this.mats.healRing);
      hRing.position.y = 0.06;
      g.add(hRing);
    }

    const bar = new THREE.Group();
    bar.position.y = k.sc * 1.65 + 0.4;
    bar.scale.x = k.sc * 4.2;
    g.add(bar);

    const bg = new THREE.Mesh(this.geos.barPlane, this.mats.barBg);
    const fill = new THREE.Mesh(this.geos.barPlane, this.mats.barFg);
    fill.position.z = 0.02;
    bar.add(bg, fill);

    const L = LEVELS[this.levelIndex];
    const hp = 32 * L.grow ** (this.wave - 1) * k.hp * L.hp;

    this.scene.add(g);
    const f: Foe = { k, g, body, rolls, ice, bar, fill, hp, max: hp, s: 0, slow: 0, dead: false };
    this.driveFoe(f);
    this.foes.push(f);
  }

  private driveFoe(f: Foe): void {
    const a = this.along(f.s, this._v1);
    const b = this.along(f.s + 0.6, this._v2);
    const c = this.along(Math.max(0, f.s - 0.6), this._v3);
    const yaw = Math.atan2(c.z - b.z, b.x - c.x);
    f.body.rotation.y = yaw;
    f.g.position.set(a.x + Math.sin(yaw) * f.k.lane, 0.05, a.z + Math.cos(yaw) * f.k.lane);
  }

  private killFoe(f: Foe, rewarded: boolean): void {
    if (f.dead) return;
    f.dead = true;
    this.scene.remove(f.g);
    const idx = this.foes.indexOf(f);
    if (idx !== -1) this.foes.splice(idx, 1);
    if (rewarded) {
      this.cash += f.k.pay;
      this.totalKills += 1;
      this.score += f.k.pay * 10;
      this.audio.playSfx('kill');
      this.spawnBurst(f.g.position.x, 0.35, f.g.position.z, f.k.color, f.k.shape === 'gt' && f.k.dmg >= 10 ? 18 : 7, f.k.dmg >= 10 ? 5.5 : 3.2);
      if (f.k.dmg >= 10) this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
    }
  }

  private damageFoe(f: Foe, rawDmg: number, t: TurretDef, source?: Tower): void {
    if (f.dead) return;
    const actual = Math.max(1, rawDmg - (f.k.armor || 0));
    f.hp -= actual;
    if (t.slow) f.slow = t.slow;
    if (f.hp <= 0) {
      if (source) source.kills += 1;
      this.killFoe(f, true);
    }
  }

  private spawnBurst(x: number, y: number, z: number, color: THREE.ColorRepresentation, count: number, speed: number): void {
    if (this.particles.length > 140) return;
    const mat = this.mats.getColorMat(typeof color === 'string' ? color : `#${new THREE.Color(color).getHexString()}`, 0.4);
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.geos.particle, mat);
      m.position.set(x, y, z);
      const a = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      this.scene.add(m);
      this.particles.push({
        m,
        vx: Math.cos(a) * spd,
        vy: 1.8 + Math.random() * 3.4,
        vz: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.32 + Math.random() * 0.25,
      });
    }
  }

  private makeStick(a: THREE.Vector3, b: THREE.Vector3, radius: number, mat: THREE.Material, reuse?: THREE.Mesh | null): THREE.Mesh {
    const m = reuse ?? new THREE.Mesh(this.geos.cube, mat);
    if (!reuse) this.scene.add(m);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.scale.set(radius, radius, Math.max(0.05, a.distanceTo(b)));
    m.lookAt(b);
    return m;
  }

  private spawnBolt(a: THREE.Vector3, b: THREE.Vector3): void {
    let p = a.clone();
    for (let k = 1; k < 6; k++) {
      const q = a.clone().lerp(b, k / 5);
      if (k < 5) {
        q.x += (Math.random() - 0.5) * 0.45;
        q.y += (Math.random() - 0.5) * 0.45;
        q.z += (Math.random() - 0.5) * 0.45;
      }
      this.booms.push({ m: this.makeStick(p, q, 0.07, this.mats.zap), a: 0.5, bolt: true });
      p = q;
    }
  }

  private finish(won: boolean): void {
    this.mode = won ? 'won' : 'lost';
    this.active = false;
    this.canReturn = false;
    this.audio.setWaveActive(false);
    this.audio.playSfx(won ? 'win' : 'lose');
    if (won) {
      this.score += this.lives * 50 + this.cash;
    }
    this.progress = saveLevelProgress(this.progress, this.levelIndex, this.wave, won, this.score);
    this.resultText = won
      ? `Garage saved! You stopped all ${this.wave} waves with ${this.lives} lives left.`
      : `The Vespers breached your garage on wave ${this.wave}.`;
    this.pushHud(true);
  }

  private pickTarget(w: Tower): Foe | null {
    const o = w.g.position;
    let best: Foe | null = null;
    for (const f of this.foes) {
      const dist = f.g.position.distanceTo(o);
      if (dist > w.range) continue;
      if (!best) {
        best = f;
        continue;
      }
      if (w.targetMode === 'first' && f.s > best.s) best = f;
      else if (w.targetMode === 'strong' && (f.hp > best.hp || (f.hp === best.hp && f.s > best.s))) best = f;
      else if (w.targetMode === 'close' && dist < best.g.position.distanceTo(o)) best = f;
    }
    return best;
  }

  private stepSimulation(dt: number, elapsed: number): void {
    if (!this.world) return;

    if (this.queue.length && (this.spawnTimer -= dt) <= 0) {
      this.spawnFoe(this.queue.shift()!);
      this.spawnTimer = 0.88;
    }

    for (let i = this.foes.length - 1; i >= 0; i--) {
      const f = this.foes[i];
      if (!f || f.dead) continue;
      f.slow -= dt;
      const cold = f.slow > 0 && !f.k.nofrost;
      f.ice.visible = cold;
      const v = 1.25 * f.k.sp * (cold ? 0.5 : 1);
      f.s += v * dt;

      if (f.k.heals) {
        for (const o of this.foes) {
          if (o !== f && !o.dead && o.g.position.distanceTo(f.g.position) < 2.5) {
            o.hp = Math.min(o.max, o.hp + f.max * 0.08 * dt);
          }
        }
      }

      this.driveFoe(f);
      const spin = dt * v * 8;
      for (const r of f.rolls) {
        r.rotation.z -= spin * ((r.userData.s as number) || 1);
      }

      if (f.s >= this.world.totalLength) {
        this.lives -= f.k.dmg;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
        this.audio.playSfx('leak');
        this.killFoe(f, false);
      }
    }

    this.uniqueTowers.forEach((w) => {
      const t = w.t;
      const o = w.g.position;
      w.cd -= dt;
      w.kick = Math.max(0, w.kick - dt * 1.2);
      w.rig.animate(dt, { cd: w.cd, kick: w.kick, time: elapsed });

      const target = this.pickTarget(w);
      if (w.beam) w.beam.visible = Boolean(target);
      if (!target) {
        w.lock = null;
        return;
      }

      const p = target.g.position;
      const yaw = Math.atan2(o.z - p.z, p.x - o.x);
      const d = yaw - w.rig.head.rotation.y;
      w.rig.head.rotation.y += Math.atan2(Math.sin(d), Math.cos(d)) * Math.min(1, dt * 14);

      const mz = new THREE.Vector3(o.x + Math.cos(yaw) * t.muzzleForward, t.muzzleHeight, o.z - Math.sin(yaw) * t.muzzleForward);
      const to = new THREE.Vector3(p.x, 0.32, p.z);

      if (t.beam) {
        if (w.lock !== target) {
          w.lock = target;
          w.heat = 0;
        }
        w.heat = Math.min(3, w.heat + dt);
        w.beam = this.makeStick(mz, to, 0.05 + w.heat * 0.035, this.mats.laser, w.beam);
        w.beam.visible = true;
      }

      if (w.cd > 0) return;
      w.cd = w.rate;
      this.audio.playShot(t.id);

      if (t.beam) {
        this.damageFoe(target, w.dmg * (1 + w.heat), t, w);
      } else if (t.chain) {
        const done: Foe[] = [];
        let from = mz;
        let cur: Foe | undefined = target;
        for (let k = 0; cur && k < t.chain; k++) {
          const q = new THREE.Vector3(cur.g.position.x, 0.32, cur.g.position.z);
          this.spawnBolt(from, q);
          done.push(cur);
          this.damageFoe(cur, w.dmg * 0.75 ** k, t, w);
          from = q;
          cur = this.foes.find((e) => !e.dead && !done.includes(e) && e.g.position.distanceTo(q) < 2.8);
        }
      } else {
        const m = new THREE.Mesh(this.geos.shot, this.mats.turretShots.get(t.id) ?? this.mats.lamp);
        m.position.copy(mz);
        if (t.splash) {
          m.scale.setScalar(2.5);
          w.kick = 0.4;
        }
        this.scene.add(m);
        this.shots.push({ m, f: target, w, to });
      }
    });

    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i];
      const t = s.w.t;
      if (!s.f.dead) s.to.set(s.f.g.position.x, 0.25, s.f.g.position.z);
      const dx = s.to.x - s.m.position.x;
      const dy = s.to.y - s.m.position.y;
      const dz = s.to.z - s.m.position.z;
      const len = Math.hypot(dx, dy, dz);
      const mv = 18 * dt;
      if (len > mv) {
        const ratio = mv / len;
        s.m.position.x += dx * ratio;
        s.m.position.y += dy * ratio;
        s.m.position.z += dz * ratio;
        continue;
      }

      if (t.splash) {
        const cx = s.to.x;
        const cz = s.to.z;
        for (const f of [...this.foes]) {
          if (Math.hypot(f.g.position.x - cx, f.g.position.z - cz) <= t.splash) {
            this.damageFoe(f, s.w.dmg, t, s.w);
          }
        }
        const rg = new THREE.RingGeometry(0.6, 1, 32);
        rg.rotateX(-Math.PI / 2);
        const m = new THREE.Mesh(rg, flatMat(0xffa030, 0.9));
        m.position.set(cx, 0.12, cz);
        this.scene.add(m);
        this.booms.push({ m, a: 0 });
        this.spawnBurst(cx, 0.25, cz, '#ff8a20', 9, 4.2);
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.12);
      } else {
        this.damageFoe(s.f, s.w.dmg, t, s.w);
      }
      this.scene.remove(s.m);
      this.shots.splice(i, 1);
    }

    for (let i = this.booms.length - 1; i >= 0; i--) {
      const b = this.booms[i];
      b.a += dt / 0.35;
      if (!b.bolt) {
        b.m.scale.setScalar(0.3 + b.a * 1.9);
        (b.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - b.a);
      }
      if (b.a >= 1) {
        this.scene.remove(b.m);
        if (!b.bolt && b.m.material instanceof THREE.Material) b.m.material.dispose();
        if (!b.bolt) b.m.geometry.dispose();
        this.booms.splice(i, 1);
      }
    }

    if (this.lives <= 0) {
      this.lives = 0;
      this.finish(false);
    } else if (this.active && this.queue.length === 0 && this.foes.length === 0) {
      this.active = false;
      this.audio.setWaveActive(false);
      const bonus = 30 + this.wave * 5;
      this.cash += bonus;
      this.score += bonus * 5;
      const L = LEVELS[this.levelIndex];
      this.progress = saveLevelProgress(this.progress, this.levelIndex, this.wave, false, this.score);
      if (this.wave === L.waves) {
        this.finish(true);
      } else {
        this.audio.playSfx('clear');
        this.say(`Wave ${this.wave} cleared! Bonus +$${bonus}`, 3.5);
        this.pushHud(true);
      }
    }
  }

  private tick(): void {
    if (this.disposed || !this.renderer) return;
    const rawDt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    if (this.mode === 'playing' && !this.paused) {
      for (let i = 0; i < this.speed; i++) {
        if (this.mode === 'playing') {
          this.stepSimulation(rawDt, elapsed);
        }
      }
    } else {
      // Still animate idle turrets smoothly
      this.uniqueTowers.forEach((w) => {
        w.rig.animate(rawDt * 0.5, { cd: 0, kick: w.kick, time: elapsed });
      });
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += rawDt;
      p.vy -= 11 * rawDt;
      p.m.position.x += p.vx * rawDt;
      p.m.position.y = Math.max(0.06, p.m.position.y + p.vy * rawDt);
      p.m.position.z += p.vz * rawDt;
      const s = Math.max(0.01, 1 - p.life / p.maxLife);
      p.m.scale.setScalar(s);
      if (p.life >= p.maxLife) {
        this.scene.remove(p.m);
        this.particles.splice(i, 1);
      }
    }

    // Health bars billboard
    for (const f of this.foes) {
      const r = Math.max(0, f.hp / f.max);
      f.fill.scale.x = r;
      f.fill.position.x = (r - 1) / 2;
      f.bar.quaternion.copy(this.cam.quaternion);
    }

    // Snow animation
    if (this.world?.snow) {
      this.world.snow.position.y = -((elapsed * 1.5) % 10);
    }

    // Subtle camera breathing on start/menu + impact shake during play
    if (this.mode === 'start' || this.mode === 'menu') {
      this.cam.position.set(
        this.baseCamPos.x + Math.sin(elapsed * 0.25) * 2.2,
        this.baseCamPos.y,
        this.baseCamPos.z + Math.cos(elapsed * 0.22) * 1.2,
      );
      this.cam.lookAt(0, 0, 0);
    } else if (this.shakeIntensity > 0.005) {
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 10, rawDt);
      this.cam.position.set(
        this.baseCamPos.x + (Math.random() - 0.5) * this.shakeIntensity,
        this.baseCamPos.y + (Math.random() - 0.5) * this.shakeIntensity * 0.6,
        this.baseCamPos.z + (Math.random() - 0.5) * this.shakeIntensity,
      );
      this.cam.lookAt(0, 0, 0);
    } else {
      this.cam.position.lerp(this.baseCamPos, Math.min(1, rawDt * 8));
      this.cam.lookAt(0, 0, 0);
    }

    if (this.noticeTimer > 0) {
      this.noticeTimer -= rawDt;
      if (this.noticeTimer <= 0) {
        this.notice = '';
        this.pushHud(true);
      }
    }

    this.renderer.render(this.scene, this.cam);

    const now = performance.now();
    if (now - this.lastHudPush > 120) {
      this.pushHud(false);
    }

    this.scheduleNextFrame();
  }

  private getSelectedTowerInfo(): SelectedTowerInfo | null {
    const w = this.selectedTower;
    if (!w) return null;
    return {
      key: w.key,
      id: w.t.id,
      name: w.t.name,
      color: w.t.color,
      lv: w.lv,
      maxLv: 3,
      dmg: Math.round(w.dmg),
      range: Number(w.range.toFixed(1)),
      rate: w.rate,
      kills: w.kills,
      totalSpent: w.totalSpent,
      upgradeCost: w.lv < 3 ? w.t.cost * w.lv : null,
      sellRefund: Math.round(w.totalSpent * 0.7),
      targetMode: w.targetMode,
      beam: w.t.beam,
      slow: w.t.slow,
      splash: w.t.splash,
      chain: w.t.chain,
    };
  }

  private pushHud(force: boolean): void {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 100) return;
    this.lastHudPush = now;
    const L = LEVELS[this.levelIndex];
    const nextW = this.wave < L.waves ? this.wave + 1 : null;
    const nextPreview = nextW ? { wave: nextW, ...describeWave(nextW, L.waves) } : null;

    this.onHud({
      mode: this.mode,
      canReturn: this.canReturn,
      returnTarget: this.returnTarget,
      allUnlocked: this.allUnlocked,
      resultText: this.resultText,
      levelIndex: this.levelIndex,
      levelName: L.name,
      levelTag: L.tag,
      cash: this.cash,
      lives: this.lives,
      maxLives: this.maxLives,
      wave: this.wave,
      totalWaves: L.waves,
      enemiesRemaining: this.foes.length + this.queue.length,
      active: this.active,
      paused: this.paused,
      speed: this.speed,
      selectedBuildIndex: this.selectedBuildIndex,
      selectedTower: this.getSelectedTowerInfo(),
      musicMuted: this.musicMuted,
      sfxMuted: this.sfxMuted,
      musicVolume: this.musicVolume,
      sfxVolume: this.sfxVolume,
      notice: this.notice,
      nextWave: nextPreview,
      totalKills: this.totalKills,
      score: this.score,
      webglError: this.webglError,
      progress: this.progress,
    });
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResizeBound);
    document.removeEventListener('visibilitychange', this.handleVisibilityBound);
    if (this.renderer) {
      this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMoveBound);
      this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDownBound);
      this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLostBound);
      this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestoredBound);
    }

    this.clearEntities();
    if (this.world) this.world.dispose();
    this.vehicleFactory?.dispose();
    this.mats?.dispose();
    this.geos?.dispose();
    this.audio.dispose();

    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.domElement.remove();
      this.renderer = null;
    }
  }
}
