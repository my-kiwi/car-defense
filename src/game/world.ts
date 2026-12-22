import * as THREE from 'three';
import { COLS, gridToWorld, LEVELS, ROWS } from './constants';
import type { MaterialBank, SharedGeometries } from './materials';

export interface BuiltWorld {
  group: THREE.Group;
  curve: THREE.CatmullRomCurve3;
  totalLength: number;
  roadTiles: Set<string>;
  snow: THREE.Points | null;
  dispose: () => void;
}

interface BatchEntry {
  g: THREE.BufferGeometry;
  m: THREE.Material;
  matrices: THREE.Matrix4[];
  colors: Array<THREE.Color | null>;
}

export function buildWorld(
  levelIndex: number,
  mats: MaterialBank,
  geos: SharedGeometries,
): BuiltWorld {
  const L = LEVELS[levelIndex];
  const group = new THREE.Group();
  const roadTiles = new Set<string>();
  const batch = new Map<string, BatchEntry>();
  const customGeos: THREE.BufferGeometry[] = [];
  const customMats: THREE.Material[] = [];

  let seed = 7 + levelIndex * 991;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pickOf = <T,>(arr: T[]): T => arr[(rnd() * arr.length) | 0];
  const dummy = new THREE.Object3D();

  const put = (
    g: THREE.BufferGeometry,
    c: string | THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy = sx,
    sz = sx,
    ry = 0,
    tint?: THREE.Color,
  ) => {
    const m = typeof c === 'string' ? mats.getColorMat(c) : c;
    const key = `${g.id}/${m.id}`;
    let entry = batch.get(key);
    if (!entry) {
      entry = { g, m, matrices: [], colors: [] };
      batch.set(key, entry);
    }
    dummy.position.set(x, y, z);
    dummy.scale.set(sx, sy, sz);
    dummy.rotation.set(0, ry, 0);
    dummy.updateMatrix();
    entry.matrices.push(dummy.matrix.clone());
    entry.colors.push(tint ?? null);
  };

  const varyTint = (amount = 0.08): THREE.Color => {
    const v = 1 + (rnd() * 2 - 1) * amount;
    return new THREE.Color(v, v, v);
  };

  const pine = (x: number, z: number, s: number, cap = false) => {
    put(geos.cyl, '#6b4428', x, 0.3 * s, z, 0.25 * s, 0.6 * s, 0.25 * s);
    const t = varyTint(0.1);
    for (let k = 0; k < 3; k++) {
      put(geos.cone, '#1f6b4a', x, (0.9 + k * 0.5) * s, z, (1.5 - k * 0.33) * s, 0.9 * s, (1.5 - k * 0.33) * s, 0, t);
    }
    if (cap) {
      put(geos.cone, '#f4f8ff', x, 2.15 * s, z, 0.6 * s, 0.45 * s, 0.6 * s);
    }
  };

  const themes: Array<(t: number, x: number, z: number, s: number) => void> = [
    // Meadow Loop
    (t, x, z, s) => {
      if (t === 2) return put(geos.ico, pickOf(['#ffd94a', '#ff7aa8', '#ffffff']), x, 0.1, z, 0.18);
      put(geos.disc, mats.shadowDisc, x, 0.04, z, 1.8 * s);
      if (t === 1) {
        put(geos.cube, '#f1e3c6', x, 0.55 * s, z, 1.5 * s, 1.1 * s, 1.3 * s);
        put(geos.pyr, '#b8452f', x, 1.5 * s, z, 1.8 * s, 0.9 * s, 1.6 * s);
        put(geos.cube, '#5b3b26', x, 0.35 * s, z + 0.66 * s, 0.35 * s, 0.7 * s, 0.05);
      } else {
        const tint = varyTint(0.1);
        put(geos.cyl, '#7a5230', x, 0.5 * s, z, 0.3 * s, s, 0.3 * s);
        put(geos.ico, '#2f8f46', x, 1.4 * s, z, 1.5 * s, 1.5 * s, 1.5 * s, 0, tint);
        put(geos.ico, '#4fae5a', x + 0.3 * s, 1.95 * s, z, 0.9 * s, 0.9 * s, 0.9 * s, 0, tint);
      }
    },
    // Switchback
    (t, x, z, s) => {
      if (t === 2) return put(geos.rock, '#9aa5a0', x, 0.08, z, 0.3, 0.2, 0.3, rnd() * Math.PI, varyTint(0.12));
      put(geos.disc, mats.shadowDisc, x, 0.04, z, 1.7 * s);
      if (t === 1) {
        const tint = varyTint(0.12);
        put(geos.rock, '#7d8790', x, 0.5 * s, z, 2 * s, 1.4 * s, 1.6 * s, rnd(), tint);
        put(geos.rock, '#98a2aa', x + 0.8 * s, 0.3 * s, z + 0.4 * s, 0.9 * s, 0.9 * s, 0.9 * s, rnd(), tint);
      } else {
        pine(x, z, s);
      }
    },
    // Desert Run
    (t, x, z, s) => {
      if (t === 2) return put(geos.rock, '#a87c4f', x, 0.07, z, 0.28, 0.18, 0.28, rnd() * Math.PI, varyTint(0.1));
      put(geos.disc, mats.shadowDisc, x, 0.04, z, 1.3 * s);
      if (t === 1) {
        const tint = varyTint(0.08);
        put(geos.rock, '#b5653b', x, 0.6 * s, z, 1.8 * s, 1.8 * s, 1.6 * s, rnd(), tint);
        put(geos.rock, '#c97a48', x, 1.6 * s, z, 1.1 * s, 0.7 * s, s, rnd(), tint);
      } else {
        const g = '#3d8b55';
        const tint = varyTint(0.09);
        put(geos.cyl, g, x, 0.9 * s, z, 0.45 * s, 1.8 * s, 0.45 * s, 0, tint);
        put(geos.ico, g, x, 1.8 * s, z, 0.45 * s, 0.45 * s, 0.45 * s, 0, tint);
        for (const [d, h] of [[-0.5, 0.8], [0.5, 1.1]] as const) {
          put(geos.cube, g, x + d * s * 0.55, h * s, z, 0.5 * s, 0.22 * s, 0.22 * s, 0, tint);
          put(geos.cyl, g, x + d * s, (h + 0.3) * s, z, 0.25 * s, 0.7 * s, 0.25 * s, 0, tint);
        }
      }
    },
    // Frozen Pass
    (t, x, z, s) => {
      if (t === 2) return put(geos.cone, '#8fd3f0', x, 0.2, z, 0.18, 0.4, 0.18, rnd());
      put(geos.disc, mats.shadowDisc, x, 0.04, z, 1.6 * s);
      if (t === 1) {
        for (const [y, d] of [[0.45, 1], [1.1, 0.7], [1.6, 0.45]] as const) {
          put(geos.ico, '#ffffff', x, y * s, z, d * s);
        }
        put(geos.cube, '#ff8a1a', x, 1.6 * s, z + 0.27 * s, 0.08 * s, 0.08 * s, 0.25 * s);
      } else {
        pine(x, z, s, true);
      }
    },
    // Night Sprint
    (t, x, z, s) => {
      const neon = ['#ffd23f', '#35e0ff', '#ff3fa4'];
      if (t === 2) return put(geos.cube, mats.getColorMat(pickOf(neon), 1.5), x, 0.05, z, 0.12);
      if (t === 1) {
        put(geos.cyl, '#565c75', x, 0.9 * s, z, 0.12, 1.8 * s, 0.12);
        return put(geos.ico, mats.getColorMat('#ffe9a8', 2.0), x, 1.9 * s, z, 0.4 * s);
      }
      const h = (2 + rnd() * 3.2) * s;
      const c = mats.getColorMat(pickOf(neon), 1.25);
      put(geos.cube, '#1b1e33', x, h / 2, z, 1.7 * s, h, 1.7 * s);
      for (let y = 0.5; y < h - 0.2; y += 0.6) {
        put(geos.cube, c, x, y, z, 1.75 * s, 0.12, 1.2 * s);
        put(geos.cube, c, x, y, z, 1.2 * s, 0.12, 1.75 * s);
      }
    },
  ];

  const curve = new THREE.CatmullRomCurve3(
    L.way.map(([c, r]) => gridToWorld(c, r)),
    false,
    'centripetal',
  );
  curve.arcLengthDivisions = 800;
  const totalLength = curve.getLength();
  const near = curve.getSpacedPoints(360);
  const gap = (x: number, z: number) => {
    let min = Infinity;
    for (let i = 0; i < near.length; i++) {
      const d = Math.hypot(near[i].x - x, near[i].z - z);
      if (d < min) min = d;
    }
    return min;
  };

  // Extended natural horizon ground
  const groundGeo = new THREE.PlaneGeometry(180, 150);
  groundGeo.rotateX(-Math.PI / 2);
  customGeos.push(groundGeo);
  const groundMesh = new THREE.Mesh(groundGeo, mats.getColorMat(L.groundA));
  groundMesh.position.y = -0.02;
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  // Road ribbons
  const addRibbon = (width: number, y: number, mat: THREE.Material) => {
    const P: number[] = [];
    const UV: number[] = [];
    const I: number[] = [];
    const N = 320;
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      const p = curve.getPointAt(u);
      const t = curve.getTangentAt(u);
      const x = -t.z * width;
      const z = t.x * width;
      const a = 2 * i;
      P.push(p.x + x, y, p.z + z, p.x - x, y, p.z - z);
      UV.push(0, u, 1, u);
      if (i < N) I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    customGeos.push(g);
    const mesh = new THREE.Mesh(g, mat);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  addRibbon(1.18, 0.02, mats.getColorMat(L.shoulder));
  addRibbon(0.96, 0.045, mats.tarmac);

  // Center lane dashes & roadside bollards
  const tmpA = new THREE.Vector3();
  const tmpB = new THREE.Vector3();
  for (let s = 1; s < totalLength - 1; s += 1.2) {
    curve.getPointAt(Math.min(1, s / totalLength), tmpA);
    curve.getPointAt(Math.min(1, (s + 0.1) / totalLength), tmpB);
    const ry = Math.atan2(tmpA.z - tmpB.z, tmpB.x - tmpA.x);
    put(geos.cube, mats.yellow, tmpA.x, 0.06, tmpA.z, 0.5, 0.012, 0.09, ry);
    for (const d of [-1.32, 1.32]) {
      const bx = tmpA.x + Math.sin(ry) * d;
      const bz = tmpA.z + Math.cos(ry) * d;
      if (gap(bx, bz) > 1.2) {
        put(geos.cube, levelIndex === 4 ? mats.getColorMat('#35e0ff', 2) : '#eeeae0', bx, 0.12, bz, 0.12, 0.24, 0.12);
      }
    }
  }

  // Build grid tiles & decorative props
  const prop = themes[levelIndex];
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      const p = gridToWorld(c, r);
      const id = `${c},${r}`;
      if (gap(p.x, p.z) < 1.7) {
        roadTiles.add(id);
        continue;
      }
      const v = rnd();
      if (v < 0.08) {
        roadTiles.add(id);
        prop(levelIndex === 4 ? 1 : 0, p.x, p.z, 0.7);
      } else {
        put(geos.cube, L.groundB, p.x, 0.01, p.z, 1.82, 0.02, 1.82, 0, varyTint(0.03));
        if (v > 0.52) {
          prop(2, p.x + rnd() - 0.5, p.z + rnd() - 0.5, 1);
        }
      }
    }
  }

  // Perimeter scenery extending toward the horizon fog
  for (let n = 0; n < 340; n++) {
    const x = rnd() * 76 - 38;
    const z = rnd() * 54 - 27;
    if ((Math.abs(x) < 16 && Math.abs(z) < 10) || Math.abs(z + 13) < 2.5 || gap(x, z) < 2.6) continue;
    prop(rnd() < 0.2 ? 1 : 0, x, z, (z > 9 || x < -15 ? 0.68 : 1) * (0.8 + rnd() * 0.65));
  }

  // River / frozen creek
  if (levelIndex < 2 || levelIndex === 3) {
    put(geos.cube, levelIndex === 3 ? '#8fd3f0' : '#2f86c9', 0, 0.015, -13, 140, 0.02, 2.8);
  }
  // Desert pyramids
  if (levelIndex === 2) {
    put(geos.pyr, '#d9a85f', -11, 3, -17, 9, 6, 9);
    put(geos.pyr, '#c99750', -3, 2, -18, 6, 4, 6);
    put(geos.pyr, '#bf8d47', 11, 2.5, -19, 7.5, 5, 7.5);
  }

  // Falling snow on Frozen Pass
  let snow: THREE.Points | null = null;
  if (levelIndex === 3) {
    const P: number[] = [];
    for (let n = 0; n < 420; n++) {
      const x = rnd() * 44 - 22;
      const y = rnd() * 10;
      const z = rnd() * 30 - 15;
      P.push(x, y, z, x, y + 10, z);
    }
    const f = new THREE.BufferGeometry();
    f.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    const sm = new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.85 });
    customGeos.push(f);
    customMats.push(sm);
    snow = new THREE.Points(f, sm);
    group.add(snow);
  }

  // Flush instanced batches
  batch.forEach(({ g, m, matrices, colors }) => {
    const inst = new THREE.InstancedMesh(g, m, matrices.length);
    const hasTint = colors.some((c) => c !== null);
    matrices.forEach((mat4, idx) => {
      inst.setMatrixAt(idx, mat4);
      if (hasTint) {
        inst.setColorAt(idx, colors[idx] ?? new THREE.Color(1, 1, 1));
      }
    });
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.receiveShadow = m !== mats.shadowDisc;
    inst.castShadow = g !== geos.cube || matrices.length < 300;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  // Composite finish Garage building (multi-part, grounded at y=0)
  const gPos = curve.getPoint(1);
  const gTan = curve.getTangent(1);
  const garageYaw = Math.atan2(-gTan.z, gTan.x);
  const garage = new THREE.Group();
  garage.position.set(gPos.x, 0, gPos.z);
  garage.rotation.y = garageYaw;

  const boxPart = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    customGeos.push(geo);
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    garage.add(mesh);
    return mesh;
  };
  boxPart(2.2, 1.35, 2.3, mats.wall, 0.2, 0.675, 0);
  boxPart(2.5, 0.22, 2.6, mats.red, 0.2, 1.46, 0);
  boxPart(2.3, 0.08, 0.25, mats.dark, 0.2, 1.61, 0);
  // Recessed bay door + glowing interior strip
  boxPart(0.12, 0.92, 1.5, mats.dark, -0.88, 0.46, 0);
  boxPart(0.06, 0.14, 1.42, mats.lamp, -0.89, 1.02, 0);
  // Checkered finish line across road in front of bay
  const checkerGeo = new THREE.PlaneGeometry(0.75, 1.9);
  checkerGeo.rotateX(-Math.PI / 2);
  customGeos.push(checkerGeo);
  const checker = new THREE.Mesh(checkerGeo, mats.checkered);
  checker.position.set(-1.18, 0.06, 0);
  garage.add(checker);

  group.add(garage);

  return {
    group,
    curve,
    totalLength,
    roadTiles,
    snow,
    dispose: () => {
      customGeos.forEach((g) => g.dispose());
      customMats.forEach((m) => m.dispose());
    },
  };
}
