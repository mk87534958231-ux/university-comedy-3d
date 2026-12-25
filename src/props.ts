import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {brick, plaster, print, rng, stone, text, wood} from './textures';

type M = THREE.Material;
type V3 = [number, number, number];

const std = (color: string, roughness = 0.7, metalness = 0, extra: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({color, roughness, metalness, ...extra});

export const makeMaterials = () => ({
  brick: brick(), plaster: plaster(), coolPlaster: plaster('#dbe7ee'), hotPlaster: plaster('#e9bd84'),
  wood: wood(), darkWood: wood(20, 22), sand: stone('#d8b27a'), concrete: stone('#c9c1b2', false),
  paving: stone('#b9a68a'), grass: stone('#6f7f43', false), asphalt: stone('#45464a', false),
  copper: std('#c4743f', 0.28, 1), alu: std('#c7cbd0', 0.32, 0.95), dark: std('#2b2e33', 0.6, 0.6),
  steel: std('#7d838b', 0.35, 0.9), white: std('#f2f1ec', 0.22, 0.05), foam: std('#1f1f22', 0.95),
  black: std('#15161a', 0.55), leather: std('#3a2418', 0.45), gold: std('#d8a62a', 0.25, 1),
  yellow: std('#e3a81b', 0.32, 0.25), rubber: std('#17171a', 0.9), trunk: std('#6b4a2e', 0.95),
  leaf: std('#557a35', 0.85), leaf2: std('#6e8c3c', 0.85), red: std('#a8272b', 0.5),
  glass: new THREE.MeshPhysicalMaterial({color: '#8fb3c6', roughness: 0.04, metalness: 0.3, clearcoat: 1, envMapIntensity: 1.6}),
  frost: new THREE.MeshPhysicalMaterial({color: '#e3f1f7', roughness: 0.45, clearcoat: 1, transparent: true, opacity: 0.45, depthWrite: false}),
});
export type Mats = ReturnType<typeof makeMaterials>;

export const mesh = (parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: M | M[], pos: V3 = [0, 0, 0], rot: V3 = [0, 0, 0]) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos); m.rotation.set(...rot);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
};

/** Beveled slab. UVs are scaled to world units so textures keep a constant size. */
export const slab = (parent: THREE.Object3D, w: number, h: number, d: number, mat: M, pos: V3 = [0, 0, 0], bevel = 0.04) => {
  const geo = new RoundedBoxGeometry(w, h, d, 2, Math.min(bevel, w / 2.1, h / 2.1, d / 2.1));
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    const u = ax > ay && ax > az ? p.getZ(i) : p.getX(i);
    const v = ay > ax && ay > az ? p.getZ(i) : p.getY(i);
    uv.setXY(i, u / 3, v / 3);
  }
  return mesh(parent, geo, mat, pos);
};

export const group = (parent: THREE.Object3D, pos: V3 = [0, 0, 0]) => {
  const g = new THREE.Group();
  g.position.set(...pos); parent.add(g);
  return g;
};

export const rod = (parent: THREE.Object3D, a: V3, b: V3, r: number, mat: M) => {
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va);
  const m = mesh(parent, new THREE.CylinderGeometry(r, r, d.length(), 10), mat);
  m.position.copy(va).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  return m;
};

export const pipe = (parent: THREE.Object3D, pts: V3[], r: number, mat: M) =>
  mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.15), 120, r, 12), mat);

export const board = (parent: THREE.Object3D, w: number, h: number, map: THREE.Texture, pos: V3, frame?: M) => {
  if (frame) slab(parent, w + 0.14, h + 0.14, 0.08, frame, [pos[0], pos[1], pos[2] - 0.05]);
  const m = mesh(parent, new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map, roughness: 0.75, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: 0.12}), pos);
  m.castShadow = false;
  return m;
};

export const windowUnit = (parent: THREE.Object3D, M: Mats, w: number, h: number, pos: V3, shade = true) => {
  const g = group(parent, pos);
  slab(g, w, h, 0.05, M.glass, [0, 0, 0.02]);
  for (const x of [-w / 2, 0, w / 2]) slab(g, 0.06, h + 0.06, 0.12, M.alu, [x, 0, 0.08], 0.015);
  for (const y of [-h / 2, h / 6, h / 2]) slab(g, w, 0.06, 0.12, M.alu, [0, y, 0.08], 0.015);
  slab(g, w + 0.2, 0.09, 0.28, M.concrete, [0, -h / 2 - 0.07, 0.12]);
  if (shade) slab(g, w + 0.3, 0.1, 0.5, M.concrete, [0, h / 2 + 0.14, 0.22]);
  return g;
};

export const bench = (parent: THREE.Object3D, M: Mats, pos: V3, w = 1.7) => {
  const g = group(parent, pos);
  slab(g, w, 0.09, 0.6, M.wood, [0, 0.85, 0]);
  slab(g, w, 0.09, 0.34, M.wood, [0, 0.5, 0.62]);
  for (const x of [-w / 2 + 0.1, w / 2 - 0.1]) {
    for (const z of [-0.22, 0.22]) rod(g, [x, 0, z], [x, 0.85, z], 0.035, M.steel);
    rod(g, [x, 0, 0.62], [x, 0.5, 0.62], 0.035, M.steel);
    rod(g, [x, 0.16, -0.22], [x, 0.16, 0.62], 0.025, M.steel);
  }
  return g;
};

