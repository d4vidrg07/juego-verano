import * as THREE from 'three';
import { RegionContext, RegionModule } from '../regionManager';
import { Builder, leafCardCluster, leafMaterial, ferry, gulls, rowBoat, laundryLine } from '../propsFactory';
import { Tex, Painted } from '../../textures/proceduralTextures';
import { Surface, rectCollider } from '../worldTypes';
import { palm, shoreProfile, smoothstep, terrainMesh, vnoise2, hash2 } from './islandKit';

/** REGIÓN 3 — Isla mediterránea / cicládica en herradura. */
export class MediterraneanIsland extends RegionModule {
  id = 2;
  name = 'Isla mediterránea (Cícladas)';
  sandColor = '#E6DDD0';
  ambience = 'med' as const;

  constructor() {
    super();
    this.bounds.set(-95, -95, 95, 95);
    this.waterBounds.set(-150, -150, 300, 300);
    this.spawn.set(48, 1.35, 62);
    this.spawnYaw = Math.PI;
  }

  private sd(x: number, z: number) {
    const d = Math.hypot(x, z);
    const ring = Math.max(30 - d, d - 76);
    const open = z > 0 ? 24 - Math.abs(x) : -99;
    return Math.max(ring, open);
  }
  terrainHeight(x: number, z: number) {
    let y = shoreProfile(this.sd(x, z), 1.6);
    y += 12 * smoothstep(-40, -70, z) * (0.8 + 0.4 * vnoise2(x * 0.05, z * 0.05)) * smoothstep(1, 6, -this.sd(x, z));
    // Promontorios del faro (este) y de la terraza (oeste)
    // cima plana (meseta) para que faro, terraza y muebles apoyen en el suelo
    for (const [cx, cz, h, flat, outer] of [[58, 34, 8, 4.5, 13], [-58, 34, 7, 8, 17]] as [number, number, number, number, number][]) {
      const d = Math.hypot(x - cx, z - cz);
      if (d < flat) y = Math.max(y, h);
      else if (d < outer) y = Math.max(y, -2 + (h + 2) * Math.pow(1 - (d - flat) / (outer - flat), 0.4));
    }
    return y;
  }
  surfaceAt(x: number, z: number): Surface { const y = this.terrainHeight(x, z); return y < 1.1 ? 'sand' : 'stone'; }
  zoneName(x: number, z: number) {
    if (Math.hypot(x, z + 46) < 14) return 'Plaza de la fuente';
    if (Math.hypot(x, z + 30) < 12) return 'Puerto pesquero';
    if (x > 45 && z > 20) return z > 45 ? 'Muelle del ferry' : 'Cala del faro';
    if (x < -45 && z > 20) return 'Terraza sobre el acantilado';
    return 'Pueblo encalado';
  }

