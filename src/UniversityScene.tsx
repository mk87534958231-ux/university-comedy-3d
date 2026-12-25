import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import * as THREE from 'three';
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js';
import {bench, board, bus, fan, group, makeMaterials, Mats, mesh, outdoorAC, person, pipe, rod, slab, splitAC, tree, windowUnit} from './props';
import {coinFace, examSheet, print, rng, text} from './textures';
import {Overlay, SHOTS} from './Overlay';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const ease = (t: number, a: number, b: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return x * x * (3 - 2 * x);
};

type Shot = {scene: THREE.Scene; update: (p: number, f: number, cam: THREE.PerspectiveCamera) => void};

const base = (M: Mats, env: THREE.Texture, ground = M.paving, span = 14) => {
  const scene = new THREE.Scene();
  scene.environment = env;
  scene.environmentIntensity = 0.35;
  scene.background = print(64, 512, (g) => {
    const s = g.createLinearGradient(0, 0, 0, 512);
    s.addColorStop(0, '#6f9fd0'); s.addColorStop(0.45, '#f2cfa0'); s.addColorStop(1, '#d9a66f');
    g.fillStyle = s; g.fillRect(0, 0, 64, 512);
  });
  scene.add(new THREE.HemisphereLight('#cfe4ff', '#a8794f', 0.9));
  const sun = new THREE.DirectionalLight('#ffc178', 2.6);
  sun.position.set(-14, 20, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {left: -span, right: span, top: span, bottom: -span, far: 70});
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  slab(scene, 90, 0.4, 70, ground, [0, -0.22, -5]);
  for (let x = -30; x <= 30; x += 2.6) tree(scene, M, [x, 0, -26 - (Math.abs(x * 7) % 4)], 1.9 + (Math.abs(x * 3) % 1.2));
  return scene;
};

/**
 * Frames a box inside the 9:16 safe area (fov 42). The distance is solved from the
 * box corners, so nothing listed in the box can be cropped left or right.
 */
const frameBox = (cam: THREE.PerspectiveCamera, box: THREE.Box3, yaw: number, pitch: number, zoom = 1) => {
  const c = box.getCenter(new THREE.Vector3());
  const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) =>
    new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z));
  cam.clearViewOffset();
  let lo = 3, hi = 200;
  for (let k = 0; k < 24; k++) {
    const d = (lo + hi) / 2;
    cam.position.copy(c).addScaledVector(dir, d); cam.lookAt(c); cam.updateMatrixWorld();
    const p = corners.map((v) => v.clone().project(cam));
    const w = Math.max(...p.map((v) => Math.abs(v.x)));
    const h = Math.max(...p.map((v) => v.y)) - Math.min(...p.map((v) => v.y));
    if (w > 0.93 || h > 1.24) lo = d; else hi = d;
  }
  cam.position.copy(c).addScaledVector(dir, hi * zoom); cam.lookAt(c); cam.updateMatrixWorld();
  const ys = corners.map((v) => v.clone().project(cam).y);
  const mid = (Math.max(...ys) + Math.min(...ys)) / 2;
  // shift so the content sits between the top HUD and the captions
  cam.setViewOffset(1080, 1920, 0, (0.06 - mid) * 960, 1080, 1920);
  cam.updateProjectionMatrix();
};
const box = (x: number, y0: number, y1: number, z0: number, z1: number) =>
  new THREE.Box3(new THREE.Vector3(-x, y0, z0), new THREE.Vector3(x, y1, z1));

