import * as THREE from "three";

// Procedural CanvasTexture PBR set (map + bump) — no external assets.
function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d")!;
  return [c, ctx];
}

function toTexture(c: HTMLCanvasElement, repeat = 4, srgb = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function noise(ctx: CanvasRenderingContext2D, size: number, count: number, alpha: number, light: boolean) {
  for (let i = 0; i < count; i++) {
    const v = light ? 255 : 0;
    ctx.fillStyle = `rgba(${v},${v},${v},${Math.random() * alpha})`;
    ctx.fillRect(Math.random() * size, Math.random() * size, 2 + Math.random() * 5, 2 + Math.random() * 5);
  }
}

function stucco(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const [c, x] = makeCanvas();
  x.fillStyle = "#e8ddc8";
  x.fillRect(0, 0, 512, 512);
  noise(x, 512, 9000, 0.12, false);
  noise(x, 512, 6000, 0.1, true);
  const [b, bx] = makeCanvas();
  bx.fillStyle = "#808080";
  bx.fillRect(0, 0, 512, 512);
  noise(bx, 512, 9000, 0.35, false);
  noise(bx, 512, 6000, 0.3, true);
  return [toTexture(c, 3), toTexture(b, 3, false)];
}

function brick(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const [c, x] = makeCanvas();
  const [b, bx] = makeCanvas();
  x.fillStyle = "#cbb9a0";
  x.fillRect(0, 0, 512, 512);
  bx.fillStyle = "#404040";
  bx.fillRect(0, 0, 512, 512);
  const bh = 32;
  const bw = 104;
  for (let row = 0; row < 512 / bh; row++) {
    const off = row % 2 ? -bw / 2 : 0;
    for (let col = -1; col < 6; col++) {
      const r = 150 + Math.random() * 45;
      x.fillStyle = `rgb(${r},${62 + Math.random() * 22},${44 + Math.random() * 16})`;
      x.fillRect(off + col * bw + 3, row * bh + 3, bw - 6, bh - 6);
      bx.fillStyle = "#b0b0b0";
      bx.fillRect(off + col * bw + 3, row * bh + 3, bw - 6, bh - 6);
    }
  }
  noise(x, 512, 5000, 0.1, false);
  return [toTexture(c, 4), toTexture(b, 4, false)];
}

function asphalt(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const [c, x] = makeCanvas();
  x.fillStyle = "#33373d";
  x.fillRect(0, 0, 512, 512);
  noise(x, 512, 14000, 0.16, true);
  noise(x, 512, 8000, 0.2, false);
  x.fillStyle = "rgba(245,245,240,0.9)";
  x.fillRect(246, 20, 20, 150);
  x.fillRect(246, 340, 20, 150);
  const [b, bx] = makeCanvas();
  bx.fillStyle = "#808080";
  bx.fillRect(0, 0, 512, 512);
  noise(bx, 512, 12000, 0.3, false);
  noise(bx, 512, 8000, 0.25, true);
  return [toTexture(c, 2), toTexture(b, 2, false)];
}

function grass(): THREE.CanvasTexture {
  const [c, x] = makeCanvas();
  x.fillStyle = "#5d8a48";
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16000; i++) {
    const g = 100 + Math.random() * 90;
    x.strokeStyle = `rgba(${g * 0.55},${g},${g * 0.45},0.7)`;
    const px = Math.random() * 512;
    const py = Math.random() * 512;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + (Math.random() - 0.5) * 4, py - 4 - Math.random() * 6);
    x.stroke();
  }
  return toTexture(c, 18);
}

function tileRoof(): [THREE.CanvasTexture, THREE.CanvasTexture] {
  const [c, x] = makeCanvas();
  const [b, bx] = makeCanvas();
  x.fillStyle = "#8a3b28";
  x.fillRect(0, 0, 512, 512);
  bx.fillStyle = "#606060";
  bx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const grad = x.createLinearGradient(col * 64, 0, col * 64 + 64, 0);
      grad.addColorStop(0, "#7a3220");
      grad.addColorStop(0.5, "#b5563a");
      grad.addColorStop(1, "#6e2c1c");
      x.fillStyle = grad;
      x.fillRect(col * 64 + 2, row * 64 + 2, 60, 60);
      bx.fillStyle = "#a8a8a8";
      bx.fillRect(col * 64 + 8, row * 64 + 2, 48, 60);
    }
  }
  return [toTexture(c, 3), toTexture(b, 3, false)];
}

