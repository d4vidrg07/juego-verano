import * as THREE from 'three';

/**
 * Texturas procedurales pintadas en <canvas> (estilo difuso de PS2: detalle pintado,
 * baja resolución, filtrado "nearest"). Todas se cachean por clave y se liberan
 * al cambiar de región con disposeTextureCache().
 */
const cache = new Map<string, THREE.Texture>();

type Painter = (g: CanvasRenderingContext2D, w: number, h: number) => void;

// PRNG determinista para que cada textura sea estable entre recargas
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s ^= s >>> 17; s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

export function makeTex(key: string, w: number, h: number, paint: Painter, repeat = true): THREE.Texture {
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d')!;
  paint(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapNearestFilter;
  t.anisotropy = 1;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  cache.set(key, t);
  return t;
}

export function disposeTextureCache() {
  cache.forEach((t) => t.dispose());
  cache.clear();
}

function noiseFill(g: CanvasRenderingContext2D, w: number, h: number, base: string, amp: number, seed: number, size = 1) {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let y = 0; y < h; y += size) for (let x = 0; x < w; x += size) {
    const v = (r() - 0.5) * amp;
    g.fillStyle = v > 0 ? `rgba(255,255,255,${v})` : `rgba(0,0,0,${-v})`;
    g.fillRect(x, y, size, size);
  }
}

function stains(g: CanvasRenderingContext2D, w: number, h: number, n: number, color: string, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = 4 + r() * 18;
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, color); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
}

