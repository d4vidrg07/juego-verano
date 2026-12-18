import * as THREE from 'three';
import { Tex, Painted, makeTex } from '../textures/proceduralTextures';
import { RegionModule } from './regionManager';
import { Surface, rectCollider } from './worldTypes';

/**
 * Constructores reutilizables low-poly. Todas las mallas reciben colores de vértice con
 * un oscurecimiento suave hacia la base (oclusión barata estilo Gouraud de PS2).
 */
export function addAO(geo: THREE.BufferGeometry, strength = 0.28) {
  if (geo.getAttribute('color')) return geo;
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const hgt = Math.max(0.0001, bb.max.y - bb.min.y);
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = (pos.getY(i) - bb.min.y) / hgt;
    // AO horneado: base oscurecida con un marrón azulado frío, partes altas ligeramente cálidas
    const k = 1 - Math.min(1, t * 2.0);
    const v = 1 - strength * 1.25 * k * k;
    const warm = Math.max(0, t - 0.55) * 0.12;
    cols[i * 3] = Math.min(1, v * (0.94 + 0.03 * (1 - k)) + warm);
    cols[i * 3 + 1] = Math.min(1, v * (0.95 + 0.03 * (1 - k)) + warm * 0.7);
    cols[i * 3 + 2] = Math.min(1, v * (1.0) + warm * 0.2);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}

export type MatOpt = { map?: THREE.Texture; color?: THREE.ColorRepresentation; emissive?: THREE.ColorRepresentation; side?: THREE.Side; transparent?: boolean; alphaTest?: number; opacity?: number; emissiveMap?: THREE.Texture };

export class Builder {
  private mats = new Map<string, THREE.MeshLambertMaterial>();
  constructor(public region: RegionModule, public parent: THREE.Object3D = region.group) {}

  mat(key: string, o: MatOpt) {
    const hit = this.mats.get(key);
    if (hit) return hit;
    const m = new THREE.MeshLambertMaterial({
      map: o.map ?? null, color: o.color ?? 0xffffff, vertexColors: true,
      side: o.side ?? THREE.FrontSide, transparent: o.transparent ?? false, alphaTest: o.alphaTest ?? 0,
      opacity: o.opacity ?? 1, emissive: o.emissive ?? 0x000000, emissiveMap: o.emissiveMap ?? null,
    });
    this.mats.set(key, m);
    return m;
  }
  col(c: THREE.ColorRepresentation) { const k = 'c' + new THREE.Color(c).getHexString(); return this.mat(k, { color: c }); }
  tex(t: THREE.Texture, color: THREE.ColorRepresentation = 0xffffff) { return this.mat('t' + t.uuid + new THREE.Color(color).getHexString(), { map: t, color }); }

  mesh(geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0, ry = 0, parent?: THREE.Object3D, ao = 0.28) {
    addAO(geo, ao);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true;
    (parent ?? this.parent).add(m);
    return m;
  }

