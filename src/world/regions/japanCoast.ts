import * as THREE from 'three';
import { RegionContext, RegionModule } from '../regionManager';
import { Builder, TreeBatch, addAO, bushCards, bushMaterial, leafCardCluster, leafMaterial, mergeGeos, bicycle, cat, postbox, laundryLine, fishSchool, guardrail, gulls, loneFigure, powerPole, vendingMachine, ferry } from '../propsFactory';
import { Tex, makeTex, Painted } from '../../textures/proceduralTextures';
import { createSplatMaterial } from '../../shaders/splatMaterial';
import { createWaterMaterial, bakeDepthTexture } from '../../shaders/waterShader';
import { Collider, Surface, rectCollider } from '../worldTypes';

/* -------------------------------------------------------------------------- geografía */
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Línea de costa (x del borde del malecón) en función de z: recta y luego curva al mar. */
export const coastX = (z: number) => 8 + 10 * smooth(30, 110, z);
/** Centro de la carretera litoral. */
export const roadX = (z: number) => (z < -28 ? -7 : z < -8 ? -7 + 10 * smooth(-28, -8, z) : coastX(z) - 5);
const hillX = (z: number) => -31 + 5 * Math.sin(z * 0.035) + 3 * Math.sin(z * 0.011 + 1);
const GROUND = 2;
/** Vía doble: x del eje entre vías; curva hacia el mar más allá de z=-110. */
const railX = (z: number) => 4.7 + (z < -110 ? Math.pow(-110 - z, 2) * 0.02 : 0);
const RAIL_Y = 2.0;
/** Canal de piedra con carpas: interior de agua (x0..x1, z0..z1). */
const CANAL = { x0: -23, x1: -0.5, z0: 55, z1: 58, bed: GROUND - 1.7, water: GROUND - 0.75 };

function hash(x: number, z: number) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

interface Pad { x0: number; x1: number; z0: number; z1: number; y: number; m: number }
const PADS: Pad[] = [
  { x0: -52, x1: -36.5, z0: -108, z1: -82, y: 6.0, m: 5 },   // explanada del santuario
];
/** Promontorios rocosos boscosos en el mar */
const BUMPS = [
  { x: 46, z: 104, r: 17, h: 15 },
  { x: 40, z: -168, r: 24, h: 17 },
];

function roofCapM(b: Builder, roof: string) { return b.mat('roofCap' + roof, { color: new THREE.Color(roof).multiplyScalar(0.8).getStyle() }); }

export class JapanCoast extends RegionModule {
  id = 0;
  name = 'Costa de Shonan (Japón)';
  sandColor = '#C6B087';
  ambience = 'japan' as const;
  train!: { group: THREE.Group; cars: THREE.Group[]; colliders: Collider[] };
  trainSpeed = 0;
  trainPos = new THREE.Vector3();

  constructor() {
    super();
    this.bounds.set(-75, -138, 70, 128);
    this.waterBounds.set(-10, -210, 200, 420);
    this.spawn.set(0.2, GROUND + 1.0, -58);
    this.spawnYaw = Math.PI;
  }

  terrainHeight(x: number, z: number): number {
    const c = coastX(z), d = x - c;
    let y: number;
    if (d < 0) {
      y = GROUND;
      const r = hillX(z) - x;
      if (r > 0) y += (r < 5 ? r * r * 0.07 : 1.75 + (r - 5) * 0.62) * (0.85 + 0.3 * vnoise(x * 0.05, z * 0.05)) + vnoise(x * 0.15, z * 0.15) * 1.2 * Math.min(1, r / 8);
      y = Math.min(y, 34);
    } else if (d < 2.5) y = GROUND - d * 0.56;
    else {
      y = 0.6 - (d - 2.5) * 0.07 - Math.pow(Math.max(0, d - 14), 1.3) * 0.08;
      y = Math.max(y, -10);
    }
    for (const p of PADS) {
      const dx = Math.max(p.x0 - x, 0, x - p.x1), dz = Math.max(p.z0 - z, 0, z - p.z1);
      const dd = Math.hypot(dx, dz);
      if (dd < p.m) { const k = smooth(p.m, 0, dd); y = y + (p.y - y) * k; }
    }
    if (x >= CANAL.x0 - 0.01 && x <= CANAL.x1 + 0.01 && z >= CANAL.z0 - 0.8 && z <= CANAL.z1 + 0.8) return CANAL.bed;
    for (const b of BUMPS) {
      const dd = Math.hypot(x - b.x, z - b.z);
      if (dd < b.r) { const k = 1 - dd / b.r; y = Math.max(y, -3 + (b.h + 3) * Math.pow(k, 0.7) + vnoise(x * 0.3, z * 0.3) * 2 * k); }
    }
    return y;
  }

  private rocks: { x: number; z: number; r: number }[] = [];
  bakeHeight(x: number, z: number) {
    let h = this.terrainHeight(x, z);
    for (const c of this.colliders) {
      if (c.max.y > -3 && x >= c.min.x && x <= c.max.x && z >= c.min.z && z <= c.max.z && c.min.y < 0.2) h = Math.max(h, 0.4);
    }
    for (const r of this.rocks) if (Math.hypot(x - r.x, z - r.z) < r.r) h = Math.max(h, 0.3);
    return h;
  }

  surfaceAt(x: number, z: number): Surface {
    const d = x - coastX(z);
    if (d > 2.5) return 'sand';
    if (d > 0) return 'stone';
    if (x < hillX(z)) return 'grass';
    if (Math.abs(x - roadX(z)) < 3) return 'asphalt';
    return 'concrete';
  }

  zoneName(x: number, z: number): string {
    if (x < -14 && x > -28 && z > -24 && z < -6) return 'Washitsu con vistas al mar';
    if (x > coastX(z) + 2.5) return z < -44 && z > -125 ? 'Playa del apeadero' : this.terrainHeight(x, z) < 0 ? 'Mar de Shonan' : 'Playa de Shonan';
    if (z < -82 && z > -110 && x < -10) return 'Santuario · Natsumatsuri';
    if (z > -44 && z < -25) return 'Konbini de la esquina';
    if (z <= -44 && z > -125) return x > coastX(z) + 2 ? 'Playa del apeadero' : 'Apeadero costero';
    if (x > CANAL.x0 - 3 && x < CANAL.x1 + 2 && z > CANAL.z0 - 9 && z < CANAL.z1 + 9) return 'Canal de las carpas';
    if (z > 30) return 'Carretera litoral';
    if (z > 8 && z < 24 && x > coastX(z)) return 'Muelle del ferry';
    return 'Pueblo costero de Shonan';
  }

  build(ctx: RegionContext) {
    const b = new Builder(this);
    this.buildTerrain(b);
    this.buildRoad(b);
    this.buildRailway(b);
    this.buildStation(b);
    this.buildTown(b);
    this.buildCanal(b);
    this.buildKonbini(b);
    this.buildWashitsu(b, ctx);
    this.buildFestival(b);
    this.buildCoastRoad(b);
    this.buildBeach(b);
    this.buildFerryPier(b, ctx);
    this.buildPowerLines(b);
    this.buildTrees(b);
    gulls(b, 40, -30, 14, 3);
    gulls(b, 45, 60, 18, 2);
    this.definePostcards();
  }

