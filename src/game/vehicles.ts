import * as THREE from 'three';
import type { MaterialBank, SharedGeometries } from './materials';
import type { VehicleKind, VehicleShape } from './types';

function addMesh(
  geo: THREE.BufferGeometry,
  mat: THREE.Material | THREE.Material[],
  x: number,
  y: number,
  z: number,
  parent: THREE.Object3D,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = false;
  parent.add(m);
  return m;
}

function addBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  parent: THREE.Object3D,
): THREE.Mesh {
  return addMesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, parent);
}

/* Smooth Hermite interpolation of [x, halfWidth, bottom, top] stations */
function at(K: number[][], x: number, k: number): number {
  let i = 0;
  while (i < K.length - 2 && x > K[i + 1][0]) i++;
  const a = K[i];
  const b = K[i + 1];
  const h = b[0] - a[0];
  const t = (x - a[0]) / h;
  const p = K[i - 1] || a;
  const n = K[i + 2] || b;
  const m = ((b[k] - p[k]) / (b[0] - p[0])) * h;
  const q = ((n[k] - a[k]) / (n[0] - a[0])) * h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * q;
}

function sec(pts: Array<[number, number]>): THREE.Vector2[] {
  return new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y))).getPoints((pts.length - 1) * 4);
}

const BODY_STATIONS = [
  [-2.34, 0.72, 0.45, 0.86],
  [-2.22, 0.86, 0.34, 0.95],
  [-1.8, 0.96, 0.25, 1],
  [-1.4, 1, 0.22, 1],
  [-0.7, 0.92, 0.22, 0.91],
  [0.2, 0.9, 0.22, 0.87],
  [0.9, 0.94, 0.22, 0.86],
  [1.45, 0.98, 0.22, 0.9],
  [1.95, 0.88, 0.23, 0.72],
  [2.28, 0.7, 0.27, 0.52],
  [2.37, 0.52, 0.31, 0.44],
];

const BODY_SEC = sec([
  [0, 0], [0.75, 0], [0.93, 0.04], [0.99, 0.18], [1, 0.42], [0.965, 0.6],
  [0.99, 0.7], [0.91, 0.88], [0.78, 0.98], [0.6, 1], [0.35, 0.965], [0, 0.95],
]);

const CAB_STATIONS = [
  [-1.45, 0.52, 0.85, 0.95],
  [-0.85, 0.72, 0.82, 1.14],
  [-0.25, 0.76, 0.76, 1.23],
  [0.2, 0.75, 0.74, 1.2],
  [1.05, 0.68, 0.72, 0.81],
];

const CAB_SEC = sec([
  [1, 0], [0.94, 0.35], [0.83, 0.72], [0.66, 0.94], [0.35, 1], [0, 1],
]);

function surf(K: number[][], S: THREE.Vector2[], x: number, j: number, side: number): THREE.Vector3 {
  const isBody = K === BODY_STATIONS;
  const w = at(K, x, 1) * (isBody ? 1.08 + 0.08 * Math.exp(-(((Math.abs(x) - 1.45) / 0.35) ** 2)) : 1);
  const lo = at(K, x, 2) - (isBody ? 0.04 : 0);
  const hi = at(K, x, 3);
  const z = S[j].x;
  const t = S[j].y;
  let y = lo + t * (hi - lo);
  if (isBody && z > 0.62) {
    for (const c of [-1.45, 1.45]) {
      const d = 0.45 * 0.45 - (x - c) ** 2;
      if (d > 0) {
        const a = 0.38 + Math.sqrt(d);
        if (a > lo) y = a + ((y - lo) * (hi - a)) / (hi - lo);
      }
    }
  }
  return new THREE.Vector3(x, y, side * z * w);
}