  /** Caja apoyada en su base (y = suelo). Si uvScale>0 repite la textura por metros. */
  box(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0, parent?: THREE.Object3D, uvScale = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(0, h / 2, 0);
    if (uvScale > 0) scaleBoxUV(g, w, h, d, uvScale);
    return this.mesh(g, mat, x, y, z, ry, parent);
  }
  cyl(rt: number, rb: number, h: number, mat: THREE.Material, x: number, y: number, z: number, seg = 8, parent?: THREE.Object3D) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg);
    g.translate(0, h / 2, 0);
    return this.mesh(g, mat, x, y, z, 0, parent);
  }

  /** Colisión de bloque sólido alineado a ejes (con rotación múltiplo de 90°). */
  solid(x: number, z: number, w: number, d: number, y0: number, y1: number, ry = 0, surface: Surface = 'concrete', walkable = true) {
    const swap = Math.abs(Math.sin(ry)) > 0.5;
    const hw = (swap ? d : w) / 2, hd = (swap ? w : d) / 2;
    this.region.colliders.push(rectCollider(x - hw, x + hw, y0, y1, z - hd, z + hd, surface, { walkable }));
  }

  /** Tejado a dos aguas (prisma) con caballete paralelo al eje X local. */
  gable(w: number, d: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0, parent?: THREE.Object3D) {
    const hw = w / 2, hd = d / 2;
    const v = [
      // vertiente sur
      -hw, 0, hd, hw, 0, hd, hw, h, 0, -hw, 0, hd, hw, h, 0, -hw, h, 0,
      // vertiente norte
      hw, 0, -hd, -hw, 0, -hd, -hw, h, 0, hw, 0, -hd, -hw, h, 0, hw, h, 0,
      // hastiales
      -hw, 0, -hd, -hw, 0, hd, -hw, h, 0,
      hw, 0, hd, hw, 0, -hd, hw, h, 0,
    ];
    const slope = Math.hypot(hd, h);
    const uv = [
      0, 0, w, 0, w, slope, 0, 0, w, slope, 0, slope,
      0, 0, w, 0, w, slope, 0, 0, w, slope, 0, slope,
      0, 0, d, 0, d / 2, h, 0, 0, d, 0, d / 2, h,
    ].map((n) => n / 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return this.mesh(g, mat, x, y, z, ry, parent, 0.15);
  }

  /** Tejado a cuatro aguas sencillo (pirámide truncada) para templos y casas. */
  hip(w: number, d: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0, parent?: THREE.Object3D, ridge = 0.4) {
    const g = new THREE.CylinderGeometry(ridge, 1, h, 4, 1);
    g.rotateY(Math.PI / 4);
    g.scale(w / Math.SQRT2, 1, d / Math.SQRT2);
    g.translate(0, h / 2, 0);
    g.computeVertexNormals();
    return this.mesh(g, mat, x, y, z, ry, parent, 0.1);
  }

  plane(w: number, h: number, mat: THREE.Material, x: number, y: number, z: number, ry = 0, parent?: THREE.Object3D) {
    const g = new THREE.PlaneGeometry(w, h);
    const m = this.mesh(g, mat, x, y, z, ry, parent, 0);
    m.castShadow = false;
    return m;
  }

  /** Cable colgante (catenaria aproximada) entre dos puntos. */
  cable(a: THREE.Vector3, b: THREE.Vector3, sag = 0.6, color = 0x14161a) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const p = a.clone().lerp(b, t);
      p.y -= sag * 4 * t * (1 - t);
      pts.push(p);
    }
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    const line = new THREE.Line(g, this.lineMat(color));
    this.parent.add(line);
    return line;
  }
  private lineMats = new Map<number, THREE.LineBasicMaterial>();
  lineMat(color: number) {
    let m = this.lineMats.get(color);
    if (!m) { m = new THREE.LineBasicMaterial({ color }); this.lineMats.set(color, m); }
    return m;
  }

  /** Material emisivo registrado para el ciclo día/noche. */
  glow(key: string, map: THREE.Texture | null, color: THREE.ColorRepresentation, day: number, dusk: number, night: number, base: THREE.ColorRepresentation = 0xffffff) {
    const m = new THREE.MeshLambertMaterial({ map, color: base, emissive: color, emissiveMap: map, vertexColors: true });
    this.region.emissives.push({ mat: m, color: new THREE.Color(color), day, dusk, night });
    this.mats.set(key, m);
    return m;
  }

  pointLight(color: THREE.ColorRepresentation, x: number, y: number, z: number, dist: number, night: number, dusk = night * 0.5, day = 0) {
    const l = new THREE.PointLight(color, 0, dist, 1.6);
    l.position.set(x, y, z);
    this.parent.add(l);
    this.region.pointLights.push({ light: l, night, dusk, day });
    return l;
  }
}

function scaleBoxUV(g: THREE.BoxGeometry, w: number, h: number, d: number, s: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  // Orden de caras de BoxGeometry: +x, -x, +y, -y, +z, -z (4 vértices cada una)
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k;
    uv.setXY(i, uv.getX(i) * dims[f][0] / s, uv.getY(i) * dims[f][1] / s);
  }
  uv.needsUpdate = true;
}

/* ---------------------------------------------------------------- Follaje con tarjetas */
const WHITE = new THREE.Color(1, 1, 1);
/** Material de tarjetas de hojas pintadas con recorte alfa (estilo PS2). */
export function leafMaterial(map?: THREE.Texture) {
  return new THREE.MeshLambertMaterial({ map: map ?? Painted.leaves(), alphaTest: 0.5, side: THREE.DoubleSide, vertexColors: true });
}
/**
 * Copa hecha de muchas tarjetas cruzadas con hojas pintadas. Las normales apuntan hacia fuera
 * del centro de la copa para que se ilumine como un volumen redondeado y no como planos sueltos.
 * Los colores de vértice hornean la oclusión: interior y base azulados, cima más cálida.
 */
