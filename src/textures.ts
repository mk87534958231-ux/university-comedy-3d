import * as THREE from 'three';

export const FONT = "'Noto Sans Telugu', 'DejaVu Sans', Arial, sans-serif";

export const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};

type Ctx = CanvasRenderingContext2D;
const canvas = (w: number, h: number): [HTMLCanvasElement, Ctx] => {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')!];
};
const tex = (c: HTMLCanvasElement, srgb = true) => {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
const speckle = (g: Ctx, w: number, h: number, n: number, seed: number, a: number) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
  }
};

type Painter = (colour: Ctx, bump: Ctx, rough: Ctx) => void;
/** Builds a matching map + bumpMap + roughnessMap set. */
const pbr = (paint: Painter, params: THREE.MeshStandardMaterialParameters = {}) => {
  const [a, ga] = canvas(512, 512), [b, gb] = canvas(512, 512), [r, gr] = canvas(512, 512);
  gb.fillStyle = '#999'; gb.fillRect(0, 0, 512, 512);
  gr.fillStyle = '#ddd'; gr.fillRect(0, 0, 512, 512);
  paint(ga, gb, gr);
  return new THREE.MeshStandardMaterial({map: tex(a), bumpMap: tex(b, false), roughnessMap: tex(r, false), roughness: 1, bumpScale: 1.5, ...params});
};

export const brick = () => pbr((a, b, r) => {
  a.fillStyle = '#d9c9ad'; a.fillRect(0, 0, 512, 512);
  b.fillStyle = '#333'; b.fillRect(0, 0, 512, 512);
  const R = rng(7), bw = 128, bh = 512 / 10;
  for (let row = 0; row < 10; row++) for (let i = -1; i < 5; i++) {
    const x = i * bw + (row % 2 ? bw / 2 : 0) + 4, y = row * bh + 4;
    a.fillStyle = `hsl(${9 + R() * 9},${48 + R() * 14}%,${33 + R() * 13}%)`;
    a.fillRect(x, y, bw - 8, bh - 8);
    b.fillStyle = '#ccc'; b.fillRect(x, y, bw - 8, bh - 8);
    r.fillStyle = '#eee'; r.fillRect(x, y, bw - 8, bh - 8);
  }
  speckle(a, 512, 512, 5000, 3, 0.09); speckle(b, 512, 512, 3000, 4, 0.2);
});

export const plaster = (base = '#e8d6b3') => pbr((a, b) => {
  a.fillStyle = base; a.fillRect(0, 0, 512, 512);
  const R = rng(11);
  for (let i = 0; i < 45; i++) {
    const x = R() * 512, y = R() * 512, s = 30 + R() * 90;
    const g = a.createRadialGradient(x, y, 0, x, y, s);
    g.addColorStop(0, 'rgba(120,90,50,0.07)'); g.addColorStop(1, 'rgba(120,90,50,0)');
    a.fillStyle = g; a.fillRect(x - s, y - s, s * 2, s * 2);
  }
  speckle(a, 512, 512, 6000, 5, 0.05); speckle(b, 512, 512, 5000, 6, 0.15);
});

export const wood = (hue = 27, light = 36) => pbr((a, b, r) => {
  const R = rng(19);
  for (let i = 0; i < 6; i++) {
    const y = (i * 512) / 6;
    a.fillStyle = `hsl(${hue},48%,${light + R() * 9}%)`; a.fillRect(0, y, 512, 86);
    for (let k = 0; k < 28; k++) {
      a.strokeStyle = `rgba(50,25,5,${0.08 + R() * 0.18})`; a.lineWidth = 1 + R() * 2;
      const yy = y + R() * 85;
      a.beginPath(); a.moveTo(0, yy); a.bezierCurveTo(170, yy + R() * 9 - 4, 340, yy + R() * 9 - 4, 512, yy); a.stroke();
    }
    a.fillStyle = 'rgba(30,14,4,0.7)'; a.fillRect(0, y, 512, 3); a.fillRect(R() * 500, y, 3, 86);
    b.fillStyle = '#222'; b.fillRect(0, y, 512, 4);
    r.fillStyle = `hsl(0,0%,${50 + R() * 20}%)`; r.fillRect(0, y, 512, 86);
  }
});

export const stone = (base: string, lines = true, roughness = 1) => pbr((a, b) => {
  a.fillStyle = base; a.fillRect(0, 0, 512, 512);
  speckle(a, 512, 512, 9000, 23, 0.08); speckle(b, 512, 512, 7000, 24, 0.25);
  if (lines) {
    a.fillStyle = 'rgba(60,40,20,0.3)'; b.fillStyle = '#444';
    for (let i = 0; i < 4; i++) {
      a.fillRect(0, i * 128, 512, 3); b.fillRect(0, i * 128, 512, 4);
      a.fillRect((i % 2) * 128 + 96, i * 128, 3, 128); a.fillRect((i % 2) * 128 + 352, i * 128, 3, 128);
    }
  }
}, {roughness});

/** A printed card / sign / board on a canvas. */
export const print = (w: number, h: number, draw: (g: Ctx) => void) => {
  const [c, g] = canvas(w, h);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  draw(g);
  return tex(c);
};

export const text = (g: Ctx, s: string, x: number, y: number, size: number, colour: string, maxW?: number, weight = 800) => {
  g.fillStyle = colour; g.font = `${weight} ${size}px ${FONT}`; g.fillText(s, x, y, maxW);
};

export const examSheet = () => print(384, 512, (g) => {
  g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, 384, 512);
  text(g, 'SEMESTER EXAMINATION', 192, 42, 24, '#222', 340);
  g.fillStyle = '#9aa4b5';
  for (let y = 95; y < 480; y += 34) g.fillRect(36, y, y % 68 ? 312 : 250, 3);
  g.save(); g.translate(192, 270); g.rotate(-0.32);
  g.strokeStyle = '#c8101c'; g.lineWidth = 12; g.strokeRect(-145, -68, 290, 136);
  text(g, 'FAIL!', 0, 6, 102, '#c8101c', 265, 900);
  g.restore();
});

export const coinFace = () => print(256, 256, (g) => {
  g.fillStyle = '#e8b531'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#fff0a8'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke();
  text(g, '₹', 131, 141, 160, '#7a5200');
  text(g, '₹', 127, 136, 160, '#fbe38a');
});