export const Tex = {
  sand: (color = '#C6B087', seed = 3) => makeTex('sand' + color, 128, 128, (g, w, h) => {
    noiseFill(g, w, h, color, 0.12, seed, 2);
    const r = rng(seed + 9);
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(r() * w, r() * h, 1, 1); }
  }),
  grass: () => makeTex('grass', 128, 128, (g, w, h) => {
    noiseFill(g, w, h, '#6fb52c', 0.16, 7, 2);
    const r = rng(11);
    for (let i = 0; i < 400; i++) {
      g.fillStyle = r() > 0.5 ? '#82CA32' : '#4f8f22';
      g.fillRect(r() * w, r() * h, 1, 2 + r() * 3);
    }
  }),
  asphalt: () => makeTex('asphalt', 128, 128, (g, w, h) => {
    noiseFill(g, w, h, '#3A3F47', 0.12, 5, 1);
    stains(g, w, h, 6, 'rgba(20,24,30,0.25)', 8);
    g.strokeStyle = 'rgba(25,28,34,0.6)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(10, 0); g.lineTo(30, 60); g.lineTo(22, 128); g.stroke();
  }),
  concrete: (base = '#767B82', key = 'concrete') => makeTex(key + base, 128, 128, (g, w, h) => {
    noiseFill(g, w, h, base, 0.1, 13, 2);
    stains(g, w, h, 10, 'rgba(40,50,60,0.22)', 17);
    g.fillStyle = 'rgba(40,46,56,0.35)';
    for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 1);
  }),
  dirtyConcrete: () => makeTex('dirtyConcrete', 128, 128, (g, w, h) => {
    noiseFill(g, w, h, '#7D8288', 0.12, 21, 2);
    stains(g, w, h, 18, 'rgba(50,58,64,0.3)', 23);
    const r = rng(29);
    for (let i = 0; i < 14; i++) {
      const x = r() * w; g.fillStyle = 'rgba(55,60,66,0.25)';
      g.fillRect(x, r() * h * 0.5, 2 + r() * 3, 20 + r() * 50);
    }
  }),
  ishigaki: () => makeTex('ishigaki', 128, 128, (g, w, h) => {
    g.fillStyle = '#4d535b'; g.fillRect(0, 0, w, h);
    const r = rng(31);
    for (let row = 0; row < 8; row++) {
      let x = -r() * 20;
      while (x < w) {
        const sw = 14 + r() * 16, sh = 14;
        const v = 100 + Math.floor(r() * 40);
        g.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
        g.beginPath();
        g.moveTo(x + 2, row * 16 + 2); g.lineTo(x + sw - 1, row * 16 + 1 + r() * 2);
        g.lineTo(x + sw, row * 16 + sh); g.lineTo(x + 1, row * 16 + sh + 1);
        g.closePath(); g.fill();
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 2, row * 16 + 2, sw - 4, 2);
        x += sw + 1;
      }
    }
  }),
  stucco: (base = '#DEC89A') => makeTex('stucco' + base, 128, 128, (g, w, h) => {
    noiseFill(g, w, h, base, 0.07, 41, 2);
    stains(g, w, h, 5, 'rgba(120,100,70,0.12)', 43);
    const grd = g.createLinearGradient(0, h * 0.75, 0, h);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(80,70,50,0.25)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }),
  wood: (base = '#5A4435', key = 'wood') => makeTex(key + base, 128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(51);
    for (let x = 0; x < w; x += 16) {
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, 0, 1, h);
      for (let i = 0; i < 6; i++) {
        g.fillStyle = `rgba(${r() > 0.5 ? '255,230,200' : '0,0,0'},${0.05 + r() * 0.08})`;
        g.fillRect(x + 2 + r() * 12, 0, 1, h);
      }
    }
  }),
  planks: (base = '#8a6a4a') => makeTex('planks' + base, 128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = rng(53);
    for (let y = 0; y < h; y += 16) {
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, y, w, 1);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(Math.floor(r() * w), y, 1, 16);
      for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(255,240,220,${0.05 + r() * 0.06})`; g.fillRect(0, y + 2 + r() * 12, w, 1); }
    }
  }),
  kawara: (base = '#303740') => makeTex('kawara' + base, 128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 8) {
      const grd = g.createLinearGradient(x, 0, x + 8, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0.18)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.02)'); grd.addColorStop(1, 'rgba(0,0,0,0.35)');
      g.fillStyle = grd; g.fillRect(x, 0, 8, h);
    }
    for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(0, y, w, 2); }
  }),
  terracotta: (base = '#C75824') => makeTex('terra' + base, 128, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 12) for (let x = (y / 12) % 2 ? 8 : 0; x < w; x += 16) {
      g.fillStyle = 'rgba(255,220,180,0.18)'; g.fillRect(x, y, 14, 3);
      g.fillStyle = 'rgba(80,20,0,0.3)'; g.fillRect(x, y + 10, 16, 2);
    }
  }),
  tatami: () => makeTex('tatami', 128, 128, (g, w, h) => {
    g.fillStyle = '#b8b46a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { g.fillStyle = y % 4 ? 'rgba(255,255,200,0.12)' : 'rgba(60,60,0,0.12)'; g.fillRect(0, y, w, 1); }
    g.fillStyle = '#2b2a22'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
  }, true),
  shoji: () => makeTex('shoji', 64, 128, (g, w, h) => {
    g.fillStyle = '#f4f1e6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#6b4d34';
    for (let x = 0; x <= w; x += 16) g.fillRect(Math.min(x, w - 3), 0, 3, h);
    for (let y = 0; y <= h; y += 21) g.fillRect(0, Math.min(y, h - 3), w, 3);
  }, false),
  windowTex: () => makeTex('window', 64, 64, (g, w, h) => {
    g.fillStyle = '#3a2f28'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9fb7c9'; g.fillRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#d9e5ef'; g.fillRect(6, 6, w / 2 - 8, h - 12);
    g.fillStyle = '#3a2f28'; g.fillRect(w / 2 - 2, 4, 4, h - 8); g.fillRect(4, h / 2 - 1, w - 8, 2);
  }, false),
  windowGlow: () => makeTex('windowGlow', 64, 64, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffb860'; g.fillRect(4, 4, w - 8, h - 8);
    g.fillStyle = '#000'; g.fillRect(w / 2 - 2, 4, 4, h - 8); g.fillRect(4, h / 2 - 1, w - 8, 2);
  }, false),
  stripes: (a: string, b: string, n = 8) => makeTex('stripes' + a + b + n, 64, 64, (g, w, h) => {
    const sw = w / n;
    for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(i * sw, 0, sw, h); }
    g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(0, h - 6, w, 6);
  }),
  ballast: () => makeTex('ballast', 128, 128, (g, w, h) => {
    noiseFill(g, w, h, '#6b625a', 0.3, 61, 2);
  }),
  rail: () => makeTex('sleeper', 32, 32, (g, w, h) => { noiseFill(g, w, h, '#3b2f28', 0.15, 63, 2); }),
  leaves: (base = '#1B5228') => makeTex('leaves' + base, 64, 64, (g, w, h) => {
    noiseFill(g, w, h, base, 0.22, 71, 2);
    const r = rng(73);
    for (let i = 0; i < 80; i++) { g.fillStyle = 'rgba(255,255,220,0.3)'; g.fillRect(r() * w, r() * h, 3, 2); }
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(0,30,40,0.3)'; g.fillRect(r() * w, r() * h, 3, 3); }
  }),
  bark: () => makeTex('bark', 32, 64, (g, w, h) => {
    g.fillStyle = '#4a3a2c'; g.fillRect(0, 0, w, h);
    const r = rng(79);
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(r() * w, 0, 1, h); }
  }),
  rock: () => makeTex('rock', 64, 64, (g, w, h) => { noiseFill(g, w, h, '#3d434c', 0.25, 81, 4); }),
  // Escaparate del konbini: estanterías coloridas tras el cristal (con versión emisiva)
  konbiniFront: () => makeTex('konbini', 256, 128, (g, w, h) => {
    g.fillStyle = '#e8f4ff'; g.fillRect(0, 0, w, h);
    const r = rng(91);
    const cols = ['#ff5a4a', '#ffd34a', '#4ac0ff', '#7ee05a', '#ff8ad0', '#ffffff', '#ff9a3a'];
    for (let sy = 18; sy < h - 30; sy += 22) {
      g.fillStyle = '#9aa6b5'; g.fillRect(8, sy + 16, w - 16, 3);
      for (let x = 10; x < w - 12; x += 5) { g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(x, sy + 4 + r() * 4, 4, 12); }
    }
    g.fillStyle = '#5d6672';
    for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 4, h);
    g.fillRect(0, 0, w, 4); g.fillRect(0, h - 26, w, 26);
    g.fillStyle = '#2e7d3a'; g.fillRect(100, h - 24, 56, 24);
  }, false),
  konbiniSign: () => makeTex('konbiniSign', 256, 32, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f58220'; g.fillRect(0, 0, w, 10);
    g.fillStyle = '#ffd200'; g.fillRect(0, 10, w, 10);
    g.fillStyle = '#e8262e'; g.fillRect(0, 20, w, 12);
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 6; i++) g.fillRect(70 + i * 20, 13, 12, 3);
  }, false),
  vending: (base = '#d81e1e') => makeTex('vending' + base, 64, 128, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.fillStyle = '#eef6ff'; g.fillRect(5, 8, w - 10, 62);
    const cols = ['#2a7fff', '#ffcf2a', '#ff4a4a', '#3ad16a', '#ffffff', '#ff8a2a', '#8a5aff'];
    const r = rng(97);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 6; i++) {
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      g.fillRect(8 + i * 8, 12 + row * 15, 6, 10);
      g.fillStyle = '#222'; g.fillRect(9 + i * 8, 24 + row * 15, 4, 1);
    }
    g.fillStyle = '#20242a'; g.fillRect(10, 96, w - 20, 14);
    g.fillStyle = '#ffe88a'; g.fillRect(w - 18, 76, 8, 12);
  }, false),
  stationSign: () => makeTex('stationSign', 128, 32, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1f4fbf'; g.fillRect(0, h - 8, w, 8);
    g.fillStyle = '#1b1b1b';
    for (let i = 0; i < 4; i++) { g.fillRect(36 + i * 16, 6, 10, 2); g.fillRect(40 + i * 16, 6, 2, 12); g.fillRect(36 + i * 16, 14, 10, 2); }
  }, false),
  calligraphy: () => makeTex('calli', 128, 48, (g, w, h) => {
    g.fillStyle = '#efe8d6'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1a1a1a'; g.lineWidth = 4; g.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x = 22 + i * 38; g.beginPath(); g.moveTo(x, 10); g.quadraticCurveTo(x + 14, 22, x + 4, 38); g.stroke();
      g.beginPath(); g.moveTo(x - 8, 20); g.lineTo(x + 18, 18); g.stroke();
    }
    g.fillStyle = '#c0301e'; g.fillRect(w - 14, h - 14, 8, 8);
  }, false),
  banner: () => makeTex('banner', 32, 128, (g, w, h) => {
    g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c4161c';
    for (let i = 0; i < 4; i++) { g.fillRect(9, 12 + i * 28, 14, 4); g.fillRect(14, 8 + i * 28, 4, 18); }
  }, false),
  chochin: () => makeTex('chochin', 32, 32, (g, w, h) => {
    g.fillStyle = '#ff9a2e'; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(120,40,0,0.35)'; for (let y = 2; y < h; y += 5) g.fillRect(0, y, w, 1);
    g.fillStyle = '#c11f1f'; g.fillRect(10, 12, 12, 8);
  }, false),
  diamondRoad: () => makeTex('diamond', 64, 64, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#f4f4f0'; g.lineWidth = 5;
    g.beginPath(); g.moveTo(w / 2, 4); g.lineTo(w - 12, h / 2); g.lineTo(w / 2, h - 4); g.lineTo(12, h / 2); g.closePath(); g.stroke();
  }, false),
  laundry: (seed: number) => makeTex('laundry' + seed, 32, 32, (g, w, h) => {
    const cols = ['#ffffff', '#f6a6c0', '#8fd0ff', '#ffe270', '#9be38d', '#ff8e6a', '#c8a6ff'];
    g.fillStyle = cols[seed % cols.length]; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, h - 4, w, 4);
    if (seed % 3 === 0) { g.fillStyle = 'rgba(255,255,255,0.6)'; for (let y = 4; y < h; y += 8) g.fillRect(0, y, w, 3); }
  }, false),
  whitewash: () => makeTex('whitewash', 128, 128, (g, w, h) => {
    noiseFill(g, w, h, '#F0F2F6', 0.05, 101, 2);
    const grd = g.createLinearGradient(0, h * 0.8, 0, h);
    grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(120,130,150,0.18)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  }),
  shutter: (base = '#4a7fa8') => makeTex('shutter' + base, 64, 64, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, w, 1); g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(0, y + 1, w, 1); }
  }),
  apartment: () => makeTex('apartment', 128, 128, (g, w, h) => {
    noiseFill(g, w, h, '#7D8288', 0.1, 111, 2);
    stains(g, w, h, 14, 'rgba(40,50,55,0.3)', 113);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) {
      const px = 10 + x * 40, py = 8 + y * 32;
      g.fillStyle = '#2b3340'; g.fillRect(px, py, 26, 18);
      g.fillStyle = '#5a6a7e'; g.fillRect(px + 2, py + 2, 10, 14);
      g.fillStyle = '#cfd4d8'; g.fillRect(px + 16, py + 12, 10, 6); // aire acondicionado
      g.fillStyle = '#6d727a'; g.fillRect(px - 4, py + 22, 34, 3);
    }
  }),
};
