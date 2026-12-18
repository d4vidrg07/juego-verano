import * as THREE from 'three';

/**
 * Texturas procedurales pintadas en <canvas> (estilo difuso de PS2: detalle pintado,
 * baja resolución, filtrado "nearest"). Todas se cachean por clave y se liberan
 * al cambiar de región con disposeTextureCache().
 */
const cache = new Map<string, THREE.Texture>();
const TEX_SCALE = 2;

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
  // Se pinta al doble de resolución con suavizado: aspecto de remaster HD de PS2
  const c = document.createElement('canvas');
  c.width = w * TEX_SCALE; c.height = h * TEX_SCALE;
  const g = c.getContext('2d')!;
  g.scale(TEX_SCALE, TEX_SCALE);
  paint(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 4;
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
  windowTex: () => makeTex('window', 128, 128, (g, w, h) => {
    // marco de aluminio, cristal con reflejo de cielo, cortina y reja corredera
    g.fillStyle = '#c8ccd0'; g.fillRect(0, 0, w, h);
    const sky = g.createLinearGradient(0, 4, 0, h - 4);
    sky.addColorStop(0, '#d8ecff'); sky.addColorStop(0.4, '#88b4e0'); sky.addColorStop(0.75, '#4a6c94'); sky.addColorStop(1, '#2c3c58');
    g.fillStyle = sky; g.fillRect(6, 6, w - 12, h - 12);
    // cortinas claras de fondo
    g.fillStyle = 'rgba(244,236,214,0.7)'; g.fillRect(8, 8, 22, h - 16); g.fillRect(w - 30, 8, 22, h - 16);
    g.strokeStyle = 'rgba(180,165,140,0.6)'; g.lineWidth = 1.5;
    for (let x = 12; x < 30; x += 5) { g.beginPath(); g.moveTo(x, 8); g.lineTo(x, h - 8); g.stroke(); g.beginPath(); g.moveTo(w - x, 8); g.lineTo(w - x, h - 8); g.stroke(); }
    // reflejo diagonal
    g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.moveTo(w * 0.42, 6); g.lineTo(w * 0.62, 6); g.lineTo(w * 0.34, h - 6); g.lineTo(w * 0.14, h - 6); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.moveTo(w * 0.7, 6); g.lineTo(w * 0.76, 6); g.lineTo(w * 0.52, h - 6); g.lineTo(w * 0.46, h - 6); g.fill();
    // hojas correderas y travesaño
    g.fillStyle = '#9aa0a6'; g.fillRect(w / 2 - 3, 4, 6, h - 8); g.fillRect(4, h * 0.55 - 2, w - 8, 4);
    g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(w / 2 - 3, 4, 1.5, h - 8);
    // sombra interior del marco (AO)
    g.strokeStyle = 'rgba(20,30,50,0.45)'; g.lineWidth = 3; g.strokeRect(7.5, 7.5, w - 15, h - 15);
  }, false),
  windowGlow: () => makeTex('windowGlow', 128, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffb860'; g.fillRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#c88040'; g.fillRect(8, 8, 22, h - 16); g.fillRect(w - 30, 8, 22, h - 16);
    g.fillStyle = '#000'; g.fillRect(w / 2 - 3, 4, 6, h - 8); g.fillRect(4, h * 0.55 - 2, w - 8, 4);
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

/* ===================================================================================
 * Texturas pintadas a mano (nivel remaster PS2): trazos de pincel, juntas con oclusión
 * pintada, vetas y nudos. Todas se pintan sin costuras (las formas que cruzan el borde
 * se repiten en el lado opuesto) y a 2x de resolución con filtrado bilineal.
 * =================================================================================== */
type Ctx = CanvasRenderingContext2D;
/** Dibuja `fn` en la posición y en sus copias desplazadas para que la textura repita sin costura. */
function tile(w: number, h: number, x: number, y: number, r: number, fn: (x: number, y: number) => void) {
  for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) {
    const px = x + ox, py = y + oy;
    if (px + r < 0 || px - r > w || py + r < 0 || py - r > h) continue;
    fn(px, py);
  }
}
function blot(g: Ctx, w: number, h: number, n: number, rMin: number, rMax: number, colors: string[], alpha: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * w, y = r() * h, rad = rMin + r() * (rMax - rMin), col = colors[Math.floor(r() * colors.length)];
    tile(w, h, x, y, rad, (px, py) => {
      const gr = g.createRadialGradient(px, py, 0, px, py, rad);
      gr.addColorStop(0, hexA(col, alpha)); gr.addColorStop(1, hexA(col, 0));
      g.fillStyle = gr; g.fillRect(px - rad, py - rad, rad * 2, rad * 2);
    });
  }
}
function hexA(hex: string, a: number) {
  const c = new THREE.Color(hex);
  return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
}
function shade(hex: string, k: number) { const c = new THREE.Color(hex); c.multiplyScalar(k); return '#' + c.getHexString(); }
function speckle(g: Ctx, w: number, h: number, n: number, colors: string[], alpha: number, size: number, seed: number) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = hexA(colors[Math.floor(r() * colors.length)], alpha * (0.5 + r() * 0.5));
    g.beginPath(); g.arc(r() * w, r() * h, size * (0.4 + r()), 0, Math.PI * 2); g.fill();
  }
}
function crack(g: Ctx, x: number, y: number, len: number, ang: number, r: () => number, color = 'rgba(30,30,35,0.45)', width = 0.8) {
  g.strokeStyle = color; g.lineWidth = width; g.beginPath(); g.moveTo(x, y);
  for (let i = 0; i < 6; i++) { ang += (r() - 0.5) * 1.1; x += Math.cos(ang) * len / 6; y += Math.sin(ang) * len / 6; g.lineTo(x, y); }
  g.stroke();
}

