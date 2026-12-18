import * as THREE from 'three';
import { Builder } from '../propsFactory';
import { RegionModule } from '../regionManager';
import { makeTex, Painted } from '../../textures/proceduralTextures';

/** Utilidades compartidas por las regiones de expansión (islas con playa). */
export function hash2(x: number, z: number) { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
export function vnoise2(x: number, z: number) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz), b = hash2(ix + 1, iz), c = hash2(ix, iz + 1), d = hash2(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const smoothstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/**
 * Perfil costero estándar a partir de una distancia con signo a la orilla (sd < 0 = tierra):
 * meseta a `land`, playa suave y fondo que cae al azul profundo.
 */
export function shoreProfile(sd: number, land = 1.6) {
  if (sd < -6) return land;
  if (sd < 0) return 0.5 + (land - 0.5) * smoothstep(0, -6, sd);
  return Math.max(-12, 0.5 - sd * 0.09 - Math.pow(Math.max(0, sd - 10), 1.25) * 0.09);
}

export function terrainMesh(b: Builder, region: RegionModule, x0: number, x1: number, z0: number, z1: number, step: number,
  color: (x: number, z: number, y: number, out: THREE.Color) => void) {
  const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step);
  const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz);
  geo.rotateX(-Math.PI / 2); geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
  const pos = geo.attributes.position; const cols = new Float32Array(pos.count * 3); const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), y = region.terrainHeight(x, z);
    pos.setY(i, y); color(x, z, y, c);
    c.multiplyScalar(0.93 + vnoise2(x * 0.3, z * 0.3) * 0.14);
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  geo.computeVertexNormals();
  const tex = makeTex('groundDetail2', 64, 64, (g, w, h) => {
    g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) { const v = 200 + Math.random() * 55; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  });
  tex.repeat.set((x1 - x0) / 4, (z1 - z0) / 4);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, vertexColors: true }));
  m.receiveShadow = true;
  b.parent.add(m);
  return m;
}

/** Palmera curvada low-poly. */
export function palm(b: Builder, x: number, y: number, z: number, h = 6, lean = 0.3, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot; b.parent.add(g);
  const trunkM = b.col('#8a6e4f');
  let px = 0, py = 0;
  for (let i = 0; i < 6; i++) {
    const seg = b.cyl(0.16 - i * 0.012, 0.2 - i * 0.012, h / 6 + 0.05, trunkM, px, py, 0, 6, g);
    seg.rotation.z = -lean * (i / 6);
    px += Math.sin(lean * (i / 6)) * h / 6; py += Math.cos(lean * (i / 6)) * h / 6;
  }
  const leafM = b.mat('palmLeafCard', { map: Painted.frond(), alphaTest: 0.5, side: THREE.DoubleSide });
  const leaves: THREE.Mesh[] = [];
  for (let i = 0; i < 8; i++) {
    const lg = new THREE.PlaneGeometry(1.5, 3.4, 1, 4); lg.translate(0, 1.6, 0);
    const p = lg.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, -Math.pow(p.getY(k) / 3.2, 2) * 1.3);
    lg.computeVertexNormals();
    const leaf = b.mesh(lg, leafM, px, py, 0, i * Math.PI / 4, g, 0);
    leaf.rotation.x = 1.1; leaf.rotation.order = 'YXZ';
    leaves.push(leaf);
  }
  b.region.updaters.push((_dt, t) => leaves.forEach((l, i) => { l.rotation.x = 1.1 + Math.sin(t * 1.3 + i) * 0.05; }));
  b.region.colliders.push({ min: new THREE.Vector3(x - 0.25, y, z - 0.25), max: new THREE.Vector3(x + 0.25, y + h, z + 0.25), walkable: false, camera: false });
  return g;
}

/** Velero blanco de un mástil a la deriva. */
export function sailboat(b: Builder, x: number, z: number, rot: number) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; b.parent.add(g);
  const hull = new THREE.ConeGeometry(1.1, 5, 4); hull.rotateX(Math.PI / 2); hull.scale(1, 0.45, 1);
  b.mesh(hull, b.col('#f6f8fa'), 0, 0.2, 0, Math.PI / 4, g);
  b.cyl(0.05, 0.06, 6, b.col('#d8d8d8'), 0, 0.3, 0.3, 5, g);
  const sail = new THREE.BufferGeometry(); sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.8, 0.3, 0, 6, 0.3, 0, 0.8, -2.1], 3)); sail.computeVertexNormals();
  b.mesh(sail, b.mat('sail', { color: '#ffffff', side: THREE.DoubleSide }), 0, 0, 0, 0, g);
  b.region.updaters.push((_dt, t) => { g.position.x = x + Math.sin(t * 0.03 + z) * 6; g.position.y = Math.sin(t * 1.1 + x) * 0.12; g.rotation.z = Math.sin(t * 0.9 + x) * 0.05; });
  return g;
}

export function seaProfileColor(y: number, land: THREE.Color, sand: THREE.Color, out: THREE.Color) {
  if (y > 1.0) out.copy(land);
  else if (y > 0.02) out.copy(sand);
  else out.copy(sand).lerp(new THREE.Color('#f2f2e8'), 0.25);
}