export function leafCardCluster(puffs: number[][], cardsPerPuff = 6, seed = 1) {
  let r = (Math.abs(Math.round(seed)) * 9301 + 49297) % 233280;
  const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280; };
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [];
  let cy = 0, miny = Infinity, maxy = -Infinity;
  for (const p of puffs) { cy += p[1] / puffs.length; miny = Math.min(miny, p[1] - p[3]); maxy = Math.max(maxy, p[1] + p[3]); }
  const cx = puffs.reduce((a, p) => a + p[0], 0) / puffs.length, cz = puffs.reduce((a, p) => a + p[2], 0) / puffs.length;
  const v = new THREE.Vector3(), n = new THREE.Vector3();
  const quat = new THREE.Quaternion(), e = new THREE.Euler();
  for (const [px, py, pz, pr] of puffs) {
    for (let k = 0; k < cardsPerPuff; k++) {
      const size = pr * (1.15 + rnd() * 0.5);
      // centro de la tarjeta distribuido en la esfera del racimo
      const th = rnd() * Math.PI * 2, ph = Math.acos(2 * rnd() - 1), d = pr * (0.25 + rnd() * 0.45);
      const ox = px + Math.sin(ph) * Math.cos(th) * d, oy = py + Math.cos(ph) * d * 0.8, oz = pz + Math.sin(ph) * Math.sin(th) * d;
      e.set((rnd() - 0.5) * 1.6, rnd() * Math.PI, (rnd() - 0.5) * 0.8); quat.setFromEuler(e);
      const corners = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, -1, 0, 0], [1, 1, 1, 1], [-1, 1, 0, 1]];
      for (const [qx, qy, u, w] of corners) {
        v.set(qx * size / 2, qy * size / 2, 0).applyQuaternion(quat).add(new THREE.Vector3(ox, oy, oz));
        pos.push(v.x, v.y, v.z); uv.push(u, w);
        n.set(v.x - cx, (v.y - cy) * 0.8 + 0.6, v.z - cz).normalize();
        nor.push(n.x, n.y, n.z);
        const t = THREE.MathUtils.clamp((v.y - miny) / (maxy - miny), 0, 1);
        const radial = Math.min(1, Math.hypot(v.x - cx, v.z - cz) / (pr * 1.6));
        const ao = 0.55 + 0.45 * Math.min(1, t * 0.8 + radial * 0.5);
        col.push(ao * (0.88 + t * 0.14), ao * (0.92 + t * 0.1), ao * (1.02 - t * 0.1));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

/** Matojo de hierba: tres tarjetas verticales cruzadas con hierba pintada. */
export function bushCards(w = 1, h = 0.8) {
  const parts: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 3; i++) { const g = new THREE.PlaneGeometry(w, h); g.translate(0, h / 2, 0); g.rotateY(i * Math.PI / 3); parts.push(g); }
  const g = mergeGeos(parts);
  const pos = g.attributes.position; const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const t = pos.getY(i) / h; cols[i * 3] = 0.62 + t * 0.42; cols[i * 3 + 1] = 0.68 + t * 0.34; cols[i * 3 + 2] = 0.78 + t * 0.2; }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return g;
}
export function bushMaterial() { return leafMaterial(Painted.bush()); }

/* ---------------------------------------------------------------- Árboles instanciados */

export class TreeBatch {
  items: { x: number; y: number; z: number; s: number; kind: number }[] = [];
  add(x: number, y: number, z: number, s = 1, kind = 0) { this.items.push({ x, y, z, s, kind }); }

  build(b: Builder, palette = ['#2f7a3a', '#3a8a3f', '#286b33', '#4a9a45']) {
    if (!this.items.length) return;
    const n = this.items.length;
    const trunkGeo = addAO(new THREE.CylinderGeometry(0.16, 0.28, 2.4, 6).translate(0, 1.2, 0), 0.3);
    const canopyGeo = leafCardCluster([
      [0, 3.3, 0, 1.75], [0.95, 2.8, 0.45, 1.25], [-0.85, 2.9, -0.5, 1.3], [0.1, 4.3, 0.2, 1.15], [-0.35, 2.7, 0.95, 1.05], [0.5, 3.6, -0.8, 1.0],
    ], 7);
    const trunk = new THREE.InstancedMesh(trunkGeo, b.tex(Tex.bark()), n);
    const canopy = new THREE.InstancedMesh(canopyGeo, leafMaterial(), n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const c = new THREE.Color();
    this.items.forEach((it, i) => {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), (i * 2.39) % 6.28);
      s.set(it.s, it.s * (0.9 + (i % 5) * 0.06), it.s);
      p.set(it.x, it.y - 0.1, it.z);
      m.compose(p, q, s);
      trunk.setMatrixAt(i, m); canopy.setMatrixAt(i, m);
      c.set(palette[i % palette.length]).lerp(WHITE, 0.72);
      canopy.setColorAt(i, c);
    });
    trunk.castShadow = canopy.castShadow = true;
    trunk.receiveShadow = canopy.receiveShadow = true;
    b.parent.add(trunk, canopy);
  }
}