export const Painted = {
  grass: (base = '#5fae2e') => makeTex('pGrass' + base, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blot(g, w, h, 40, 20, 50, ['#4a9626', '#7cc63c', '#6ab532', '#3f8a22'], 0.45, 3);
    const tones = ['#3f7f22', '#4c9a26', '#6dbb34', '#86cc3e', '#a4dc52'];
    const r = rng(5);
    for (let i = 0; i < 2600; i++) {
      const x = r() * w, y = r() * h, len = 3 + r() * 7, a = -Math.PI / 2 + (r() - 0.5) * 1.2;
      const col = tones[Math.floor(Math.pow(r(), 0.8) * tones.length)];
      tile(w, h, x, y, len, (px, py) => {
        g.strokeStyle = col; g.lineWidth = 1 + r() * 1.6; g.lineCap = 'round';
        g.beginPath(); g.moveTo(px, py); g.quadraticCurveTo(px + Math.cos(a) * len * 0.5 + 1.5, py + Math.sin(a) * len * 0.5, px + Math.cos(a) * len, py + Math.sin(a) * len); g.stroke();
      });
    }
    speckle(g, w, h, 60, ['#f2e86a', '#ffffff'], 0.5, 0.9, 7); // florecillas
  }),
  sand: (base = '#d8c39a') => makeTex('pSand' + base, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blot(g, w, h, 50, 18, 45, [shade(base, 1.08), shade(base, 0.9), shade(base, 1.04)], 0.5, 11);
    const r = rng(13);
    g.lineCap = 'round';
    for (let i = 0; i < 26; i++) { // ondulaciones del viento
      const y = r() * h, x = r() * w, len = 30 + r() * 60;
      tile(w, h, x, y, len, (px, py) => {
        g.strokeStyle = hexA(shade(base, 0.82), 0.35); g.lineWidth = 1.4;
        g.beginPath(); g.moveTo(px, py); g.bezierCurveTo(px + len * 0.3, py - 4, px + len * 0.6, py + 4, px + len, py); g.stroke();
        g.strokeStyle = hexA(shade(base, 1.15), 0.35); g.beginPath(); g.moveTo(px, py - 1.5); g.bezierCurveTo(px + len * 0.3, py - 5.5, px + len * 0.6, py + 2.5, px + len, py - 1.5); g.stroke();
      });
    }
    speckle(g, w, h, 900, [shade(base, 0.7), shade(base, 1.25), '#ffffff'], 0.35, 0.6, 17);
  }),
  dirt: () => makeTex('pDirt', 256, 256, (g, w, h) => {
    g.fillStyle = '#9a8a68'; g.fillRect(0, 0, w, h);
    blot(g, w, h, 60, 15, 40, ['#8a7a58', '#a89878', '#7d6e50'], 0.5, 19);
    speckle(g, w, h, 500, ['#6a5c44', '#c0b090', '#5a5a5a'], 0.5, 1.2, 23);
  }),
  asphalt: () => makeTex('pAsphalt', 256, 256, (g, w, h) => {
    g.fillStyle = '#7e8794'; g.fillRect(0, 0, w, h);
    blot(g, w, h, 40, 20, 60, ['#747d8a', '#8a929e', '#78808c'], 0.35, 29);
    speckle(g, w, h, 4000, ['#565c66', '#a2a8b2', '#646a74'], 0.45, 0.55, 31);
    blot(g, w, h, 3, 10, 22, ['#4a505a'], 0.16, 37); // manchas de aceite
    const r = rng(41);
    for (let i = 0; i < 7; i++) crack(g, r() * w, r() * h, 30 + r() * 50, r() * 6.28, r, 'rgba(35,38,45,0.55)', 0.9);
    blot(g, w, h, 10, 20, 40, ['#8a909a'], 0.18, 43); // zonas gastadas claras
  }),
  paving: (base = '#b4ae9e', tileSize = 64) => makeTex('pPave' + base + tileSize, 256, 256, (g, w, h) => {
    g.fillStyle = shade(base, 0.45); g.fillRect(0, 0, w, h);
    const r = rng(47);
    for (let y = 0; y < h; y += tileSize) for (let x = 0; x < w; x += tileSize) {
      const k = 0.9 + r() * 0.18, j = 1.6;
      const col = shade(base, k);
      g.fillStyle = col; g.fillRect(x + j, y + j, tileSize - j * 2, tileSize - j * 2);
      // AO pintado en el borde de cada losa
      const gr = g.createLinearGradient(x, y, x + tileSize, y + tileSize);
      gr.addColorStop(0, 'rgba(255,255,255,0.14)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,20,30,0.2)');
      g.fillStyle = gr; g.fillRect(x + j, y + j, tileSize - j * 2, tileSize - j * 2);
      blot(g, tileSize, tileSize, 0, 0, 0, [], 0, 1);
      for (let s = 0; s < 6; s++) { g.fillStyle = hexA(shade(base, 0.8 + r() * 0.4), 0.25); g.beginPath(); g.arc(x + 6 + r() * (tileSize - 12), y + 6 + r() * (tileSize - 12), 3 + r() * 8, 0, 6.28); g.fill(); }
      if (r() < 0.25) crack(g, x + r() * tileSize, y + r() * tileSize, 20, r() * 6.28, r, 'rgba(40,40,45,0.4)', 0.8);
    }
    speckle(g, w, h, 1200, ['#555', '#fff'], 0.18, 0.6, 53);
    // musgo en juntas
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(80,120,50,0.35)'; g.fillRect(Math.floor(r() * 4) * tileSize - 1.5 + 0, r() * h, 3, 4 + r() * 6); }
  }),
  /** Muro de cantos rodados / mampostería con mortero oscuro y AO pintado. */
  stones: (base = '#9a9890', key = 'stones', rounded = true) => makeTex('pStones' + key + base, 256, 256, (g, w, h) => {
    g.fillStyle = '#3e3c3a'; g.fillRect(0, 0, w, h);
    const r = rng(59);
    const rows = 7, rh = h / rows;
    for (let row = 0; row < rows; row++) {
      let x = -r() * 30;
      while (x < w) {
        const sw = (rounded ? 26 : 30) + r() * 24, sh = rh * (0.82 + r() * 0.12);
        const cx = x + sw / 2, cy = row * rh + rh / 2 + (r() - 0.5) * 3;
        const k = 0.8 + r() * 0.35;
        const col = shade(base, k);
        tile(w, h, cx, cy, sw, (px, py) => {
          g.save(); g.translate(px, py);
          g.beginPath();
          if (rounded) g.ellipse(0, 0, sw / 2 - 1, sh / 2, (r() - 0.5) * 0.2, 0, Math.PI * 2);
          else { g.moveTo(-sw / 2 + 2, -sh / 2 + r() * 3); g.lineTo(sw / 2 - 1, -sh / 2 + r() * 3); g.lineTo(sw / 2 - 2, sh / 2); g.lineTo(-sw / 2 + 1, sh / 2 - r() * 2); g.closePath(); }
          const gr = g.createRadialGradient(-sw * 0.18, -sh * 0.25, 1, 0, 0, sw * 0.62);
          gr.addColorStop(0, shade(col, 1.3)); gr.addColorStop(0.55, col); gr.addColorStop(1, shade(col, 0.55));
          g.fillStyle = gr; g.fill();
          g.strokeStyle = 'rgba(20,18,16,0.45)'; g.lineWidth = 1.5; g.stroke();
          for (let s = 0; s < 4; s++) { g.fillStyle = hexA(shade(base, 0.6 + r() * 0.7), 0.25); g.beginPath(); g.arc((r() - 0.5) * sw * 0.6, (r() - 0.5) * sh * 0.5, 2 + r() * 4, 0, 6.28); g.fill(); }
          g.restore();
        });
        x += sw + 1;
      }
    }
    // líquenes y verdín
    blot(g, w, h, 18, 6, 18, ['#6a8a4a', '#8aa05a'], 0.35, 61);
  }),
  /** Tablones de madera verticales irregulares con vetas, nudos y grietas. */
  planksV: (base = '#8a6a48', key = 'v') => makeTex('pPlanks' + key + base, 256, 256, (g, w, h) => {
    g.fillStyle = shade(base, 0.35); g.fillRect(0, 0, w, h);
    const r = rng(67 + base.length);
    let x = 0;
    while (x < w - 4) {
      const pw = Math.min(w - x, 22 + r() * 20);
      const warm = r() > 0.5;
      const col = shade(base, 0.82 + r() * 0.3);
      g.fillStyle = col; g.fillRect(x + 1, 0, pw - 2, h);
      g.fillStyle = warm ? 'rgba(255,190,120,0.08)' : 'rgba(120,150,200,0.07)'; g.fillRect(x + 1, 0, pw - 2, h);
      // vetas ondulantes
      for (let i = 0; i < 9; i++) {
        const gx = x + 3 + r() * (pw - 6), ph = r() * 6;
        g.strokeStyle = hexA(shade(col, r() > 0.5 ? 0.7 : 1.2), 0.35); g.lineWidth = 0.7 + r() * 0.8;
        g.beginPath(); g.moveTo(gx, 0);
        for (let y = 0; y <= h; y += 16) g.lineTo(gx + Math.sin(y * 0.05 + ph) * 1.8, y);
        g.stroke();
      }
      // nudos
      if (r() < 0.6) {
        const ky = r() * h, kx = x + pw / 2 + (r() - 0.5) * pw * 0.4;
        for (let k = 4; k > 0; k--) { g.strokeStyle = hexA(shade(col, 0.5), 0.5); g.lineWidth = 0.9; g.beginPath(); g.ellipse(kx, ky, k * 1.4, k * 2.6, 0, 0, 6.28); g.stroke(); }
        g.fillStyle = shade(col, 0.45); g.beginPath(); g.ellipse(kx, ky, 1.6, 2.8, 0, 0, 6.28); g.fill();
      }
      if (r() < 0.5) { g.strokeStyle = 'rgba(25,15,10,0.6)'; g.lineWidth = 1; const cy = r() * h; g.beginPath(); g.moveTo(x + pw * 0.4, cy); g.lineTo(x + pw * 0.45, cy + 20 + r() * 30); g.stroke(); }
      // borde biselado claro/oscuro
      g.fillStyle = 'rgba(255,240,220,0.18)'; g.fillRect(x + 1, 0, 1.2, h);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x + pw - 2.5, 0, 1.5, h);
      x += pw;
    }
    // suciedad en la base (AO pintado)
    const gr = g.createLinearGradient(0, h * 0.8, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(30,20,10,0.18)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }),
  stucco: (base = '#DEC89A') => makeTex('pStucco' + base, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blot(g, w, h, 50, 14, 40, [shade(base, 1.05), shade(base, 0.95), shade(base, 0.98)], 0.3, 71);
    speckle(g, w, h, 1500, [shade(base, 0.75), shade(base, 1.15)], 0.22, 0.6, 73);
    const r = rng(79);
    // chorretones de humedad
    for (let i = 0; i < 10; i++) {
      const x = r() * w, y0 = r() * h * 0.3, len = 30 + r() * 80;
      const gr = g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, hexA(shade(base, 0.6), 0.18)); gr.addColorStop(1, hexA(shade(base, 0.6), 0));
      g.fillStyle = gr; g.fillRect(x, y0, 2 + r() * 5, len);
    }
    for (let i = 0; i < 3; i++) crack(g, r() * w, r() * h, 25, r() * 6.28, r, hexA(shade(base, 0.5), 0.5), 0.7);
  }),
  kawara: (base = '#3a4250') => makeTex('pKawara' + base, 256, 256, (g, w, h) => {
    g.fillStyle = shade(base, 0.6); g.fillRect(0, 0, w, h);
    const r = rng(83);
    const cw = 21.33, rh = 32;
    for (let y = 0; y < h; y += rh) for (let x = 0; x < w; x += cw) {
      const k = 0.88 + r() * 0.22;
      const gr = g.createLinearGradient(x, 0, x + cw, 0);
      gr.addColorStop(0, shade(base, 0.7 * k)); gr.addColorStop(0.35, shade(base, 1.35 * k)); gr.addColorStop(0.6, shade(base, 1.05 * k)); gr.addColorStop(1, shade(base, 0.55 * k));
      g.fillStyle = gr; g.beginPath(); g.moveTo(x + 1, y); g.lineTo(x + cw - 1, y); g.lineTo(x + cw - 1, y + rh - 4); g.quadraticCurveTo(x + cw / 2, y + rh + 2, x + 1, y + rh - 4); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, y + rh - 4, cw, 3);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x + 4, y + 2, 3, rh - 10);
    }
    blot(g, w, h, 12, 10, 30, ['#7a8a6a', '#c8c0b0'], 0.15, 89);
  }),
  concrete: (base = '#9a9ea4', key = 'c') => makeTex('pConc' + key + base, 256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    blot(g, w, h, 45, 15, 50, [shade(base, 1.05), shade(base, 0.94)], 0.3, 97);
    speckle(g, w, h, 1800, [shade(base, 0.75), shade(base, 1.18)], 0.22, 0.55, 101);
    const r = rng(103);
    g.fillStyle = hexA(shade(base, 0.62), 0.5); g.fillRect(0, h / 2 - 0.8, w, 1.6); g.fillRect(w / 2 - 0.8, 0, 1.6, h);
    for (let i = 0; i < 4; i++) crack(g, r() * w, r() * h, 30, r() * 6.28, r, hexA(shade(base, 0.45), 0.5), 0.8);
    blot(g, w, h, 8, 10, 25, ['#6a7a60'], 0.12, 107);
  }),
  /** Cristal de ventana con reflejo de cielo y cortina interior. */
  glass: () => makeTex('pGlass', 64, 64, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#cfe6ff'); gr.addColorStop(0.45, '#7aa6d6'); gr.addColorStop(1, '#2c4466');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(240,235,220,0.55)'; g.fillRect(0, 0, w * 0.28, h); // cortina
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(w * 0.45, 0); g.lineTo(w * 0.62, 0); g.lineTo(w * 0.3, h); g.lineTo(w * 0.13, h); g.fill();
  }, false),
  /** Pintura vial gastada: blanca con desconchones por los que asoma el asfalto (alfa). */
  wornPaint: () => makeTex('pWornPaint', 64, 256, (g, w, h) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    const r = rng(131);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${200 + r() * 40},${200 + r() * 40},${200 + r() * 40},1)`; g.beginPath(); g.arc(r() * w, r() * h, 1 + r() * 3, 0, 6.28); g.fill(); }
    g.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(0,0,0,${0.5 + r() * 0.5})`; g.beginPath(); g.ellipse(r() * w, r() * h, 1 + r() * 6, 2 + r() * 10, r() * 3, 0, 6.28); g.fill(); }
    g.globalCompositeOperation = 'source-over';
  }),
  /** Musgo español colgante (hebras con alfa). */
  moss: () => makeTex('pMoss', 64, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const r = rng(137);
    for (let i = 0; i < 90; i++) {
      const x = 4 + r() * (w - 8), len = h * (0.3 + r() * 0.7);
      g.strokeStyle = ['#8a9a88', '#a8b4a0', '#6e7e70', '#b8c2b0'][Math.floor(r() * 4)]; g.lineWidth = 1 + r() * 1.5;
      g.beginPath(); g.moveTo(x, 0);
      let px = x; for (let y = 0; y < len; y += 12) { px += (r() - 0.5) * 4; g.lineTo(px, y); }
      g.stroke();
    }
  }, false),
  /** Racimo de hojas con canal alfa para tarjetas de follaje cruzadas. */
  leaves: (tones = ['#2e6a2a', '#3f8a32', '#57a63a', '#79c048', '#244f22'], key = 'jp') => {
    const t = makeTex('pLeaves' + key, 128, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      const r = rng(109 + key.length);
      for (let i = 0; i < 420; i++) {
        const a = r() * Math.PI * 2, d = Math.pow(r(), 0.6) * (w * 0.47);
        const x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d * 0.95;
        const t = 1 - (y / h); // arriba más claro
        const idx = Math.min(tones.length - 1, Math.max(0, Math.floor(t * (tones.length - 1) + (r() - 0.3) * 2)));
        g.fillStyle = tones[d > w * 0.35 && r() < 0.3 ? tones.length - 1 : idx];
        g.save(); g.translate(x, y); g.rotate(r() * 6.28);
        g.beginPath(); g.ellipse(0, 0, 2.2 + r() * 2.4, 5 + r() * 4, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(255,255,220,0.25)'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0, -4); g.lineTo(0, 4); g.stroke();
        g.restore();
      }
    }, false);
    return t;
  },
  /** Follaje en flor (hortensia, hibisco o buganvilla) sobre hojas, con alfa para tarjetas. */
  blossoms: (kind: 'hydrangea' | 'hibiscus' | 'bougainvillea', palette?: string[]) => makeTex('pBloom' + kind + (palette ?? []).join(''), 128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const r = rng(131 + kind.length * 7);
    const tones = ['#2a5e26', '#3a7a2e', '#4f9634', '#6aae3e', '#204a1e'];
    for (let i = 0; i < 380; i++) {
      const a = r() * Math.PI * 2, d = Math.pow(r(), 0.6) * (w * 0.47);
      const x = w / 2 + Math.cos(a) * d, y = h / 2 + Math.sin(a) * d * 0.95;
      const t = 1 - y / h;
      g.fillStyle = tones[Math.min(4, Math.max(0, Math.floor(t * 4 + (r() - 0.3) * 2)))];
      g.save(); g.translate(x, y); g.rotate(r() * 6.28);
      g.beginPath(); g.ellipse(0, 0, 2.4 + r() * 2.6, 5.5 + r() * 4, 0, 0, Math.PI * 2); g.fill(); g.restore();
    }
    if (kind === 'hydrangea') {
      const pal = palette ?? ['#4f7fe0', '#6f9cf2', '#9dbcff', '#c6d8ff', '#8c76dc'];
      const heads = [[40, 44, 20], [86, 38, 18], [64, 76, 21], [30, 88, 15], [98, 84, 16]];
      for (const [hx, hy, hr] of heads) {
        // base sombreada de la bola
        g.fillStyle = 'rgba(30,40,90,0.35)'; g.beginPath(); g.arc(hx + 2, hy + 3, hr, 0, 6.28); g.fill();
        for (let k = 0; k < 70; k++) {
          const a = r() * 6.28, d = Math.sqrt(r()) * hr * 0.92;
          const fx = hx + Math.cos(a) * d, fy = hy + Math.sin(a) * d;
          const lit = 1 - (fy - (hy - hr)) / (2 * hr); // arriba más claro
          const c = pal[Math.min(pal.length - 1, Math.floor((1 - lit) * 2 + r() * 2.4))];
          g.fillStyle = c;
          g.save(); g.translate(fx, fy); g.rotate(r() * 1.6);
          for (let p = 0; p < 4; p++) { g.rotate(Math.PI / 2); g.beginPath(); g.ellipse(0, -2.1, 1.6, 2.3, 0, 0, 6.28); g.fill(); }
          g.fillStyle = 'rgba(255,255,255,0.7)'; g.fillRect(-0.6, -0.6, 1.2, 1.2);
          g.restore();
        }
      }
    } else if (kind === 'hibiscus') {
      const pal = palette ?? ['#e8202e', '#ff4a3c', '#c8102a'];
      for (let k = 0; k < 9; k++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * w * 0.36;
        const fx = w / 2 + Math.cos(a) * d, fy = h / 2 + Math.sin(a) * d;
        const fr = 6 + r() * 3;
        g.save(); g.translate(fx, fy); g.rotate(r() * 6.28);
        for (let p = 0; p < 5; p++) {
          g.rotate(Math.PI * 2 / 5);
          const gr = g.createRadialGradient(0, 0, 0, 0, -fr * 0.6, fr);
          gr.addColorStop(0, '#7a0818'); gr.addColorStop(0.35, pal[k % pal.length]); gr.addColorStop(1, '#ff8a70');
          g.fillStyle = gr; g.beginPath(); g.ellipse(0, -fr * 0.55, fr * 0.5, fr * 0.62, 0, 0, 6.28); g.fill();
        }
        g.strokeStyle = '#ffd040'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(fr * 0.5, -fr * 0.6); g.stroke();
        g.restore();
      }
    } else {
      const pal = palette ?? ['#e0308a', '#f05aa8', '#c81e74', '#ff7ac0'];
      for (let k = 0; k < 26; k++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * w * 0.42;
        const cx = w / 2 + Math.cos(a) * d, cy = h / 2 + Math.sin(a) * d;
        for (let j = 0; j < 9; j++) {
          g.fillStyle = pal[Math.floor(r() * pal.length)];
          g.save(); g.translate(cx + (r() - 0.5) * 9, cy + (r() - 0.5) * 9); g.rotate(r() * 6.28);
          g.beginPath(); g.moveTo(0, -3.2); g.lineTo(2.8, 1.8); g.lineTo(-2.8, 1.8); g.closePath(); g.fill(); g.restore();
        }
      }
    }
  }, false),
  /** Fronda de palmera con alfa. */
  frond: () => makeTex('pFrond', 64, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.strokeStyle = '#6a7a3a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 4); g.stroke();
    const r = rng(113);
    for (let y = 10; y < h - 6; y += 5) for (const s of [-1, 1]) {
      const len = (w / 2 - 2) * Math.sin((y / h) * Math.PI) * (0.8 + r() * 0.2);
      g.strokeStyle = ['#3f8a32', '#57a63a', '#2e6a2a', '#79c048'][Math.floor(r() * 4)]; g.lineWidth = 2.6;
      g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * len * 0.6, y + 4, w / 2 + s * len, y + 12); g.stroke();
    }
  }, false),
  /** Hierba silvestre con florecillas (tarjetas verticales con alfa). */
  wildflowers: () => makeTex('pWildFl', 128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const r = rng(151);
    for (let i = 0; i < 200; i++) {
      const x = 8 + r() * (w - 16), len = 18 + r() * 60, a = -Math.PI / 2 + (r() - 0.5) * 0.9;
      g.strokeStyle = ['#3f7f22', '#4c9a26', '#6dbb34', '#86cc3e'][Math.floor(r() * 4)]; g.lineWidth = 1.8 + r() * 1.6; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + Math.cos(a) * len * 0.5, h - len * 0.5, x + Math.cos(a) * len, h + Math.sin(a) * len); g.stroke();
    }
    const cols = ['#ffffff', '#fff27a', '#ffd23a', '#f7a6d0', '#ffffff', '#c9b6ff'];
    for (let i = 0; i < 34; i++) {
      const x = 10 + r() * (w - 20), y = h * 0.25 + r() * h * 0.55;
      g.fillStyle = cols[Math.floor(r() * cols.length)];
      for (let p = 0; p < 5; p++) { const a = p * 1.2566; g.beginPath(); g.arc(x + Math.cos(a) * 2.2, y + Math.sin(a) * 2.2, 1.8, 0, 6.28); g.fill(); }
      g.fillStyle = '#f0b020'; g.beginPath(); g.arc(x, y, 1.3, 0, 6.28); g.fill();
    }
  }, false),
  /** Hierba alta / arbusto con alfa (tarjetas verticales). */
  bush: () => makeTex('pBush', 128, 128, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const r = rng(127);
    for (let i = 0; i < 260; i++) {
      const x = 8 + r() * (w - 16), len = 20 + r() * 70, a = -Math.PI / 2 + (r() - 0.5) * 0.9;
      g.strokeStyle = ['#3f7f22', '#4c9a26', '#6dbb34', '#86cc3e'][Math.floor(r() * 4)]; g.lineWidth = 2 + r() * 2; g.lineCap = 'round';
      g.beginPath(); g.moveTo(x, h); g.quadraticCurveTo(x + Math.cos(a) * len * 0.5, h - len * 0.5, x + Math.cos(a) * len, h + Math.sin(a) * len); g.stroke();
    }
  }, false),
};

// Las texturas antiguas se redirigen a las nuevas pintadas a mano
Tex.grass = () => Painted.grass();
Tex.sand = (color = '#C6B087') => Painted.sand(color);
Tex.asphalt = () => Painted.asphalt();
Tex.concrete = (base = '#767B82', key = 'concrete') => Painted.concrete(base, key);
Tex.dirtyConcrete = () => Painted.concrete('#8a8e94', 'dirty');
Tex.ishigaki = () => Painted.stones('#9a9890', 'ishigaki', false);
Tex.stucco = (base = '#DEC89A') => Painted.stucco(base);
Tex.wood = (base = '#5A4435', key = 'wood') => Painted.planksV(shade(base, 1.55), key);
Tex.planks = (base = '#8a6a4a') => Painted.planksV(base, 'pl');
Tex.kawara = (base = '#303740') => Painted.kawara(shade(base, 1.15));
Tex.rock = () => Painted.stones('#7a7c80', 'rock', true);
Tex.whitewash = () => Painted.stucco('#F0F2F6');
Tex.ballast = () => Painted.dirt();