const shirts = ['#4f6d8f', '#8a4b43', '#5e7a5a', '#b08a4f', '#6d5a7e', '#c9c3b4', '#3f6f72'];
const skins = ['#b97d55', '#9c6644', '#c99068'];
let cache: {torso: THREE.BufferGeometry; leg: THREE.BufferGeometry; arm: THREE.BufferGeometry; head: THREE.BufferGeometry; hair: THREE.BufferGeometry; pack: THREE.BufferGeometry; shirt: M[]; skin: M[]; pants: M[]} | null = null;

export const person = (parent: THREE.Object3D, M: Mats, seed: number, pos: V3) => {
  cache ??= {
    torso: new THREE.LatheGeometry([[0, 0], [0.17, 0.01], [0.16, 0.14], [0.19, 0.36], [0.21, 0.48], [0.15, 0.57], [0.06, 0.62], [0, 0.63]].map(([x, y]) => new THREE.Vector2(x, y)), 16),
    leg: new THREE.CapsuleGeometry(0.075, 0.5, 4, 10), arm: new THREE.CapsuleGeometry(0.055, 0.42, 4, 8),
    head: new THREE.SphereGeometry(0.155, 18, 14), hair: new THREE.SphereGeometry(0.165, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    pack: new RoundedBoxGeometry(0.28, 0.36, 0.16, 2, 0.07),
    shirt: shirts.map((c) => std(c, 0.85)), skin: skins.map((c) => std(c, 0.65)), pants: ['#2f3542', '#4a4238', '#2d4258'].map((c) => std(c, 0.85)),
  };
  const R = rng(((seed + 1) * 1103515245) % 2147483629 + 1), c = cache, pick = <T,>(a: T[]) => a[Math.floor(R() * a.length)];
  const g = group(parent, pos), shirt = pick(c.shirt), skin = pick(c.skin), pants = pick(c.pants);
  for (const s of [-1, 1]) {
    mesh(g, c.leg, pants, [s * 0.09, 0.34, 0]);
    slab(g, 0.13, 0.08, 0.24, M.black, [s * 0.09, 0.04, 0.04]);
    mesh(g, c.arm, shirt, [s * 0.25, 0.92, 0], [0, 0, s * 0.14]);
    mesh(g, c.head, skin, [s * 0.29, 0.62, 0]).scale.setScalar(0.4);
  }
  mesh(g, c.torso, shirt, [0, 0.62, 0]).scale.z = 0.72;
  mesh(g, c.head, skin, [0, 1.38, 0]);
  mesh(g, c.hair, M.black, [0, 1.405, -0.012], [-0.3, 0, 0]);
  for (const s of [-1, 1]) mesh(g, c.head, M.black, [s * 0.055, 1.39, 0.146]).scale.setScalar(0.11);
  if (R() > 0.4) mesh(g, c.pack, pick(c.shirt), [0, 0.95, -0.2]);
  g.scale.setScalar(0.92 + R() * 0.16);
  return g;
};

export const tree = (parent: THREE.Object3D, M: Mats, pos: V3, s = 1) => {
  const g = group(parent, pos), R = rng(Math.round(pos[0] * 13 + pos[2] * 7) + 977);
  mesh(g, new THREE.CylinderGeometry(0.12, 0.2, 1.6, 10), M.trunk, [0, 0.8, 0]);
  const blob = new THREE.IcosahedronGeometry(0.62, 1);
  for (let i = 0; i < 7; i++) mesh(g, blob, i % 2 ? M.leaf : M.leaf2, [R() * 1.1 - 0.55, 1.7 + R() * 0.9, R() - 0.5]).scale.setScalar(0.65 + R() * 0.5);
  g.scale.setScalar(s);
  return g;
};

/** Ceiling fan on a rod; spin the returned rotor. */
export const fan = (parent: THREE.Object3D, M: Mats, pos: V3, drop: number) => {
  const g = group(parent, pos);
  rod(g, [0, 0, 0], [0, -drop, 0], 0.035, M.steel);
  mesh(g, new THREE.CylinderGeometry(0.16, 0.1, 0.08, 20), M.dark, [0, -0.04, 0]);
  mesh(g, new THREE.CylinderGeometry(0.25, 0.25, 0.17, 28), M.alu, [0, -drop - 0.07, 0]);
  const rotor = group(g, [0, -drop - 0.1, 0]);
  for (let i = 0; i < 3; i++) {
    const arm = group(rotor); arm.rotation.y = (i * Math.PI * 2) / 3;
    slab(arm, 1.05, 0.03, 0.27, M.darkWood, [0.77, 0, 0]).rotation.x = 0.16;
  }
  return rotor;
};

export const splitAC = (parent: THREE.Object3D, M: Mats, pos: V3) => {
  const g = group(parent, pos);
  slab(g, 2.5, 0.74, 0.5, M.white, [0, 0, 0], 0.17);
  for (let i = 0; i < 34; i++) slab(g, 0.022, 0.17, 0.02, M.alu, [-1.1 + i * 0.066, 0.17, 0.255], 0.005);
  slab(g, 2.2, 0.13, 0.05, M.dark, [0, -0.24, 0.23]);
  slab(g, 2.2, 0.04, 0.2, M.white, [0, -0.33, 0.29]).rotation.x = 0.5;
  const led = print(256, 128, (c) => {c.fillStyle = '#06131c'; c.fillRect(0, 0, 256, 128); text(c, '16°C', 128, 68, 78, '#5fe4ff');});
  mesh(g, new THREE.PlaneGeometry(0.64, 0.32), new THREE.MeshBasicMaterial({map: led, toneMapped: false}), [0.68, -0.05, 0.257]);
  return g;
};

/** Outdoor compressor with finned condenser, wire cage and spinning blades. */
export const outdoorAC = (parent: THREE.Object3D, M: Mats, pos: V3) => {
  const g = group(parent, pos);
  slab(g, 2.5, 1.55, 0.75, M.white, [0, 0, 0], 0.1);
  mesh(g, new THREE.CircleGeometry(0.66, 40), M.black, [-0.38, 0, 0.381]);
  const rotor = group(g, [-0.38, 0, 0.42]);
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.quadraticCurveTo(0.2, 0.55, 0.55, 0.3); s.quadraticCurveTo(0.45, 0.02, 0, 0);
  for (let i = 0; i < 4; i++) mesh(rotor, new THREE.ShapeGeometry(s), M.steel, [0, 0, 0], [0, 0, (i * Math.PI) / 2]);
  for (let i = 1; i <= 6; i++) mesh(g, new THREE.TorusGeometry(i * 0.11, 0.009, 6, 48), M.alu, [-0.38, 0, 0.47]);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 4, x = Math.cos(a) * 0.68, y = Math.sin(a) * 0.68;
    rod(g, [-0.38 - x, -y, 0.48], [-0.38 + x, y, 0.48], 0.01, M.alu);
  }
  mesh(g, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 20), M.dark, [-0.38, 0, 0.5], [Math.PI / 2, 0, 0]);
  for (let i = 0; i < 22; i++) slab(g, 0.6, 0.018, 0.03, M.alu, [0.82, -0.62 + i * 0.059, 0.385], 0.005);
  for (const x of [-0.85, 0.85]) {
    slab(g, 0.12, 0.1, 1.05, M.dark, [x, -0.86, 0.05]);
    rod(g, [x, -1.4, -0.4], [x, -0.9, 0.5], 0.05, M.dark);
    rod(g, [x, -1.45, -0.42], [x, -0.82, -0.42], 0.05, M.dark);
  }
  return {g, rotor};
};