export function mergeGeos(list0: THREE.BufferGeometry[]) {
  const list = list0.map((g) => (g.index ? g.toNonIndexed() : g));
  let count = 0;
  for (const g of list) count += g.attributes.position.count;
  const pos = new Float32Array(count * 3), nor = new Float32Array(count * 3), uv = new Float32Array(count * 2);
  const hasCol = list.every((g) => g.attributes.color);
  const col = hasCol ? new Float32Array(count * 3) : null;
  let o = 0;
  for (const g0 of list) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array as Float32Array, o * 3);
    nor.set(g.attributes.normal.array as Float32Array, o * 3);
    if (g.attributes.uv) uv.set(g.attributes.uv.array as Float32Array, o * 2);
    if (col) col.set(g.attributes.color.array as Float32Array, o * 3);
    o += g.attributes.position.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

/* ---------------------------------------------------------------- Props comunes */

export function vendingMachine(b: Builder, x: number, y: number, z: number, ry: number, color = '#d81e1e') {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; b.parent.add(g);
  const front = b.glow('vend' + color, Tex.vending(color), 0xffffff, 0.15, 0.6, 1.25);
  const body = b.col(color);
  b.box(0.95, 1.85, 0.75, body, 0, 0, 0, 0, g);
  b.plane(0.9, 1.8, front, 0, 0.93, 0.38, 0, g);
  b.pointLight(0xf4f8ff, x + Math.sin(ry) * 1.2, y + 1.2, z + Math.cos(ry) * 1.2, 7, 1.6, 0.5);
  b.solid(x, z, 1.0, 0.8, y, y + 1.85, ry, 'concrete', false);
  return g;
}

export function bicycle(b: Builder, x: number, y: number, z: number, ry: number, color = '#2f62c8') {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; b.parent.add(g);
  const tire = b.col('#151515'); const frame = b.col(color);
  for (const dx of [-0.52, 0.52]) {
    const w = b.mesh(new THREE.TorusGeometry(0.33, 0.04, 4, 12), tire, dx, 0.35, 0, 0, g, 0);
    w.castShadow = true;
  }
  b.box(1.05, 0.05, 0.05, frame, 0, 0.62, 0, 0, g);
  const down = b.box(0.05, 0.6, 0.05, frame, -0.12, 0.3, 0, 0, g); down.rotation.z = -0.5;
  b.box(0.05, 0.42, 0.05, frame, 0.5, 0.5, 0, 0, g);
  b.box(0.06, 0.05, 0.5, b.col('#222'), 0.5, 0.92, 0, 0, g);
  b.box(0.26, 0.05, 0.12, b.col('#222'), -0.22, 0.82, 0, 0, g);
  b.box(0.3, 0.18, 0.3, frame, 0.72, 0.74, 0, 0, g); // cesta
  return g;
}

export function powerPole(b: Builder, x: number, y: number, z: number, h = 8.5) {
  const conc = b.col('#8f9399');
  b.cyl(0.11, 0.17, h, conc, x, y, z, 8);
  b.box(1.6, 0.1, 0.1, b.col('#56595e'), x, y + h - 0.6, z);
  b.box(1.1, 0.1, 0.1, b.col('#56595e'), x, y + h - 1.3, z);
  b.cyl(0.22, 0.22, 0.6, b.col('#6c7076'), x + 0.35, y + h - 2.4, z, 8); // transformador
  return [new THREE.Vector3(x - 0.75, y + h - 0.55, z), new THREE.Vector3(x + 0.75, y + h - 0.55, z), new THREE.Vector3(x - 0.5, y + h - 1.25, z), new THREE.Vector3(x + 0.5, y + h - 1.25, z)];
}