  build(ctx: RegionContext) {
    const b = new Builder(this);
    const sand = new THREE.Color(this.sandColor), white = new THREE.Color('#e8e4da'), grass = new THREE.Color('#9ccf52'), rock = new THREE.Color('#b0a898');
    terrainMesh(b, this, -140, 140, -140, 140, 1.6, (x, z, y, out) => {
      if (y < 1.0) out.copy(sand);
      else if (y > 5) out.copy(grass).lerp(rock, 0.3 * vnoise2(x * 0.2, z * 0.2));
      else out.copy(white);
    });
    this.buildHarbor(b);
    this.buildPlaza(b);
    this.buildVillage(b);
    this.buildLighthouse(b);
    this.buildTerrace(b);
    // Muelle del ferry en la punta este
    const conc = b.tex(Tex.planks('#9a7a58'));
    b.box(5, 0.5, 34, conc, 48, 0.8, 62);
    for (let z = 47; z < 79; z += 4) for (const dx of [-2.2, 2.2]) b.cyl(0.22, 0.22, 6, b.col('#6a5040'), 48 + dx, -5, z, 8);
    this.colliders.push(rectCollider(45.5, 50.5, -6, 1.3, 45, 79, 'wood'));
    ferry(b, 55, 0, 68, 0);
    this.interactables.push({ pos: new THREE.Vector3(50, 1.3, 68), radius: 3, label: 'Embarcar en el ferry', action: () => ctx.openFerry() });
    this.sounds.push({ kind: 'engine', pos: new THREE.Vector3(55, 1, 68), radius: 22 });
    gulls(b, 0, 10, 12, 3);
    // Tortuga marina nadando en la bahía (proyecta sombra sobre las cáusticas)
    const turtle = new THREE.Group(); b.parent.add(turtle);
    const shell = b.mesh(new THREE.SphereGeometry(0.6, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), b.col('#5a6a3a'), 0, 0, 0, 0, turtle); shell.scale.set(1, 0.45, 1.25);
    b.mesh(new THREE.SphereGeometry(0.18, 6, 5), b.col('#8a9a6a'), 0, 0, 0.85, 0, turtle);
    const flippers: THREE.Mesh[] = [];
    for (const [dx, dz] of [[-0.6, 0.3], [0.6, 0.3], [-0.4, -0.6], [0.4, -0.6]]) { const f = b.box(0.5, 0.05, 0.22, b.col('#7a8a5a'), dx, 0, dz, 0, turtle); flippers.push(f); }
    this.updaters.push((_dt, t) => {
      const a = t * 0.08;
      const x = Math.cos(a) * 16, z = Math.sin(a) * 9 + 4;
      turtle.position.set(x, -0.9 + Math.sin(t * 0.7) * 0.15, z);
      turtle.rotation.y = -a + Math.PI;
      flippers.forEach((f, i) => { f.rotation.z = Math.sin(t * 2.2 + (i % 2) * Math.PI) * 0.5; });
    });
    this.postcards = [
      { id: 'med-turtle', name: 'Cala con tortuga marina', camPos: new THREE.Vector3(8, 9, 26), look: new THREE.Vector3(0, -1, 4), spot: new THREE.Vector3(10, 1, 22), spotRadius: 12 },
      { id: 'med-terrace', name: 'Terraza sobre el acantilado', camPos: new THREE.Vector3(-52, 11, 28), look: new THREE.Vector3(-70, 0, 50), spot: new THREE.Vector3(-58, 7, 34), spotRadius: 7 },
      { id: 'med-harbor', name: 'Puerto de barcas de colores', camPos: new THREE.Vector3(14, 7, -14), look: new THREE.Vector3(-4, 0, -26), spot: new THREE.Vector3(0, 2, -30), spotRadius: 10 },
      { id: 'med-fountain', name: 'Plaza de la fuente', camPos: new THREE.Vector3(8, 8.5, -38), look: new THREE.Vector3(0, 2.5, -49), spot: new THREE.Vector3(0, 2, -46), spotRadius: 10 },
      { id: 'med-lighthouse', name: 'Bahía desde el faro', camPos: new THREE.Vector3(60, 16, 36), look: new THREE.Vector3(-10, 0, -10), spot: new THREE.Vector3(58, 8, 34), spotRadius: 7 },
    ];
  }

