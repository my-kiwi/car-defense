import * as THREE from 'three';
import type { MaterialBank, SharedGeometries } from './materials';
import type { TurretDef } from './types';

export interface TurretRig {
  root: THREE.Group;
  head: THREE.Group;
  levelGroup: THREE.Group;
  animate: (dt: number, state: { cd: number; kick: number; time: number }) => void;
  setLevel: (lv: number) => void;
}

function addPart(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  parent: THREE.Object3D,
  castShadow = true,
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function createTurretRig(
  t: TurretDef,
  mats: MaterialBank,
  geos: SharedGeometries,
): TurretRig {
  const root = new THREE.Group();
  const head = new THREE.Group();
  const levelGroup = new THREE.Group();
  const paint = mats.turretPaints.get(t.id) ?? mats.paintBase;
  const Q = Math.PI / 2;

  const box = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) =>
    addPart(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  const tub = (a: number, b: number, h: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D, n = 20) =>
    addPart(new THREE.CylinderGeometry(a, b, h, n), m, x, y, z, p);
  const ball = (r: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) =>
    addPart(new THREE.SphereGeometry(r, 20, 14), m, x, y, z, p);
  const hoop = (r: number, w: number, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) =>
    addPart(new THREE.TorusGeometry(r, w, 10, 28), m, x, y, z, p);

  // Subtle base contact shadow
  const shadow = new THREE.Mesh(geos.disc, mats.contactShadow);
  shadow.position.y = 0.03;
  shadow.scale.setScalar(t.size ? 4.4 : 2.1);
  root.add(shadow);

  root.add(head);
  root.add(levelGroup);

  let animate: TurretRig['animate'] = () => {};

  if (t.id === 'rapid') {
    tub(0.7, 0.85, 0.25, mats.gun, 0, 0.12, 0, root, 6);
    tub(0.52, 0.52, 0.1, paint, 0, 0.29, 0, root, 6);
    head.position.y = 0.34;
    box(0.7, 0.42, 0.62, paint, -0.05, 0.24, 0, head);
    tub(0.22, 0.22, 0.3, mats.brass, -0.1, 0.22, 0.44, head).rotation.x = Q;
    box(0.18, 0.12, 0.18, mats.lamp, -0.2, 0.5, 0, head);

    const spinner = new THREE.Group();
    spinner.position.set(0.62, 0.24, 0);
    head.add(spinner);
    for (let k = 0; k < 6; k++) {
      const a = (k * Q) / 1.5;
      tub(0.035, 0.035, 0.75, mats.chrome, 0, Math.cos(a) * 0.11, Math.sin(a) * 0.11, spinner, 8).rotation.z = Q;
    }
    tub(0.17, 0.17, 0.08, mats.gun, 0.3, 0, 0, spinner).rotation.z = Q;
    animate = (dt, s) => {
      spinner.rotation.x += dt * (s.cd > 0 ? 25 : 2);
    };
  } else if (t.id === 'frost') {
    tub(0.75, 0.85, 0.18, mats.whiteTrim, 0, 0.09, 0, root, 8);
    for (let k = 0; k < 5; k++) {
      const a = k * 1.257;
      addPart(geos.cone, mats.crys, Math.cos(a) * 0.62, 0.4, Math.sin(a) * 0.62, root).scale.set(0.24, 0.6, 0.24);
    }
    tub(0.2, 0.34, 0.55, paint, 0, 0.45, 0, root);
    head.position.y = 0.75;
    const core = addPart(new THREE.OctahedronGeometry(0.36), mats.crys, 0, 0.4, 0, head);
    core.scale.y = 1.6;
    tub(0.09, 0.15, 0.4, mats.chrome, 0.4, 0, 0, head).rotation.z = -Q;
    const orbit = new THREE.Group();
    head.add(orbit);
    const shardGeo = new THREE.OctahedronGeometry(0.12);
    for (let k = 0; k < 3; k++) {
      addPart(shardGeo, mats.crys, Math.cos(k * 2.09) * 0.65, 0.4, Math.sin(k * 2.09) * 0.65, orbit);
    }
    animate = (dt) => {
      orbit.rotation.y += dt * 2.5;
      core.rotation.y += dt;
    };
  } else if (t.id === 'cannon') {
    box(3.6, 0.3, 3.6, mats.getColorMat('#8d929d'), 0, 0.15, 0, root);
    const postMat = mats.getColorMat('#b0b5bf');
    for (const x of [-1.5, 1.5]) {
      for (const z of [-1.5, 1.5]) {
        tub(0.38, 0.45, 0.75, postMat, x, 0.6, z, root, 8);
        tub(0, 0.52, 0.45, mats.red, x, 1.2, z, root, 8);
      }
    }
    tub(1.25, 1.4, 0.3, mats.gun, 0, 0.45, 0, root, 28);
    head.position.y = 0.6;
    addPart(new THREE.SphereGeometry(0.98, 28, 14, 0, Math.PI * 2, 0, Q), paint, 0, 0, 0, head);
    box(0.8, 0.55, 1.1, paint, 0.5, 0.38, 0, head);

    const barrel = new THREE.Group();
    head.add(barrel);
    tub(0.24, 0.32, 1.7, mats.gun, 1.5, 0.45, 0, barrel).rotation.z = -Q;
    tub(0.36, 0.36, 0.36, mats.chrome, 2.3, 0.45, 0, barrel).rotation.z = Q;
    tub(0.38, 0.38, 0.22, mats.brass, 1.0, 0.45, 0, barrel).rotation.z = Q;

    tub(0.3, 0.3, 0.14, mats.chrome, -0.25, 0.98, 0, head);
    box(0.05, 0.9, 0.05, mats.chrome, -0.65, 1.15, 0.3, head);
    box(0.45, 0.26, 0.03, mats.red, -0.9, 1.45, 0.3, head);

    animate = (_dt, s) => {
      barrel.position.x = -s.kick;
    };
  } else if (t.id === 'tesla') {
    tub(0.72, 0.85, 0.25, mats.getColorMat('#3b3356'), 0, 0.12, 0, root, 8);
    tub(0.14, 0.24, 1.4, paint, 0, 0.95, 0, root);
    for (let k = 0; k < 4; k++) {
      hoop(0.55 - k * 0.09, 0.075, mats.copper, 0, 0.48 + k * 0.28, 0, root).rotation.x = Q;
    }
    head.position.y = 1.7;
    ball(0.3, mats.orb, 0, 0, 0, head);
    const arc = hoop(0.46, 0.025, mats.zap, 0, 0, 0, head);
    animate = (dt) => {
      arc.rotation.x += dt * 3;
      arc.rotation.y += dt * 2;
    };
  } else {
    for (let k = 0; k < 3; k++) {
      const a = k * 2.094;
      box(0.9, 0.14, 0.2, mats.whiteTrim, Math.cos(a) * 0.45, 0.12, -Math.sin(a) * 0.45, root).rotation.y = a;
    }
    tub(0.2, 0.28, 0.65, mats.gun, 0, 0.48, 0, root);
    head.position.y = 0.9;
    ball(0.36, mats.whiteTrim, 0, 0, 0, head);
    tub(0.14, 0.2, 0.75, paint, 0.5, 0, 0, head).rotation.z = -Q;
    const rings = [0.45, 0.65, 0.85].map((x) => {
      const r = hoop(0.23, 0.03, mats.laser, x, 0, 0, head);
      r.rotation.y = Q;
      return r;
    });
    ball(0.13, mats.laser, 0.95, 0, 0, head);
    animate = (_dt, s) => {
      rings.forEach((r, k) => r.scale.setScalar(1 + 0.15 * Math.sin(s.time * 8 + k * 2)));
    };
  }

  const setLevel = (lv: number) => {
    head.scale.setScalar(1 + 0.1 * (lv - 1));
    levelGroup.clear();
    // Clean upgrade pips floating on front of base + ring accent at level 3
    for (let k = 0; k < lv; k++) {
      const pip = new THREE.Mesh(geos.shot, lv === 3 ? mats.brass : mats.lamp);
      pip.position.set((k - (lv - 1) / 2) * 0.34, t.badgeTop, 0);
      pip.scale.setScalar(lv === 3 ? 1.15 : 0.95);
      levelGroup.add(pip);
    }
    if (lv >= 2) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(t.size ? 1.95 : 0.82, t.size ? 2.1 : 0.94, 32),
        lv === 3 ? mats.brass : mats.chrome,
      );
      ring.rotation.x = -Q;
      ring.position.y = 0.05;
      levelGroup.add(ring);
    }
  };

  setLevel(1);

  return { root, head, levelGroup, animate, setLevel };
}