export function guardrail(b: Builder, x0: number, z0: number, x1: number, z1: number, y: (x: number, z: number) => number) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  const ang = Math.atan2(x1 - x0, z1 - z0);
  const white = b.col('#eef1f4');
  const n = Math.max(1, Math.floor(len / 2.5));
  for (let i = 0; i <= n; i++) {
    const t = i / n; const px = x0 + (x1 - x0) * t, pz = z0 + (z1 - z0) * t;
    b.cyl(0.05, 0.05, 0.75, white, px, y(px, pz), pz, 6);
  }
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
  b.box(0.06, 0.28, len, white, mx, y(mx, mz) + 0.45, mz, ang);
  b.box(0.04, 0.05, len, white, mx, y(mx, mz) + 0.2, mz, ang);
}

/** Figura humana muy estilizada (solo una en todo el juego: la silueta del festival). */
export function loneFigure(b: Builder, x: number, y: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; b.parent.add(g);
  b.box(0.36, 0.85, 0.22, b.col('#20242e'), 0, 0, 0, 0, g);
  b.box(0.44, 0.62, 0.26, b.col('#e9e6dc'), 0, 0.85, 0, 0, g);
  b.mesh(new THREE.SphereGeometry(0.15, 6, 5), b.col('#e2b48e'), 0, 1.65, 0, 0, g);
  b.mesh(new THREE.SphereGeometry(0.16, 6, 4, 0, Math.PI * 2, 0, Math.PI / 2), b.col('#1b1714'), 0, 1.68, 0, 0, g);
  return g;
}

