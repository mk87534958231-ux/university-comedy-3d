import React, { useEffect, useMemo, useRef } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { createPBRSet } from "./textures";

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp01(t), 3);

function makeStudent(shirtHex: number, skinHex: number, pantsHex: number): THREE.Group {
  const g = new THREE.Group();
  const shirt = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.8 });
  const skin = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.6 });
  const pants = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.9 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x1a1512, roughness: 0.9 });

  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.72, 0.16), pants);
  lLeg.position.set(-0.1, 0.36, 0);
  const rLeg = lLeg.clone();
  rLeg.position.x = 0.1;

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.58, 0.24), shirt);
  torso.position.y = 1.0;

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 20, 20), skin);
  head.position.y = 1.48;
  const cap = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.54),
    hair
  );
  cap.position.y = 1.5;

  [lLeg, rLeg, torso, head, cap].forEach((m) => {
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  });
  return g;
}

export const UniversityScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const engine = useMemo(() => {
    const pbr = createPBRSet();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1b2430);
    scene.fog = new THREE.Fog(0x1b2430, 38, 90);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.2, 160);

    // Rich AC-Style Directional Warm Sun + Low Ambient Contrast
    const hemi = new THREE.HemisphereLight(0xffe9c7, 0x3b2f26, 0.48);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xffebd0, 2.8);
    sun.position.set(14, 18, 18);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 70;
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 18;
    sun.shadow.camera.bottom = -12;
    sun.shadow.bias = -0.0006;
    scene.add(sun);

    const coolFill = new THREE.DirectionalLight(0x9bd0ff, 0.65);
    coolFill.position.set(10, 6, 8);
    scene.add(coolFill);

    // Materials
    const brickMat = new THREE.MeshStandardMaterial({
      map: pbr.brickMap,
      bumpMap: pbr.brickBump,
      bumpScale: 0.08,
      roughness: 0.88,
    });
    const plasterMat = new THREE.MeshStandardMaterial({
      map: pbr.plasterMap,
      bumpMap: pbr.plasterBump,
      bumpScale: 0.05,
      roughness: 0.82,
    });
    const woodMat = new THREE.MeshStandardMaterial({
      map: pbr.woodMap,
      bumpMap: pbr.woodBump,
      bumpScale: 0.04,
      roughness: 0.72,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: 0x323942,
      metalness: 0.72,
      roughness: 0.28,
    });
    const copperMat = new THREE.MeshStandardMaterial({
      color: 0xc86d3b,
      metalness: 0.9,
      roughness: 0.22,
    });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x99d0f2,
      transparent: true,
      opacity: 0.38,
      roughness: 0.08,
      metalness: 0.15,
      clearcoat: 1.0,
    });

    // Dark ground stage + wood plinth
    const stageFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(80, 80),
      new THREE.MeshStandardMaterial({ color: 0x202731, roughness: 0.95 })
    );
    stageFloor.rotation.x = -Math.PI / 2;
    stageFloor.position.y = -0.15;
    stageFloor.receiveShadow = true;
    scene.add(stageFloor);

    // =====================================================
    // STAGE A: SHOT 1 + SHOT 3 (AC-STYLE BRICK CUTAWAY ROOM)
    // =====================================================
    const cutaway = new THREE.Group();

    // Wood floor slab
    const roomFloor = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.3, 4.4), woodMat);
    roomFloor.position.y = 0;
    roomFloor.receiveShadow = true;
    cutaway.add(roomFloor);

    // Back cream plaster wall (Left = warm classroom, Right = cool principal)
    const leftBack = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.6, 0.28), plasterMat);
    leftBack.position.set(-2.2, 2.4, -2.0);
    leftBack.receiveShadow = true;
    const rightBack = new THREE.Mesh(
      new THREE.BoxGeometry(4.2, 4.6, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xdbe9f4, roughness: 0.65 })
    );
    rightBack.position.set(2.2, 2.4, -2.0);
    rightBack.receiveShadow = true;
    cutaway.add(leftBack, rightBack);

    // Iconic Center Exposed Red Brick Column (Split AC homage!)
    const dividerWall = new THREE.Mesh(new THREE.BoxGeometry(0.62, 4.9, 4.4), brickMat);
    dividerWall.position.set(0, 2.45, 0);
    dividerWall.castShadow = true;
    dividerWall.receiveShadow = true;
    cutaway.add(dividerWall);

    // Top slab
    const ceiling = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.28, 4.6), metalMat);
    ceiling.position.set(0, 4.82, 0);
    ceiling.castShadow = true;
    cutaway.add(ceiling);

    // Classroom (LEFT): Chalkboard + wooden bench + ceiling fan
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 1.35, 0.08),
      new THREE.MeshStandardMaterial({ map: pbr.boardMap, roughness: 0.85 })
    );
    board.position.set(-2.2, 2.55, -1.82);
    cutaway.add(board);

    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.6, 0.8), woodMat);
    bench.position.set(-2.2, 0.45, 0.2);
    bench.castShadow = true;
    cutaway.add(bench);

    const fanHub = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.6, 12), metalMat);
    rod.position.y = 0.3;
    fanHub.add(rod);
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.18), metalMat);
      const ang = (i * Math.PI * 2) / 3;
      blade.rotation.y = ang;
      blade.position.set(Math.cos(ang) * 0.62, 0, -Math.sin(ang) * 0.62);
      fanHub.add(blade);
    }
    fanHub.position.set(-2.2, 4.0, -0.2);
    cutaway.add(fanHub);

    // Principal Cabin (RIGHT): Split AC + Copper Pipes + Outdoor Unit + Desk + Chair
    const acIndoor = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.54, 0.45),
      new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.25, metalness: 0.1 })
    );
    acIndoor.position.set(1.9, 3.85, -1.62);
    acIndoor.castShadow = true;
    cutaway.add(acIndoor);

    const acLed = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.18, 0.02),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("16°C", "#082f49", "#7dd3fc", "#0284c7"),
        emissive: new THREE.Color(0x0284c7),
        emissiveIntensity: 0.7,
      })
    );
    acLed.position.set(2.55, 3.85, -1.38);
    cutaway.add(acLed);

    // Copper refrigerant pipe passing straight through brick divider to outdoor unit
    const pipeCurve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.2, 16), copperMat);
    pipeCurve.rotation.z = Math.PI / 2;
    pipeCurve.position.set(3.45, 3.6, -1.2);
    cutaway.add(pipeCurve);

    // Outdoor AC compressor unit mounted on right exterior
    const outdoor = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.92, 0.62),
      new THREE.MeshStandardMaterial({ color: 0xd0d6de, roughness: 0.4, metalness: 0.45 })
    );
    outdoor.position.set(5.1, 3.1, -1.1);
    outdoor.castShadow = true;
    const outFan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.06, 20),
      metalMat
    );
    outFan.rotation.x = Math.PI / 2;
    outFan.position.set(5.1, 3.1, -0.77);
    cutaway.add(outdoor, outFan);

    // Subtle cold mist streaks blowing down from AC
    const mistGroup = new THREE.Group();
    const mistMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.28,
    });
    for (let i = 0; i < 6; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 0.04), mistMat);
      s.position.set(1.15 + i * 0.28, 2.85, -1.3);
      mistGroup.add(s);
    }
    cutaway.add(mistGroup);

    // Principal glass desk + leather chair
    const deskTop = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 1.0), glassMat);
    deskTop.position.set(2.2, 1.0, 0.1);
    const chair = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 1.45, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.45 })
    );
    chair.position.set(2.2, 0.9, -0.7);
    chair.castShadow = true;
    cutaway.add(deskTop, chair);

    // Crisp mounted signs
    const leftSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.72, 0.12),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("CLASS • 38°C FAN", "#7c2d12", "#fed7aa", "#fb923c"),
      })
    );
    leftSign.position.set(-2.2, 5.4, 1.9);
    const rightSign = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.72, 0.12),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("PRINCIPAL • 16°C AC", "#0c4a6e", "#bae6fd", "#38bdf8"),
      })
    );
    rightSign.position.set(2.2, 5.4, 1.9);
    cutaway.add(leftSign, rightSign);
    scene.add(cutaway);

    // =====================================================
    // STAGE B: SHOT 2 (5-FLOOR ACADEMIC BLOCK + FAIL FX)
    // =====================================================
    const blockGroup = new THREE.Group();
    const floors: THREE.Group[] = [];
    for (let f = 0; f < 5; f++) {
      const fl = new THREE.Group();
      const slab = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.0, 4.4), plasterMat);
      slab.castShadow = true;
      slab.receiveShadow = true;
      fl.add(slab);

      const ledge = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.22, 4.7), brickMat);
      ledge.position.y = -0.92;
      fl.add(ledge);

      for (let w = -1.5; w <= 1.5; w += 1) {
        const frameM = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.1, 0.14), metalMat);
        frameM.position.set(w * 1.9, 0.08, 2.22);
        const pane = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.92, 0.18), glassMat);
        pane.position.set(w * 1.9, 0.08, 2.24);
        fl.add(frameM, pane);
      }
      fl.position.y = 1.0 + f * 2.02;
      floors.push(fl);
      blockGroup.add(fl);
    }
    const acadSign = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.15, 0.2),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("ACADEMIC BLOCK", "#1b365d", "#ffffff", "#e0a92b"),
      })
    );
    acadSign.position.set(0, 10.95, 2.15);
    blockGroup.add(acadSign);
    scene.add(blockGroup);

    // Front-facing FAIL! sheets & gold coins (never mirrored!)
    const fxGroup = new THREE.Group();
    const fails: THREE.Mesh[] = [];
    const failMat = new THREE.MeshStandardMaterial({
      map: pbr.failSheetMap,
      roughness: 0.65,
    });
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.55), failMat);
      fails.push(m);
      fxGroup.add(m);
    }
    const coins: THREE.Mesh[] = [];
    const coinMat = new THREE.MeshStandardMaterial({
      map: pbr.coinMap,
      metalness: 0.88,
      roughness: 0.2,
    });
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 24), coinMat);
      m.rotation.x = Math.PI / 2;
      coins.push(m);
      fxGroup.add(m);
    }
    scene.add(fxGroup);

    // =====================================================
    // STAGE C: SHOT 4 & SHOT 5 (GATE + ROAD + BUS + HERO)
    // =====================================================
    const gateGroup = new THREE.Group();
    const grassPatch = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 16),
      new THREE.MeshStandardMaterial({ map: pbr.grassMap, roughness: 0.95 })
    );
    grassPatch.rotation.x = -Math.PI / 2;
    grassPatch.position.set(0, -0.05, -2);
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 3.6),
      new THREE.MeshStandardMaterial({ map: pbr.asphaltMap, roughness: 0.9 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, 5.2);
    road.receiveShadow = true;

    const pLeft = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.2, 1.4), brickMat);
    pLeft.position.set(-3.4, 2.6, 0.8);
    pLeft.castShadow = true;
    const pRight = pLeft.clone();
    pRight.position.x = 3.4;
    const archBeam = new THREE.Mesh(new THREE.BoxGeometry(8.6, 1.25, 1.65), plasterMat);
    archBeam.position.set(0, 5.4, 0.8);
    archBeam.castShadow = true;
    const gateSign = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 1.05, 0.2),
      new THREE.MeshStandardMaterial({
        map: pbr.signTexture("MEGA UNIVERSITY", "#1b365d", "#ffffff", "#e0a92b"),
      })
    );
    gateSign.position.set(0, 5.4, 1.68);
    gateGroup.add(grassPatch, road, pLeft, pRight, archBeam, gateSign);

    // Clean foreground College Bus (only in Shot 4!)
    const bus = new THREE.Group();
    const bBody = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 1.7, 1.7),
      new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.4, metalness: 0.15 })
    );
    bBody.position.y = 1.25;
    bBody.castShadow = true;
    bus.add(bBody);
    for (let i = -1.5; i <= 1.5; i++) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.56, 1.76), glassMat);
      win.position.set(i * 0.95, 1.55, 0);
      bus.add(win);
    }
    const wMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.9 });
    [-1.3, 1.3].forEach((wx) => {
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 1.85, 16), wMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(wx, 0.38, 0);
      bus.add(tire);
    });
    bus.position.set(-2, 0, 5.2);
    gateGroup.add(bus);
    scene.add(gateGroup);

    // Grounded student crowd (Shot 1 only — neat courtyard rows)
    const crowdGroup = new THREE.Group();
    const shirts = [0x3b5978, 0x6b705c, 0x8b4a4a, 0x5d6d7e, 0x9c6644];
    const skins = [0xc68642, 0xb5743c, 0xd49a6a];
    for (let i = 0; i < 24; i++) {
      const st = makeStudent(shirts[i % 5], skins[i % 3], 0x262b33);
      const col = (i % 6) - 2.5;
      const row = Math.floor(i / 6);
      st.position.set(col * 1.35, 0.15, 3.2 + row * 1.15);
      st.rotation.y = Math.PI;
      crowdGroup.add(st);
    }
    scene.add(crowdGroup);

    // Hero Graduate with crisp TC Card (Shot 5 — zero bus blocking!)
    const hero = makeStudent(0x161a20, 0xc68642, 0x161a20);
    hero.scale.setScalar(1.3);
    const tcMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.45, 1.9),
      new THREE.MeshStandardMaterial({ map: pbr.tcCardMap, roughness: 0.4 })
    );
    tcMesh.position.set(0.85, 1.4, 0.45);
    hero.add(tcMesh);
    hero.position.set(-0.2, 0, 2.2);
    scene.add(hero);

    return {
      scene,
      camera,
      cutaway,
      leftSign,
      rightSign,
      fanHub,
      mistGroup,
      blockGroup,
      floors,
      acadSign,
      fxGroup,
      fails,
      coins,
      gateGroup,
      bus,
      crowdGroup,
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
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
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
      cutaway,
      leftSign,
      rightSign,
      fanHub,
      mistGroup,
      blockGroup,
      floors,
      acadSign,
      fxGroup,
      fails,
      coins,
      gateGroup,
      bus,
      crowdGroup,
      hero,
    } = engine;

    const s1 = t < 16.5;
    const s2 = t >= 16.5 && t < 33.5;
    const s3 = t >= 33.5 && t < 47.0;
    const s4 = t >= 47.0 && t < 60.5;
    const s5 = t >= 60.5;

    cutaway.visible = s1 || s3;
    leftSign.visible = s3;
    rightSign.visible = s3;
    fanHub.rotation.y = t * 15;
    mistGroup.visible = s3;
    mistGroup.position.y = -((t * 0.6) % 0.45);

    crowdGroup.visible = s1;
    crowdGroup.children.forEach((st, i) => {
      st.visible = i < Math.floor(4 + easeOut(t / 12) * 20);
    });

    blockGroup.visible = s2;
    fxGroup.visible = s2;
    if (s2) {
      const lt = t - 16.5;
      floors.forEach((fl, idx) => {
        const p = clamp01((lt - idx * 2.1) / 1.5);
        fl.visible = p > 0.01;
        fl.scale.set(1, Math.max(0.01, easeOut(p)), 1);
      });
      acadSign.visible = lt > 8.5;

      fails.forEach((f, i) => {
        const y = 13.5 - ((lt * 3.1 + i * 1.4) % 13);
        f.position.set(Math.sin(i * 2.7) * 3.8, y, 4.2 + (i % 3) * 0.4);
        f.rotation.set(0, 0, Math.sin(lt * 1.8 + i) * 0.25); // NEVER mirrored!
      });
      coins.forEach((c, i) => {
        const y = 14.5 - ((lt * 3.9 + i * 1.1) % 14);
        c.position.set(Math.cos(i * 2.1) * 4.2, y, 4.8 + (i % 2) * 0.4);
        c.rotation.z = lt * 3.8 + i;
      });
    }

    gateGroup.visible = s4 || s5;
    bus.visible = s4;
    if (s4) {
      bus.position.x = -7.5 + ((t - 47.0) / 13.5) * 15.0;
    }

    hero.visible = s5;
    if (s5) {
      const lt = t - 60.5;
      hero.position.set(-0.2, Math.abs(Math.sin(lt * 4.2)) * 0.06, 2.2 + lt * 0.1);
    }

    // Verified 9:16 Frustum Camera Framing (ZERO Cropping!)
    if (s1) {
      const k = easeOut(t / 16.5);
      camera.position.set(Math.sin(k * 0.4) * 0.8, 3.8 + k * 0.8, 22.0 + k * 3.5);
      camera.lookAt(0, 2.2, 0.8);
    } else if (s2) {
      const k = easeOut((t - 16.5) / 17.0);
      camera.position.set(Math.sin(k * 0.5) * 1.2, 5.2 + k * 1.6, 27.5);
      camera.lookAt(0, 5.2, 0);
    } else if (s3) {
      const k = easeOut((t - 33.5) / 13.5);
      camera.position.set(Math.sin(k * 0.4) * 0.9, 3.4, 26.8);
      camera.lookAt(0.35, 2.7, 0);
    } else if (s4) {
      const k = easeOut((t - 47.0) / 13.5);
      camera.position.set(-1.5 + k * 3.0, 4.4, 25.5);
      camera.lookAt(0, 2.7, 1.5);
    } else {
      const k = easeOut((t - 60.5) / 11.5);
      camera.position.set(0, 2.1, 10.2 - k * 1.2);
      camera.lookAt(0, 1.85, 2.0);
    }

    renderer.render(scene, camera);
  }, [engine, t]);

  const studentCount = Math.min(10000, Math.round(100 + easeOut(t / 11.5) * 9900));
  let shotTitle = "SHOT 1 • 100 → 10,000 STUDENTS";
  let badge = `${studentCount.toLocaleString()} STUDENTS`;
  let c1 = "Chinna college lo 100 students... sudden ga 10,000 osthe ";
  let ch = "funds levu!";
  let c2 = "";

  if (t >= 16.5 && t < 33.5) {
    shotTitle = "SHOT 2 • FAIL EVERYONE → SUPPLY FEE";
    badge = "SUPPLY FEE ₹₹₹";
    c1 = "Toppers tho saha andarni ";
    ch = "fail chesi";
    c2 = "... supply fee tho floors kattandi!";
  } else if (t >= 33.5 && t < 47.0) {
    shotTitle = "SHOT 3 • 38°C FAN vs 16°C AC CABIN";
    badge = "REVALUATION → AC ONLY FOR PRINCIPAL";
    c1 = "Revaluation fee tho labs & library... ";
    ch = "AC matram";
    c2 = " principal cabin ke!";
  } else if (t >= 47.0 && t < 60.5) {
    shotTitle = "SHOT 4 • 75% ATTENDANCE → MEGA CAMPUS";
    badge = "CONDONATION FINE";
    c1 = "75% attendance fine tho ";
    ch = "bus & mega gate";
    c2 = " kattandi!";
  } else if (t >= 60.5) {
    shotTitle = "SHOT 5 • TC + 4 PENDING SUPPLIES";
    badge = "SUPPLIES: 4 PENDING";
    c1 = "TC teesukuni vellipoyina ";
    ch = "supplies unte";
    c2 = "... perfect university ready!";
  }

  return (
    <AbsoluteFill style={{ backgroundColor: "#1b2430" }}>
      <canvas ref={canvasRef} style={{ width: "100%", height: "100%", display: "block" }} />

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
            background: "rgba(15, 23, 42, 0.88)",
            color: "#f8fafc",
            padding: "10px 26px",
            borderRadius: 999,
            fontSize: 28,
            fontWeight: 800,
            border: "2px solid rgba(255,255,255,0.18)",
          }}
        >
          {shotTitle}
        </div>
        <div
          style={{
            background: "rgba(15, 23, 42, 0.85)",
            color: "#fde68a",
            padding: "10px 28px",
            borderRadius: 14,
            fontSize: 32,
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
              fontSize: 34,
              fontWeight: 900,
            }}
          >
            FUNDS: ₹0 • NO BUDGET
          </div>
        )}
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 130,
          left: 56,
          right: 56,
          textAlign: "center",
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: 48,
          fontWeight: 800,
          lineHeight: 1.28,
          color: "#ffffff",
          textShadow: "0 4px 16px rgba(0,0,0,0.9)",
        }}
      >
        <span>{c1}</span>
        <span style={{ color: "#fb923c" }}>{ch}</span>
        <span>{c2}</span>
      </div>
    </AbsoluteFill>
  );
};