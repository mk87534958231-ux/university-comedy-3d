import React, { useEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createPBRSet } from "./textures";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

function makeStudent(shirtHex: number, skinHex: number, pantsHex: number): THREE.Group {
  const g = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.65 });
  const pants = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.9 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x1e1915, roughness: 0.9 });
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x2f3640, roughness: 0.8 });

  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.16), pants);
  leftLeg.position.set(-0.1, 0.36, 0);
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.1;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), shirt);
  torso.position.y = 1.0;

  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.38, 0.14), bagMat);
  bag.position.set(0, 1.0, -0.18);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 16), skin);
  head.position.y = 1.48;
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.178, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
    hair
  );
  hairCap.position.y = 1.5;

  [leftLeg, rightLeg, torso, bag, head, hairCap].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  return g;
}

function makeTree(x: number, z: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.24, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.95 })
  );
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  g.add(trunk);

  const leafShades = [0x355e3b, 0x3e6b43, 0x4f7942];
  const offsets = [
    [0, 2.7, 0, 1.1],
    [0.65, 2.35, 0.35, 0.78],
    [-0.6, 2.45, -0.3, 0.82],
    [0.15, 3.25, -0.25, 0.72],
  ];
  offsets.forEach(([ox, oy, oz, r], i) => {
    const c = new THREE.Mesh(
      new THREE.IcosahedronGeometry(r, 2),
      new THREE.MeshStandardMaterial({ color: leafShades[i % 3], roughness: 0.85 })
    );
    c.position.set(ox, oy, oz);
    c.castShadow = true;
    c.receiveShadow = true;
    g.add(c);
  });
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  return g;
}

function makeBus(x: number, z: number): THREE.Group {
  const bus = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 2.0, 2.1),
    new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.42, metalness: 0.15 })
  );
  body.position.y = 1.45;
  body.castShadow = true;
  body.receiveShadow = true;
  bus.add(body);

  const stripe = new THREE.Mesh(
    new THREE.BoxGeometry(5.64, 0.24, 2.14),
    new THREE.MeshStandardMaterial({ color: 0x1b365d, roughness: 0.5 })
  );
  stripe.position.y = 0.9;
  bus.add(stripe);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x203547,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1,
  });
  for (let i = -2; i <= 2; i++) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.65, 2.15), glassMat);
    w.position.set(i * 1.0, 1.82, 0);
    bus.add(w);
  }

  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xc8ccd2, metalness: 0.7, roughness: 0.3 });
  [-1.7, 1.7].forEach((wx) => {
    [-1.08, 1.08].forEach((wz) => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.3, 18), wheelMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(wx, 0.46, wz);
      tire.castShadow = true;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.32, 12), rimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.set(wx, 0.46, wz);
      bus.add(tire, rim);
    });
  });

  bus.position.set(x, 0, z);
  return bus;
}

