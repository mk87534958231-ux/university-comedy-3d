import * as THREE from "three";

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!];
}

function finalize(
  canvas: HTMLCanvasElement,
  repX = 1,
  repY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export interface PBRSet {
  brickMap: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  plasterMap: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  failSheetMap: THREE.CanvasTexture;
  coinMap: THREE.CanvasTexture;
  tcCardMap: THREE.CanvasTexture;
  boardMap: THREE.CanvasTexture;
  signTexture: (text: string, bg: string, fg: string, border?: string) => THREE.CanvasTexture;
}

export function createPBRSet(): PBRSet {
  // 1. Rich Exposed Red Brick (Split AC Style)
  const [bc, bctx] = makeCanvas(512, 512);
  const [bbc, bbctx] = makeCanvas(512, 512);
  bctx.fillStyle = "#b5aa99";
  bctx.fillRect(0, 0, 512, 512);
  bbctx.fillStyle = "#262626";
  bbctx.fillRect(0, 0, 512, 512);
  const rows = 14;
  const cols = 4;
  const rh = 512 / rows;
  const cw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = r % 2 === 0 ? 0 : cw / 2;
    for (let c = -1; c <= cols; c++) {
      const red = 152 + ((r * 19 + c * 31) % 36);
      const grn = 54 + ((r * 7 + c * 17) % 24);
      const blu = 38 + ((r * 11 + c * 13) % 16);
      bctx.fillStyle = `rgb(${red},${grn},${blu})`;
      bctx.fillRect(c * cw + off + 4, r * rh + 4, cw - 8, rh - 8);
      // subtle dark bottom shadow per brick
      bctx.fillStyle = "rgba(35,12,8,0.22)";
      bctx.fillRect(c * cw + off + 4, r * rh + rh - 9, cw - 8, 5);
      bbctx.fillStyle = "#e0e0e0";
      bbctx.fillRect(c * cw + off + 4, r * rh + 4, cw - 8, rh - 8);
    }
  }

  // 2. Warm Cream Plaster Wall (AC Interior Wall Feel)
  const [pc, pctx] = makeCanvas(512, 512);
  const [pbc, pbctx] = makeCanvas(512, 512);
  const pg = pctx.createLinearGradient(0, 0, 512, 512);
  pg.addColorStop(0, "#e5d1b2");
  pg.addColorStop(0.5, "#d8be98");
  pg.addColorStop(1, "#c8a97e");
  pctx.fillStyle = pg;
  pctx.fillRect(0, 0, 512, 512);
  pbctx.fillStyle = "#808080";
  pbctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) {
    const x = (i * 79) % 512;
    const y = (i * 193) % 512;
    pctx.fillStyle = i % 2 === 0 ? "rgba(110,80,45,0.05)" : "rgba(255,248,232,0.06)";
    pctx.fillRect(x, y, 4, 4);
    pbctx.fillStyle = i % 2 === 0 ? "rgba(50,50,50,0.2)" : "rgba(215,215,215,0.2)";
    pbctx.fillRect(x, y, 3, 3);
  }

  // 3. Warm Wood Planks (AC Room Floor Style)
  const [wc, wctx] = makeCanvas(512, 512);
  const [wbc, wbctx] = makeCanvas(512, 512);
  wctx.fillStyle = "#8a5a36";
  wctx.fillRect(0, 0, 512, 512);
  wbctx.fillStyle = "#a0a0a0";
  wbctx.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 10; r++) {
    const y = (r * 512) / 10;
    const shade = (r * 17) % 24;
    wctx.fillStyle = `rgb(${138 - shade},${88 - shade * 0.6},${52 - shade * 0.3})`;
    wctx.fillRect(0, y + 2, 512, 47);
    wctx.fillStyle = "#482b16";
    wctx.fillRect(0, y, 512, 3);
    wbctx.fillStyle = "#303030";
    wbctx.fillRect(0, y, 512, 3);
    for (let g = 0; g < 18; g++) {
      wctx.fillStyle = "rgba(60,32,12,0.1)";
      wctx.fillRect(0, y + 6 + g * 2.2, 512, 1);
    }
  }

  // 4. Dark Asphalt
  const [ac, actx] = makeCanvas(512, 512);
  actx.fillStyle = "#2b2f36";
  actx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) {
    const v = 35 + (i % 34);
    actx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    actx.fillRect((i * 97) % 512, (i * 151) % 512, 2, 2);
  }
  actx.fillStyle = "#dcd5c5";
  actx.fillRect(20, 248, 120, 16);
  actx.fillRect(280, 248, 120, 16);

  // 5. Lush Turf
  const [gc, gctx] = makeCanvas(512, 512);
  gctx.fillStyle = "#3e5f36";
  gctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    gctx.fillStyle = i % 3 === 0 ? "rgba(95,135,70,0.35)" : "rgba(32,54,28,0.35)";
    gctx.fillRect((i * 61) % 512, (i * 139) % 512, 2, 5);
  }

  // 6. Crisp FAIL! Exam Sheet
  const [fc, fctx] = makeCanvas(256, 320);
  fctx.fillStyle = "#fbf7ef";
  fctx.fillRect(0, 0, 256, 320);
  fctx.strokeStyle = "#d4cbb8";
  fctx.lineWidth = 6;
  fctx.strokeRect(8, 8, 240, 304);
  fctx.fillStyle = "#1f2937";
  fctx.font = "bold 20px sans-serif";
  fctx.textAlign = "center";
  fctx.fillText("SEMESTER EXAM", 128, 48);
  fctx.fillStyle = "#9ca3af";
  for (let i = 0; i < 6; i++) fctx.fillRect(28, 72 + i * 24, 200, 6);
  fctx.save();
  fctx.translate(128, 224);
  fctx.rotate(-0.18);
  fctx.strokeStyle = "#b91c1c";
  fctx.lineWidth = 9;
  fctx.strokeRect(-82, -34, 164, 68);
  fctx.fillStyle = "#b91c1c";
  fctx.font = "900 46px sans-serif";
  fctx.fillText("FAIL!", 0, 16);
  fctx.restore();

  // 7. Gold Coin
  const [cc, cctx] = makeCanvas(256, 256);
  const cg = cctx.createRadialGradient(86, 78, 12, 128, 128, 124);
  cg.addColorStop(0, "#fff2ad");
  cg.addColorStop(0.5, "#dfa524");
  cg.addColorStop(1, "#8c5c0e");
  cctx.fillStyle = cg;
  cctx.fillRect(0, 0, 256, 256);
  cctx.strokeStyle = "#ffe58a";
  cctx.lineWidth = 10;
  cctx.beginPath();
  cctx.arc(128, 128, 108, 0, Math.PI * 2);
  cctx.stroke();
  cctx.fillStyle = "#5c3905";
  cctx.font = "bold 124px sans-serif";
  cctx.textAlign = "center";
  cctx.textBaseline = "middle";
  cctx.fillText("₹", 128, 134);

  // 8. Crisp Transfer Certificate
  const [tcc, tcctx] = makeCanvas(320, 420);
  tcctx.fillStyle = "#fffdf7";
  tcctx.fillRect(0, 0, 320, 420);
  tcctx.strokeStyle = "#1b365d";
  tcctx.lineWidth = 12;
  tcctx.strokeRect(10, 10, 300, 400);
  tcctx.fillStyle = "#1b365d";
  tcctx.fillRect(10, 10, 300, 74);
  tcctx.fillStyle = "#ffffff";
  tcctx.font = "bold 28px sans-serif";
  tcctx.textAlign = "center";
  tcctx.fillText("UNIVERSITY", 160, 56);
  tcctx.fillStyle = "#b91c1c";
  tcctx.font = "900 94px sans-serif";
  tcctx.fillText("TC", 160, 200);
  tcctx.fillStyle = "#1f2937";
  tcctx.font = "bold 22px sans-serif";
  tcctx.fillText("TRANSFER CERT.", 160, 258);
  tcctx.fillStyle = "#b91c1c";
  tcctx.font = "900 22px sans-serif";
  tcctx.fillText("4 SUPPLIES PENDING", 160, 322);

  // 9. Classroom Chalkboard
  const [chc, chctx] = makeCanvas(512, 256);
  chctx.fillStyle = "#203a2e";
  chctx.fillRect(0, 0, 512, 256);
  chctx.strokeStyle = "#6b4423";
  chctx.lineWidth = 18;
  chctx.strokeRect(0, 0, 512, 256);
  chctx.fillStyle = "rgba(255,255,255,0.75)";
  chctx.font = "bold 36px sans-serif";
  chctx.textAlign = "center";
  chctx.fillText("ATTENDANCE: 75%!", 256, 110);
  chctx.font = "28px sans-serif";
  chctx.fillText("NO AC • FAN ONLY", 256, 168);

  const signTexture = (text: string, bg: string, fg: string, border = "#e0a92b") => {
    const [cv, cx] = makeCanvas(512, 112);
    cx.fillStyle = bg;
    cx.fillRect(0, 0, 512, 112);
    cx.strokeStyle = border;
    cx.lineWidth = 8;
    cx.strokeRect(4, 4, 504, 104);
    cx.fillStyle = fg;
    cx.font = "900 40px sans-serif";
    cx.textAlign = "center";
    cx.textBaseline = "middle";
    cx.fillText(text, 256, 58);
    return finalize(cv, 1, 1, true);
  };

  return {
    brickMap: finalize(bc, 1, 1.8, true),
    brickBump: finalize(bbc, 1, 1.8, false),
    plasterMap: finalize(pc, 1, 1, true),
    plasterBump: finalize(pbc, 1, 1, false),
    woodMap: finalize(wc, 2, 1, true),
    woodBump: finalize(wbc, 2, 1, false),
    asphaltMap: finalize(ac, 3, 1, true),
    grassMap: finalize(gc, 4, 4, true),
    failSheetMap: finalize(fc, 1, 1, true),
    coinMap: finalize(cc, 1, 1, true),
    tcCardMap: finalize(tcc, 1, 1, true),
    boardMap: finalize(chc, 1, 1, true),
    signTexture,
  };
}