  /* --------------------------------------------------------------- terreno base */
  private buildTerrain(b: Builder) {
    const x0 = -95, x1 = 130, z0 = -215, z1 = 215, sx = 1.5, sz = 1.5;
    const nx = Math.round((x1 - x0) / sx), nz = Math.round((z1 - z0) / sz);
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
    geo.rotateX(-Math.PI / 2);
    geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const pos = geo.attributes.position;
    const cols = new Float32Array(pos.count * 3);
    // Pesos de mezcla: césped, arena, tierra/gravilla, roca. El color de vértice es tinte + AO.
    const splat = new Float32Array(pos.count * 4);
    const forestTint = new THREE.Color('#7a9a86'), white = new THREE.Color(1, 1, 1), wetTint = new THREE.Color('#b8b0a0');
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i);
      const y = this.terrainHeight(x, z);
      pos.setY(i, y);
      const d = x - coastX(z);
      const n = vnoise(x * 0.3, z * 0.3);
      const slope = Math.abs(this.terrainHeight(x + 1, z) - this.terrainHeight(x - 1, z)) + Math.abs(this.terrainHeight(x, z + 1) - this.terrainHeight(x, z - 1));
      let gw = 0, sw = 0, dw = 0, rw = 0;
      c.copy(white);
      if (y > GROUND + 0.3 && d < 0) { gw = 1; dw = 0.25; c.lerp(forestTint, Math.min(1, (y - GROUND) / 6) * 0.7 + n * 0.15); if (slope > 2.2) { rw = 1.1; gw = 0.4; } }
      else if (d < 0) { dw = 1; gw = n > 0.55 ? 1.0 : 0.45; }
      else if (d < 2.5) { rw = 1; dw = 0.3; }
      else if (y > 0.05) { sw = 1; if (y < 0.25) c.copy(wetTint); }
      else { sw = 1; c.setRGB(0.9, 0.88, 0.8); }
      for (const bm of BUMPS) if (Math.hypot(x - bm.x, z - bm.z) < bm.r) { if (y > 1.5) { gw = 1; rw = slope > 1.6 ? 1 : 0.3; sw = 0; dw = 0; c.lerp(forestTint, 0.6); } else { rw = 1; gw = sw = dw = 0; } }
      c.multiplyScalar(0.94 + n * 0.12);
      cols.set([c.r, c.g, c.b], i * 3);
      splat.set([gw, sw, dw, rw], i * 4);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    geo.setAttribute('splat', new THREE.BufferAttribute(splat, 4));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, createSplatMaterial([Painted.grass(), Painted.sand(this.sandColor), Painted.dirt(), Painted.stones('#8a8a84', 'terrainRock', true)], [3.5, 5, 4, 5]));
    m.receiveShadow = true;
    b.parent.add(m);

    // Malecón de mampostería (ishigaki) siguiendo la costa
    this.ribbon(b, (z) => coastX(z) + 1.25, 2.9, -205, 205, 2, (z, side) => (side < 0 ? GROUND + 0.02 : 0.62), b.tex(Tex.ishigaki()), 3);
    // Bordillo superior del malecón
    this.ribbon(b, (z) => coastX(z) - 0.25, 0.5, -205, 205, 2, () => GROUND + 0.2, b.tex(Tex.concrete('#a3a7ad', 'curb')), 2, true);
  }

  /** Cinta de geometría que sigue una curva x(z) (carreteras, líneas, malecón…). */
  ribbon(b: Builder, xf: (z: number) => number, width: number, z0: number, z1: number, step: number,
    yf: (z: number, side: number) => number, mat: THREE.Material, uvLen = 4, box = false, skip?: (z: number) => boolean) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    let v = 0, k = 0;
    for (let z = z0; z <= z1 + 0.001; z += step) {
      const x = xf(z);
      const dx = (xf(z + 0.5) - xf(z - 0.5));
      const nrm = new THREE.Vector2(1, -dx).normalize();
      for (const side of [-1, 1]) {
        pos.push(x + nrm.x * side * width / 2, yf(z, side), z + nrm.y * side * width / 2);
        uv.push(side < 0 ? 0 : 1, v);
      }
      if (k > 0 && !(skip && skip(z - step / 2))) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      v += step / uvLen; k++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) { // asegurar normales hacia arriba
      const ix = g.index!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); }
      g.computeVertexNormals();
    }
    const m = b.mesh(g, mat, 0, 0, 0, 0, undefined, 0);
    m.castShadow = box;
    return m;
  }

  /* --------------------------------------------------------------- carretera */
  private buildRoad(b: Builder) {
    const asphalt = b.tex(Tex.asphalt());
    const yR = () => GROUND + 0.03;
    this.ribbon(b, roadX, 6, -140, 130, 1, yR, asphalt, 6);
    // pintura gastada y algo desaturada
    const worn = Painted.wornPaint();
    const white = new THREE.MeshLambertMaterial({ color: '#e6e4da', map: worn, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2 });
    const yellow = new THREE.MeshLambertMaterial({ color: '#dcb04c', map: worn, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2 });
    const yL = () => GROUND + 0.05;
    this.ribbon(b, (z) => roadX(z) - 2.75, 0.15, -140, 130, 1, yL, white);
    this.ribbon(b, (z) => roadX(z) + 2.75, 0.15, -140, 130, 1, yL, white);
    // Línea central: continua en la carretera litoral, discontinua en el pueblo
    this.ribbon(b, roadX, 0.14, -8, 130, 1, yL, yellow);
    this.ribbon(b, roadX, 0.12, -140, -8, 1, yL, yellow, 4, false, (z) => Math.floor(z / 3) % 2 === 0);
    // Línea de parada y rombo vial ◇
    b.box(2.7, 0.02, 0.35, white, roadX(40) - 1.4, GROUND + 0.04, 40);
    const dia = new THREE.MeshLambertMaterial({ map: Tex.diamondRoad(), transparent: true, polygonOffset: true, polygonOffsetFactor: -3 });
    for (const z of [-33, 50]) { const p = b.plane(2.2, 3.4, dia, roadX(z) - 1.4, GROUND + 0.055, z); p.rotation.x = -Math.PI / 2; p.receiveShadow = true; }
    // Aceras de hormigón en el pueblo
    const side = b.tex(Tex.concrete('#9da1a6', 'sidewalk'));
    this.ribbon(b, (z) => roadX(z) - 4, 2, -140, 130, 2, () => GROUND + 0.12, side, 2, true);
  }

  /* --------------------------------------------------------------- ferrocarril */
  private railPath: THREE.Vector3[] = [];
  private railLen: number[] = [];
  private buildRailway(b: Builder) {
    // Polilínea de la vía (eje entre vías), desde la toperas (z=-46) hasta el túnel
    for (let z = -46; z >= -182; z -= 1) this.railPath.push(new THREE.Vector3(railX(z), RAIL_Y, z));
    let acc = 0; this.railLen = [0];
    for (let i = 1; i < this.railPath.length; i++) { acc += this.railPath[i].distanceTo(this.railPath[i - 1]); this.railLen.push(acc); }

    const ballast = b.tex(Tex.ballast());
    this.ribbon(b, railX, 6, -182, -46, 1, (z) => RAIL_Y + 0.18 + 0 * z, ballast, 3, true);
    // Viaducto sobre la playa en la curva
    const conc = b.tex(Tex.concrete('#8c9097', 'viaduct'));
    for (let z = -112; z >= -160; z -= 6) {
      const x = railX(z);
      if (this.terrainHeight(x, z) < RAIL_Y - 0.5) {
        const h = RAIL_Y - Math.max(-6, this.terrainHeight(x, z));
        b.box(1.4, h, 1.4, conc, x, RAIL_Y - h, z);
        this.colliders.push(rectCollider(x - 0.7, x + 0.7, -8, RAIL_Y, z - 0.7, z + 0.7, 'concrete', { walkable: false }));
      }
    }
    for (let z = -112; z >= -170; z -= 2) {
      const x = railX(z), x2 = railX(z - 2);
      if (this.terrainHeight(x, z) < RAIL_Y) {
        const seg = b.box(6.4, 0.6, Math.hypot(2, x2 - x) + 0.1, conc, (x + x2) / 2, RAIL_Y - 0.45, z - 1, Math.atan2(x2 - x, -2));
        seg.castShadow = true;
      }
    }
    // Traviesas (instanciadas) y carriles
    const sleeperGeo = addAO(new THREE.BoxGeometry(2.3, 0.14, 0.24));
    const sleepers = new THREE.InstancedMesh(sleeperGeo, b.tex(Tex.rail()), 2 * 220);
    let n = 0; const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
    for (let i = 0; i < this.railPath.length - 1 && n < 440; i++) {
      const p = this.railPath[i], p2 = this.railPath[i + 1];
      const ang = Math.atan2(p2.x - p.x, p2.z - p.z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ang);
      for (const off of [-1.4, 1.4]) {
        const ox = Math.cos(ang) * off, oz = -Math.sin(ang) * off;
        m4.compose(new THREE.Vector3(p.x + ox, RAIL_Y + 0.25, p.z + oz), q, one);
        sleepers.setMatrixAt(n++, m4);
      }
    }
    sleepers.count = n; sleepers.receiveShadow = true;
    b.parent.add(sleepers);
    const steel = new THREE.MeshLambertMaterial({ color: '#8a8f96' });
    for (const off of [-2.15, -0.65, 0.65, 2.15]) this.ribbon(b, (z) => railX(z) + off, 0.09, -182, -46, 1, () => RAIL_Y + 0.42, steel, 4, true);
    // Topera al final de la vía
    for (const off of [-1.4, 1.4]) { b.box(1.8, 0.8, 0.4, b.col('#c9372c'), railX(-46) + off, RAIL_Y + 0.3, -45.6); }
    // Catenaria: postes metálicos con cruceta y cables
    let prev: THREE.Vector3[] | null = null;
    for (let z = -50; z >= -150; z -= 20) {
      const x = railX(z) - 3.2;
      const baseY = Math.max(this.terrainHeight(x, z), RAIL_Y);
      const pole = b.col('#7d838b');
      b.box(0.22, RAIL_Y + 6.2 - baseY, 0.22, pole, x, baseY, z);
      b.box(5.6, 0.14, 0.14, pole, x + 2.9, RAIL_Y + 5.9, z);
      b.box(0.1, 0.9, 0.1, pole, x + 5.6, RAIL_Y + 5.0, z);
      const pts = [new THREE.Vector3(x + 1.6, RAIL_Y + 5.4, z), new THREE.Vector3(x + 4.4, RAIL_Y + 5.4, z), new THREE.Vector3(x, RAIL_Y + 6.2, z)];
      if (prev) pts.forEach((p, i) => b.cable(prev![i], p, i === 2 ? 0.5 : 0.15));
      prev = pts;
    }
    // Portal del túnel en el promontorio
    const tz = -150 - 9;
    const tx = railX(tz);
    const portal = b.tex(Tex.concrete('#80858c', 'portal'));
    b.box(9, 7, 2, portal, tx, RAIL_Y - 1, tz + 1, Math.atan2(railX(tz - 1) - tx, -1));
    const hole = new THREE.MeshBasicMaterial({ color: '#07090d' });
    const holeM = b.plane(6.6, 5.4, hole, tx + 0.05, RAIL_Y + 2.6, tz + 2.05, Math.atan2(railX(tz - 1) - tx, -1) + Math.PI);
    holeM.receiveShadow = false;
    this.buildTrain(b);
  }

  private buildTrain(b: Builder) {
    // Tren local de dos tonos (crema arriba, verde abajo) con ventanas de marco plateado
    const side = makeTex('trainSide2', 512, 128, (g, w, h) => {
      g.fillStyle = '#efe5c2'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f6b45'; g.fillRect(0, h * 0.62, w, h * 0.38);
      g.fillStyle = '#efe5c2'; g.fillRect(0, h * 0.7, w, 4);
      g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, h * 0.62, w, 2);
      g.fillStyle = '#c9c1a0'; g.fillRect(0, 0, w, 5); // canalón
      const glass = (x: number, y: number, ww: number, hh: number) => {
        g.fillStyle = '#b8bec4'; g.beginPath(); g.roundRect(x - 2.5, y - 2.5, ww + 5, hh + 5, 5); g.fill();
        const gr = g.createLinearGradient(x, y, x + ww * 0.4, y + hh);
        gr.addColorStop(0, '#cfe8fa'); gr.addColorStop(0.4, '#4f86b8'); gr.addColorStop(1, '#1a3554');
        g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, ww, hh, 4); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x + ww * 0.2, y + hh - 3); g.lineTo(x + ww * 0.55, y + 3); g.stroke();
        g.fillStyle = '#9aa2aa'; g.fillRect(x, y + hh * 0.42, ww, 2); // travesaño
      };
      const doors = [60, 236, 412];
      for (const dx of doors) {
        g.fillStyle = 'rgba(40,50,40,0.45)'; g.fillRect(dx - 1, 10, 38, h - 14);
        g.fillStyle = '#e6dcb8'; g.fillRect(dx, 11, 17, h - 16); g.fillRect(dx + 19, 11, 17, h - 16);
        g.fillStyle = '#2f6b45'; g.fillRect(dx, h * 0.62, 17, h * 0.38 - 5); g.fillRect(dx + 19, h * 0.62, 17, h * 0.38 - 5);
        glass(dx + 3, 18, 11, 38); glass(dx + 22, 18, 11, 38);
      }
      for (let x = 8; x < w - 30; x += 44) {
        if (doors.some((d) => x + 38 > d - 4 && x < d + 40)) continue;
        glass(x + 4, 22, 34, 40);
      }
      // costuras y remaches
      g.fillStyle = 'rgba(60,50,30,0.25)';
      for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 1, h);
    }, false);
    const front = makeTex('trainFront2', 128, 128, (g, w, h) => {
      g.fillStyle = '#efe5c2'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2f6b45'; g.fillRect(0, h * 0.62, w, h * 0.38);
      g.fillStyle = '#efe5c2'; g.fillRect(0, h * 0.7, w, 4);
      // indicador de destino (sin texto legible)
      g.fillStyle = '#1b1d22'; g.fillRect(34, 6, 60, 14);
      g.fillStyle = '#ffb44a'; for (let i = 0; i < 6; i++) g.fillRect(40 + i * 9, 10, 6, 6);
      for (const x of [8, 68]) {
        g.fillStyle = '#9aa2aa'; g.beginPath(); g.roundRect(x - 3, 24, 58, 50, 8); g.fill();
        const gr = g.createLinearGradient(x, 26, x + 30, 74);
        gr.addColorStop(0, '#d8eefc'); gr.addColorStop(0.45, '#4f86b8'); gr.addColorStop(1, '#14304e');
        g.fillStyle = gr; g.beginPath(); g.roundRect(x, 27, 52, 44, 6); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 10, 66); g.lineTo(x + 30, 32); g.stroke();
      }
      for (const x of [20, 108]) {
        g.fillStyle = '#d0d4d8'; g.beginPath(); g.arc(x, 96, 9, 0, 6.28); g.fill();
        g.fillStyle = '#fff6d0'; g.beginPath(); g.arc(x, 96, 6, 0, 6.28); g.fill();
        g.fillStyle = '#d8302a'; g.fillRect(x - 5, 110, 10, 5);
      }
      g.fillStyle = '#c8ccd0'; g.fillRect(52, 100, 24, 10);
    }, false);
    const sideM = new THREE.MeshLambertMaterial({ map: side, vertexColors: true });
    const frontM = new THREE.MeshLambertMaterial({ map: front, vertexColors: true });
    const roofM = b.col('#a4aab0'), under = b.col('#1d2126'), metal = b.col('#6c737a');
    const group = new THREE.Group(); b.parent.add(group);
    const cars: THREE.Group[] = []; const colliders: Collider[] = [];
    for (let i = 0; i < 2; i++) {
      const car = new THREE.Group(); group.add(car);
      const body = new THREE.BoxGeometry(2.8, 2.9, 15.2);
      const mats = [sideM, sideM, roofM, under, frontM, frontM];
      addAO(body, 0.2);
      const m = new THREE.Mesh(body, mats); m.position.y = 0.8 + 1.45; m.castShadow = m.receiveShadow = true; car.add(m);
      const roof = new THREE.Mesh(addAO(new THREE.CylinderGeometry(1.4, 1.4, 15.2, 14, 1, false, -Math.PI / 2, Math.PI)), roofM);
      roof.rotation.x = -Math.PI / 2; roof.scale.set(1, 1, 0.25); roof.position.y = 3.68; roof.castShadow = true; car.add(roof);
      // faldón bajo la caja y canalones laterales
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 13.6), under); skirt.position.set(0, 0.65, 0); car.add(skirt);
      for (const sx of [-1, 1]) { const gt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 15.2), roofM); gt.position.set(sx * 1.42, 3.72, 0); car.add(gt); }
      // equipos de aire acondicionado sobre el techo
      for (const az of [-4, 4]) {
        const ac = new THREE.Mesh(addAO(new THREE.BoxGeometry(1.5, 0.32, 2.6), 0.3), b.col('#c6cbd0')); ac.position.set(0, 4.0, az); ac.castShadow = true; car.add(ac);
        for (let k = -1; k <= 1; k++) { const fin = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.12), metal); fin.position.set(0, 4.17, az + k * 0.7); car.add(fin); }
      }
      // pantógrafo en rombo (solo en el primer coche)
      if (i === 0) {
        const pg = new THREE.Group(); pg.position.set(0, 4.05, 1); car.add(pg);
        const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.6), metal); pg.add(base);
        for (const sz of [-1, 1]) for (const up of [0, 1]) {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.95), metal);
          arm.position.set(0, 0.28 + up * 0.5, sz * (up ? 0.32 : 0.32));
          arm.rotation.x = (up ? -1 : 1) * sz * 0.85; pg.add(arm);
        }
        const shoe = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.06, 0.12), metal); shoe.position.y = 0.95; pg.add(shoe);
      }
      // bogies con ruedas
      for (const bz of [-5.5, 5.5]) {
        const bg = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.45, 2.6), under); bg.position.set(0, 0.6, bz); car.add(bg);
        for (const wz of [-0.85, 0.85]) for (const sx of [-1, 1]) {
          const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 12), metal);
          wh.rotation.z = Math.PI / 2; wh.position.set(sx * 0.72, 0.42, bz + wz); car.add(wh);
        }
      }
      // enganche
      const cp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, 0.6), metal); cp.position.set(0, 0.95, i === 0 ? 7.8 : -7.8); car.add(cp);
      cars.push(car);
      const c = rectCollider(0, 0, 0, 0, 0, 0, 'concrete', { walkable: false });
      colliders.push(c); this.colliders.push(c);
    }
    this.train = { group, cars, colliders };
    // Programación: parado en el andén → sale hacia el túnel → regresa
    const sStation = this.sAt(-65.5);
    const sEnd = this.railLen[this.railLen.length - 1] - 2;
    const cycle = [12, 18, 10, 18]; // parado, saliendo, oculto, llegando
    const total = cycle.reduce((a, c) => a + c, 0);
    let lastPhase = -1;
    this.updaters.push((_dt, t) => {
      const tt = t % total;
      let s = sStation, phase = 0, prevS = this.trainS;
      if (tt < cycle[0]) { s = sStation; phase = 0; }
      else if (tt < cycle[0] + cycle[1]) { const u = (tt - cycle[0]) / cycle[1]; s = sStation + (sEnd - sStation) * u * u; phase = 1; }
      else if (tt < cycle[0] + cycle[1] + cycle[2]) { s = sEnd; phase = 2; }
      else { const u = (tt - cycle[0] - cycle[1] - cycle[2]) / cycle[3]; s = sEnd + (sStation - sEnd) * (1 - (1 - u) * (1 - u)); phase = 3; }
      if (phase !== lastPhase) { if (phase === 1) this.ctx.sfx('bell', this.railPath[30]); lastPhase = phase; }
      this.trainS = s;
      this.trainSpeed = Math.abs(s - prevS) / Math.max(_dt, 1e-3);
      group.visible = phase !== 2;
      // Cada coche: centrado a s + offset (coche 0 en cabeza hacia la topera)
      cars.forEach((car, i) => {
        const sc = s - 7.8 + i * 15.6;
        const a = this.railPoint(sc - 6), c = this.railPoint(sc + 6);
        const mid = a.clone().add(c).multiplyScalar(0.5);
        const off = -1.4; // vía interior (junto al andén)
        const ang = Math.atan2(c.x - a.x, c.z - a.z);
        car.position.set(mid.x + Math.cos(ang) * off, RAIL_Y + 0.05, mid.z - Math.sin(ang) * off);
        car.rotation.y = ang;
        if (i === 0) this.trainPos.copy(car.position);
        const col = colliders[i];
        const hw = Math.abs(Math.cos(ang)) * 1.4 + Math.abs(Math.sin(ang)) * 7.6, hd = Math.abs(Math.sin(ang)) * 1.4 + Math.abs(Math.cos(ang)) * 7.6;
        if (phase === 2) { col.min.set(9999, 0, 9999); col.max.set(9999, 0, 9999); }
        else { col.min.set(car.position.x - hw, RAIL_Y, car.position.z - hd); col.max.set(car.position.x + hw, RAIL_Y + 4.2, car.position.z + hd); }
      });
    });
  }
  private trainS = 0;
  private sAt(z: number) { const i = Math.round(-46 - z); return this.railLen[Math.max(0, Math.min(this.railLen.length - 1, i))]; }
  private railPoint(s: number) {
    const L = this.railLen; s = Math.max(0, Math.min(L[L.length - 1], s));
    let lo = 0, hi = L.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (L[mid] < s) lo = mid; else hi = mid; }
    const u = (s - L[lo]) / Math.max(1e-6, L[hi] - L[lo]);
    return this.railPath[lo].clone().lerp(this.railPath[hi], u);
  }

  /* --------------------------------------------------------------- apeadero */
  private buildStation(b: Builder) {
    const z0 = -82, z1 = -49, x0 = -1.2, x1 = 1.75, top = GROUND + 0.95;
    const conc = b.tex(Tex.concrete('#8e9298', 'platform'));
    // muro de mampostería con losa de baldosas que vuela sobre él (canto en relieve)
    b.box(x1 - x0 - 0.1, top - GROUND - 0.14, z1 - z0 - 0.1, b.tex(Painted.stones('#a8a294', 'platformWall', false)), (x0 + x1) / 2, GROUND, (z0 + z1) / 2, 0, undefined, 1.6);
    b.box(x1 - x0 + 0.1, 0.16, z1 - z0 + 0.1, b.tex(Painted.paving('#bcb6a6', 64)), (x0 + x1) / 2, top - 0.16, (z0 + z1) / 2, 0, undefined, 2.2);
    this.colliders.push(rectCollider(x0, x1, GROUND - 1, top, z0, z1, 'concrete'));
    // Rampa de acceso al norte
    this.colliders.push(rectCollider(x0, x1, GROUND - 1, top, z1, z1 + 4, 'concrete', { ramp: { axis: 'z', from: top, to: GROUND + 0.05 } }));
    const rampGeo = new THREE.BufferGeometry();
    rampGeo.setAttribute('position', new THREE.Float32BufferAttribute([x0, top, z1, x1, top, z1, x1, GROUND + 0.05, z1 + 4, x0, top, z1, x1, GROUND + 0.05, z1 + 4, x0, GROUND + 0.05, z1 + 4], 3));
    rampGeo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 2, 0, 0, 1, 2, 0, 2], 2));
    rampGeo.computeVertexNormals();
    b.mesh(rampGeo, conc);
    // Franja táctil amarilla en el borde de vías
    b.box(0.32, 0.02, z1 - z0, b.col('#F2C21B'), x1 - 0.32, top, (z0 + z1) / 2);
    b.box(0.08, 0.04, z1 - z0, b.col('#f1f1ea'), x1 - 0.04, top, (z0 + z1) / 2);
    // Barandilla tubular blanca con postes rojos en el lado del pueblo
    for (let z = z0 + 0.5; z <= z1; z += 2.2) b.cyl(0.05, 0.05, 1.05, b.col('#e0472a'), x0 + 0.12, top, z, 6);
    for (const hh of [0.55, 1.02]) { const r = b.box(0.07, 0.07, z1 - z0, b.col('#f3f3f0'), x0 + 0.12, top + hh, (z0 + z1) / 2); r.castShadow = true; }
    this.colliders.push(rectCollider(x0 - 0.1, x0 + 0.25, top, top + 1.1, z0, z1, 'concrete', { walkable: false, camera: false }));
    // Marquesina de madera con tejas kawara
    const wood = b.tex(Tex.wood('#3b2c22', 'stationWood'));
    const sz = -66;
    for (const dz of [-3.6, 0, 3.6]) b.box(0.18, 2.7, 0.18, wood, 0.2, top, sz + dz);
    b.box(0.3, 0.3, 8.4, wood, 0.2, top + 2.65, sz);
    b.gable(9.2, 2.8, 0.65, b.mat('kawaraS', { map: Tex.kawara(), side: THREE.DoubleSide }), 0.25, top + 2.9, sz, Math.PI / 2);
    b.box(0.08, 1.6, 7.2, wood, -0.55, top, sz); // pared trasera
    // Banco de madera
    b.box(0.5, 0.42, 2.4, b.tex(Tex.planks('#8a6a4a')), -0.15, top, sz + 1.2);
    b.box(0.08, 0.5, 2.4, b.tex(Tex.planks('#8a6a4a')), -0.43, top + 0.42, sz + 1.2);
    this.interactables.push({ pos: new THREE.Vector3(0.15, top, sz + 1.2), radius: 1.6, label: 'Sentarse en el banco', action: () => this.ctx.sit({
      pos: new THREE.Vector3(-0.15, top + 0.42, sz + 1.2), yaw: Math.PI / 2,
      camPos: new THREE.Vector3(-0.4, top + 1.6, sz + 6.5), look: new THREE.Vector3(9, top + 0.6, sz - 6),
    }) });
    // Hortensias al pie del muro del andén (lado del pueblo)
    const hydP = [undefined, ['#8a6ad8', '#a48ae8', '#c4b0f4', '#e0d4ff', '#6f58c0'], ['#d86aa8', '#e88cc0', '#f4b4d8', '#ffd6ea', '#b55a9c']];
    for (let z = z0 + 1.5, i = 0; z < z1 - 0.5; z += 2.6, i++) this.flowerBush(b, x0 - 0.75, GROUND, z + hash(z, 3) * 0.8, 0.75 + hash(z, 9) * 0.2, 'hydrangea', hydP[i % 3], 3);
    {
      const pts: [number, number, number, number][] = [];
      for (let z = -125; z < -30; z += 0.9) for (let k = 0; k < 2; k++) {
        const x = -3.3 + hash(z, k) * 1.6;
        if (z > z0 - 1 && z < z1 + 4 && x > x0 - 1.6) continue;
        if (hash(z * 1.7, k + 4) < 0.45) pts.push([x, GROUND, z + hash(k, z) * 0.6, 0.8 + hash(z, k + 9) * 0.7]);
      }
      this.meadow(b, pts);
    }
    // Máquina expendedora roja adosada
    vendingMachine(b, 0.3, top, sz - 3.0, Math.PI / 2);
    this.addVending(new THREE.Vector3(1.1, top, sz - 3.0));
    // Cartel de estación azul-blanco
    const sign = b.mat('stSign', { map: Tex.stationSign(), side: THREE.DoubleSide });
    b.cyl(0.05, 0.05, 2.1, b.col('#3a3f46'), 0.2, top, -74.5, 6); b.cyl(0.05, 0.05, 2.1, b.col('#3a3f46'), 0.2, top, -72.3, 6);
    b.plane(2.4, 0.6, sign, 0.2, top + 1.9, -73.4, Math.PI / 2);
    // Valla del lado del mar (detrás de la vía) y del pueblo
    for (let z = -125; z < -46; z += 3) b.cyl(0.05, 0.05, 1.1, b.col('#7fa59a'), coastX(z) - 0.4, GROUND, z, 5);
    this.ribbon(b, (z) => coastX(z) - 0.4, 0.06, -125, -46, 3, () => GROUND + 1.05, b.col('#7fa59a'), 4, true);
    this.ribbon(b, (z) => coastX(z) - 0.4, 0.06, -125, -46, 3, () => GROUND + 0.55, b.col('#7fa59a'), 4, true);
    this.colliders.push(rectCollider(coastX(-80) - 0.6, coastX(-80) - 0.2, GROUND - 1, GROUND + 1.1, -125, -46, 'concrete', { walkable: false, camera: false }));
    // Señales de tren: impedir pisar la vía salvo saltando el andén (la vía es transitable a pie)
  }

  private addVending(at: THREE.Vector3) {
    let cans = 0;
    this.interactables.push({
      pos: at, radius: 1.7, label: 'Comprar lata', action: () => {
        cans++;
        this.ctx.sfx('can', at);
        this.ctx.toast(cans === 1 ? '¡Clonc! Un refresco bien frío.' : `Otra lata fría (${cans})`);
        (window as unknown as { __cans?: number }).__cans = ((window as unknown as { __cans?: number }).__cans ?? 0) + 1;
      },
    });
    this.sounds.push({ kind: 'hum', pos: at.clone(), radius: 8 });
  }

  /* --------------------------------------------------------------- casas del pueblo */
  house(b: Builder, x: number, z: number, w: number, d: number, floors: number, opts: { wall?: string; roof?: string; woodBase?: boolean; balcony?: boolean; face?: number; roofType?: 'gable' | 'hip'; lattice?: boolean } = {}) {
    const face = opts.face ?? Math.PI / 2; // por defecto la fachada mira a +X (al mar)
    const g = new THREE.Group(); g.position.set(x, GROUND, z); g.rotation.y = face; b.parent.add(g);
    const fh = 2.9, H = floors * fh;
    const wallM = b.tex(Tex.stucco(opts.wall ?? '#DEC89A'));
    const woodM = b.tex(Tex.wood('#5A4435'));
    // Ejes locales: X = ancho (a lo largo de la calle), Z = profundidad; fachada en +Z
    if (opts.woodBase) {
      b.box(w, fh, d, woodM, 0, 0, 0, 0, g, 2);
      b.box(w, H - fh, d, wallM, 0, fh, 0, 0, g, 3);
    } else b.box(w, H, d, wallM, 0, 0, 0, 0, g, 3);
    b.box(w + 0.1, 0.12, d + 0.1, b.col('#6d5a48'), 0, fh, 0, 0, g); // imposta entre plantas
    // zócalo de piedra oscura con la base ennegrecida
    b.box(w + 0.1, 0.55, d + 0.1, b.tex(Painted.stones('#7a746a', 'plinth', false)), 0, -0.05, 0, 0, g, 1.2);
    // vigas de esquina vistas
    const beamM = b.tex(Tex.wood('#4a3628', 'beam'));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(0.2, H, 0.2, beamM, sx * (w / 2 + 0.02), 0, sz * (d / 2 + 0.02), 0, g);
    // aleros con cabios: tabla frontal (fascia), caballete y bajante de pluviales
    const fasciaM = b.col('#3a3230');
    for (const sz of [-1, 1]) b.box(w + 1.25, 0.18, 0.1, fasciaM, 0, H - 0.17, sz * (d + 1.3) / 2, 0, g);
    b.box(w + 1.3, 0.2, 0.34, roofCapM(b, opts.roof ?? '#303740'), 0, H + 1.5, 0, 0, g);
    for (let i = 0; i <= Math.floor(w / 0.9); i++) b.box(0.08, 0.1, 0.62, fasciaM, -w / 2 + i * 0.9, H - 0.1, d / 2 + 0.31, 0, g);
    b.cyl(0.05, 0.05, H, b.col('#8a9096'), w / 2 + 0.12, 0, d / 2 + 0.12, 6, g);
    const roofM = b.mat('roof' + (opts.roof ?? '#303740'), { map: Tex.kawara(opts.roof ?? '#303740'), side: THREE.DoubleSide });
    if (opts.roofType === 'hip') b.hip(w + 1.2, d + 1.2, 1.5, roofM, 0, H, 0, 0, g, 0.25);
    else b.gable(w + 1.2, d + 1.3, 1.6, roofM, 0, H, 0, 0, g);
    // Ventanas con luz cálida nocturna
    const winM = this.windowMat(b);
    for (let f = 0; f < floors; f++) for (let i = 0; i < Math.max(1, Math.floor(w / 2.6)); i++) {
      const wx = -w / 2 + 1.3 + i * 2.6;
      if (f === 0 && i === 0) { b.box(1, 2.1, 0.06, b.col('#4a3a2c'), wx, 0, d / 2 + 0.02, 0, g); continue; } // puerta
      if (f === 0 && opts.lattice) continue;
      b.plane(1.1, 1.0, winM, wx, f * fh + 1.6, d / 2 + 0.03, 0, g);
      // marco en relieve, alféizar y reja/contraventana
      const frM = b.col('#e8e4da');
      b.box(1.26, 0.08, 0.12, frM, wx, f * fh + 2.1, d / 2 + 0.05, 0, g);
      b.box(1.3, 0.07, 0.22, frM, wx, f * fh + 1.04, d / 2 + 0.1, 0, g);
      for (const sx of [-1, 1]) b.box(0.08, 1.06, 0.12, frM, wx + sx * 0.59, f * fh + 1.06, d / 2 + 0.05, 0, g);
      if (f > 0 && (i + f) % 2 === 0) for (let k = 0; k < 5; k++) b.box(0.03, 0.5, 0.03, b.col('#6a6e74'), wx - 0.5 + k * 0.25, f * fh + 1.12, d / 2 + 0.18, 0, g);
    }
    if (opts.balcony && face === Math.PI / 2) {
      laundryLine(b, new THREE.Vector3(x + d / 2 + 0.85, GROUND + fh + 1.75, z + w * 0.33), new THREE.Vector3(x + d / 2 + 0.85, GROUND + fh + 1.75, z - w * 0.33), 6, Math.round(Math.abs(z)));
    }
    if (opts.balcony) {
      b.box(w * 0.7, 0.12, 1.0, woodM, 0, fh + 0.05, d / 2 + 0.5, 0, g);
      for (let i = 0; i <= 6; i++) b.box(0.06, 0.9, 0.06, woodM, -w * 0.35 + i * (w * 0.7) / 6, fh + 0.1, d / 2 + 0.95, 0, g);
      b.box(w * 0.7, 0.08, 0.1, woodM, 0, fh + 1.0, d / 2 + 0.95, 0, g);
    }
    b.box(w + 0.6, 0.15, 0.7, b.col('#3e3a36'), 0, 2.4, d / 2 + 0.35, 0, g); // alero sobre la planta baja
    const swap = Math.abs(Math.sin(face)) > 0.5;
    const hw = (swap ? d : w) / 2, hd = (swap ? w : d) / 2;
    this.colliders.push(rectCollider(x - hw, x + hw, GROUND - 1, GROUND + H + 1.5, z - hd, z + hd, 'concrete', { walkable: false }));
    return g;
  }
  private winMat: THREE.MeshLambertMaterial | null = null;
  windowMat(b: Builder) {
    if (!this.winMat) {
      this.winMat = b.glow('windows', Tex.windowTex(), '#ffb45a', 0, 0.35, 0.9);
      this.winMat.emissiveMap = Tex.windowGlow();
    }
    return this.winMat;
  }

  private buildTown(b: Builder) {
    const wx = (z: number) => roadX(z) - 6.2; // primera fila al oeste de la carretera
    // Detrás del apeadero (fachadas al mar)
    this.house(b, wx(-120) - 2, -120, 8, 6, 2, { wall: '#f2efe6', woodBase: true, roof: '#2f5fae' });
    this.house(b, wx(-77) - 1, -77, 7.5, 6, 2, { wall: '#ece7da', woodBase: true });
    this.house(b, wx(-68) - 1, -68.5, 6, 5.5, 1, { wall: '#f4f2ec', roof: '#3768b8' });
    this.house(b, wx(-58) - 1.5, -58, 8, 6.5, 2, { wall: '#efe9dc', balcony: true, roof: '#2a55a0' });
    bicycle(b, wx(-63) + 2.3, GROUND + 0.12, -63, 0.15, '#2f62c8');
    this.house(b, wx(-48) - 1, -47.5, 6.5, 6, 2, { wall: '#f6f3ea', roof: '#3a4456', woodBase: true });
    // Segunda fila hacia la ladera
    for (const [z, w, f, wall, roof] of [[-123, 7, 2, '#ece8de', '#2f5fae'], [-74, 7, 2, '#f2eee4', '#3a4456'], [-62, 6, 1, '#e8e2d4', '#3768b8'], [-50, 7, 2, '#f4f0e6', '#2c3440']] as [number, number, number, string, string][]) {
      this.house(b, wx(z) - 11.5, z, w, 6, f, { wall, roof });
    }
    // Pueblo al norte de la curva
    const north: [number, number, number, number, string, string, boolean][] = [
      [-1, 6.5, 6, 2, '#f2eee4', '#2f5fae', false], [12, 7, 6, 2, '#ece6d8', '#3a4456', true], [24, 6, 6, 1, '#f6f2ea', '#3768b8', false],
      [38, 7, 6, 2, '#eee8da', '#2d333b', false], [72, 7, 6, 2, '#f2eee6', '#2a55a0', true], [86, 6, 6, 1, '#e9e3d6', '#3768b8', false], [100, 7.5, 6, 2, '#f4f0e8', '#3a4456', false],
    ];
    for (const [z, w, d, f, wall, roof, bal] of north) this.house(b, wx(z) - 1.5, z, w, d, f, { wall, roof, balcony: bal });
    for (const z of [3, 20, 44, 80, 96]) this.house(b, wx(z) - 12, z, 7, 6, 2, { wall: '#eee9de', roof: z % 2 ? '#2f5fae' : '#3a4456', woodBase: z % 3 === 0 });
    bicycle(b, wx(13) + 2.2, GROUND + 0.12, 9.5, 0.3, '#3a6fd8');
    // Muretes de bloque y setos en los jardines
    const blockM = b.tex(Painted.concrete('#b4b2aa', 'blockWall'));
    for (const z of [-100, -40, 5, 30, 64, 92]) {
      if (z > -45 && z < -25) continue;
      b.box(0.5, 0.8, 4, blockM, wx(z) + 2.5, GROUND, z, 0, undefined, 1.2);
      b.box(0.6, 0.08, 4.1, b.col('#8a8a84'), wx(z) + 2.5, GROUND + 0.8, z);
      // seto de hojas que rebosa por encima del murete y cuelga hacia la calle
      this.shrub(b, wx(z) + 2.3, GROUND + 0.8, z, 4, 0.75);
      this.hangingFoliage(b, wx(z) + 2.8, GROUND + 0.85, z, 3.6);
      if (z % 2 === 0) this.flowerBush(b, wx(z) + 2.4, GROUND + 0.9, z + 0.8, 0.6, 'bougainvillea', undefined, 2);
      else this.flowerBush(b, wx(z) + 2.4, GROUND + 0.9, z - 0.6, 0.55, 'hydrangea', undefined, 2);
    }
    // Gatos tomando el sol sobre los muretes y en los portales, y buzón rojo
    cat(b, wx(-100) + 2.5, GROUND + 0.88, -100.5, 0.4, 'calico');
    cat(b, wx(30) + 2.5, GROUND + 0.88, 29, 2.2, 'tabby', 'sit');
    cat(b, wx(64) + 2.5, GROUND + 0.88, 64.6, -0.8, 'tux');
    cat(b, wx(-58) + 2.9, GROUND + 0.02, -60.2, 1.9, 'tabby');
    cat(b, -0.6, GROUND + 0.95, -52, Math.PI, 'calico', 'sit');
    postbox(b, wx(-46) + 2.6, GROUND, -43.2, Math.PI / 2);
    // arbustos al pie de las casas
    const kinds = ['hydrangea', 'hibiscus', 'hydrangea', 'bougainvillea'] as const;
    const hyd = [undefined, ['#d86aa8', '#e88cc0', '#f4b4d8', '#ffd6ea', '#b55a9c'], ['#8a6ad8', '#a48ae8', '#c4b0f4', '#e0d4ff', '#6f58c0']];
    [-118, -75, -56, -46, 1, 14, 40, 74, 88, 102].forEach((z, i) => {
      const k = kinds[i % 4];
      this.flowerBush(b, wx(z) + 2.2, GROUND, z + 2.4, 0.85, k, k === 'hydrangea' ? hyd[i % 3] : undefined);
      this.flowerBush(b, wx(z) + 2.3, GROUND, z + 3.9, 0.7, 'hydrangea', hyd[(i + 1) % 3]);
      this.flowerPot(b, wx(z) + 2.6, GROUND, z - 2.2, 1.4, i % 2 ? 'hibiscus' : 'hydrangea', hyd[(i + 2) % 3]);
      if (i % 2 === 0) this.flowerPot(b, wx(z) + 2.6, GROUND, z - 1.3, 1.1, 'bougainvillea');
    });
  }

  /* --------------------------------------------------------------- canal de las carpas */
  private buildCanal(b: Builder) {
    const C = CANAL, cx = (C.x0 + C.x1) / 2, L = C.x1 - C.x0;
    const wallM = b.tex(Tex.ishigaki());
    const copeM = b.tex(Painted.paving('#b8b2a2', 64));
    // Lecho de guijarros, muros de mampostería y losas de borde que hacen de paseo
    b.box(L + 1, 0.2, C.z1 - C.z0 + 0.6, b.tex(Painted.stones('#8f8a7c', 'canalBed')), cx, C.bed - 0.1, (C.z0 + C.z1) / 2, 0, undefined, 1.5);
    for (const [zw, zc0, zc1] of [[C.z0 - 0.15, C.z0 - 1.65, C.z0 + 0.15], [C.z1 + 0.15, C.z1 - 0.15, C.z1 + 1.65]] as [number, number, number][]) {
      b.box(L + 0.6, GROUND - C.bed - 0.05, 0.5, wallM, cx, C.bed, zw, 0, undefined, 1.4);
      b.box(L + 2.4, 0.3, zc1 - zc0, copeM, cx - 0.2, GROUND - 0.24, (zc0 + zc1) / 2, 0, undefined, 1.6);
      // canto de las losas ligeramente volado sobre el agua
      b.box(L + 0.6, 0.12, 0.22, b.col('#cfc9b8'), cx, GROUND - 0.06, zw + (zw < (C.z0 + C.z1) / 2 ? 0.28 : -0.28));
    }
    // Cabecera este (alcantarilla hacia el mar) y oeste (salto de agua desde la ladera)
    b.box(1.8, GROUND - C.bed + 0.06, C.z1 - C.z0 + 3.3, copeM, C.x1 + 0.6, C.bed, (C.z0 + C.z1) / 2, 0, undefined, 1.6);
    b.box(0.2, 0.7, 1.6, b.col('#2a2c30'), C.x1 + 0.0, C.water - 0.55, (C.z0 + C.z1) / 2);
    b.box(2.4, GROUND - C.bed + 1.0, C.z1 - C.z0 + 3.3, wallM, C.x0 - 1.2, C.bed, (C.z0 + C.z1) / 2, 0, undefined, 1.4);
    b.box(2.6, 0.18, C.z1 - C.z0 + 3.5, copeM, C.x0 - 1.2, GROUND + 0.96, (C.z0 + C.z1) / 2, 0, undefined, 1.6);
    // Salto de agua: lámina con franjas animadas y espuma al pie
    const fallTex = makeTex('canalFall', 64, 128, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 40; i++) {
        const x = (i * 23) % w, a = 0.35 + ((i * 7) % 10) / 16;
        g.strokeStyle = `rgba(235,250,255,${a})`; g.lineWidth = 1.5 + (i % 3);
        g.beginPath(); g.moveTo(x, 0); g.lineTo(x + Math.sin(i) * 2, h); g.stroke();
      }
    });
    const fallM = new THREE.MeshBasicMaterial({ map: fallTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, color: '#e8fbff' });
    const fh = GROUND + 0.55 - C.water;
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.3, fh), fallM);
    fall.rotation.y = Math.PI / 2; fall.position.set(C.x0 + 0.02, C.water + fh / 2, (C.z0 + C.z1) / 2); b.parent.add(fall);
    b.box(0.5, 0.14, 1.5, b.col('#9a9488'), C.x0 + 0.1, GROUND + 0.5, (C.z0 + C.z1) / 2); // labio del vertedero
    const foamM = new THREE.MeshBasicMaterial({ map: Painted.blossoms('hydrangea', ['#ffffff', '#f2fbff', '#e0f6ff', '#ffffff', '#d8f2ff']), transparent: true, depthWrite: false, opacity: 0.85 });
    const foam = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), foamM);
    foam.rotation.x = -Math.PI / 2; foam.scale.set(0.8, 1.2, 1); foam.position.set(C.x0 + 0.7, C.water + 0.03, (C.z0 + C.z1) / 2); b.parent.add(foam);
    this.updaters.push((_dt, t) => { fallTex.offset.y = (t * 1.6) % 1; foam.rotation.z = t * 0.4; });
    this.sounds.push({ kind: 'fountain', pos: new THREE.Vector3(C.x0 + 0.5, GROUND, (C.z0 + C.z1) / 2), radius: 9 });
    // Agua cristalina (modo estanque: cáusticas sin oleaje) dejando ver las carpas
    const bounds = new THREE.Vector4(C.x0, C.z0, L, C.z1 - C.z0);
    const wm = createWaterMaterial(bakeDepthTexture(() => -1.6, bounds, 4), bounds, true);
    wm.uniforms.uPoolAlpha.value = 0.42;
    this.waterMats.push(wm);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(L, C.z1 - C.z0, 24, 4), wm);
    water.rotation.x = -Math.PI / 2; water.position.set(cx, C.water, (C.z0 + C.z1) / 2); b.parent.add(water);
    // Carpas koi de colores
    const koiCols = ['#ff6a1a', '#ffffff', '#ff3a20', '#ffb030', '#f4f0e8', '#ff7a2a', '#1c1c22'];
    for (let i = 0; i < 9; i++) this.koi(b, cx + (hash(i, 3) - 0.5) * (L - 3), C.water - 0.22 - hash(i, 5) * 0.2, (C.z0 + C.z1) / 2, (L - 4) / 2, 0.9, koiCols[i % koiCols.length], koiCols[(i + 3) % koiCols.length], i);
    // Colisiones: no caerse al canal salvo por los puentes
    const bridges: [number, number][] = [[-11.2, -8.8], [-20.2, -18.8]];
    let xs = C.x0 - 0.2;
    for (const [bx0, bx1] of [...bridges].sort((a, c) => a[0] - c[0]).concat([[C.x1 + 0.2, C.x1 + 0.2]])) {
      if (bx0 > xs) for (const zz of [C.z0 - 0.1, C.z1 + 0.1]) this.colliders.push(rectCollider(xs, bx0, C.bed, GROUND + 1.0, zz - 0.15, zz + 0.15, 'stone', { walkable: false, camera: false }));
      xs = bx1;
    }
    this.colliders.push(rectCollider(C.x0 - 2.4, C.x0, C.bed, GROUND + 1.05, C.z0 - 1.65, C.z1 + 1.65, 'stone'));
    // Puente de losa de piedra y pasarela de madera
    const slab = b.box(2.4, 0.26, C.z1 - C.z0 + 1.6, b.tex(Painted.stones('#b0aa9a', 'bridge', false)), -10, GROUND - 0.05, (C.z0 + C.z1) / 2, 0, undefined, 1.4);
    slab.castShadow = true;
    this.colliders.push(rectCollider(-11.2, -8.8, C.bed, GROUND + 0.21, C.z0 - 0.4, C.z1 + 0.4, 'stone'));
    const plank = b.tex(Tex.planks('#8a6a4a'));
    b.box(1.4, 0.12, C.z1 - C.z0 + 1.4, plank, -19.5, GROUND + 0.02, (C.z0 + C.z1) / 2, 0, undefined, 1);
    for (const sx of [-1, 1]) {
      b.box(0.08, 0.7, C.z1 - C.z0 + 1.2, b.tex(Tex.wood('#5a4435', 'rail')), -19.5 + sx * 0.66, GROUND + 0.14, (C.z0 + C.z1) / 2, 0, undefined, 0);
      for (const pz of [C.z0 - 0.4, (C.z0 + C.z1) / 2, C.z1 + 0.4]) b.box(0.12, 0.8, 0.12, b.tex(Tex.wood('#4a3628', 'beam')), -19.5 + sx * 0.66, GROUND + 0.05, pz);
      this.colliders.push(rectCollider(-19.5 + sx * 0.66 - 0.06, -19.5 + sx * 0.66 + 0.06, GROUND, GROUND + 0.9, C.z0 - 0.4, C.z1 + 0.4, 'wood', { walkable: false, camera: false }));
    }
    this.colliders.push(rectCollider(-20.2, -18.8, C.bed, GROUND + 0.14, C.z0 - 0.4, C.z1 + 0.4, 'wood'));
    // Machiya de madera oscura a ambas orillas, con celosía koshi en la planta baja
    const rowS: [number, number][] = [[-19, 6], [-12.5, 6.5], [-5.5, 6]];
    const rowN: [number, number][] = [[-19.5, 6.5], [-12.2, 6], [-5, 6.5]];
    const roofs = ['#3a4456', '#2f5fae', '#3a4456'];
    rowS.forEach(([x, w], i) => this.machiya(b, x, C.z0 - 4.9, w, 5.0, 0, roofs[i]));
    rowN.forEach(([x, w], i) => this.machiya(b, x, C.z1 + 4.9, w, 5.0, Math.PI, roofs[(i + 1) % 3]));
    // Vida en el paseo: macetas, hortensias, gato, buzón y bicicleta
    const hydP = [undefined, ['#8a6ad8', '#a48ae8', '#c4b0f4', '#e0d4ff', '#6f58c0'], ['#d86aa8', '#e88cc0', '#f4b4d8', '#ffd6ea', '#b55a9c']];
    for (let i = 0; i < 6; i++) {
      const x = C.x0 + 2.5 + i * 3.6;
      if (Math.abs(x + 10) < 1.8 || Math.abs(x + 19.5) < 1.4) continue;
      this.flowerPot(b, x, GROUND + 0.06, i % 2 ? C.z1 + 1.3 : C.z0 - 1.3, 1.2, i % 3 === 1 ? 'hibiscus' : 'hydrangea', hydP[i % 3]);
    }
    this.flowerBush(b, -15.6, GROUND + 0.06, C.z0 - 2.0, 0.8, 'hydrangea', hydP[1], 3);
    this.flowerBush(b, -3.2, GROUND + 0.06, C.z1 + 2.0, 0.8, 'hydrangea', undefined, 3);
    this.flowerBush(b, -22.6, GROUND + 1.1, C.z1 + 1.0, 0.7, 'bougainvillea', undefined, 2);
    cat(b, -10.4, GROUND + 0.21, C.z0 + 0.6, 0.6, 'calico', 'sit');
    cat(b, -16.5, GROUND + 0.06, C.z1 + 1.4, 2.6, 'tux');
    postbox(b, -8.4, GROUND + 0.06, C.z1 + 1.9, 0);
    bicycle(b, -14.6, GROUND + 0.18, C.z0 - 1.9, Math.PI / 2, '#d83a2a');
  }

  /** Carpa koi: cuerpo fusiforme con manchas y cola que ondea; nada a lo largo del canal. */
  koi(b: Builder, cx: number, y: number, cz: number, rx: number, rz: number, c1: string, c2: string, seed: number) {
    const tex = makeTex('koi' + c1 + c2, 64, 32, (g, w, h) => {
      g.fillStyle = c1; g.fillRect(0, 0, w, h);
      g.fillStyle = c2;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(((i * 19 + seed * 7) % w), ((i * 11 + seed * 5) % h), 7 + (i % 3) * 3, 5 + (i % 2) * 3, i, 0, 6.28); g.fill(); }
    });
    const m = new THREE.MeshLambertMaterial({ map: tex, emissive: new THREE.Color(c1).multiplyScalar(0.3) });
    const grp = new THREE.Group(); b.parent.add(grp);
    const body = new THREE.SphereGeometry(1, 12, 8); body.scale(0.09, 0.07, 0.3);
    grp.add(new THREE.Mesh(body, m));
    const tailG = new THREE.ConeGeometry(0.1, 0.2, 4); tailG.rotateX(-Math.PI / 2); tailG.scale(1, 0.25, 1); tailG.translate(0, 0, -0.1);
    const tail = new THREE.Mesh(tailG, m); tail.position.z = -0.28; grp.add(tail);
    for (const sx of [-1, 1]) { const fin = new THREE.Mesh(new THREE.CircleGeometry(0.06, 6), m); fin.position.set(sx * 0.09, -0.02, 0.08); fin.rotation.set(-Math.PI / 2, 0, sx * 0.6); grp.add(fin); }
    const sp = 0.12 + (seed % 4) * 0.035, ph = seed * 1.9;
    const prev = new THREE.Vector3();
    this.updaters.push((_dt, t) => {
      const a = t * sp + ph;
      const x = cx + Math.sin(a) * rx;
      const z = cz + Math.sin(a * 2.3 + seed) * rz * 0.6;
      prev.copy(grp.position);
      grp.position.set(x, y + Math.sin(t * 1.3 + seed) * 0.03, z);
      const dx = x - prev.x, dz = z - prev.z;
      if (dx * dx + dz * dz > 1e-7) grp.rotation.y = Math.atan2(dx, dz);
      tail.rotation.y = Math.sin(t * 7 + seed) * 0.45;
    });
  }

  /** Casa tradicional (machiya): planta baja de madera oscura con celosía, planta alta enlucida. */
  machiya(b: Builder, x: number, z: number, w: number, d: number, face: number, roof: string) {
    const g = this.house(b, x, z, w, d, 2, { wall: '#efe9dc', woodBase: true, roof, face, lattice: true });
    const slats: THREE.BufferGeometry[] = [];
    for (let lx = -w / 2 + 0.3; lx < w / 2 - 0.25; lx += 0.13) {
      if (lx > -w / 2 + 0.75 && lx < -w / 2 + 1.85) continue; // puerta
      const sg = new THREE.BoxGeometry(0.05, 1.85, 0.06); sg.translate(lx, 0.65 + 0.925, d / 2 + 0.07); slats.push(sg);
    }
    for (const hy of [0.68, 2.48]) { const rg = new THREE.BoxGeometry(w - 0.4, 0.07, 0.1); rg.translate(0, hy, d / 2 + 0.08); slats.push(rg); }
    b.mesh(mergeGeos(slats), b.tex(Tex.wood('#3b2a20', 'koshi')), 0, 0, 0, 0, g, 0.15);
    // noren azul en la puerta
    const noren = makeTex('noren', 64, 32, (gg, ww, hh) => {
      gg.fillStyle = '#1f3f7a'; gg.fillRect(0, 0, ww, hh);
      gg.fillStyle = '#f4f0e6'; gg.beginPath(); gg.arc(ww / 2, hh * 0.45, 7, 0, 6.28); gg.fill();
      gg.fillStyle = '#1f3f7a'; gg.beginPath(); gg.arc(ww / 2, hh * 0.45, 4, 0, 6.28); gg.fill();
      gg.clearRect(ww / 3 - 1, hh * 0.25, 2, hh); gg.clearRect(ww * 2 / 3 - 1, hh * 0.25, 2, hh);
    }, false);
    const nm = b.mat('noren', { map: noren, side: THREE.DoubleSide, alphaTest: 0.5 });
    const np = new THREE.PlaneGeometry(1.1, 0.75); np.translate(-w / 2 + 1.3, 1.75, d / 2 + 0.35);
    b.mesh(np, nm, 0, 0, 0, 0, g, 0.05);
    // farol de papel junto a la puerta
    const lamp = new THREE.CylinderGeometry(0.14, 0.14, 0.34, 10); lamp.translate(-w / 2 + 2.15, 2.0, d / 2 + 0.3);
    b.mesh(lamp, b.glow('canalLamp', Painted.stucco('#fff2d8'), '#ffcf80', 0.1, 0.6, 1.1), 0, 0, 0, 0, g, 0.05);
    return g;
  }

  /* --------------------------------------------------------------- konbini */
  private buildKonbini(b: Builder) {
    const x0 = -20.5, x1 = -12, z0 = -40.5, z1 = -29.5, H = 6.2, cz = (z0 + z1) / 2;
    const wall = b.tex(Tex.stucco('#e9e4d8'));
    b.box(x1 - x0, H, z1 - z0, wall, (x0 + x1) / 2, GROUND, cz, 0, undefined, 3);
    b.gable(z1 - z0 + 1.2, x1 - x0 + 1, 1.7, b.mat('kRoof', { map: Tex.kawara('#2b3038'), side: THREE.DoubleSide }), (x0 + x1) / 2, GROUND + H, cz, Math.PI / 2);
    this.colliders.push(rectCollider(x0, x1, GROUND - 1, GROUND + H + 1.7, z0, z1, 'concrete', { walkable: false }));
    // Escaparate fluorescente
    const front = b.glow('kFront', Tex.konbiniFront(), '#ffffff', 0.2, 0.6, 0.95);
    b.plane(9.6, 2.6, front, x1 + 0.03, GROUND + 0.15 + 1.3, cz, Math.PI / 2);
    const sign = b.glow('kSign', Tex.konbiniSign(), '#ffffff', 0.35, 0.9, 1.5);
    const signBox = b.box(0.35, 0.75, z1 - z0 - 0.2, sign, x1 + 0.2, GROUND + 2.85, cz);
    signBox.castShadow = false;
    const up = this.windowMat(b);
    for (const dz of [-3, 0, 3]) b.plane(1.4, 1.0, up, x1 + 0.03, GROUND + 4.7, cz + dz, Math.PI / 2);
    // Felpudo verde, expositores de revistas, máquina expendedora, tótem, cono y valla con jardineras
    b.box(1.4, 0.03, 2.2, b.col('#2e7d3a'), x1 + 0.8, GROUND + 0.12, cz);
    for (const dz of [-4.2, -2.9]) {
      b.box(0.6, 0.9, 1.0, b.col('#c8ccd2'), x1 + 0.5, GROUND + 0.12, cz + dz);
      b.box(0.5, 0.35, 0.9, b.col('#e36a3a'), x1 + 0.58, GROUND + 1.02, cz + dz).rotation.z = -0.4;
    }
    vendingMachine(b, x1 + 0.6, GROUND + 0.12, z1 + 0.8, Math.PI / 2);
    this.addVending(new THREE.Vector3(x1 + 1.5, GROUND, z1 + 0.8));
    const totem = b.glow('kTotem', Tex.konbiniSign(), '#ffffff', 0.3, 0.9, 1.4);
    b.cyl(0.08, 0.08, 4.4, b.col('#888'), x1 + 2.3, GROUND, z1 + 2.2, 6);
    const tb = b.box(0.3, 1.6, 0.9, totem, x1 + 2.3, GROUND + 3.0, z1 + 2.2); tb.rotation.y = 0;
    const cone = new THREE.ConeGeometry(0.22, 0.7, 8); cone.translate(0, 0.35, 0);
    b.mesh(cone, b.col('#e8301e'), x1 + 2.5, GROUND + 0.12, z0 + 0.5);
    for (let z = z0; z < z1 + 0.1; z += 1.1) b.box(0.08, 0.6, 0.08, b.col('#d9d9d2'), x1 + 3.0, GROUND + 0.12, z);
    b.box(0.06, 0.06, z1 - z0, b.col('#d9d9d2'), x1 + 3.0, GROUND + 0.62, cz);
    for (const dz of [-3.5, 3.5]) { b.box(0.9, 0.45, 1.4, b.col('#6a5a4a'), x1 + 3.6, GROUND + 0.12, cz + dz); this.shrub(b, x1 + 3.6, GROUND + 0.5, cz + dz, 1.3, 0.5); }
    b.pointLight('#fff2dd', x1 + 3, GROUND + 3.2, cz, 16, 3.2, 1.0);
    b.pointLight('#ffd9a0', x1 + 2.3, GROUND + 4.4, z1 + 2.2, 8, 1.2, 0.4);
    this.sounds.push({ kind: 'hum', pos: new THREE.Vector3(x1, GROUND + 1, cz), radius: 16 });
    // Asiento: escalón del konbini mirando al mar
    this.interactables.push({ pos: new THREE.Vector3(x1 + 2.0, GROUND, cz + 2.5), radius: 1.5, label: 'Sentarse a contemplar el mar', action: () => this.ctx.sit({
      pos: new THREE.Vector3(x1 + 3.6, GROUND + 0.4, cz + 3.5), yaw: Math.PI / 2,
      camPos: new THREE.Vector3(x1 - 1.0, GROUND + 4.5, cz + 10), look: new THREE.Vector3(coastX(cz) + 20, GROUND, cz - 8),
    }) });
    // Valla de protección frente al mar entre la vía y la curva
    guardrail(b, coastX(-44) - 1, -44, coastX(-28) - 1, -28, () => GROUND);
  }

  /* --------------------------------------------------------------- washitsu */
  private buildWashitsu(b: Builder, ctx: RegionContext) {
    const px0 = -27.5, px1 = -14.5, pz0 = -22.5, pz1 = -7.5, top = 4.2;
    // Basamento de mampostería
    b.box(px1 - px0, top - GROUND + 0.5, pz1 - pz0, b.tex(Tex.ishigaki()), (px0 + px1) / 2, GROUND - 0.5, (pz0 + pz1) / 2, 0, undefined, 3);
    this.colliders.push(rectCollider(px0, px1, GROUND - 1, top, pz0, pz1, 'stone'));
    // Escalera de piedra hacia la carretera
    const stair = b.tex(Tex.concrete('#9a9ea4', 'stairs'));
    const sx0 = px1, sx1 = px1 + 6, szc = -9.3;
    for (let i = 0; i < 10; i++) {
      const h = top - (top - GROUND) * (i + 1) / 10;
      b.box((sx1 - sx0) / 10 + 0.02, h - GROUND + 0.2, 2.2, stair, sx0 + (i + 0.5) * (sx1 - sx0) / 10, GROUND - 0.2, szc);
    }
    this.colliders.push(rectCollider(sx0, sx1, GROUND - 1, top, szc - 1.1, szc + 1.1, 'stone', { ramp: { axis: 'x', from: top, to: GROUND } }));
    // Casa tradicional: X0..X1 profundidad (hacia el mar +X), Z0..Z1 ancho
    const X0 = -26.5, X1 = -18, Z0 = -20.5, Z1 = -11.5, F = top + 0.45, WH = 2.6;
    const plaster = b.tex(Tex.stucco('#e9dfc6'));
    const wood = b.tex(Tex.wood('#4a3628', 'washiWood'));
    b.box(X1 - X0, F - top, Z1 - Z0, wood, (X0 + X1) / 2, top, (Z0 + Z1) / 2);
    // Suelo de tatami (6 esteras)
    const tat = new THREE.MeshLambertMaterial({ map: Tex.tatami(), vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 });
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const p = b.plane((X1 - X0) / 4 - 0.04, (Z1 - Z0) / 2 - 0.04, tat, X0 + (i + 0.5) * (X1 - X0) / 4, F + 0.01, Z0 + (j + 0.5) * (Z1 - Z0) / 2);
      p.rotation.x = -Math.PI / 2; p.rotation.z = (i + j) % 2 ? Math.PI / 2 : 0;
    }
    this.colliders.push(rectCollider(X0, X1, top, F, Z0, Z1, 'tatami'));
    // Paredes (fondo y laterales) y pilares
    b.box(0.15, WH, Z1 - Z0, plaster, X0 + 0.075, F, (Z0 + Z1) / 2);
    b.box(X1 - X0, WH, 0.15, plaster, (X0 + X1) / 2, F, Z0 + 0.075);
    b.box(X1 - X0, WH, 0.15, plaster, (X0 + X1) / 2, F, Z1 - 0.075);
    for (const [x, z] of [[X0, Z0], [X0, Z1], [X1, Z0], [X1, Z1], [X1, (Z0 + Z1) / 2]] as [number, number][]) b.box(0.2, WH, 0.2, wood, x, F, z);
    b.box(0.25, 0.35, Z1 - Z0 + 0.2, wood, X1, F + WH - 0.35, (Z0 + Z1) / 2); // dintel
    this.colliders.push(rectCollider(X0 - 0.1, X0 + 0.2, F, F + WH + 1, Z0, Z1, 'concrete', { walkable: false }));
    this.colliders.push(rectCollider(X0, X1, F, F + WH + 1, Z0 - 0.1, Z0 + 0.2, 'concrete', { walkable: false }));
    this.colliders.push(rectCollider(X0, X1, F, F + WH + 1, Z1 - 0.2, Z1 + 0.1, 'concrete', { walkable: false }));
    // Techo interior y tejado kawara
    b.box(X1 - X0, 0.08, Z1 - Z0, b.tex(Tex.planks('#a58a68')), (X0 + X1) / 2, F + WH, (Z0 + Z1) / 2);
    b.gable(Z1 - Z0 + 1.6, X1 - X0 + 2.6, 1.9, b.mat('wRoof', { map: Tex.kawara('#303740'), side: THREE.DoubleSide }), (X0 + X1) / 2 + 0.6, F + WH + 0.05, (Z0 + Z1) / 2, Math.PI / 2);
    // Shōji abiertos (deslizados hacia los extremos)
    const sh = b.mat('shoji', { map: Tex.shoji(), side: THREE.DoubleSide });
    for (const z of [Z0 + 0.6, Z0 + 1.6, Z1 - 0.6, Z1 - 1.6]) b.plane(0.95, WH - 0.35, sh, X1 - 0.05 + (z < -16 ? 0.06 : 0), F + (WH - 0.35) / 2, z, Math.PI / 2);
    // Engawa de madera
    const deck = b.tex(Tex.planks('#7a5a40'));
    b.box(1.6, F - top - 0.05, Z1 - Z0 + 0.4, deck, X1 + 0.8, top, (Z0 + Z1) / 2);
    this.colliders.push(rectCollider(X1, X1 + 1.6, top, F - 0.05, Z0 - 0.2, Z1 + 0.2, 'wood'));
    // Sandalias rojas en la engawa
    for (const dz of [0, 0.22]) b.box(0.12, 0.05, 0.26, b.col('#c8231e'), X1 + 1.2, F - 0.05, Z1 - 2 + dz);
    // Chabudai lacado con sandía, gajos y vaso
    const cx = -21.6, cz = -16;
    const lac = b.col('#2a1a14');
    b.box(1.3, 0.06, 1.3, lac, cx, F + 0.32, cz);
    for (const [dx, dz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) b.box(0.08, 0.32, 0.08, lac, cx + dx, F, cz + dz);
    b.cyl(0.26, 0.22, 0.03, b.col('#f6f6f2'), cx, F + 0.38, cz, 14);
    const wm = new THREE.CylinderGeometry(0.22, 0.22, 0.06, 14, 1, false, 0, Math.PI); wm.rotateX(Math.PI / 2); wm.rotateZ(Math.PI); wm.translate(0, 0.22, 0);
    b.mesh(wm, b.col('#e2333a'), cx, F + 0.41, cz, Math.PI / 2 - 0.3).scale.setScalar(0.7);
    const rind = new THREE.TorusGeometry(0.22, 0.025, 4, 12, Math.PI); rind.rotateZ(Math.PI); rind.translate(0, 0.22, 0);
    b.mesh(rind, b.col('#2f7a2a'), cx, F + 0.41, cz, Math.PI / 2 - 0.3).scale.setScalar(0.7);
    b.pointLight('#ffe2b8', cx, F + 2.2, cz, 9, 0.6, 0.8, 1.4);
    for (let i = 0; i < 5; i++) b.box(0.025, 0.04, 0.012, b.col('#111'), cx + Math.sin(i) * 0.04, F + 0.5 + (i % 3) * 0.04, cz - 0.08 + i * 0.04);
    b.mesh(new THREE.SphereGeometry(0.08, 6, 4, 0, Math.PI), b.col('#f2b23a'), cx - 0.14, F + 0.42, cz + 0.17);
    b.mesh(new THREE.SphereGeometry(0.07, 6, 4, 0, Math.PI), b.col('#f28a2a'), cx + 0.1, F + 0.42, cz + 0.2);
    b.cyl(0.05, 0.045, 0.16, b.col('#f8f8f8'), cx + 0.36, F + 0.38, cz - 0.3, 10);
    // Cojines zabuton azules (asientos)
    const zab = b.col('#2c56b8');
    for (const dz of [-1.15, 1.15]) {
      b.box(0.75, 0.1, 0.75, zab, cx, F, cz + dz);
      this.interactables.push({ pos: new THREE.Vector3(cx, F, cz + dz), radius: 1.1, label: 'Sentarse en el zabuton', action: () => ctx.sit({
        pos: new THREE.Vector3(cx, F + 0.05, cz + dz), yaw: dz < 0 ? 0.25 : Math.PI - 0.25,
        camPos: new THREE.Vector3(X0 + 1.0, F + 0.95, cz + (dz < 0 ? 1.8 : -1.8)), look: new THREE.Vector3(X1 + 12, F + 1.1, cz),
      }) });
    }
    // Ventilador retro: base azul claro, cuerpo crema, aspas turquesa girando
    const fx = -20.2, fz = -19.6;
    b.cyl(0.24, 0.26, 0.06, b.col('#9fd6e6'), fx, F, fz, 10);
    b.cyl(0.03, 0.03, 0.95, b.col('#efe6cc'), fx, F + 0.06, fz, 6);
    const head = new THREE.Group(); head.position.set(fx, F + 1.05, fz); b.parent.add(head);
    b.mesh(new THREE.SphereGeometry(0.11, 8, 6), b.col('#efe6cc'), -0.12, 0, 0, 0, head);
    const cage = new THREE.TorusGeometry(0.28, 0.012, 4, 16); cage.rotateY(Math.PI / 2);
    b.mesh(cage, b.col('#e8e2d0'), 0.05, 0, 0, 0, head);
    const blades = new THREE.Group(); blades.position.set(0.03, 0, 0); head.add(blades);
    const bladeM = b.mat('fanBlade', { color: '#2ad0c0', side: THREE.DoubleSide });
    for (let i = 0; i < 3; i++) {
      const bl = new THREE.Mesh(new THREE.CircleGeometry(0.13, 6), bladeM);
      bl.position.set(0, Math.cos(i * 2.094) * 0.13, Math.sin(i * 2.094) * 0.13); bl.rotation.y = Math.PI / 2; bl.rotation.x = i * 2.094;
      blades.add(bl);
    }
    this.updaters.push((dt, t) => { blades.rotation.x += dt * 22; head.rotation.y = Math.sin(t * 0.4) * 0.5 + 0.3; });
    this.sounds.push({ kind: 'fan', pos: new THREE.Vector3(fx, F + 1, fz), radius: 7 });
    // Cuadro caligráfico sobre el dintel
    b.plane(2.2, 0.55, b.mat('calli', { map: Tex.calligraphy(), side: THREE.DoubleSide }), X1 - 0.2, F + WH - 0.2 + 0.0, (Z0 + Z1) / 2 + 1.8, -Math.PI / 2).position.y = F + WH - 0.62;
    // Fūrin colgando del alero izquierdo, con tira de papel oscilando
    const furin = new THREE.Group(); furin.position.set(X1 + 1.0, F + WH + 0.15, Z0 + 0.8); b.parent.add(furin);
    b.box(0.01, 0.35, 0.01, b.col('#333'), 0, -0.35, 0, 0, furin);
    b.mesh(new THREE.SphereGeometry(0.09, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), b.mat('glass', { color: '#cfefff', emissive: '#2a4a5a' }), 0, -0.42, 0, 0, furin);
    const paper = new THREE.Group(); paper.position.set(0, -0.48, 0); furin.add(paper);
    b.plane(0.08, 0.32, b.mat('furinPaper', { color: '#d8463a', side: THREE.DoubleSide }), 0, -0.18, 0, 0, paper);
    this.updaters.push((_dt, t) => { furin.rotation.x = Math.sin(t * 1.3) * 0.08; paper.rotation.x = Math.sin(t * 2.1 + 1) * 0.35; paper.rotation.z = Math.sin(t * 1.7) * 0.2; });
    this.sounds.push({ kind: 'furin', pos: furin.position.clone(), radius: 11 });
    // Pequeño jardín en la terraza de piedra
    b.mesh(new THREE.DodecahedronGeometry(0.5), b.col('#5d6268'), -15.6, top, -21.2);
    this.shrub(b, -16, top, -8.6, 1.2, 0.6);
  }

  /* --------------------------------------------------------------- festival */
  private buildFestival(b: Builder) {
    const px0 = -30, px1 = -10.5, pz0 = -108, pz1 = -84;
    const paving = new THREE.MeshLambertMaterial({ map: Painted.paving('#c4baa4', 64), vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 });
    (paving.map as THREE.Texture).repeat.set(6, 7);
    const pv = b.plane(px1 - px0, pz1 - pz0, paving, (px0 + px1) / 2, GROUND + 0.04, (pz0 + pz1) / 2); pv.rotation.x = -Math.PI / 2;
    // Puestos yatai enfrentados
    const stripes: [string, string][] = [['#F2C21B', '#fffdf2'], ['#F28A2A', '#fffdf2'], ['#3a72d8', '#fffdf2'], ['#7fe0c2', '#fffdf2'], ['#d8262a', '#fffdf2']];
    const glowIn = b.glow('yataiGlow', null, '#ffb15a', 0.05, 0.9, 1.2, '#f3d6a8');
    let k = 0;
    for (const [rowZ, face] of [[-104, 0], [-88, Math.PI]] as [number, number][]) {
      for (const x of [-27, -23.2, -19.4, -15.6]) {
        const st = stripes[k++ % stripes.length];
        const g = new THREE.Group(); g.position.set(x, GROUND, rowZ); g.rotation.y = face; b.parent.add(g);
        const wood = b.tex(Tex.wood('#6b4d34', 'yatai'));
        // mostrador de tablones irregulares sobre zócalo oscuro, con encimera que vuela
        b.box(3.2, 1.0, 1.1, b.tex(Tex.planks('#9a7450')), 0, 0, 0.4, 0, g, 1.1);
        b.box(3.26, 0.16, 1.16, b.col('#3a2e26'), 0, 0, 0.4, 0, g);
        b.box(3.4, 0.08, 1.3, b.tex(Tex.wood('#8a6a48', 'counterTop')), 0, 1.0, 0.45, 0, g);
        for (let i = 0; i < 4; i++) b.box(0.08, 0.9, 0.05, b.col('#5a4232'), -1.2 + i * 0.8, 0.05, 0.97, 0, g); // listones
        for (const [dx, dz] of [[-1.55, -0.9], [1.55, -0.9], [-1.55, 1.0], [1.55, 1.0]]) b.box(0.14, 2.5, 0.14, wood, dx, 0, dz, 0, g);
        // bastidor del toldo: travesaños que dan profundidad
        b.box(3.3, 0.12, 0.12, wood, 0, 2.38, 1.0, 0, g); b.box(3.3, 0.12, 0.12, wood, 0, 2.5, -0.9, 0, g);
        for (const dx of [-1.55, 1.55]) b.box(0.1, 0.1, 2.0, wood, dx, 2.44, 0.05, 0, g);
        // noren (cortinilla) a media altura del fondo
        b.plane(1.4, 0.6, b.mat('noren' + (k % 3), { color: ['#2a3f7a', '#7a2a2a', '#2a5a3a'][k % 3], side: THREE.DoubleSide }), 0.6, 2.0, -0.86, 0, g);
        b.box(3.2, 2.3, 0.06, glowIn, 0, 0.1, -0.9, 0, g);
        const aw = b.mat('awn' + st[0], { map: Tex.stripes(st[0], st[1], 10), side: THREE.DoubleSide });
        const awn = b.plane(3.6, 2.4, aw, 0, 2.55, 0.15, 0, g); awn.rotation.x = -Math.PI / 2 + 0.25; awn.castShadow = true;
        const fr = b.plane(3.6, 0.35, aw, 0, 2.15, 1.32, 0, g); fr.castShadow = false;
        // mercancía en el mostrador
        for (let i = 0; i < 5; i++) b.box(0.3, 0.2, 0.3, b.col(['#ff6a5a', '#ffe06a', '#6ad0ff', '#ffffff', '#ff9ad0'][(i + k) % 5]), -1.2 + i * 0.6, 1.06, 0.4, 0, g);
        this.colliders.push(rectCollider(x - 1.7, x + 1.7, GROUND - 1, GROUND + 2.6, rowZ - (face ? 1.1 : 1.0), rowZ + (face ? 1.0 : 1.1), 'wood', { walkable: false, camera: false }));
      }
    }
    // Guirnaldas de farolillos chōchin
    const choM = b.glow('chochin', Tex.chochin(), '#ff9a2e', 0.15, 1.0, 1.45);
    const lanterns: THREE.Mesh[] = [];
    const lg = new THREE.SphereGeometry(0.22, 8, 6); lg.scale(1, 1.3, 1);
    for (const lz of [-98.6, -93.4]) {
      const a = new THREE.Vector3(px0 + 0.5, GROUND + 4.6, lz), c = new THREE.Vector3(px1 - 0.5, GROUND + 4.6, lz);
      b.cyl(0.07, 0.07, 4.7, b.col('#5a4435'), a.x, GROUND, lz, 6); b.cyl(0.07, 0.07, 4.7, b.col('#5a4435'), c.x, GROUND, lz, 6);
      b.cable(a, c, 0.5, 0x222222);
      for (let i = 1; i < 13; i++) {
        const t = i / 13; const p = a.clone().lerp(c, t); p.y -= 0.5 * 4 * t * (1 - t) + 0.32;
        const m = b.mesh(lg.clone(), choM, p.x, p.y, p.z, 0, undefined, 0); m.castShadow = false;
        lanterns.push(m);
      }
    }
    // Cuerdas transversales sobre el pasillo
    for (let x = -28; x <= -12; x += 4) b.cable(new THREE.Vector3(x, GROUND + 4.6, -98.6), new THREE.Vector3(x, GROUND + 4.6, -93.4), 0.3, 0x222222);
    this.updaters.push((_dt, t) => lanterns.forEach((m, i) => { m.rotation.z = Math.sin(t * 1.2 + i * 0.7) * 0.1; m.rotation.x = Math.sin(t * 0.9 + i) * 0.08; }));
    b.pointLight('#ffad5a', -24, GROUND + 3.6, -96, 18, 3.0, 2.2);
    b.pointLight('#ffad5a', -15, GROUND + 3.6, -96, 18, 3.0, 2.2);
    this.sounds.push({ kind: 'engine', pos: new THREE.Vector3(9999, 0, 0), radius: 1 });
    // Escalinata de piedra con faroles hacia el torii
    const stone = b.tex(Tex.concrete('#a7a397', 'steps'));
    const sx0 = -30.2, sx1 = -36.8, top = 6.0;
    for (let i = 0; i < 12; i++) {
      const h = GROUND + (top - GROUND) * (i + 1) / 12;
      const xa = sx0 + (sx1 - sx0) * i / 12, xb = sx0 + (sx1 - sx0) * (i + 1) / 12;
      b.box(Math.abs(xb - xa) + 0.02, h - GROUND + 1, 4.4, stone, (xa + xb) / 2, GROUND - 1, -96);
    }
    this.colliders.push(rectCollider(sx1, sx0, GROUND - 1, top, -98.2, -93.8, 'stone', { ramp: { axis: 'x', from: top, to: GROUND } }));
    const lampM = b.glow('toro', null, '#ffcf8a', 0.0, 0.8, 1.2, '#efe6d0');
    for (const lx of [-30.5, -33.5, -36.5]) for (const lz of [-99, -93]) {
      const y = Math.max(this.terrainHeight(lx, lz), GROUND + (top - GROUND) * Math.min(1, (sx0 - lx) / (sx0 - sx1)));
      b.box(0.35, 0.9, 0.35, stone, lx, y, lz);
      b.box(0.45, 0.35, 0.45, lampM, lx, y + 0.9, lz);
      b.hip(0.7, 0.7, 0.25, stone, lx, y + 1.25, lz);
    }
    // Torii bermellón con dintel negro
    const ver = b.col('#E94318'), blk = b.col('#1b1716');
    const tx = -38.8;
    for (const tz of [-98.6, -93.4]) b.cyl(0.28, 0.32, 5.4, ver, tx, top, tz, 10);
    b.box(0.5, 0.45, 6.6, ver, tx, top + 4.0, -96);
    b.box(0.7, 0.35, 7.8, blk, tx, top + 5.2, -96);
    const kas = b.box(0.8, 0.3, 7.6, ver, tx, top + 4.88, -96); kas.castShadow = true;
    b.box(0.35, 0.9, 0.3, blk, tx, top + 4.4, -96);
    for (const tz of [-98.6, -93.4]) this.colliders.push(rectCollider(tx - 0.33, tx + 0.33, top, top + 5.5, tz - 0.33, tz + 0.33, 'stone', { walkable: false }));
    // Estandartes blancos con caracteres rojos
    const ban = b.mat('banner', { map: Tex.banner(), side: THREE.DoubleSide });
    for (const bz of [-99.4, -92.6]) {
      b.cyl(0.05, 0.05, 6, b.col('#4a3a2c'), -29.4, GROUND, bz, 6);
      const p = b.plane(0.6, 3.6, ban, -29.4 + 0.05, GROUND + 3.9, bz, Math.PI / 2);
      this.updaters.push((_dt, t) => { p.rotation.z = Math.sin(t * 1.1 + bz) * 0.03; });
    }
    // Pabellón del santuario (haiden)
    const hx = -46;
    b.box(6, 0.6, 7, stone, hx, top, -96);
    b.box(5, 3, 6, b.tex(Tex.wood('#6b3a22', 'haiden')), hx, top + 0.6, -96);
    b.box(0.2, 2.6, 4.5, b.col('#2a2320'), hx + 2.5, top + 0.6, -96);
    b.hip(7.4, 8.2, 2.4, b.mat('hRoof', { map: Tex.kawara('#2f3540'), side: THREE.DoubleSide }), hx, top + 3.6, -96, 0, undefined, 0.6);
    this.colliders.push(rectCollider(hx - 3, hx + 3, top - 1, top + 6, -99.5, -92.5, 'wood', { walkable: false }));
    // Estanque kingyo-sukui con pececillos naranjas
    const pondX = -14.5, pondZ = -86.2;
    const wood = b.tex(Tex.planks('#8a6a4a'));
    b.box(3.8, 0.45, 0.15, wood, pondX, GROUND, pondZ - 1.1); b.box(3.8, 0.45, 0.15, wood, pondX, GROUND, pondZ + 1.1);
    b.box(0.15, 0.45, 2.3, wood, pondX - 1.9, GROUND, pondZ); b.box(0.15, 0.45, 2.3, wood, pondX + 1.9, GROUND, pondZ);
    const pw = b.plane(3.65, 2.05, b.mat('pondWater', { color: '#7fd8f0', emissive: '#12485a' }), pondX, GROUND + 0.32, pondZ); pw.rotation.x = -Math.PI / 2;
    fishSchool(b, pondX, GROUND + 0.36, pondZ, 1.5, 0.75, 12);
    this.colliders.push(rectCollider(pondX - 2, pondX + 2, GROUND - 1, GROUND + 0.45, pondZ - 1.2, pondZ + 1.2, 'wood'));
    this.interactables.push({ pos: new THREE.Vector3(pondX, GROUND, pondZ + 1.6), radius: 2.2, label: 'Mirar los pececillos', action: () => this.ctx.sit({
      pos: new THREE.Vector3(pondX, GROUND + 0.1, pondZ + 1.7), yaw: Math.PI,
      camPos: new THREE.Vector3(pondX + 0.6, GROUND + 2.6, pondZ + 2.8), look: new THREE.Vector3(pondX, GROUND + 0.2, pondZ),
    }) });
    // Puesto extra rojo/blanco con bicicleta azul y la figura solitaria
    const g = new THREE.Group(); g.position.set(-19.5, GROUND, -85.2); g.rotation.y = Math.PI; b.parent.add(g);
    b.box(2.6, 1.0, 1.0, b.tex(Tex.wood('#6b4d34', 'yatai')), 0, 0, 0, 0, g);
    const aw = b.mat('awnRed', { map: Tex.stripes('#d8262a', '#fffdf2', 10), side: THREE.DoubleSide });
    for (const dx of [-1.25, 1.25]) b.box(0.08, 2.4, 0.08, b.col('#6b4d34'), dx, 0, -0.4, 0, g);
    const a2 = b.plane(3, 1.8, aw, 0, 2.45, 0, 0, g); a2.rotation.x = -Math.PI / 2 + 0.3;
    bicycle(b, -22.8, GROUND + 0.04, -85.5, 0.1, '#2f62c8');
    loneFigure(b, -20.2, GROUND + 0.04, -95.2, 0.4);
    this.sounds.push({ kind: 'engine', pos: new THREE.Vector3(-20, GROUND, -96), radius: 0 });
    this.festivalCenter.set(-20, GROUND, -96);
  }
  festivalCenter = new THREE.Vector3();

  /* --------------------------------------------------------------- carretera litoral */
  private buildCoastRoad(b: Builder) {
    // Quitamiedos blancos a ambos lados (lado mar continuo)
    for (let z = -8; z < 124; z += 12) {
      if (z > 8 && z < 22) continue; // acceso al muelle del ferry
      guardrail(b, roadX(z) + 3.6, z, roadX(z + 12) + 3.6, z + 12, () => GROUND);
    }
    for (let z = 52; z < 124; z += 12) guardrail(b, roadX(z) - 3.6, z, roadX(z + 12) - 3.6, z + 12, () => GROUND);
    // Hierba silvestre y flores al pie de los quitamiedos
    {
      const pts: [number, number, number, number][] = [];
      for (let z = -6; z < 124; z += 1.1) {
        if (z > 8 && z < 22) continue;
        if (hash(z, 1) < 0.55) pts.push([roadX(z) + 4.0 + hash(z, 2) * 0.5, GROUND, z, 0.7 + hash(z, 3) * 0.6]);
        if (z > 52 && hash(z, 5) < 0.45) pts.push([roadX(z) - 4.0 - hash(z, 6) * 0.6, GROUND, z, 0.7 + hash(z, 7) * 0.6]);
      }
      this.meadow(b, pts);
    }
    // Señal triangular amarilla, poste rojo/blanco y señal circular roja
    const sx = roadX(56) - 4.2;
    b.cyl(0.04, 0.04, 2.6, b.col('#9aa0a6'), sx, GROUND, 56, 6);
    const tri = new THREE.CircleGeometry(0.5, 3); tri.rotateZ(Math.PI / 2);
    b.mesh(tri, b.mat('signY', { color: '#F2C21B', side: THREE.DoubleSide }), sx, GROUND + 2.5, 56, Math.PI / 2);
    const px = roadX(60) + 3.9;
    for (let i = 0; i < 6; i++) b.cyl(0.06, 0.06, 0.3, b.col(i % 2 ? '#ffffff' : '#d8262a'), px, GROUND + i * 0.3, 60, 6);
    b.cyl(0.04, 0.04, 2.3, b.col('#9aa0a6'), roadX(64) + 4.2, GROUND, 64, 6);
    const circ = new THREE.CircleGeometry(0.35, 12);
    b.mesh(circ, b.mat('signR', { color: '#d8262a', side: THREE.DoubleSide }), roadX(64) + 4.2, GROUND + 2.3, 64, Math.PI / 2 + 0.3);
    b.box(0.05, 0.1, 0.45, b.col('#ffffff'), roadX(64) + 4.15, GROUND + 2.26, 64);
    // Banco frente al mar
    const bx = roadX(30) + 4.6;
    b.box(0.5, 0.45, 2.2, b.tex(Tex.planks('#8a6a4a')), bx, GROUND, 30);
    this.colliders.push(rectCollider(bx - 0.25, bx + 0.25, GROUND, GROUND + 0.45, 28.9, 31.1, 'wood', { camera: false }));
    this.interactables.push({ pos: new THREE.Vector3(bx, GROUND, 30), radius: 1.6, label: 'Sentarse frente al mar', action: () => this.ctx.sit({
      pos: new THREE.Vector3(bx, GROUND + 0.45, 30), yaw: Math.PI / 2,
      camPos: new THREE.Vector3(bx - 2.2, GROUND + 2.2, 31.5), look: new THREE.Vector3(bx + 30, GROUND + 1, 24),
    }) });
  }

  /* --------------------------------------------------------------- playa, espigones, rocas */
  private buildBeach(b: Builder) {
    const conc = b.tex(Tex.concrete('#a9adb2', 'jetty'));
    for (const jz of [-76, -56]) {
      const x0 = coastX(jz) + 2.2, x1 = coastX(jz) + 30;
      const yTop = 1.0;
      b.box(x1 - x0, yTop + 4, 1.7, conc, (x0 + x1) / 2, yTop - 4, jz, 0, undefined, 2);
      this.colliders.push(rectCollider(x0, x1, -4, yTop, jz - 0.85, jz + 0.85, 'concrete'));
    }
    const rockM = b.tex(Tex.rock());
    const rr = (s: number) => { const v = Math.sin(s * 91.7) * 43758.5; return v - Math.floor(v); };
    let s = 1;
    for (const [cx, cz, n] of [[14, -90, 7], [13, -66, 5], [16, -46, 6], [15, -30, 4], [18, 60, 6], [24, 90, 8], [14, 0, 4]] as [number, number, number][]) {
      for (let i = 0; i < n; i++) {
        const x = coastX(cz) + (cx - 8) + (rr(s++) - 0.5) * 6, z = cz + (rr(s++) - 0.5) * 7, r = 0.4 + rr(s++) * 0.9;
        const m = b.mesh(new THREE.DodecahedronGeometry(r, 0), rockM, x, this.terrainHeight(x, z) + r * 0.3, z, rr(s++) * 6);
        m.scale.y = 0.7;
        this.rocks.push({ x, z, r: r * 1.1 });
        if (r > 0.8) this.colliders.push(rectCollider(x - r * 0.7, x + r * 0.7, -5, this.terrainHeight(x, z) + r * 0.85, z - r * 0.7, z + r * 0.7, 'stone'));
      }
    }
    // Escaleras de acceso a la playa (rampas en el malecón)
    for (const z of [-40, 26, 70]) {
      const c = coastX(z);
      this.colliders.push(rectCollider(c - 0.3, c + 3, -1, GROUND, z - 1, z + 1, 'stone', { ramp: { axis: 'x', from: GROUND, to: 0.6 } }));
      for (let i = 0; i < 6; i++) b.box(0.55, GROUND - 0.6 - i * 0.24 + 0.1, 2, b.tex(Tex.concrete('#9a9ea4', 'stairs')), c + 0.2 + i * 0.5, 0.5, z);
    }
    // Hierbas de duna
    const tuft = bushCards(0.9, 0.7), bushMat = bushMaterial();
    for (let i = 0; i < 40; i++) {
      const z = -125 + rr(s++) * 245, x = coastX(z) + 3 + rr(s++) * 4;
      if (this.terrainHeight(x, z) < 0.25) continue;
      b.mesh(tuft, bushMat, x, this.terrainHeight(x, z), z, rr(s++) * 3, undefined, 0).castShadow = false;
    }
  }

  /* --------------------------------------------------------------- muelle del ferry */
  private buildFerryPier(b: Builder, ctx: RegionContext) {
    const z = 15, x0 = coastX(z) + 1.5, x1 = coastX(z) + 40, top = 1.3;
    const conc = b.tex(Tex.concrete('#9fa4aa', 'pier'));
    b.box(x1 - x0, 0.5, 3.6, conc, (x0 + x1) / 2, top - 0.5, z, 0, undefined, 2);
    for (let x = x0 + 2; x < x1; x += 4) for (const dz of [-1.5, 1.5]) b.cyl(0.25, 0.25, 6, conc, x, top - 6, z + dz, 8);
    this.colliders.push(rectCollider(x0, x1, -6, top, z - 1.8, z + 1.8, 'concrete'));
    this.colliders.push(rectCollider(coastX(z) - 1.0, x0, -1, GROUND, z - 1.8, z + 1.8, 'concrete', { ramp: { axis: 'x', from: GROUND, to: top } }));
    const rampG = new THREE.BoxGeometry(x0 - coastX(z) + 1, 0.3, 3.6); rampG.translate(0, -0.15, 0);
    const rm = b.mesh(rampG, conc, (x0 + coastX(z) - 1) / 2, (GROUND + top) / 2, z);
    rm.rotation.z = -Math.atan2(GROUND - top, x0 - coastX(z) + 1);
    // Marquesina azul oscuro
    for (const dx of [-2, 2]) for (const dz of [-1.4, 1.4]) b.box(0.15, 2.8, 0.15, b.col('#2a3550'), x1 - 6 + dx, top, z + dz);
    b.box(5.2, 0.2, 3.4, b.col('#1e2f66'), x1 - 6, top + 2.8, z);
    // Bolardos
    for (let x = x0 + 6; x < x1; x += 7) b.cyl(0.18, 0.22, 0.5, b.col('#2b2f36'), x, top, z + 1.6, 8);
    ferry(b, x1 - 12, 0, z + 5.2, Math.PI / 2);
    this.interactables.push({ pos: new THREE.Vector3(x1 - 10, top, z + 1), radius: 3, label: 'Embarcar en el ferry', action: () => ctx.openFerry() });
    this.sounds.push({ kind: 'engine', pos: new THREE.Vector3(x1 - 12, 1, z + 5), radius: 22 });
  }

  /* --------------------------------------------------------------- tendido eléctrico */
  private buildPowerLines(b: Builder) {
    let prev: THREE.Vector3[] | null = null;
    for (let z = -132; z <= 122; z += 22) {
      if (z > -110 && z < -82) { prev = null; continue; }
      const x = roadX(z) - 3.7;
      const pts = powerPole(b, x, GROUND, z);
      if (prev) pts.forEach((p, i) => b.cable(prev![i], p, 0.7));
      // acometidas cruzando la calle hacia las casas del lado mar (cables en diagonal)
      if (z % 44 === 0) b.cable(pts[1], new THREE.Vector3(roadX(z) + 3.5, GROUND + 4.5, z + 6), 0.4);
      prev = pts;
    }
    // Línea de postes junto a la carretera litoral (lado mar), como en la escena 1.4
    let p2: THREE.Vector3[] | null = null;
    for (let z = 36; z <= 124; z += 20) {
      const x = roadX(z) + 4.4;
      const pts = powerPole(b, x, GROUND, z, 9);
      if (p2) pts.forEach((p, i) => b.cable(p2![i], p, 0.8));
      p2 = pts;
    }
  }

  /* --------------------------------------------------------------- vegetación */
  /** Arbusto/seto de tarjetas de hojas cruzadas. */
  shrub(b: Builder, x: number, y: number, z: number, len: number, r: number) {
    const puffs: number[][] = [];
    const n = Math.max(2, Math.round(len / (r * 1.2)));
    for (let i = 0; i < n; i++) puffs.push([0, r * 0.8 + (i % 2) * 0.12, -len / 2 + (i + 0.5) * len / n, r]);
    const m = new THREE.Mesh(leafCardCluster(puffs, 6, Math.round(x * 13 + z * 7)), leafMaterial());
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; b.parent.add(m);
  }
  /** Pradera de hierba silvestre con flores: muchas tarjetas cruzadas fusionadas en un único mesh. */
  meadow(b: Builder, pts: [number, number, number, number][]) {
    const parts: THREE.BufferGeometry[] = [];
    for (const [x, y, z, s] of pts) { const g = bushCards(0.9 * s, 0.6 * s); g.rotateY(hash(x, z) * 3); g.translate(x, y, z); parts.push(g); }
    if (!parts.length) return;
    const m = new THREE.Mesh(mergeGeos(parts), leafMaterial(Painted.wildflowers()));
    m.receiveShadow = true; b.parent.add(m);
  }
  private bloomMats = new Map<string, THREE.MeshLambertMaterial>();
  /** Mata en flor: hortensia, hibisco o buganvilla (tarjetas de hojas con flores pintadas). */
  flowerBush(b: Builder, x: number, y: number, z: number, r: number, kind: 'hydrangea' | 'hibiscus' | 'bougainvillea', palette?: string[], puffs = 3) {
    const key = kind + (palette ?? []).join('');
    let mat = this.bloomMats.get(key);
    if (!mat) { mat = leafMaterial(Painted.blossoms(kind, palette)); this.bloomMats.set(key, mat); }
    const pp: number[][] = [];
    for (let i = 0; i < puffs; i++) {
      const a = i * 2.39 + x;
      pp.push([Math.cos(a) * r * 0.55 * (i ? 1 : 0), r * (0.8 + (i % 2) * 0.25), Math.sin(a) * r * 0.55 * (i ? 1 : 0), r * (0.85 + hash(x + i, z) * 0.3)]);
    }
    const m = new THREE.Mesh(leafCardCluster(pp, 7, Math.round(x * 17 + z * 5)), mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; b.parent.add(m);
    return m;
  }
  /** Maceta de barro con una mata en flor. */
  flowerPot(b: Builder, x: number, y: number, z: number, s: number, kind: 'hydrangea' | 'hibiscus' | 'bougainvillea', palette?: string[]) {
    const potM = b.col('#b8643c');
    b.cyl(0.22 * s, 0.16 * s, 0.38 * s, potM, x, y, z, 10);
    b.cyl(0.25 * s, 0.25 * s, 0.07 * s, b.col('#a85632'), x, y + 0.33 * s, z, 10);
    this.flowerBush(b, x, y + 0.12 * s, z, 0.3 * s, kind, palette, 2);
  }
  /** Tarjetas de follaje que cuelgan por el borde de un muro (hacia +X). */
  hangingFoliage(b: Builder, x: number, y: number, z: number, len: number) {
    const parts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < Math.round(len / 0.45); i++) {
      const h = 0.5 + hash(i * 3.1, z) * 0.6;
      const g = new THREE.PlaneGeometry(0.6, h); g.translate(0, -h / 2, 0); g.rotateY(Math.PI / 2 + (hash(i, z) - 0.5) * 0.8);
      g.rotateZ(-0.12); g.translate(0, 0, -len / 2 + i * 0.45 + 0.2);
      parts.push(g);
    }
    const g = mergeGeos(parts);
    const pos = g.attributes.position; const cols = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const t = 1 + pos.getY(i) * 0.6; cols.set([0.7 * t + 0.25, 0.75 * t + 0.22, 0.8 * t + 0.15], i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    const m = new THREE.Mesh(g, leafMaterial(Painted.leaves(['#2a5e26', '#3a7a2e', '#4f9634', '#6aae3e', '#204a1e'], 'hang')));
    m.position.set(x, y, z); b.parent.add(m);
  }

  private buildTrees(b: Builder) {
    const trees = new TreeBatch();
    const rr = (a: number, c: number) => hash(a * 1.3, c * 0.7);
    for (let z = -205; z <= 205; z += 5.5) for (let x = -92; x < -20; x += 5.5) {
      const jx = x + (rr(x, z) - 0.5) * 4, jz = z + (rr(z, x) - 0.5) * 4;
      if (jx > hillX(jz) - 2) continue;
      if (jx > -53 && jx < -34 && jz > -110 && jz < -80) continue; // claro del santuario
      const y = this.terrainHeight(jx, jz);
      trees.add(jx, y, jz, 1.1 + rr(jx, jz) * 0.9);
    }
    for (const bm of BUMPS) for (let i = 0; i < 40; i++) {
      const a = i * 2.4, r = (i % 7) / 7 * bm.r * 0.7;
      const x = bm.x + Math.cos(a) * r, z = bm.z + Math.sin(a) * r;
      const y = this.terrainHeight(x, z);
      if (y > 3) trees.add(x, y, z, 1.2 + (i % 3) * 0.3);
    }
    // Árboles del pueblo y del santuario
    for (const [x, z, s] of [[-31, -86, 1.6], [-31, -106, 1.7], [-44, -103, 1.8], [-44, -88, 1.9], [-24, -44, 1.3], [-22, -26, 1.4], [-28, -6, 1.5], [-14, 30, 1.3], [-25, 0, 1.2]] as [number, number, number][]) {
      trees.add(x, this.terrainHeight(x, z), z, s);
    }
    trees.build(b);
  }

  /* --------------------------------------------------------------- postales */
  private definePostcards() {
    const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
    this.postcards = [
      { id: 'jp-station', name: 'Apeadero junto a la playa', camPos: V(-3.5, 10.5, -42), look: V(7, 2, -92), fov: 55, spot: V(0, 3, -66), spotRadius: 10 },
      { id: 'jp-konbini', name: 'Konbini de noche', camPos: V(-3, 7.5, -19), look: V(-7, 2.5, -42), fov: 58, spot: V(-8, 2, -35), spotRadius: 8 },
      { id: 'jp-festival', name: 'Natsumatsuri en el santuario', camPos: V(-9, 12.5, -113), look: V(-24, 2.5, -93), fov: 55, spot: V(-20, 2, -96), spotRadius: 11 },
      { id: 'jp-road', name: 'Carretera litoral', camPos: V(roadX(32) - 1.6, 3.6, 32), look: V(roadX(80) + 3, 3.2, 84), fov: 55, spot: V(roadX(55), 2, 55), spotRadius: 14 },
      { id: 'jp-washitsu', name: 'Washitsu con sandía', camPos: V(-25.6, 5.6, -15.2), look: V(-10, 5.3, -15.8), fov: 60, spot: V(-22, 4.6, -16), spotRadius: 4 },
    ];
  }
}