/* ---------- Shot 1: crowded tiny college ---------- */
const shot1 = (M: Mats, env: THREE.Texture): Shot => {
  const scene = base(M, env);
  slab(scene, 8, 0.3, 7, M.wood, [0, 0.1, 0]);
  slab(scene, 8, 6.2, 0.3, M.plaster, [0, 3.3, -3.5]);
  slab(scene, 0.3, 6.2, 7, M.plaster, [-4, 3.3, 0]);
  slab(scene, 0.85, 6.5, 0.85, M.brick, [3.6, 3.4, -3.2]);
  slab(scene, 8.2, 0.28, 0.45, M.concrete, [0, 6.5, -3.45]);
  slab(scene, 0.45, 0.28, 7.2, M.concrete, [-4, 6.5, 0]);
  slab(scene, 7.8, 0.22, 0.06, M.darkWood, [0, 0.36, -3.32]);
  windowUnit(scene, M, 1.7, 1.7, [-2.2, 3.7, -3.34]);
  const chalk = print(1024, 512, (g) => {
    g.fillStyle = '#234237'; g.fillRect(0, 0, 1024, 512);
    text(g, 'SRI SMALL COLLEGE', 512, 140, 74, '#f1f0e6', 940);
    text(g, 'Admissions OPEN', 512, 270, 72, '#ffd56b');
    text(g, 'Seats: 100', 512, 395, 60, '#f1f0e6');
  });
  board(scene, 3.4, 1.7, chalk, [0.9, 3.6, -3.28], M.wood);
  // wall clock
  mesh(scene, new THREE.CylinderGeometry(0.45, 0.45, 0.1, 40), M.white, [0.9, 5.35, -3.3], [Math.PI / 2, 0, 0]);
  mesh(scene, new THREE.TorusGeometry(0.45, 0.05, 10, 40), M.dark, [0.9, 5.35, -3.24]);
  const hand = group(scene, [0.9, 5.35, -3.2]);
  rod(hand, [0, 0, 0], [0, 0.34, 0], 0.022, M.black);
  rod(scene, [0.9, 5.35, -3.2], [1.12, 5.35, -3.2], 0.028, M.black);
  // switchboard + framed art
  slab(scene, 0.55, 0.4, 0.08, M.white, [2.95, 2.1, -3.32]);
  for (let i = 0; i < 3; i++) slab(scene, 0.09, 0.17, 0.05, M.dark, [2.8 + i * 0.15, 2.1, -3.26]);
  const art = print(256, 320, (g) => {
    g.fillStyle = '#e9ddc4'; g.fillRect(0, 0, 256, 320);
    g.fillStyle = '#c9783f'; g.beginPath(); g.arc(128, 120, 55, 0, 7); g.fill();
    g.fillStyle = '#4d6b4a'; g.beginPath(); g.moveTo(0, 320); g.lineTo(90, 170); g.lineTo(180, 320); g.fill();
    g.fillStyle = '#2f4a5c'; g.beginPath(); g.moveTo(80, 320); g.lineTo(180, 150); g.lineTo(256, 320); g.fill();
  });
  const a = board(scene, 0.9, 1.15, art, [-3.8, 3.4, 0.2], undefined);
  a.rotation.y = Math.PI / 2;
  slab(scene, 1.7, 0.1, 0.8, M.wood, [-2.4, 1.3, -2.4]);
  for (const x of [-3.15, -1.65]) for (const z of [-2.7, -2.1]) rod(scene, [x, 0.25, z], [x, 1.3, z], 0.04, M.steel);
  bench(scene, M, [-2, 0.25, 0.2]); bench(scene, M, [1.8, 0.25, 0.2]);
  const R = rng(5);
  const crowd = Array.from({length: 66}, (_, i) => {
    const col = i % 11, row = Math.floor(i / 11);
    const x = -3.45 + col * 0.67 + R() * 0.2 - 0.1, z = -1.9 + row * 0.95 + R() * 0.3;
    return person(scene, M, i, [x, 0.25, z]);
  });
  const order = crowd.map((_, i) => i).sort((x, y) => ((x * 37) % 66) - ((y * 37) % 66));
  return {scene, update: (p, f, cam) => {
    order.forEach((idx, n) => {
      const k = ease(p, 0.04 + (n / 66) * 0.72, 0.12 + (n / 66) * 0.72);
      crowd[idx].visible = k > 0.001;
      crowd[idx].position.y = 0.25 + (1 - k) * 1.4 + Math.abs(Math.sin(f * 0.09 + idx)) * 0.03;
    });
    hand.rotation.z = -f * 0.05;
    frameBox(cam, box(4.2, 0, 6.7, -3.6, 3.5), 0.16 - p * 0.22, 0.34, 1.07 - p * 0.07);
  }};
};