export const bus = (parent: THREE.Object3D, M: Mats) => {
  const g = group(parent);
  slab(g, 4.6, 1.75, 1.7, M.yellow, [0, 1.35, 0], 0.22);
  slab(g, 4.2, 0.14, 1.5, M.white, [0, 2.26, 0]);
  slab(g, 4.62, 0.1, 1.73, M.black, [0, 1.12, 0], 0.01);
  for (let i = 0; i < 6; i++) windowUnit(g, M, 0.54, 0.62, [-1.75 + i * 0.63, 1.68, 0.83], false).scale.z = 0.5;
  slab(g, 0.05, 0.85, 1.45, M.glass, [2.3, 1.68, 0]);
  const label = print(1024, 96, (c) => {c.fillStyle = '#e3a81b'; c.fillRect(0, 0, 1024, 96); text(c, 'MEGA UNIVERSITY', 512, 52, 68, '#1c1c1c');});
  board(g, 3, 0.28, label, [-0.2, 0.8, 0.875]);
  for (const x of [-1.45, 1.45]) {
    mesh(g, new THREE.TorusGeometry(0.5, 0.08, 8, 28, Math.PI), M.black, [x, 0.5, 0.86]);
    for (const z of [-0.8, 0.8]) {
      const w = group(g, [x, 0.44, z]); w.name = 'wheel';
      mesh(w, new THREE.TorusGeometry(0.3, 0.14, 12, 28), M.rubber);
      mesh(w, new THREE.CylinderGeometry(0.22, 0.22, 0.2, 20), M.alu, [0, 0, 0], [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 4; i++) rod(w, [0, 0, 0.11 * Math.sign(z)], [Math.cos(i * 1.57) * 0.19, Math.sin(i * 1.57) * 0.19, 0.11 * Math.sign(z)], 0.025, M.dark);
    }
  }
  rod(g, [2.2, 1.9, 0.85], [2.55, 1.75, 1.05], 0.025, M.dark);
  slab(g, 0.08, 0.32, 0.18, M.black, [2.56, 1.62, 1.07]);
  slab(g, 0.1, 0.16, 0.3, M.white, [2.3, 0.85, 0.5]);
  slab(g, 0.2, 0.18, 1.72, M.dark, [2.3, 0.55, 0]);
  return g;
};