export const UniversityScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const engine = useMemo(() => {
    const pbr = createPBRSet();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xcde2f2);
    scene.fog = new THREE.Fog(0xd8e5ef, 42, 130);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 220);

    // Golden-hour lighting
    const hemi = new THREE.HemisphereLight(0xdceeff, 0x7b6a56, 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff0d4, 2.6);
    sun.position.set(22, 34, 26);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 110;
    sun.shadow.camera.left = -35;
    sun.shadow.camera.right = 35;
    sun.shadow.camera.top = 35;
    sun.shadow.camera.bottom = -35;
    sun.shadow.bias = -0.0005;
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0xaad0ff, 0.7);
    rim.position.set(-20, 14, -18);
    scene.add(rim);

    // Ground
    const grass = new THREE.Mesh(
      new THREE.PlaneGeometry(140, 140),
      new THREE.MeshStandardMaterial({ map: pbr.grassMap, roughness: 0.95 })
    );
    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;
    scene.add(grass);

    // Asphalt road + concrete curbs
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 110),
      new THREE.MeshStandardMaterial({
        map: pbr.asphaltMap,
        bumpMap: pbr.asphaltBump,
        bumpScale: 0.04,
        roughness: 0.88,
      })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.02, 18);
    road.receiveShadow = true;
    scene.add(road);

    const plaza = new THREE.Mesh(
      new THREE.BoxGeometry(34, 0.14, 26),
      new THREE.MeshStandardMaterial({
        map: pbr.stuccoMap,
        bumpMap: pbr.stuccoBump,
        bumpScale: 0.02,
        roughness: 0.85,
      })
    );
    plaza.position.set(0, 0.07, -4);
    plaza.receiveShadow = true;
    scene.add(plaza);

    // Shared PBR Materials
    const stuccoMat = new THREE.MeshStandardMaterial({
      map: pbr.stuccoMap,
      bumpMap: pbr.stuccoBump,
      bumpScale: 0.05,
      roughness: 0.82,
    });
    const brickMat = new THREE.MeshStandardMaterial({
      map: pbr.brickMap,
      bumpMap: pbr.brickBump,
      bumpScale: 0.08,
      roughness: 0.88,
    });
    const darkMetal = new THREE.MeshStandardMaterial({
      color: 0x2c333c,
      metalness: 0.6,
      roughness: 0.35,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x99c8e8,
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });

    // === SHOT 1: TINY COLLEGE ===
    const tinyCollege = new THREE.Group();
    const tinyBody = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.6, 5.2), stuccoMat);
    tinyBody.position.y = 1.94;
    tinyBody.castShadow = true;
    tinyBody.receiveShadow = true;
    tinyCollege.add(tinyBody);

    const tinyRoof = new THREE.Mesh(
      new THREE.ConeGeometry(5.8, 2.2, 4),
      new THREE.MeshStandardMaterial({
        map: pbr.tileRoofMap,
        bumpMap: pbr.tileRoofBump,
        bumpScale: 0.08,
        roughness: 0.78,
      })
    );
    tinyRoof.rotation.y = Math.PI / 4;
    tinyRoof.position.y = 4.82;
    tinyRoof.castShadow = true;
    tinyCollege.add(tinyRoof);

    const tinySign = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 0.9, 0.16),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("TINY COLLEGE", "#1e293b", "#f8fafc", "#d4af37"),
        roughness: 0.4,
      })
    );
    tinySign.position.set(0, 3.1, 2.68);
    tinyCollege.add(tinySign);

    const tinyDoor = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.2, 0.16),
      new THREE.MeshStandardMaterial({ map: pbr.woodMap, roughness: 0.7 })
    );
    tinyDoor.position.set(0, 1.15, 2.62);
    tinyCollege.add(tinyDoor);
    tinyCollege.position.set(0, 0, -4);
    scene.add(tinyCollege);

    // === SHOT 2: 5-FLOOR ACADEMIC BLOCK ===
    const academicBlock = new THREE.Group();
    const floors: THREE.Group[] = [];
    for (let f = 0; f < 5; f++) {
      const fl = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(16, 2.6, 8.6), stuccoMat);
      slab.castShadow = true;
      slab.receiveShadow = true;
      fl.add(slab);

      const ledge = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.24, 9.2), brickMat);
      ledge.position.y = -1.2;
      ledge.castShadow = true;
      fl.add(ledge);

      const chajja = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.16, 0.9), darkMetal);
      chajja.position.set(0, 0.95, 4.6);
      fl.add(chajja);

      for (let w = -3; w <= 3; w++) {
        const frameM = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.35, 0.16), darkMetal);
        frameM.position.set(w * 2.1, 0.1, 4.32);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.15, 0.2), glassMat);
        pane.position.set(w * 2.1, 0.1, 4.34);
        fl.add(frameM, pane);
      }
      fl.position.y = 1.44 + f * 2.62;
      fl.visible = false;
      floors.push(fl);
      academicBlock.add(fl);
    }

    const acadSign = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 1.3, 0.25),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("ACADEMIC BLOCK", "#1b365d", "#ffffff", "#e0a92b"),
        roughness: 0.35,
      })
    );
    acadSign.position.set(0, 14.3, 4.2);
    academicBlock.add(acadSign);
    academicBlock.position.set(0, 0, -6.5);
    scene.add(academicBlock);

    // === SHOT 3: GLASS LIBRARY + SPLIT CLASSROOM/PRINCIPAL CABIN ===
    const campusExtras = new THREE.Group();

    // Glass Library (Left)
    const lib = new THREE.Group();
    const libFrame = new THREE.Mesh(new THREE.BoxGeometry(7.6, 5.4, 6.6), darkMetal);
    libFrame.position.y = 2.8;
    libFrame.visible = false;
    const libGlass = new THREE.Mesh(new THREE.BoxGeometry(7.4, 5.2, 6.4), glassMat);
    libGlass.position.y = 2.8;
    lib.add(libGlass);
    // Bookshelves visible inside!
    for (let s = -2; s <= 2; s++) {
      const shelf = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 3.8, 4.4),
        new THREE.MeshStandardMaterial({ map: pbr.woodMap, roughness: 0.75 })
      );
      shelf.position.set(s * 1.25, 2.0, -0.4);
      lib.add(shelf);
    }
    const libRoof = new THREE.Mesh(new THREE.BoxGeometry(8.0, 0.45, 7.0), darkMetal);
    libRoof.position.y = 5.55;
    libRoof.castShadow = true;
    lib.add(libRoof);
    const libSign = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 1.0, 0.2),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("GLASS LIBRARY", "#0f3d5e", "#e0f2fe", "#7dd3fc"),
      })
    );
    libSign.position.set(0, 6.1, 3.3);
    lib.add(libSign);
    lib.position.set(-12.5, 0, -3.5);
    campusExtras.add(lib);

    // Split Classroom (38°C Fan) vs Principal Cabin (16°C AC)
    const splitBox = new THREE.Group();
    const roomFloor = new THREE.Mesh(
      new THREE.BoxGeometry(10.8, 0.25, 4.4),
      new THREE.MeshStandardMaterial({ map: pbr.woodMap, roughness: 0.75 })
    );
    roomFloor.position.y = 0.2;
    roomFloor.receiveShadow = true;
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.8, 4.2, 0.28), stuccoMat);
    backWall.position.set(0, 2.2, -2.0);
    const divider = new THREE.Mesh(new THREE.BoxGeometry(0.28, 4.2, 4.4), brickMat);
    divider.position.set(0, 2.2, 0);
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.26, 4.6), darkMetal);
    ceiling.position.set(0, 4.3, 0);
    splitBox.add(roomFloor, backWall, divider, ceiling);

    // Fan (left classroom)
    const fanHub = new THREE.Group();
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.22), darkMetal);
      blade.rotation.y = (i * Math.PI * 2) / 3;
      blade.position.set(Math.cos((i * Math.PI * 2) / 3) * 0.75, 0, -Math.sin((i * Math.PI * 2) / 3) * 0.75);
      fanHub.add(blade);
    }
    fanHub.position.set(-2.7, 3.7, 0);
    splitBox.add(fanHub);

    // Wooden bench in classroom
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.55, 0.9),
      new THREE.MeshStandardMaterial({ map: pbr.woodMap, roughness: 0.7 })
    );
    bench.position.set(-2.7, 0.6, 0.3);
    bench.castShadow = true;
    splitBox.add(bench);

    // AC Indoor + Outdoor Unit (right Principal Cabin)
    const acIndoor = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.55, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 })
    );
    acIndoor.position.set(2.7, 3.3, -1.65);
    const acOutdoor = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 1.0, 0.65),
      new THREE.MeshStandardMaterial({ color: 0xd4d8dd, roughness: 0.45, metalness: 0.35 })
    );
    acOutdoor.position.set(6.05, 2.5, -0.5);
    const cabinSign = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.85, 0.16),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("PRINCIPAL • 16°C AC", "#0c4a6e", "#7dd3fc", "#38bdf8"),
      })
    );
    cabinSign.position.set(2.7, 4.7, 2.1);
    const classSign = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.85, 0.16),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("CLASS • 38°C FAN", "#7c2d12", "#fed7aa", "#fb923c"),
      })
    );
    classSign.position.set(-2.7, 4.7, 2.1);
    splitBox.add(acIndoor, acOutdoor, cabinSign, classSign);
    splitBox.position.set(0, 0, 2.5);
    campusExtras.add(splitBox);

    // Auditorium (Right)
    const audi = new THREE.Mesh(new THREE.BoxGeometry(9.2, 6.2, 7.6), brickMat);
    audi.position.set(13.2, 3.1, -3.5);
    audi.castShadow = true;
    const audiSign = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 1.1, 0.2),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("AUDITORIUM", "#4c1d95", "#f5f3ff", "#c4b5fd"),
      })
    );
    audiSign.position.set(13.2, 6.8, 0.4);
    campusExtras.add(audi, audiSign);

    scene.add(campusExtras);

    // === SHOT 4: BRICK GATE ARCH + BUSES ===
    const gate = new THREE.Group();
    const pLeft = new THREE.Mesh(new THREE.BoxGeometry(1.9, 6.6, 1.9), brickMat);
    pLeft.position.set(-5.2, 3.3, 13.5);
    pLeft.castShadow = true;
    const pRight = pLeft.clone();
    pRight.position.x = 5.2;
    const beam = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.6, 2.2), stuccoMat);
    beam.position.set(0, 6.8, 13.5);
    beam.castShadow = true;
    const gateSign = new THREE.Mesh(
      new THREE.BoxGeometry(9.2, 1.3, 0.22),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("MEGA UNIVERSITY", "#1b365d", "#ffffff", "#e0a92b"),
      })
    );
    gateSign.position.set(0, 6.8, 14.65);
    gate.add(pLeft, pRight, beam, gateSign);
    scene.add(gate);

    const bus1 = makeBus(-1.8, 22);
    const bus2 = makeBus(1.8, 30);
    scene.add(bus1, bus2);

    // Trees around campus
    scene.add(
      makeTree(-10, 6, 1.05),
      makeTree(10, 6, 1.1),
      makeTree(-11.5, 13, 0.95),
      makeTree(11.5, 13, 1.0),
      makeTree(-18, -8, 1.3),
      makeTree(18, -8, 1.25)
    );

    // Grounded Student Crowd
    const shirts = [0x3b5978, 0x6b705c, 0x8b4a4a, 0x5d6d7e, 0x9c6644, 0x3d5a80];
    const skins = [0xc68642, 0xb5743c, 0xd49a6a];
    const crowd: THREE.Group[] = [];
    for (let i = 0; i < 65; i++) {
      const s = makeStudent(shirts[i % shirts.length], skins[i % skins.length], i % 2 === 0 ? 0x26292e : 0x364152);
      const col = (i % 10) - 4.5;
      const row = Math.floor(i / 10);
      s.position.set(col * 1.45 + Math.sin(i * 2.1) * 0.25, 0, 5.5 + row * 1.35 + Math.cos(i * 1.7) * 0.2);
      s.rotation.y = Math.PI;
      crowd.push(s);
      scene.add(s);
    }

    // Falling FAIL Sheets + Gold Rupee Coins (Shot 2)
    const fxGroup = new THREE.Group();
    const failGeo = new THREE.PlaneGeometry(1.4, 1.8);
    const failMat = new THREE.MeshStandardMaterial({
      map: pbr.failSheetMap,
      side: THREE.DoubleSide,
      roughness: 0.7,
    });
    const fails: THREE.Mesh[] = [];
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(failGeo, failMat);
      fails.push(m);
      fxGroup.add(m);
    }
    const coinGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.14, 24);
    const coinMat = new THREE.MeshStandardMaterial({
      map: pbr.coinMap,
      metalness: 0.85,
      roughness: 0.22,
    });
    const coins: THREE.Mesh[] = [];
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(coinGeo, coinMat);
      m.rotation.x = Math.PI / 2;
      coins.push(m);
      fxGroup.add(m);
    }
    scene.add(fxGroup);

    // Hero Graduate with TC Card (Shot 5)
    const hero = makeStudent(0x181c24, 0xc68642, 0x181c24);
    hero.scale.setScalar(1.35);
    const tcMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.55),
      new THREE.MeshStandardMaterial({ map: pbr.tcCardMap, side: THREE.DoubleSide, roughness: 0.4 })
    );
    tcMesh.position.set(0.7, 1.35, 0.38);
    hero.add(tcMesh);
    hero.visible = false;
    scene.add(hero);

    return {
      scene,
      camera,
      tinyCollege,
      academicBlock,
      floors,
      campusExtras,
      splitBox,
      fanHub,
      gate,
      bus1,
      bus2,
      crowd,
      fxGroup,
      fails,
      coins,
      hero,
    };
  }, [width, height]);

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const pmrem = new THREE.PMREMGenerator(renderer);
    engine.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    rendererRef.current = renderer;

    return () => {
      pmrem.dispose();
      renderer.dispose();
    };
  }, [engine, width, height]);

  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;

    const {
      scene,
      camera,
      tinyCollege,
      academicBlock,
      floors,
      campusExtras,
      splitBox,
      fanHub,
      gate,
      bus1,
      bus2,
      crowd,
      fxGroup,
      fails,
      coins,
      hero,
    } = engine;

    // Reset visibility by shot
    const s1 = t < 16.5;
    const s2 = t >= 16.5 && t < 33.5;
    const s3 = t >= 33.5 && t < 47.0;
    const s4 = t >= 47.0 && t < 60.5;
    const s5 = t >= 60.5;

    tinyCollege.visible = s1;
    academicBlock.visible = !s1;
    floors.forEach((fl, idx) => {
      const p = clamp01((t - (19.0 + idx * 2.1)) / 1.4);
      fl.visible = !s1 && (s3 || s4 || s5 || p > 0.01);
      const scaleY = s2 ? easeOut(p) : 1;
      fl.scale.set(1, Math.max(0.01, scaleY), 1);
    });

    campusExtras.visible = s3 || s4 || s5;
    splitBox.visible = s3;
    fanHub.rotation.y = t * 14;
    gate.visible = s4 || s5;
    bus1.visible = s4 || s5;
    bus2.visible = s4 || s5;
    bus1.position.z = s4 ? 26 - (t - 47) * 1.1 : 17;
    bus2.position.z = s4 ? 33 - (t - 47) * 0.85 : 22;

    // Crowd motion
    crowd.forEach((st, i) => {
      const showLimit = s1 ? Math.floor(8 + easeOut(t / 12) * 57) : 65;
      st.visible = !s3 && !s5 && i < showLimit;
      st.position.y = Math.abs(Math.sin(t * 4.2 + i)) * 0.08;
    });

    // FX Sheets & Coins (Shot 2)
    fxGroup.visible = s2;
    if (s2) {
      const lt = t - 16.5;
      fails.forEach((f, i) => {
        const y = 16 - ((lt * 3.8 + i * 1.7) % 15);
        f.position.set(Math.sin(i * 3.1) * 6.5, y, 2.5 + Math.cos(i * 2.4) * 2.5);
        f.rotation.set(lt * 1.4 + i, lt * 0.9, i * 0.4);
      });
      coins.forEach((c, i) => {
        const y = 18 - ((lt * 4.5 + i * 1.4) % 17);
        c.position.set(Math.cos(i * 2.2) * 7.2, y, 1.5 + Math.sin(i * 1.9) * 2.8);
        c.rotation.z = lt * 3.5 + i;
      });
    }

    // Hero Graduate (Shot 5)
    hero.visible = s5;
    if (s5) {
      const lt = t - 60.5;
      hero.position.set(0, Math.abs(Math.sin(lt * 5)) * 0.08, 12.2 + lt * 0.45);
      hero.rotation.y = 0;
    }

    // Smooth Cinematic Camera Paths
    if (s1) {
      const k = easeOut(t / 16.5);
      camera.position.set(Math.sin(k * 0.6) * 5.5, 6.2 + k * 4.8, 16.5 + k * 8.5);
      camera.lookAt(0, 2.4, -1.5);
    } else if (s2) {
      const k = easeOut((t - 16.5) / 17.0);
      camera.position.set(-4.5 + k * 9.0, 6.5 + k * 5.2, 22.0);
      camera.lookAt(0, 5.5 + k * 2.5, -5.5);
    } else if (s3) {
      const k = (t - 33.5) / 13.5;
      if (k < 0.48) {
        camera.position.set(-14.5 + k * 8, 5.0, 12.5);
        camera.lookAt(-12.0, 3.0, -3.5);
      } else {
        camera.position.set(Math.sin(k * 2) * 1.6, 3.6, 13.2);
        camera.lookAt(0, 2.2, 2.0);
      }
    } else if (s4) {
      const k = easeOut((t - 47.0) / 13.5);
      camera.position.set(9.5 - k * 5.5, 11.5 - k * 3.0, 31.0 - k * 4.0);
      camera.lookAt(0, 3.5, 4.0);
    } else {
      const k = easeOut((t - 60.5) / 11.5);
      camera.position.set(Math.sin(k * 1.2) * 1.6, 3.2 + k * 1.4, 21.5 + k * 4.5);
      camera.lookAt(0, 2.2, 13.5);
    }

    renderer.render(scene, camera);
  }, [engine, t]);

  // Dynamic HUD + Clean Telugu-English Captions (zero overlap!)
  const studentCount = Math.min(10000, Math.round(100 + easeOut(t / 11.5) * 9900));
  let shotTitle = "SHOT 1 • 100 → 10,000 STUDENTS";
  let captionBefore = "Chinna college lo 100 students... sudden ga 10,000 osthe ";
  let captionHot = "funds levu!";
  let captionAfter = "";
  let badge = `${studentCount.toLocaleString()} STUDENTS`;

  if (t >= 16.5 && t < 33.5) {
    shotTitle = "SHOT 2 • FAIL EVERYONE → SUPPLY FEE";
    captionBefore = "Toppers tho saha andarni ";
    captionHot = "fail chesi";
    captionAfter = "... supply fee tho floors kattandi!";
    badge = "SUPPLY FEE ₹₹₹";
  } else if (t >= 33.5 && t < 47.0) {
    shotTitle = "SHOT 3 • REVALUATION → LABS & AC CABIN";
    captionBefore = "Revaluation fee tho labs & library... ";
    captionHot = "AC matram";
    captionAfter = " principal cabin ke!";
    badge = "CLASS 38°C vs CABIN 16°C";
  } else if (t >= 47.0 && t < 60.5) {
    shotTitle = "SHOT 4 • 75% ATTENDANCE → MEGA CAMPUS";
    captionBefore = "75% attendance fine tho ";
    captionHot = "auditorium, buses & gate";
    captionAfter = " kattandi!";
    badge = "CONDONATION FINE";
  } else if (t >= 60.5) {
    shotTitle = "SHOT 5 • TC + 4 PENDING SUPPLIES";
    captionBefore = "TC teesukuni vellipoyina ";
    captionHot = "supplies unte";
    captionAfter = "... perfect university ready!";
    badge = "SUPPLIES: 4 PENDING";
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#0f172a" }}>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />

      {/* Top Clean HUD (stacked vertically — ZERO overlap) */}
      <div
        style={{
          position: "absolute",
          top: 56,
          left: 0,
          right: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 14,
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            background: "rgba(15, 23, 42, 0.86)",
            color: "#f8fafc",
            padding: "10px 26px",
            borderRadius: 999,
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: 1,
            border: "2px solid rgba(255,255,255,0.18)",
          }}
        >
          {shotTitle}
        </div>
        <div
          style={{
            background: "rgba(15, 23, 42, 0.82)",
            color: "#fde68a",
            padding: "10px 28px",
            borderRadius: 14,
            fontSize: 34,
            fontWeight: 900,
          }}
        >
          {badge}
        </div>
        {t < 16.5 && (
          <div
            style={{
              background: "#b91c1c",
              color: "#ffffff",
              padding: "10px 30px",
              borderRadius: 14,
              fontSize: 36,
              fontWeight: 900,
              boxShadow: "0 10px 24px rgba(0,0,0,0.35)",
            }}
          >
            FUNDS: ₹0 • NO BUDGET
          </div>
        )}
      </div>

      {/* Bottom Clean Captions */}
      <div
        style={{
          position: "absolute",
          bottom: 130,
          left: 60,
          right: 60,
          textAlign: "center",
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: 48,
          fontWeight: 800,
          lineHeight: 1.28,
          color: "#ffffff",
          textShadow: "0 4px 16px rgba(0,0,0,0.85)",
        }}
      >
        <span>{captionBefore}</span>
        <span style={{ color: "#fb923c" }}>{captionHot}</span>
        <span>{captionAfter}</span>
      </div>
    </AbsoluteFill>
  );
};