/* ---------- Shot 2: academic block rises, FAIL sheets + coins ---------- */
const academicBlock = (M: Mats, parent: THREE.Object3D, width = 9) => {
  const floors: THREE.Group[] = [];
  for (let i = 0; i < 5; i++) {
    const g = group(parent, [0, i * 1.9, 0]);
    slab(g, width, 1.75, 3, i % 2 ? M.plaster : M.sand, [0, 0.95, -0.1]);
    slab(g, width + 0.4, 0.18, 3.5, M.concrete, [0, 1.85, 0]);
    for (const x of [-width / 2 + 0.25, -width / 6, width / 6, width / 2 - 0.25]) slab(g, 0.42, 1.85, 0.4, M.brick, [x, 0.95, 1.45]);
    for (const x of [-width / 3, 0, width / 3]) windowUnit(g, M, width * 0.2, 0.95, [x, 1, 1.42]);
    rod(g, [-width / 2, 0.55, 1.78], [width / 2, 0.55, 1.78], 0.03, M.dark);
    for (let x = -width / 2; x <= width / 2 + 0.01; x += width / 24) rod(g, [x, 0.04, 1.78], [x, 0.55, 1.78], 0.016, M.dark);
    floors.push(g);
  }
  return floors;
};

const shot2 = (M: Mats, env: THREE.Texture): Shot => {
  const scene = base(M, env);
  const floors = academicBlock(M, scene);
  const name = print(1024, 128, (g) => {g.fillStyle = '#4a2418'; g.fillRect(0, 0, 1024, 128); text(g, 'ACADEMIC BLOCK', 512, 68, 84, '#f6e3b4');});
  const roof = group(scene, [0, 9.6, 0]);
  board(roof, 5, 0.65, name, [0, 0.5, 1.6], M.dark);
  slab(roof, 9.4, 0.3, 0.2, M.concrete, [0, 0.12, 1.6]);
  for (const x of [-4.1, 4.1]) tree(scene, M, [x, 0, 2.6], 0.6);
  for (let i = 0; i < 9; i++) person(scene, M, i + 90, [-3.6 + i * 0.9, 0, 3 + (i % 3) * 0.3]).rotation.y = Math.PI;
  const R = rng(33);
  const sheet = new THREE.MeshBasicMaterial({map: examSheet(), color: '#e8e4da', toneMapped: false});
  const sheets = Array.from({length: 12}, (_, i) => ({m: mesh(scene, new THREE.PlaneGeometry(0.9, 1.2), sheet), x: -3.8 + ((i * 5) % 12) * 0.68, z: 3 + R() * 2, o: R(), s: 0.13 + R() * 0.05}));
  const face = new THREE.MeshStandardMaterial({map: coinFace(), metalness: 0.8, roughness: 0.25, emissive: '#5a3b00', emissiveIntensity: 0.4});
  const coinGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.09, 40);
  const coins = Array.from({length: 15}, (_, i) => {
    const g = group(scene);
    mesh(g, coinGeo, [M.gold, face, face], [0, 0, 0], [Math.PI / 2, Math.PI / 2, 0]);
    mesh(g, new THREE.TorusGeometry(0.34, 0.035, 8, 40), M.gold);
    return {g, x: -3.9 + ((i * 7) % 15) * 0.55, z: 2.6 + R() * 2.4, o: R(), s: 0.2 + R() * 0.08};
  });
  return {scene, update: (p, f, cam) => {
    floors.forEach((g, i) => {
      const k = ease(p, 0.02 + i * 0.12, 0.17 + i * 0.12);
      g.visible = k > 0.001;
      g.position.y = i * 1.9 - (1 - k) * 1.9;
      g.scale.y = Math.max(0.001, k);
    });
    const rk = ease(p, 0.62, 0.72);
    roof.visible = rk > 0.001; roof.scale.setScalar(Math.max(0.001, rk));
    frameBox(cam, box(4.7, 0, 10.7, -1.6, 2), 0.2 - p * 0.3, 0.12, 0.8 + 0.2 * ease(p, 0, 0.6));
    const t = f / 30, fall = (o: number, s: number) => 8.8 - (((o + t * s) % 1) * 8.5);
    sheets.forEach((s, i) => {
      s.m.visible = p > 0.3;
      s.m.position.set(s.x * 0.92 + Math.sin(t + i) * 0.15, fall(s.o, s.s), s.z);
      s.m.quaternion.copy(cam.quaternion); s.m.rotateZ(Math.sin(t * 1.7 + i) * 0.35);
    });
    coins.forEach((c, i) => {
      c.g.visible = p > 0.4;
      c.g.position.set(c.x * 0.92, fall(c.o, c.s), c.z);
      c.g.rotation.set(0, Math.sin(t * 4 + i) * 1.1, 0);
    });
  }};
};