function wood(): THREE.CanvasTexture {
  const [c, x] = makeCanvas();
  x.fillStyle = "#7a5230";
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) {
    x.strokeStyle = `rgba(${40 + Math.random() * 40},${24 + Math.random() * 26},12,${0.25 + Math.random() * 0.4})`;
    x.lineWidth = 1 + Math.random() * 3;
    const y = Math.random() * 512;
    x.beginPath();
    x.moveTo(0, y);
    x.bezierCurveTo(170, y + (Math.random() - 0.5) * 14, 340, y + (Math.random() - 0.5) * 14, 512, y);
    x.stroke();
  }
  return toTexture(c, 1);
}

function paper(lines: string[], titleColor: string, stamp?: string): THREE.CanvasTexture {
  const [c, x] = makeCanvas();
  x.fillStyle = "#f7f3e8";
  x.fillRect(0, 0, 512, 512);
  x.strokeStyle = "#c9bfa5";
  x.lineWidth = 6;
  x.strokeRect(14, 14, 484, 484);
  x.fillStyle = titleColor;
  x.font = "900 64px system-ui, sans-serif";
  x.textAlign = "center";
  lines.forEach((line, i) => x.fillText(line, 256, 150 + i * 84));
  x.strokeStyle = "rgba(90,90,90,0.45)";
  x.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    x.beginPath();
    x.moveTo(70, 360 + i * 36);
    x.lineTo(442, 360 + i * 36);
    x.stroke();
  }
  if (stamp) {
    x.save();
    x.translate(360, 400);
    x.rotate(-0.28);
    x.strokeStyle = "#b91c1c";
    x.lineWidth = 6;
    x.strokeRect(-105, -42, 210, 84);
    x.fillStyle = "#b91c1c";
    x.font = "900 54px system-ui, sans-serif";
    x.fillText(stamp, 0, 20);
    x.restore();
  }
  const t = toTexture(c, 1);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

function coin(): THREE.CanvasTexture {
  const [c, x] = makeCanvas(256);
  const grad = x.createRadialGradient(108, 96, 10, 128, 128, 126);
  grad.addColorStop(0, "#ffe98a");
  grad.addColorStop(0.65, "#e8b93c");
  grad.addColorStop(1, "#a97a14");
  x.fillStyle = grad;
  x.beginPath();
  x.arc(128, 128, 126, 0, Math.PI * 2);
  x.fill();
  x.strokeStyle = "#8a6108";
  x.lineWidth = 7;
  x.beginPath();
  x.arc(128, 128, 104, 0, Math.PI * 2);
  x.stroke();
  x.fillStyle = "#7c5606";
  x.font = "900 104px system-ui, sans-serif";
  x.textAlign = "center";
  x.fillText("₹", 128, 166);
  const t = toTexture(c, 1);
  t.wrapS = THREE.ClampToEdgeWrapping;
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

export interface PBRSet {
  stuccoMap: THREE.CanvasTexture;
  stuccoBump: THREE.CanvasTexture;
  brickMap: THREE.CanvasTexture;
  brickBump: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  tileRoofMap: THREE.CanvasTexture;
  tileRoofBump: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  failSheetMap: THREE.CanvasTexture;
  tcCardMap: THREE.CanvasTexture;
  coinMap: THREE.CanvasTexture;
  signTexture: (text: string, bg: string, fg: string, accent: string) => THREE.CanvasTexture;
}

export function createPBRSet(): PBRSet {
  const [stuccoMap, stuccoBump] = stucco();
  const [brickMap, brickBump] = brick();
  const [asphaltMap, asphaltBump] = asphalt();
  const [tileRoofMap, tileRoofBump] = tileRoof();
  return {
    stuccoMap,
    stuccoBump,
    brickMap,
    brickBump,
    asphaltMap,
    asphaltBump,
    grassMap: grass(),
    tileRoofMap,
    tileRoofBump,
    woodMap: wood(),
    failSheetMap: paper(["EXAM", "RESULT"], "#1e293b", "FAIL"),
    tcCardMap: paper(["TRANSFER", "CERTIFICATE"], "#14532d", "TC"),
    coinMap: coin(),
    signTexture: (text, bg, fg, accent) => {
      const c = document.createElement("canvas");
      c.width = 1024;
      c.height = 256;
      const x = c.getContext("2d")!;
      x.fillStyle = bg;
      x.fillRect(0, 0, 1024, 256);
      x.strokeStyle = accent;
      x.lineWidth = 10;
      x.strokeRect(16, 16, 992, 224);
      x.fillStyle = fg;
      x.textAlign = "center";
      x.textBaseline = "middle";
      let size = 96;
      x.font = `900 ${size}px system-ui, sans-serif`;
      while (x.measureText(text).width > 920 && size > 30) {
        size -= 6;
        x.font = `900 ${size}px system-ui, sans-serif`;
      }
      x.fillText(text, 512, 132);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    },
  };
}