function loft(
  K: number[][],
  S: THREE.Vector2[],
  N: number,
  mats: THREE.Material[],
  pick: (x: number, j: number) => number,
  parent: THREE.Object3D,
): THREE.Mesh {
  const x0 = K[0][0];
  const x1 = K[K.length - 1][0];
  const n = S.length - 1;
  const M = 2 * n;
  const P: number[] = [];
  const I: number[][] = mats.map(() => []);

  const ring = (x: number) => {
    const r: THREE.Vector3[] = [];
    for (let j = 0; j <= n; j++) r.push(surf(K, S, x, j, 1));
    for (let j = n - 1; j >= 0; j--) r.push(surf(K, S, x, j, -1));
    return r;
  };

  for (let i = 0; i <= N; i++) {
    ring(x0 + ((x1 - x0) * i) / N).forEach((v) => P.push(v.x, v.y, v.z));
  }
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < M; j++) {
      const a = i * (M + 1) + j;
      const b = a + M + 1;
      I[pick(x0 + ((x1 - x0) * (i + 0.5)) / N, j < n ? j : M - 1 - j)].push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  for (const [x, front] of [[x0, 0], [x1, 1]] as const) {
    const r = ring(x);
    const s = P.length / 3;
    const c = r.reduce((acc, v) => acc.add(v), new THREE.Vector3()).divideScalar(r.length);
    [c, ...r].forEach((v) => P.push(v.x, v.y, v.z));
    for (let j = 1; j <= M; j++) {
      I[0].push(s, front ? s + j + 1 : s + j, front ? s + j : s + j + 1);
    }
  }

  const g = new THREE.BufferGeometry();
  const all: number[] = [];
  let offset = 0;
  I.forEach((l, m) => {
    g.addGroup(offset, l.length, m);
    offset += l.length;
    l.forEach((v) => all.push(v));
  });
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(all);
  g.computeVertexNormals();
  return addMesh(g, mats, 0, 0, 0, parent);
}

function buildVesperGT(mats: MaterialBank, geos: SharedGeometries): THREE.Group {
  const car = new THREE.Group();
  loft(BODY_STATIONS, BODY_SEC, 72, [mats.paintBase, mats.dark], (_x, j) => (j < 10 ? 1 : 0), car);
  loft(
    CAB_STATIONS,
    CAB_SEC,
    30,
    [mats.glass, mats.paintBase],
    (x, j) => ((j >= 11 && j < 14) || (j >= 14 && x > -0.8 && x < 0.15) ? 1 : 0),
    car,
  );

  // Surface-conforming door seams, headlights, mirrors, exhausts
  const line = (pts: THREE.Vector3[], r: number, mat: THREE.Material) => {
    addMesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 32, r, 6), mat, 0, 0, 0, car);
  };

  for (const s of [-1, 1]) {
    for (const x of [0.6, -0.68]) {
      const p: THREE.Vector3[] = [];
      for (let j = 9; j <= 28; j++) {
        const v = surf(BODY_STATIONS, BODY_SEC, x + (j - 18) * 0.003, j, s);
        v.z *= 1.003;
        p.push(v);
      }
      line(p, 0.006, mats.dark);
    }

    const h: THREE.Vector3[] = [];
    for (let i = 0; i <= 10; i++) {
      const v = surf(BODY_STATIONS, BODY_SEC, 1.9 + i * 0.042, Math.round(30 - i * 0.3), s);
      v.z *= 1.008;
      v.y += 0.008;
      h.push(v);
    }
    line(h, 0.028, mats.lamp);

    addBox(0.07, 0.03, 0.2, mats.dark, 0.72, 0.93, s, car);
    const mirror = addMesh(new THREE.SphereGeometry(1, 16, 12), mats.paintBase, 0.72, 0.98, s * 1.12, car);
    mirror.scale.set(0.13, 0.07, 0.11);

    const exhaust = addMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 16), mats.chrome, -2.34, 0.53, s * 0.42, car);
    exhaust.rotation.z = Math.PI / 2;
    const hole = addMesh(new THREE.CircleGeometry(0.05, 16), mats.dark, -2.402, 0.53, s * 0.42, car);
    hole.rotation.y = -Math.PI / 2;
  }

  addBox(0.03, 0.05, 1.24, mats.tail, -2.35, 0.76, 0, car);
  addBox(0.12, 0.1, 1.2, mats.dark, -2.3, 0.44, 0, car);
  addBox(0.04, 0.08, 0.78, mats.dark, 2.375, 0.37, 0, car);
  addBox(0.6, 0.045, 1.82, mats.dark, 2.2, 0.18, 0, car);
  addBox(0.5, 0.05, 2.0, mats.dark, -2.2, 1.38, 0, car).rotation.z = -0.12;

  for (const s of [-1, 1]) {
    addBox(0.5, 0.24, 0.04, mats.paintBase, -2.2, 1.37, s * 1.01, car);
    addBox(0.14, 0.5, 0.05, mats.dark, -2.1, 1.13, s * 0.55, car).rotation.z = 0.25;
    addBox(1.9, 0.08, 0.14, mats.dark, 0, 0.19, s, car);
    addBox(0.3, 0.025, 0.2, mats.dark, 2.14, 0.33, s * 0.86, car).rotation.z = -0.25;
  }
  addBox(3.6, 0.4, 1.14, mats.dark, 0, 0.46, 0, car);

  // Wheels with 5 twin spokes, brake disc, red caliper
  const barrelGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.26, 28, 1, true);
  barrelGeo.rotateX(Math.PI / 2);
  const rimGeo = new THREE.TorusGeometry(0.265, 0.018, 10, 32);
  const hubGeo = new THREE.CylinderGeometry(0.07, 0.075, 0.06, 20);
  hubGeo.rotateX(Math.PI / 2);
  const discGeo = new THREE.CylinderGeometry(0.215, 0.215, 0.025, 24);
  discGeo.rotateX(Math.PI / 2);
  const calGeo = new THREE.TorusGeometry(0.17, 0.04, 8, 18, 1.3);
  const spokeGeo = new THREE.BoxGeometry(0.055, 0.24, 0.04);
  spokeGeo.translate(0, 0.14, 0);

  for (const x of [-1.45, 1.45]) {
    for (const s of [-1, 1]) {
      const w = new THREE.Group();
      w.position.set(x, 0.4, s * 0.95);
      w.scale.set(1.05, 1.05, 1.3);
      if (s < 0) w.rotation.y = Math.PI;
      car.add(w);

      const r = new THREE.Group();
      r.name = 'roll';
      r.userData.s = s;
      w.add(r);

      addMesh(geos.tyre, mats.rubber, 0, 0, 0, r);
      addMesh(barrelGeo, mats.dark, 0, 0, 0, r);
      addMesh(rimGeo, mats.chrome, 0, 0, 0.132, r);
      for (let k = 0; k < 5; k++) {
        for (const d of [-0.13, 0.13]) {
          addMesh(spokeGeo, mats.gun, 0, 0, 0.11, r).rotation.z = k * Math.PI * 0.4 + d;
        }
      }
      addMesh(hubGeo, mats.chrome, 0, 0, 0.11, r);
      addMesh(discGeo, mats.brakeDisc, 0, 0, 0.02, r);
      addMesh(calGeo, mats.red, 0, 0, 0.055, w).rotation.z = s > 0 ? 1.9 : -0.1;
    }
  }

  return car;
}