/* ---------- Shot 3: split cutaway, 38°C vs 16°C ---------- */
const shot3 = (M: Mats, env: THREE.Texture): Shot => {
  const scene = base(M, env, M.paving, 12);
  const Y = 3.2, H = 7;
  slab(scene, 10.4, 0.35, 4.4, M.concrete, [0, Y - 0.2, 0]);
  slab(scene, 4.8, 0.08, 4.1, M.wood, [-2.6, Y, 0]);
  slab(scene, 4.8, 0.08, 4.1, M.darkWood, [2.6, Y, 0]);
  slab(scene, 4.8, H, 0.25, M.hotPlaster, [-2.6, Y + H / 2, -2.1]);
  slab(scene, 4.8, H, 0.25, M.coolPlaster, [2.6, Y + H / 2, -2.1]);
  for (const x of [-5.08, 5.08]) slab(scene, 0.22, H, 4.4, M.sand, [x, Y + H / 2, 0]);
  slab(scene, 0.42, H, 4.3, M.brick, [0, Y + H / 2, 0]);
  slab(scene, 10.4, 0.35, 4.4, M.concrete, [0, Y + H + 0.15, 0]);
  // plinth below the rooms, carrying the outdoor unit
  slab(scene, 10.2, Y - 0.35, 0.4, M.brick, [0, (Y - 0.35) / 2, -0.6]);
  const out = outdoorAC(scene, M, [3, 1.6, 0.35]);
  // temperature plates
  const plate = (s: string, label: string, bg: string) => print(512, 192, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, 512, 192);
    text(g, s, 256, 76, 100, '#fff'); text(g, label, 256, 156, 38, '#fff', 480);
  });
  board(scene, 2.2, 0.82, plate('38°C', 'CLASSROOM', '#c4621a'), [-2.6, Y + 6.3, -1.9], M.dark);
  board(scene, 2.2, 0.82, plate('16°C', 'PRINCIPAL CABIN', '#1f7fa8'), [2.6, Y + 6.3, -1.9], M.dark);
  // hot classroom
  const chalk = print(768, 432, (g) => {
    g.fillStyle = '#234237'; g.fillRect(0, 0, 768, 432);
    text(g, 'Unit 1: Thermodynamics', 384, 110, 54, '#f1f0e6', 700);
    text(g, 'Heat → Students', 384, 230, 60, '#ffd56b');
    text(g, 'Cool → Principal', 384, 340, 60, '#9fdcff');
  });
  board(scene, 2.9, 1.63, chalk, [-2.6, Y + 3.3, -1.92], M.wood);
  const rotor = fan(scene, M, [-2.6, Y + H - 0.05, 0], 1.6);
  for (const [x, z] of [[-3.7, -0.5], [-1.5, -0.5], [-3.7, 1.1], [-1.5, 1.1]] as const) {
    bench(scene, M, [x, Y + 0.04, z], 1.5);
    person(scene, M, Math.round(x * 9 + z * 5) + 200, [x, Y - 0.2, z + 0.55]).rotation.y = Math.PI;
  }
  const heatMat = new THREE.MeshBasicMaterial({color: '#ff7a1f', transparent: true, opacity: 0.55, depthWrite: false});
  const heat = Array.from({length: 7}, (_, i) => {
    const pts = Array.from({length: 6}, (_, k) => [Math.sin(k * 2) * 0.1, k * 0.22, 0] as [number, number, number]);
    const m = pipe(scene, pts, 0.022, heatMat); m.castShadow = false;
    m.position.x = -4.5 + i * 0.62; m.position.z = 1.6;
    return m;
  });
  // cool cabin
  const unit = splitAC(scene, M, [2.6, Y + 4.7, -1.72]);
  const frost = group(scene, [3.9, Y + 0.05, -1.3]);
  slab(frost, 1.5, 3, 0.05, M.frost, [0, 1.6, 0]);
  for (const x of [-0.77, 0, 0.77]) slab(frost, 0.07, 3.15, 0.1, M.alu, [x, 1.58, 0]);
  for (const y of [0.05, 3.15]) slab(frost, 1.6, 0.08, 0.1, M.alu, [0, y, 0]);
  // leather executive chair + principal
  const chair = group(scene, [2.2, Y + 0.05, -0.45]);
  slab(chair, 1.05, 1.7, 0.25, M.leather, [0, 1.7, -0.35], 0.12);
  slab(chair, 1, 0.22, 0.85, M.leather, [0, 0.85, 0], 0.1);
  for (const x of [-0.55, 0.55]) slab(chair, 0.16, 0.12, 0.7, M.leather, [x, 1.2, 0]);
  rod(chair, [0, 0.1, 0], [0, 0.8, 0], 0.08, M.steel);
  for (let i = 0; i < 5; i++) rod(chair, [0, 0.15, 0], [Math.cos(i * 1.26) * 0.55, 0.06, Math.sin(i * 1.26) * 0.55], 0.05, M.dark);
  person(chair, M, 301, [0, 0.45, 0.05]);
  slab(scene, 3, 0.08, 1.15, M.glass, [2.4, Y + 1.3, 0.8]);
  for (const x of [1.05, 3.75]) for (const z of [0.35, 1.25]) rod(scene, [x, Y, z], [x, Y + 1.3, z], 0.05, M.alu);
  slab(scene, 0.75, 0.5, 0.05, M.dark, [3.2, Y + 1.62, 0.7]);
  slab(scene, 0.5, 0.04, 0.35, M.white, [1.6, Y + 1.36, 0.9]);
  // copper lines through an insulated sleeve in the brick wall, then down to the compressor
  for (const [dy, z] of [[0, -1.45], [-0.22, -1.2]] as const) {
    pipe(scene, [[1.4, Y + 4.55 + dy, z - 0.3], [0.9, Y + 4.4 + dy, z], [0, Y + 4.4 + dy, z], [-0.55, Y + 4.4 + dy, z], [-0.55, Y + 2 + dy, z]], 0.055, M.copper);
    pipe(scene, [[1.4, Y + 4.55 + dy, z - 0.3], [2, Y + 4 + dy, -1.85], [4.6 + dy, Y + 3.7 + dy, -1.85], [4.6 + dy, Y - 0.5, -1], [4.6 + dy, 2.2, 0.3], [4.25, 1.8 + dy, 0.4]], 0.05, M.copper);
    mesh(scene, new THREE.CylinderGeometry(0.13, 0.13, 0.56, 20), M.foam, [0, Y + 4.4 + dy, z], [0, 0, Math.PI / 2]);
  }
  for (let i = 0; i < 26; i++) slab(scene, 0.012, 0.5, 0.2, M.alu, [-0.75 + (i % 13) * 0.035, Y + 1.7 + Math.floor(i / 13) * -0.55, -1.32], 0.003);
  const mistTex = print(128, 128, (g) => {
    const s = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    s.addColorStop(0, 'rgba(220,248,255,0.9)'); s.addColorStop(1, 'rgba(220,248,255,0)');
    g.fillStyle = s; g.fillRect(0, 0, 128, 128);
  });
  const mist = Array.from({length: 24}, () => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({map: mistTex, transparent: true, depthWrite: false}));
    scene.add(s); return s;
  });
  const warm = new THREE.PointLight('#ff8a2a', 18, 7, 1.6); warm.position.set(-2.6, Y + 4.5, 1.4);
  const cool = new THREE.PointLight('#8fd4ff', 22, 7, 1.6); cool.position.set(2.6, Y + 4.2, 1.2);
  scene.add(warm, cool);
  return {scene, update: (p, f, cam) => {
    const t = f / 30;
    rotor.rotation.y = t * 9;
    out.rotor.rotation.z = -t * 14;
    heat.forEach((m, i) => {
      m.position.y = Y + 0.6 + ((t * 0.5 + i * 0.29) % 1.8);
      m.position.x = -4.5 + i * 0.62 + Math.sin(t * 2 + i) * 0.08;
    });
    mist.forEach((s, i) => {
      const k = (t * 0.45 + i / 24) % 1;
      s.position.set(unit.position.x - 0.9 + (i % 7) * 0.3, unit.position.y - 0.45 - k * 1.7, -1.4 + k * 1.1);
      s.scale.setScalar(0.3 + k * 0.8);
      s.material.opacity = 0.4 * Math.sin(k * Math.PI);
    });
    frameBox(cam, box(5.25, 0, Y + H + 0.35, -2.2, 2.2), 0, 0.11, 1.06 - ease(p, 0, 1) * 0.06);
  }};
};