/** Ferry de dos cubiertas verde y blanco. */
function hullShape(w: number, len: number, k = 1) {
  // Contorno visto desde arriba: popa redondeada, costados rectos y proa afilada
  const hw = w / 2 * k, s = -len / 2 * k, bowStart = len * 0.18 * k, tip = len / 2 * k;
  const sh = new THREE.Shape();
  sh.moveTo(-hw + 0.6 * k, s);
  sh.lineTo(hw - 0.6 * k, s);
  sh.quadraticCurveTo(hw, s, hw, s + 0.6 * k);
  sh.lineTo(hw, bowStart);
  sh.bezierCurveTo(hw, bowStart + (tip - bowStart) * 0.55, hw * 0.35, tip - 0.4 * k, 0, tip);
  sh.bezierCurveTo(-hw * 0.35, tip - 0.4 * k, -hw, bowStart + (tip - bowStart) * 0.55, -hw, bowStart);
  sh.lineTo(-hw, s + 0.6 * k);
  sh.quadraticCurveTo(-hw, s, -hw + 0.6 * k, s);
  return sh;
}
function hullLayer(w: number, len: number, k: number, y0: number, h: number) {
  const g = new THREE.ExtrudeGeometry(hullShape(w, len, k), { depth: h, bevelEnabled: false, curveSegments: 10 });
  g.rotateX(-Math.PI / 2); // la extrusión pasa a ser vertical (+Y); la forma (x, y) → (x, -z)
  g.rotateY(Math.PI);      // proa hacia +Z
  g.translate(0, y0, 0);
  return g;
}
function ferryWindowTex(key: string, wall: string, glass: string) {
  return makeTex('ferryWin' + key, 128, 64, (g, w, h) => {
    g.fillStyle = wall; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.06)'; g.fillRect(0, h * 0.78, w, h * 0.22);
    for (let i = 0; i < 2; i++) {
      const x = 10 + i * 64, y = 16, ww = 44, hh = 26;
      const gr = g.createLinearGradient(0, y, 0, y + hh);
      gr.addColorStop(0, '#d8f0ff'); gr.addColorStop(0.35, glass); gr.addColorStop(1, '#0d2a52');
      g.fillStyle = '#9aa4ae'; g.beginPath(); g.roundRect(x - 2, y - 2, ww + 4, hh + 4, 8); g.fill();
      g.fillStyle = gr; g.beginPath(); g.roundRect(x, y, ww, hh, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 8, y + hh - 6); g.lineTo(x + 20, y + 5); g.stroke();
    }
  });
}
/** UV de cabina: ventanas repetidas a lo largo y una sola fila en altura. */
function cabinUV(g: THREE.BoxGeometry, w: number, d: number, tile: number) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const lens = [d, d, w, w, w, w];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) {
    const i = f * 4 + k;
    if (f === 2 || f === 3) uv.setXY(i, 0.02, 0.9); // techo/suelo: pared lisa
    else uv.setX(i, uv.getX(i) * Math.max(1, Math.round(lens[f] / tile)));
  }
  uv.needsUpdate = true;
}
export function ferry(b: Builder, x: number, y: number, z: number, ry: number) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; b.parent.add(g);
  const W = 5.8, L = 21;
  const green = b.col('#25905a'), white = b.col('#f6f7f8'), red = b.col('#b8322a'), dark = b.col('#2b3440');
  b.mesh(hullLayer(W, L, 0.97, -1.2, 1.0), red, 0, 0, 0, 0, g);
  b.mesh(hullLayer(W, L, 1, -0.2, 1.6), green, 0, 0, 0, 0, g);
  b.mesh(hullLayer(W, L, 1.015, 1.4, 0.32), white, 0, 0, 0, 0, g);
  b.mesh(hullLayer(W, L, 0.985, 1.72, 0.06), b.col('#b9a07a'), 0, 0, 0, 0, g); // cubierta de madera
  // Superestructura: dos pisos con ventanas redondeadas y franja oscura
  const win1 = b.tex(ferryWindowTex('a', '#f6f7f8', '#2f6fb8'));
  const c1 = new THREE.BoxGeometry(4.6, 1.9, 12); c1.translate(0, 0.95, 0); cabinUV(c1, 4.6, 12, 2.4);
  b.mesh(c1, win1, 0, 1.78, -1.6, 0, g);
  b.box(4.9, 0.14, 12.6, white, 0, 3.68, -1.6, 0, g);
  const c2 = new THREE.BoxGeometry(3.8, 1.6, 7.5); c2.translate(0, 0.8, 0); cabinUV(c2, 3.8, 7.5, 2.2);
  b.mesh(c2, win1, 0, 3.82, -2.6, 0, g);
  b.box(4.2, 0.14, 8, white, 0, 5.42, -2.6, 0, g);
  // Puente de mando con cristalera envolvente
  const bridge = new THREE.CylinderGeometry(1.9, 1.9, 1.2, 16, 1, false, -Math.PI / 2, Math.PI);
  bridge.translate(0, 0.6, 0);
  b.mesh(bridge, b.col('#1d3c66'), 0, 3.95, 1.15, 0, g);
  b.box(0.5, 0.06, 0.05, b.col('#ffffff'), 0, 4.95, 3.06, 0, g);
  // Franja verde corrida y chimenea con banda
  b.box(4.65, 0.22, 12.05, green, 0, 1.82, -1.6, 0, g);
  b.cyl(0.55, 0.65, 1.8, white, 0, 5.5, -5.2, 12, g);
  b.cyl(0.57, 0.57, 0.4, b.col('#e33b2a'), 0, 6.5, -5.2, 12, g);
  b.cyl(0.5, 0.5, 0.12, dark, 0, 7.3, -5.2, 12, g);
  // Mástil, radar y antenas
  b.cyl(0.06, 0.08, 2.4, white, 0, 5.5, -0.4, 6, g);
  b.box(1.2, 0.08, 0.2, white, 0, 7.4, -0.4, 0, g);
  // Barandillas blancas a lo largo de la cubierta
  const railM = b.col('#ffffff');
  for (const sx of [-1, 1]) {
    for (let zz = -9.5; zz <= 7; zz += 1.1) b.box(0.05, 0.8, 0.05, railM, sx * (W / 2 - 0.15), 1.72, zz, 0, g);
    b.box(0.07, 0.07, 16.8, railM, sx * (W / 2 - 0.15), 2.5, -1.2, 0, g);
    b.box(0.04, 0.04, 16.8, railM, sx * (W / 2 - 0.15), 2.1, -1.2, 0, g);
    for (let zz = -6; zz <= 2; zz += 1.0) b.box(0.04, 0.7, 0.04, railM, sx * 2.05, 5.56, zz - 0.6, 0, g);
    b.box(0.06, 0.06, 8, railM, sx * 2.05, 6.24, -2.6, 0, g);
  }
  // Salvavidas naranjas
  for (const sx of [-1, 1]) for (const zz of [-5, 1]) {
    const ring = new THREE.TorusGeometry(0.28, 0.08, 6, 12); ring.rotateY(Math.PI / 2);
    b.mesh(ring, b.col('#ff6a1a'), sx * 2.33, 2.9, zz, 0, g);
  }
  b.solid(x, z, 5.6, 21, -3, 1.5, ry, 'wood', true);
  return g;
}