  private buildHarbor(b: Builder) {
    // Dársena semicircular blanca
    const ww = b.tex(Tex.whitewash());
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI + (i / 12) * Math.PI, r = 31;
      const x = Math.cos(a) * 14, z = -32 + Math.sin(a) * -1 + (i === 0 || i === 12 ? 0 : 0);
      void r;
      b.box(2.6, 2.2, 3, ww, x, -0.6, z + 3.5);
    }
    this.colliders.push(rectCollider(-15, 15, -1, 1.6, -30.5, -27, 'stone'));
    // 8 barcas de madera de colores meciéndose
    const cols = ['#d8262a', '#1b3f8a', '#F2C21B', '#2f8a3a', '#d8262a', '#1b3f8a', '#F2C21B', '#2f8a3a'];
    const boats: THREE.Group[] = [];
    cols.forEach((c, i) => {
      const g = rowBoat(b, c); g.position.set(-12 + i * 3.4, 0, -22 + (i % 2) * 1.2); g.rotation.y = 0.1 * (i - 4); b.parent.add(g); boats.push(g);
    });
    this.updaters.push((_dt, t) => boats.forEach((g, i) => { g.position.y = Math.sin(t * 1.3 + i) * 0.08 - 0.15; g.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.05; }));
    // Redes y cabos apilados
    for (let i = 0; i < 4; i++) b.mesh(new THREE.TorusGeometry(0.35, 0.12, 4, 8), b.col('#c9a66a'), -10 + i * 6, 1.7, -29, 0).rotation.x = Math.PI / 2;
    b.box(1.6, 0.4, 1, b.col('#3f6a8a'), 6, 1.6, -29.5);
  }

  private buildPlaza(b: Builder) {
    const cx = 0, cz = -47, y = this.terrainHeight(cx, cz);
    const stone = b.tex(Tex.concrete('#d9d2c2', 'medStone'));
    // Fuente monumental de 3 niveles
    b.cyl(4, 4.2, 0.6, stone, cx, y, cz, 16);
    const pool = b.mesh(new THREE.CircleGeometry(3.7, 16), b.mat('fountainW', { color: '#5fd8f2', emissive: '#0c4a5c' }), cx, y + 0.5, cz); pool.rotation.x = -Math.PI / 2;
    b.cyl(0.5, 0.6, 1.6, stone, cx, y + 0.5, cz, 10);
    b.cyl(2, 1.2, 0.4, stone, cx, y + 2.0, cz, 14);
    b.cyl(0.3, 0.35, 1.0, stone, cx, y + 2.4, cz, 8);
    b.cyl(1, 0.6, 0.3, stone, cx, y + 3.3, cz, 12);
    const jetM = b.mat('jet', { color: '#e6faff', emissive: '#6ab8d0', transparent: true, opacity: 0.75 });
    const jet = b.cyl(0.06, 0.1, 1.4, jetM, cx, y + 3.5, cz, 6); jet.castShadow = false;
    const falls: THREE.Mesh[] = [];
    for (const [r, h, yy] of [[1.95, 1.6, y + 0.5], [0.95, 0.9, y + 2.4]] as [number, number, number][]) {
      const f = b.cyl(r, r + 0.1, h, jetM, cx, yy, cz, 14);
      (f.geometry as THREE.CylinderGeometry).dispose();
      f.geometry = new THREE.CylinderGeometry(r, r + 0.15, h, 14, 1, true).translate(0, h / 2, 0);
      f.castShadow = false; falls.push(f);
    }
    this.updaters.push((_dt, t) => { jet.scale.y = 1 + Math.sin(t * 6) * 0.08; falls.forEach((f, i) => (f.rotation.y = t * (i ? 0.6 : -0.4))); });
    this.colliders.push(rectCollider(cx - 4, cx + 4, y, y + 0.6, cz - 4, cz + 4, 'stone', { walkable: false }));
    this.sounds.push({ kind: 'fountain', pos: new THREE.Vector3(cx, y + 1, cz), radius: 16 });
    // Puestos de fruta simétricos
    for (const [side, st] of [[-1, ['#1454C4', '#ffffff']], [1, ['#F28A2A', '#ffffff']]] as [number, string[]][]) {
      const sx = cx + side * 8, sz = cz + 2;
      b.box(2.6, 0.9, 1.2, b.tex(Tex.planks('#a07850')), sx, y, sz);
      for (let i = 0; i < 6; i++) b.mesh(new THREE.SphereGeometry(0.16, 6, 4), b.col(['#F2C21B', '#ff7a1a', '#d8262a', '#7ac23a'][i % 4]), sx - 1 + i * 0.4, y + 1.0, sz);
      for (const dx of [-1.2, 1.2]) b.box(0.08, 2.4, 0.08, b.col('#6a5040'), sx + dx, y, sz - 0.6);
      const aw = b.plane(3, 1.8, b.mat('awn' + st[0], { map: Tex.stripes(st[0], st[1], 8), side: THREE.DoubleSide }), sx, y + 2.4, sz); aw.rotation.x = -Math.PI / 2 + 0.3;
      this.colliders.push(rectCollider(sx - 1.3, sx + 1.3, y, y + 1, sz - 0.6, sz + 0.6, 'wood', { walkable: false }));
      this.interactables.push({ pos: new THREE.Vector3(sx, y, sz + 1.2), radius: 1.6, label: 'Comprar fruta', action: () => { this.ctx.sfx('chime'); this.ctx.toast('Una naranja dulce y fresca.'); } });
    }
    // Campanario blanco con cruz
    const ww = b.tex(Tex.whitewash());
    b.box(3, 9, 3, ww, cx, y, cz - 10);
    b.box(3.4, 0.3, 3.4, ww, cx, y + 9, cz - 10);
    b.mesh(new THREE.SphereGeometry(1.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), b.col('#1454C4'), cx, y + 9.3, cz - 10);
    b.box(0.12, 1, 0.12, b.col('#eee'), cx, y + 10.6, cz - 10); b.box(0.6, 0.12, 0.12, b.col('#eee'), cx, y + 11.2, cz - 10);
    this.colliders.push(rectCollider(cx - 1.5, cx + 1.5, y, y + 10, cz - 11.5, cz - 8.5, 'stone', { walkable: false }));
    for (const [dx, dz] of [[-6, -5], [6, -5], [-6, 6], [6, 6]]) palm(b, cx + dx, this.terrainHeight(cx + dx, cz + dz), cz + dz, 6, 0.35, dx);
  }

  private buildVillage(b: Builder) {
    const cols = ['#F0F2F6', '#F0F2F6', '#f7c6d4', '#a8e6d4', '#F0F2F6', '#ffd2b0', '#F0F2F6', '#6aa0f0'];
    const roofs = ['#1454C4', '#C75824'];
    let k = 0;
    const lineSpots: THREE.Vector3[] = [];
    for (let i = 0; i < 46; i++) {
      const a = Math.PI * 1.05 + (i / 46) * Math.PI * 0.9 + hash2(i, 3) * 0.05;
      const r = 40 + (i % 3) * 8 + hash2(i, 7) * 4;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.hypot(x, z + 47) < 13 || Math.hypot(x, z + 57) < 6) continue;
      const y = this.terrainHeight(x, z);
      if (y < 1.4) continue;
      const w = 4 + hash2(i, 1) * 2.5, d = 4 + hash2(1, i) * 2, h = 3 + (i % 2) * 3;
      const col = cols[k++ % cols.length];
      b.box(w, h, d, b.tex(col === '#F0F2F6' ? Tex.whitewash() : Tex.stucco(col)), x, y - 0.5, z, a + Math.PI / 2);
      const door = b.box(0.9, 1.9, 0.08, b.col(i % 2 ? '#1454C4' : '#2aa0a0'), x - Math.cos(a) * d / 2, y - 0.5, z - Math.sin(a) * d / 2, a + Math.PI / 2);
      door.castShadow = false;
      if (i % 3 === 0) b.mesh(new THREE.SphereGeometry(1.2, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), b.col(roofs[0]), x, y - 0.5 + h, z);
      else if (i % 3 === 1) b.box(w + 0.2, 0.25, d + 0.2, b.col(i % 2 ? '#C75824' : '#F0F2F6'), x, y - 0.5 + h, z, a + Math.PI / 2);
      this.colliders.push(rectCollider(x - Math.max(w, d) / 2 * 0.8, x + Math.max(w, d) / 2 * 0.8, y - 1, y - 0.5 + h, z - Math.max(w, d) / 2 * 0.8, z + Math.max(w, d) / 2 * 0.8, 'stone', { walkable: false }));
      if (i % 5 === 0) lineSpots.push(new THREE.Vector3(x, y - 0.5 + h + 1.2, z));
      // Buganvillas magenta
      if (i % 4 === 2) b.mesh(new THREE.IcosahedronGeometry(0.9, 0), b.col('#d8288a'), x + Math.cos(a) * 1.5, y + 1.2, z + Math.sin(a) * 1.5);
    }
    // Ropa tendida entre azoteas
    for (let i = 0; i + 1 < lineSpots.length && i < 6; i += 2) laundryLine(b, lineSpots[i], lineSpots[i + 1], 6, i * 3);
  }

  private buildLighthouse(b: Builder) {
    const x = 58, z = 34, y = this.terrainHeight(x, z);
    for (let i = 0; i < 6; i++) b.cyl(1.4 - i * 0.08, 1.5 - i * 0.08, 1.8, b.col(i % 2 ? '#ffffff' : '#d8262a'), x, y + i * 1.8, z, 12);
    const lamp = b.glow('lhLamp', null, '#fff2c0', 0.2, 1.2, 2.0, '#fff8e0');
    b.cyl(0.8, 0.8, 1.2, lamp, x, y + 10.8, z, 10);
    b.cyl(0.2, 1.1, 0.8, b.col('#d8262a'), x, y + 12, z, 10);
    b.pointLight('#fff2c0', x, y + 11.4, z, 30, 2.5, 1);
    this.colliders.push(rectCollider(x - 1.5, x + 1.5, y, y + 12, z - 1.5, z + 1.5, 'stone', { walkable: false }));
    // Muelle de madera con gaviotas posadas
    const deck = b.tex(Tex.planks('#9a7a58'));
    b.box(2.4, 0.3, 14, deck, 40, 0.9, 30);
    for (let zz = 24; zz < 37; zz += 3) b.cyl(0.18, 0.18, 4, b.col('#6a5040'), 41.2, -3, zz, 6);
    this.colliders.push(rectCollider(38.8, 41.2, -3, 1.2, 23, 37, 'wood'));
    for (const zz of [25, 28, 34]) {
      const g = new THREE.Group(); g.position.set(41.2, 1.1, zz); b.parent.add(g);
      b.mesh(new THREE.SphereGeometry(0.2, 6, 4), b.col('#f6f8fb'), 0, 0.2, 0, 0, g).scale.set(1, 0.9, 1.6);
      b.mesh(new THREE.SphereGeometry(0.11, 6, 4), b.col('#f6f8fb'), 0, 0.42, 0.22, 0, g);
      b.box(0.04, 0.04, 0.12, b.col('#F2C21B'), 0, 0.4, 0.36, 0, g);
    }
  }

  private buildTerrace(b: Builder) {
    const x = -58, z = 34, y = this.terrainHeight(x, z);
    const ww = b.tex(Tex.whitewash());
    // Balaustrada semicircular
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * Math.PI;
      b.box(0.5, 1.0, 0.5, ww, x + Math.cos(a) * 6, y, z + Math.sin(a) * 6);
      if (i < 10) { // pasamanos y balaustres entre pilares
        const a2 = ((i + 0.5) / 10) * Math.PI, seg = 2 * 6 * Math.sin(Math.PI / 20);
        b.box(0.3, 0.12, seg + 0.1, ww, x + Math.cos(a2) * 6, y + 0.9, z + Math.sin(a2) * 6, -a2);
        b.box(0.18, 0.9, seg - 0.3, ww, x + Math.cos(a2) * 6, y, z + Math.sin(a2) * 6, -a2);
      }
    }
    // colisión de la balaustrada: pequeñas cajas a lo largo del arco
    for (let k = 0; k <= 40; k++) {
      const a = (k / 40) * Math.PI, px = x + Math.cos(a) * 6, pz = z + Math.sin(a) * 6;
      this.colliders.push(rectCollider(px - 0.25, px + 0.25, y - 1, y + 1.0, pz - 0.25, pz + 0.25, 'stone', { walkable: false }));
    }
    // suelo de losas encaladas de la terraza
    const floor = b.mesh(new THREE.CircleGeometry(6.2, 24, Math.PI, Math.PI), b.tex(Painted.paving('#ece6d8', 64)), x, y + 0.03, z, 0, undefined, 0);
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    for (const [dx, dz] of [[-2, 1], [2, 1]]) {
      b.cyl(0.5, 0.5, 0.05, b.col('#ffffff'), x + dx, y + 0.75, z + dz, 10);
      b.cyl(0.05, 0.05, 0.75, b.col('#ffffff'), x + dx, y, z + dz, 5);
      for (const s of [-0.8, 0.8]) { b.box(0.45, 0.45, 0.45, b.col('#1454C4'), x + dx + s, y, z + dz); b.box(0.45, 0.5, 0.06, b.col('#1454C4'), x + dx + s, y + 0.45, z + dz - 0.2); }
    }
    const aw = b.plane(7, 3, b.mat('awnBlue', { map: Tex.stripes('#1454C4', '#ffffff', 10), side: THREE.DoubleSide }), x, y + 2.8, z - 1); aw.rotation.x = -Math.PI / 2 + 0.2;
    for (const dx of [-3.3, 3.3]) b.box(0.1, 2.8, 0.1, b.col('#ffffff'), x + dx, y, z - 2.4);
    // Limonero en maceta con limones amarillos
    b.cyl(0.5, 0.35, 0.7, b.col('#b85a2a'), x + 4, y, z - 1.5, 10);
    b.cyl(0.08, 0.1, 1.2, b.tex(Tex.bark()), x + 4, y + 0.7, z - 1.5, 6);
    const lemon = new THREE.Mesh(leafCardCluster([[0, 0, 0, 0.75], [0.35, 0.25, 0.2, 0.55], [-0.3, 0.3, -0.2, 0.55]], 6, 11), leafMaterial());
    lemon.position.set(x + 4, y + 2.2, z - 1.5); lemon.castShadow = true; b.parent.add(lemon);
    for (let i = 0; i < 7; i++) b.mesh(new THREE.SphereGeometry(0.1, 5, 4), b.col('#F2E21B'), x + 4 + Math.cos(i) * 0.8, y + 2 + Math.sin(i * 2) * 0.4, z - 1.5 + Math.sin(i) * 0.8);
    this.interactables.push({ pos: new THREE.Vector3(x - 1.2, y, z + 1), radius: 1.5, label: 'Sentarse en la terraza', action: () => this.ctx.sit({
      pos: new THREE.Vector3(x - 2.8, y + 0.45, z + 1), yaw: 0.6,
      camPos: new THREE.Vector3(x - 5, y + 2.2, z - 2), look: new THREE.Vector3(x - 15, y - 5, z + 25),
    }) });
    // Ola de espuma rompiendo contra las rocas bajo la terraza
    const foam = b.mat('foamWave', { color: '#F2FCFF', emissive: '#a0c8d8', transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const wave = b.mesh(new THREE.SphereGeometry(3, 10, 4, 0, Math.PI, 0, Math.PI / 2), foam, x - 9, 0, z + 9, -0.6);
    wave.castShadow = false;
    this.updaters.push((_dt, t) => { const p = (t * 0.25) % 1; wave.scale.set(0.4 + p * 1.2, Math.sin(p * Math.PI) * 1.2 + 0.05, 0.6 + p); (wave.material as THREE.MeshLambertMaterial).opacity = 0.9 * (1 - p * p); });
    this.sounds.push({ kind: 'gulls', pos: new THREE.Vector3(x, y, z), radius: 30 });
  }
}