/* ---------- Campus (shots 4 and 5) ---------- */
const campus = (M: Mats, scene: THREE.Scene, trees = true) => {
  for (const x of [-3.7, 3.7]) {
    slab(scene, 1.25, 5.6, 1.25, M.brick, [x, 2.8, 0]);
    slab(scene, 1.55, 0.4, 1.55, M.sand, [x, 0.2, 0]);
    slab(scene, 1.55, 0.3, 1.55, M.sand, [x, 5.75, 0]);
    mesh(scene, new THREE.SphereGeometry(0.32, 24, 16), M.gold, [x, 7.55, 0]);
  }
  slab(scene, 8.7, 1.35, 1, M.sand, [0, 6.55, 0]);
  mesh(scene, new THREE.TorusGeometry(3.1, 0.24, 12, 48, Math.PI), M.brick, [0, 2.8, 0]).scale.y = 0.85;
  const sign = print(1536, 192, (g) => {
    g.fillStyle = '#5a1f17'; g.fillRect(0, 0, 1536, 192);
    g.strokeStyle = '#e8c064'; g.lineWidth = 8; g.strokeRect(14, 14, 1508, 164);
    text(g, 'MEGA UNIVERSITY', 768, 102, 130, '#ffe7a8', 1400, 900);
  });
  board(scene, 7.8, 0.98, sign, [0, 6.55, 0.54]);
  const back = group(scene, [0, 0, -7]);
  academicBlock(M, back, 11);
  if (trees) for (const x of [-6.6, -5.4, 5.4, 6.6]) tree(scene, M, [x, 0, Math.abs(x) > 6 ? -2.5 : 0.3], 1.15);
};