/** Barca de remos/pesca de madera pintada. */
export function rowBoat(b: Builder, color: string) {
  const g = new THREE.Group();
  const hull = new THREE.CylinderGeometry(0.9, 0.55, 4.2, 8, 1, true, 0, Math.PI);
  hull.rotateZ(Math.PI / 2); hull.rotateY(Math.PI / 2); hull.rotateX(Math.PI);
  const m = b.mesh(hull, b.mat('boat' + color, { color, side: THREE.DoubleSide }), 0, 0.5, 0, 0, g);
  m.scale.set(1, 0.7, 1);
  b.box(1.5, 0.08, 0.3, b.col('#7a5a3c'), 0, 0.25, 0.4, 0, g);
  b.box(0.12, 0.12, 4.1, b.col('#f2f2f2'), 0.85, 0.45, 0, 0, g);
  b.box(0.12, 0.12, 4.1, b.col('#f2f2f2'), -0.85, 0.45, 0, 0, g);
  return g;
}

/** Fila de ropa tendida que ondea con la brisa. */
export function laundryLine(b: Builder, a: THREE.Vector3, c: THREE.Vector3, n: number, seed: number) {
  b.cable(a, c, 0.25, 0x444444);
  const pieces: THREE.Mesh[] = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.7) / (n + 0.4);
    const p = a.clone().lerp(c, t); p.y -= 0.25 * 4 * t * (1 - t);
    const w = 0.4 + ((seed + i) % 3) * 0.18, h = 0.5 + ((seed + i * 7) % 4) * 0.12;
    const mat = b.mat('laundry' + ((seed + i) % 7), { map: Tex.laundry((seed + i) % 7), side: THREE.DoubleSide });
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, -h / 2, 0);
    const m = b.mesh(g, mat, p.x, p.y, p.z, Math.atan2(c.x - a.x, c.z - a.z) + Math.PI / 2, undefined, 0.1);
    m.castShadow = true;
    pieces.push(m);
  }
  b.region.updaters.push((_dt, t) => pieces.forEach((m, i) => { m.rotation.x = Math.sin(t * 1.6 + i * 1.3) * 0.18 + 0.08; }));
}

/** Gato dormido o sentado, de pelaje pintado (calicó, atigrado o blanco y negro). */
export function cat(b: Builder, x: number, y: number, z: number, ry: number, coat: 'calico' | 'tabby' | 'tux' = 'calico', pose: 'sleep' | 'sit' = 'sleep') {
  const fur = makeTex('catFur' + coat, 64, 64, (g, w, h) => {
    const base = coat === 'tux' ? '#2a2a2e' : coat === 'tabby' ? '#e0a050' : '#f6f2ea';
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const r = (i: number) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
    if (coat === 'calico') for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? '#e8902e' : '#2e2a28'; g.beginPath(); g.ellipse(r(i) * w, r(i + 9) * h, 8 + r(i + 3) * 10, 6 + r(i + 5) * 8, r(i) * 3, 0, 6.28); g.fill(); }
    if (coat === 'tabby') { g.strokeStyle = '#b86a28'; g.lineWidth = 3; for (let x = 0; x < w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 4, h / 2, x, h); g.stroke(); } }
    if (coat === 'tux') { g.fillStyle = '#f4f2ee'; g.fillRect(0, h * 0.6, w, h * 0.4); }
  }, false);
  const m = b.tex(fur);
  const grp = new THREE.Group(); grp.position.set(x, y, z); grp.rotation.y = ry; b.parent.add(grp);
  const ball = (rx: number, ryy: number, rz: number, px: number, py: number, pz: number) => {
    const g = new THREE.SphereGeometry(1, 12, 9); g.scale(rx, ryy, rz);
    return b.mesh(g, m, px, py, pz, 0, grp, 0.35);
  };
  let tail: THREE.Mesh;
  if (pose === 'sleep') {
    ball(0.2, 0.13, 0.3, 0, 0.12, 0);
    ball(0.12, 0.1, 0.11, 0.06, 0.14, 0.26);
    for (const sx of [-1, 1]) { const e = new THREE.ConeGeometry(0.04, 0.08, 4); const em = b.mesh(e, m, 0.06 + sx * 0.06, 0.25, 0.26, 0, grp); em.rotation.z = -sx * 0.3; }
    const tg = new THREE.TorusGeometry(0.2, 0.035, 6, 12, Math.PI * 1.1); tg.rotateX(Math.PI / 2);
    tail = b.mesh(tg, m, 0, 0.05, 0, 0, grp);
  } else {
    ball(0.13, 0.17, 0.16, 0, 0.16, 0);
    ball(0.11, 0.1, 0.1, 0, 0.38, 0.06);
    for (const sx of [-1, 1]) { const e = new THREE.ConeGeometry(0.04, 0.09, 4); const em = b.mesh(e, m, sx * 0.06, 0.49, 0.06, 0, grp); em.rotation.z = -sx * 0.25; }
    for (const sx of [-1, 1]) ball(0.035, 0.09, 0.035, sx * 0.06, 0.08, 0.11);
    const tg = new THREE.TorusGeometry(0.16, 0.03, 6, 10, Math.PI * 0.9); tg.rotateX(Math.PI / 2);
    tail = b.mesh(tg, m, 0, 0.03, -0.05, 0, grp);
  }
  const off = x * 3.1;
  b.region.updaters.push((_dt, t) => { tail.rotation.y = Math.sin(t * 1.1 + off) * 0.25; });
  return grp;
}

