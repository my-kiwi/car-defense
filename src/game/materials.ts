import * as THREE from 'three';
import { TURRET_TYPES, VEHICLE_KINDS } from './constants';

export interface MaterialBank {
  paintBase: THREE.MeshPhysicalMaterial;
  dark: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  gun: THREE.MeshStandardMaterial;
  chrome: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  red: THREE.MeshStandardMaterial;
  green: THREE.MeshStandardMaterial;
  lamp: THREE.MeshStandardMaterial;
  tail: THREE.MeshStandardMaterial;
  brakeDisc: THREE.MeshStandardMaterial;
  tarmac: THREE.MeshStandardMaterial;
  yellow: THREE.MeshStandardMaterial;
  wall: THREE.MeshStandardMaterial;
  whiteTrim: THREE.MeshStandardMaterial;
  crys: THREE.MeshStandardMaterial;
  orb: THREE.MeshStandardMaterial;
  copper: THREE.MeshStandardMaterial;
  brass: THREE.MeshStandardMaterial;
  zap: THREE.MeshBasicMaterial;
  laser: THREE.MeshBasicMaterial;
  healRing: THREE.MeshBasicMaterial;
  iceRing: THREE.MeshBasicMaterial;
  shadowDisc: THREE.MeshBasicMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  barBg: THREE.MeshBasicMaterial;
  barFg: THREE.MeshBasicMaterial;
  checkered: THREE.MeshStandardMaterial;
  turretPaints: Map<string, THREE.MeshPhysicalMaterial>;
  turretShots: Map<string, THREE.MeshBasicMaterial>;
  vehiclePaints: Map<string, THREE.MeshPhysicalMaterial>;
  getColorMat: (hex: string, emissiveIntensity?: number) => THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface SharedGeometries {
  ico: THREE.BufferGeometry;
  rock: THREE.BufferGeometry;
  cyl: THREE.BufferGeometry;
  cone: THREE.BufferGeometry;
  pyr: THREE.BufferGeometry;
  cube: THREE.BufferGeometry;
  disc: THREE.BufferGeometry;
  shot: THREE.BufferGeometry;
  barPlane: THREE.BufferGeometry;
  tyre: THREE.BufferGeometry;
  particle: THREE.BufferGeometry;
  dispose: () => void;
}

export function flatMat(color: THREE.ColorRepresentation, opacity: number): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    opacity,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

function createAsphaltTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#2d323b';
    ctx.fillRect(0, 0, size, size);
    let seed = 1337;
    const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 6500; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const v = Math.floor(28 + rand() * 36);
      ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      ctx.fillRect(x, y, rand() < 0.7 ? 1 : 2, rand() < 0.7 ? 1 : 2);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    for (let i = 0; i < 8; i++) {
      const x = rand() * size;
      ctx.fillRect(x, 0, 6 + rand() * 14, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 28);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

function createRadialShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48);
    grad.addColorStop(0, 'rgba(0,0,0,0.52)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCheckeredTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const sq = 16;
    for (let y = 0; y < canvas.height; y += sq) {
      for (let x = 0; x < canvas.width; x += sq) {
        ctx.fillStyle = ((x / sq + y / sq) % 2 === 0) ? '#f2f5f9' : '#1b2029';
        ctx.fillRect(x, y, sq, sq);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso);
  return tex;
}

export function createMaterials(maxAniso: number): MaterialBank {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const std = (
    color: THREE.ColorRepresentation,
    metalness: number,
    roughness: number,
    opts?: THREE.MeshStandardMaterialParameters,
  ) =>
    track(
      new THREE.MeshStandardMaterial({
        color,
        metalness,
        roughness,
        ...opts,
      }),
    );

  const asphaltTex = track(createAsphaltTexture(maxAniso));
  const shadowTex = track(createRadialShadowTexture());
  const checkerTex = track(createCheckeredTexture(maxAniso));

  const paintBase = track(
    new THREE.MeshPhysicalMaterial({
      color: '#d11525',
      metalness: 0.6,
      roughness: 0.28,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      side: THREE.DoubleSide,
    }),
  );

  const glow = (c: string, intensity: number) =>
    std(c, 0.3, 0.2, { emissive: new THREE.Color(c), emissiveIntensity: intensity });

  const colorCache = new Map<string, THREE.MeshStandardMaterial>();
  const getColorMat = (hex: string, emissiveIntensity = 0) => {
    const key = `${hex}|${emissiveIntensity}`;
    const existing = colorCache.get(key);
    if (existing) return existing;
    const mat = std(
      hex,
      emissiveIntensity > 0 ? 0.1 : 0,
      emissiveIntensity > 0 ? 0.35 : 0.85,
      emissiveIntensity > 0
        ? { emissive: new THREE.Color(hex), emissiveIntensity }
        : undefined,
    );
    colorCache.set(key, mat);
    return mat;
  };

  const turretPaints = new Map<string, THREE.MeshPhysicalMaterial>();
  const turretShots = new Map<string, THREE.MeshBasicMaterial>();
  for (const t of TURRET_TYPES) {
    const p = track(paintBase.clone());
    p.color.set(t.color);
    turretPaints.set(t.id, p);
    turretShots.set(t.id, track(new THREE.MeshBasicMaterial({ color: t.shotColor })));
  }

  const vehiclePaints = new Map<string, THREE.MeshPhysicalMaterial>();
  for (const k of VEHICLE_KINDS) {
    const p = track(paintBase.clone());
    p.color.set(k.color);
    if (k.shape === 'truck') {
      p.metalness = 0.25;
      p.roughness = 0.62;
      p.clearcoat = 0.15;
    } else if (k.shape === 'van') {
      p.metalness = 0.2;
      p.roughness = 0.42;
      p.clearcoat = 0.6;
    }
    vehiclePaints.set(k.id, p);
  }

  return {
    paintBase,
    dark: std('#14161a', 0.4, 0.55, { side: THREE.DoubleSide }),
    glass: std('#0a121c', 0.95, 0.05, { side: THREE.DoubleSide, envMapIntensity: 1.6 }),
    gun: std('#3a3e46', 0.9, 0.3),
    chrome: std('#dfe3e8', 1.0, 0.18),
    rubber: std('#111214', 0, 0.88, { side: THREE.DoubleSide }),
    red: std('#c4121a', 0.4, 0.35),
    green: std('#19b866', 0, 0.5),
    lamp: std('#ffffff', 0, 0.25, { emissive: 0xdfefff, emissiveIntensity: 1.8 }),
    tail: std('#500000', 0, 0.3, { emissive: 0xff1020, emissiveIntensity: 1.5 }),
    brakeDisc: std('#7d828a', 1.0, 0.45),
    tarmac: std('#ffffff', 0, 0.9, { map: asphaltTex }),
    yellow: std('#e8c64a', 0, 0.7),
    wall: std('#d8dde4', 0.1, 0.62),
    whiteTrim: std('#e8edf4', 0.1, 0.55),
    crys: glow('#8fdcff', 0.4),
    orb: glow('#a66bff', 0.95),
    copper: std('#c8763a', 0.9, 0.35),
    brass: std('#d2a23c', 0.88, 0.3),
    zap: track(new THREE.MeshBasicMaterial({ color: 0xc9a0ff })),
    laser: track(new THREE.MeshBasicMaterial({ color: 0x3dff8a })),
    healRing: track(flatMat(0x33dd77, 0.7)),
    iceRing: track(flatMat(0x77e4ff, 0.85)),
    shadowDisc: track(
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    ),
    contactShadow: track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.75,
        depthWrite: false,
      }),
    ),
    barBg: track(new THREE.MeshBasicMaterial({ color: 0x11151d })),
    barFg: track(new THREE.MeshBasicMaterial({ color: 0x45e67a })),
    checkered: std('#ffffff', 0.05, 0.65, {
      map: checkerTex,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    turretPaints,
    turretShots,
    vehiclePaints,
    getColorMat,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function createSharedGeometries(): SharedGeometries {
  const ico = new THREE.IcosahedronGeometry(0.5, 1);
  const rock = new THREE.DodecahedronGeometry(0.5);
  const cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  const cone = new THREE.ConeGeometry(0.5, 1, 8);
  const pyr = new THREE.ConeGeometry(0.707, 1, 4);
  pyr.rotateY(Math.PI / 4);
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const disc = new THREE.CircleGeometry(0.5, 16);
  disc.rotateX(-Math.PI / 2);
  const shot = new THREE.SphereGeometry(0.13, 10, 8);
  const barPlane = new THREE.PlaneGeometry(1, 0.14);
  const particle = new THREE.BoxGeometry(0.16, 0.16, 0.16);

  const tyreProfile = [
    [0.27, -0.14],
    [0.345, -0.14],
    [0.374, -0.11],
    [0.38, -0.06],
    [0.38, 0.06],
    [0.374, 0.11],
    [0.345, 0.14],
    [0.27, 0.14],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const tyre = new THREE.LatheGeometry(tyreProfile, 40);
  tyre.rotateX(Math.PI / 2);

  return {
    ico,
    rock,
    cyl,
    cone,
    pyr,
    cube,
    disc,
    shot,
    barPlane,
    tyre,
    particle,
    dispose: () => {
      ico.dispose();
      rock.dispose();
      cyl.dispose();
      cone.dispose();
      pyr.dispose();
      cube.dispose();
      disc.dispose();
      shot.dispose();
      barPlane.dispose();
      tyre.dispose();
      particle.dispose();
    },
  };
}