const shot4 = (M: Mats, env: THREE.Texture): Shot => {
  const scene = base(M, env, M.grass, 17);
  campus(M, scene);
  slab(scene, 5, 0.06, 8, M.paving, [0, 0.01, 0]);
  slab(scene, 80, 0.08, 4.2, M.asphalt, [0, 0.03, 6]);
  for (let x = -24; x <= 24; x += 2) slab(scene, 1, 0.02, 0.12, M.white, [x, 0.08, 6], 0.005);
  for (const z of [3.8, 8.2]) slab(scene, 80, 0.22, 0.25, M.concrete, [0, 0.1, z]);
  const b = bus(scene, M);
  // students stay on the campus side of the kerb; the bus keeps to the near lane
  const walkers = Array.from({length: 14}, (_, i) => person(scene, M, i + 400, [(i % 2 ? 1 : -1) * (0.5 + (i % 4) * 0.55), 0.05, -1 + (i % 7) * 0.6]));
  return {scene, update: (p, f, cam) => {
    b.position.set(interpolate(p, [0, 1], [-3.2, 2.6]), 0, 7.05);
    b.children.filter((c) => c.name === 'wheel').forEach((w) => (w.rotation.z = -b.position.x / 0.44));
    walkers.forEach((w, i) => (w.position.y = 0.05 + Math.abs(Math.sin(f * 0.12 + i)) * 0.05));
    frameBox(cam, box(5.7, 0, 9.9, -5.5, 8), 0, 0.3, 1.1 - ease(p, 0, 1) * 0.08);
  }};
};