function extrudePrism(pts: Array<[number, number]>, width: number, mat: THREE.Material, parent: THREE.Object3D): void {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width - 0.16,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  g.translate(0, 0, 0.08 - width / 2);
  addMesh(g, mat, 0, 0, 0, parent);
}

function addSimpleWheels(
  parent: THREE.Object3D,
  xs: number[],
  z: number,
  s: number,
  mats: MaterialBank,
  geos: SharedGeometries,
): void {
  for (const x of xs) {
    for (const d of [-1, 1]) {
      const r = new THREE.Group();
      r.name = 'roll';
      r.userData.s = 1;
      r.position.set(x, 0.38 * s, d * z);
      r.scale.setScalar(s);
      parent.add(r);
      addMesh(geos.tyre, mats.rubber, 0, 0, 0, r);
      addBox(0.44, 0.08, 0.3, mats.chrome, 0, 0, 0, r);
      addBox(0.08, 0.44, 0.3, mats.chrome, 0, 0, 0, r);
    }
  }
}

export interface VehicleFactory {
  create: (kind: VehicleKind, isNight: boolean) => THREE.Group;
  dispose: () => void;
}

export function createVehicleFactory(mats: MaterialBank, geos: SharedGeometries): VehicleFactory {
  const templates: Record<VehicleShape, THREE.Group> = {
    gt: buildVesperGT(mats, geos),
    buggy: (() => {
      const q = new THREE.Group();
      extrudePrism([[-1.5, 0.4], [1.6, 0.4], [1.6, 0.65], [0.6, 0.85], [-1.5, 0.9]], 1.2, mats.paintBase, q);
      for (const z of [-0.5, 0.5]) {
        for (const x of [-0.9, 0.3]) addBox(0.1, 0.8, 0.1, mats.dark, x, 1.2, z, q);
        addBox(1.3, 0.1, 0.1, mats.dark, -0.3, 1.6, z, q);
      }
      addBox(0.08, 0.16, 0.8, mats.lamp, 1.62, 0.56, 0, q);
      addSimpleWheels(q, [-1.3, 1.3], 0.85, 1.15, mats, geos);
      return q;
    })(),
    racer: (() => {
      const q = new THREE.Group();
      extrudePrism([[-2, 0.3], [2.4, 0.25], [2.4, 0.38], [0.6, 0.65], [-0.3, 0.9], [-1.8, 0.8]], 0.8, mats.paintBase, q);
      addBox(0.45, 0.08, 1.9, mats.dark, 2.3, 0.25, 0, q);
      addBox(0.6, 0.1, 1.8, mats.paintBase, -2, 1.2, 0, q);
      addBox(0.14, 0.5, 0.6, mats.dark, -1.9, 0.95, 0, q);
      addMesh(new THREE.SphereGeometry(0.24, 14, 10), mats.chrome, 0.1, 0.95, 0, q);
      addSimpleWheels(q, [-1.35, 1.45], 0.85, 1.1, mats, geos);
      return q;
    })(),
    van: (() => {
      const q = new THREE.Group();
      extrudePrism([[-2.2, 0.35], [2.2, 0.35], [2.3, 0.9], [1.7, 1.2], [1.2, 1.9], [-2.2, 1.9]], 1.8, mats.paintBase, q);
      addBox(0.04, 0.7, 1.5, mats.glass, 1.53, 1.6, 0, q).rotation.z = 0.62;
      addBox(1.2, 0.08, 0.36, mats.green, -0.6, 2.0, 0, q);
      addBox(0.36, 0.08, 1.2, mats.green, -0.6, 2.0, 0, q);
      addBox(0.08, 0.18, 0.36, mats.lamp, 2.3, 0.82, 0.62, q);
      addBox(0.08, 0.18, 0.36, mats.lamp, 2.3, 0.82, -0.62, q);
      addSimpleWheels(q, [-1.4, 1.45], 0.92, 1.0, mats, geos);
      return q;
    })(),
    truck: (() => {
      const q = new THREE.Group();
      extrudePrism([[-2.3, 0.45], [2.3, 0.45], [2.3, 1.2], [1.4, 1.3], [1.1, 1.8], [0.6, 2.1], [-2.3, 2.1]], 1.9, mats.paintBase, q);
      addBox(2.2, 0.55, 2.02, mats.gun, -0.9, 1.3, 0, q);
      addBox(0.4, 0.22, 2.0, mats.glass, 0.85, 1.6, 0, q);
      addBox(0.2, 0.35, 2.1, mats.dark, 2.42, 0.65, 0, q);
      addBox(0.08, 0.2, 0.38, mats.lamp, 2.34, 0.96, 0.66, q);
      addBox(0.08, 0.2, 0.38, mats.lamp, 2.34, 0.96, -0.66, q);
      addSimpleWheels(q, [-1.6, -0.65, 1.5], 1.0, 1.15, mats, geos);
      return q;
    })(),
  };

  const headlightConeGeo = new THREE.ConeGeometry(0.95, 3.2, 12, 1, true);
  headlightConeGeo.rotateZ(-Math.PI / 2);
  const headlightMat = new THREE.MeshBasicMaterial({
    color: 0xe6f2ff,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const shadowPlaneGeo = new THREE.PlaneGeometry(5.6, 2.8);
  shadowPlaneGeo.rotateX(-Math.PI / 2);

  return {
    create: (kind: VehicleKind, isNight: boolean): THREE.Group => {
      const targetPaint = mats.vehiclePaints.get(kind.id) ?? mats.paintBase;
      const g = templates[kind.shape].clone();
      const swap = (m: THREE.Material) => (m === mats.paintBase ? targetPaint : m);
      g.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const mesh = o as THREE.Mesh;
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map(swap)
            : swap(mesh.material);
        }
      });

      // Grounded radial contact shadow
      const shadow = new THREE.Mesh(shadowPlaneGeo, mats.contactShadow);
      shadow.position.set(0, 0.04, 0);
      shadow.receiveShadow = false;
      shadow.castShadow = false;
      g.add(shadow);

      if (isNight) {
        const beam = new THREE.Mesh(headlightConeGeo, headlightMat);
        beam.position.set(3.8, 0.45, 0);
        beam.castShadow = false;
        g.add(beam);
      }

      g.scale.setScalar(kind.sc);
      return g;
    },
    dispose: () => {
      Object.values(templates).forEach((group) => {
        group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const g = (obj as THREE.Mesh).geometry;
            if (g !== geos.tyre) g.dispose();
          }
        });
      });
      headlightConeGeo.dispose();
      headlightMat.dispose();
      shadowPlaneGeo.dispose();
    },
  };
}