/** Buzón cilíndrico rojo de estilo japonés clásico. */
export function postbox(b: Builder, x: number, y: number, z: number, ry: number) {
  const red = b.col('#d8241c');
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; b.parent.add(g);
  b.cyl(0.26, 0.26, 1.1, red, 0, 0, 0, 14, g);
  const top = new THREE.SphereGeometry(0.3, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  b.mesh(top, red, 0, 1.1, 0, 0, g);
  b.cyl(0.31, 0.31, 0.06, red, 0, 1.08, 0, 14, g);
  b.box(0.26, 0.04, 0.05, b.col('#2a1a18'), 0, 0.85, 0.26, 0, g);
  b.box(0.18, 0.12, 0.02, b.col('#f4f0e6'), 0, 0.55, 0.265, 0, g);
  b.cyl(0.3, 0.3, 0.08, b.col('#3a3a3a'), 0, 0, 0, 14, g);
  b.solid(x, z, 0.6, 0.6, y, y + 1.3, 0, 'concrete', false);
  return g;
}

/** Peces pequeños nadando en círculo dentro de un rectángulo (tanques, estanques, cubetas). */
export function fishSchool(b: Builder, cx: number, y: number, cz: number, rx: number, rz: number, n: number, color = '#ff7a1a') {
  const body = new THREE.ConeGeometry(0.06, 0.22, 4); body.rotateX(Math.PI / 2);
  const mat = b.mat('fish' + color, { color, emissive: new THREE.Color(color).multiplyScalar(0.25) });
  const fish: THREE.Mesh[] = [];
  for (let i = 0; i < n; i++) { const f = b.mesh(body.clone(), mat, cx, y, cz, 0, undefined, 0); f.castShadow = false; fish.push(f); }
  b.region.updaters.push((_dt, t) => fish.forEach((f, i) => {
    const sp = 0.5 + (i % 3) * 0.18, ph = i * 2.1;
    const a = t * sp + ph;
    const x = cx + Math.cos(a) * rx * (0.5 + 0.45 * Math.sin(i * 1.7 + t * 0.3));
    const z = cz + Math.sin(a * (i % 2 ? 1 : -1)) * rz * (0.5 + 0.45 * Math.cos(i * 1.3));
    const dx = x - f.position.x, dz = z - f.position.z;
    if (dx * dx + dz * dz > 1e-6) f.rotation.y = Math.atan2(dx, dz);
    f.position.set(x, y + Math.sin(t * 3 + i) * 0.02, z);
  }));
}

/** Gaviotas planeando en círculos amplios sobre el mar. */
export function gulls(b: Builder, cx: number, cz: number, y: number, n: number) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.25, -0.7, 0.18, -0.05, 0, 0, -0.15, 0, 0, 0.25, 0.7, 0.18, -0.05, 0, 0, -0.15], 3));
  g.computeVertexNormals();
  const mat = b.mat('gull', { color: '#f6f8fb', side: THREE.DoubleSide });
  const birds: THREE.Mesh[] = [];
  for (let i = 0; i < n; i++) { const m = b.mesh(g.clone(), mat, cx, y, cz, 0, undefined, 0); birds.push(m); }
  b.region.updaters.push((_dt, t) => birds.forEach((m, i) => {
    const r = 10 + i * 4, sp = 0.15 + i * 0.03, a = t * sp + i * 2;
    m.position.set(cx + Math.cos(a) * r, y + i * 1.5 + Math.sin(t * 0.7 + i) * 1.2, cz + Math.sin(a) * r);
    m.rotation.y = -a; m.rotation.z = 0.25;
    m.scale.y = 1 + Math.sin(t * 5 + i) * 0.5;
  }));
}