const shot5 = (M: Mats, env: THREE.Texture): Shot => {
  const scene = base(M, env, M.paving, 14);
  campus(M, scene, false);
  const g = group(scene, [0, 0, 14]);
  const grad = person(g, M, 512, [0, 0, 0]);
  grad.scale.setScalar(1.9);
  const gown = new THREE.MeshStandardMaterial({color: '#141418', roughness: 0.75});
  mesh(g, new THREE.CylinderGeometry(0.34, 0.66, 1.75, 24, 1), gown, [0, 1.25, 0]).scale.z = 0.7;
  for (const s of [-1, 1]) rod(g, [s * 0.45, 2.2, 0], [s * 0.82, 2.0, 0.55], 0.11, gown);
  mesh(g, new THREE.CylinderGeometry(0.26, 0.29, 0.18, 24), gown, [0, 2.93, 0]);
  slab(g, 0.85, 0.06, 0.85, gown, [0, 3.05, 0], 0.02).rotation.y = 0.4;
  rod(g, [0, 3.1, 0], [0.42, 3.08, 0.2], 0.012, M.gold);
  rod(g, [0.42, 3.08, 0.2], [0.44, 2.72, 0.2], 0.03, M.gold);
  const cert = print(1024, 720, (c) => {
    c.fillStyle = '#fffdf5'; c.fillRect(0, 0, 1024, 720);
    c.strokeStyle = '#b08a2e'; c.lineWidth = 18; c.strokeRect(28, 28, 968, 664);
    text(c, 'TRANSFER CERTIFICATE', 512, 115, 54, '#2a2a2a', 900);
    text(c, 'TC', 512, 285, 210, '#1b2a4a', 900, 900);
    text(c, '4 SUPPLIES', 512, 480, 128, '#c8101c', 900, 900);
    text(c, 'PENDING', 512, 615, 110, '#c8101c', 900, 900);
  });
  const paper = board(g, 2.1, 1.48, cert, [0, 1.6, 0.75]);
  for (const s of [-1, 1]) mesh(g, new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshStandardMaterial({color: '#b97d55'}), [s * 1.06, 1.85, 0.77]);
  return {scene, update: (p, _f, cam) => {
    const k = ease(p, 0.02, 0.25);
    paper.position.y = 1.2 + 0.4 * k;
    frameBox(cam, new THREE.Box3(new THREE.Vector3(-1.45, 0, 13.6), new THREE.Vector3(1.45, 3.4, 14.8)), 0, 0.04, 1.12 - ease(p, 0, 1) * 0.1);
  }};
};

const builders = [shot1, shot2, shot3, shot4, shot5];

export const UniversityScene: React.FC = () => {
  const frame = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const [fontsReady, setFonts] = useState(false);
  const [handle] = useState(() => delayRender('fonts'));
  const gl = useRef<{r: THREE.WebGLRenderer; M: Mats; env: THREE.Texture; cam: THREE.PerspectiveCamera; shots: Shot[]} | null>(null);

  useEffect(() => {
    Promise.all(['500', '800'].map((w) => document.fonts.load(`${w} 40px 'Noto Sans Telugu'`, 'తెలుగు Ab'))).then(() => setFonts(true));
  }, []);

  useLayoutEffect(() => {
    if (!fontsReady || !ref.current) return;
    if (!gl.current) {
      const r = new THREE.WebGLRenderer({canvas: ref.current, antialias: true, preserveDrawingBuffer: true});
      r.setPixelRatio(1); r.setSize(width, height, false);
      r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
      r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 0.95;
      const pm = new THREE.PMREMGenerator(r);
      const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
      gl.current = {r, M: makeMaterials(), env, cam: new THREE.PerspectiveCamera(42, width / height, 0.1, 300), shots: []};
    }
    const s = gl.current;
    const i = SHOTS.findIndex((x) => frame >= x.from && frame < x.to);
    const def = SHOTS[i];
    s.shots[i] ??= builders[i](s.M, s.env);
    s.shots[i].update((frame - def.from) / (def.to - def.from - 1), frame, s.cam);
    s.r.render(s.shots[i].scene, s.cam);
    continueRender(handle);
  }, [frame, fontsReady, width, height, handle]);

  const i = SHOTS.findIndex((x) => frame >= x.from && frame < x.to);
  const fade = interpolate(frame - SHOTS[i].from, [0, 8], [i === 0 ? 0 : 1, 0], clamp);
  return (
    <div style={{width, height, position: 'relative', background: '#d9a66f'}}>
      <canvas ref={ref} width={width} height={height} style={{width, height}} />
      <div style={{position: 'absolute', inset: 0, background: '#fff1d6', opacity: fade}} />
      {fontsReady && <Overlay />}
    </div>
  );
};
