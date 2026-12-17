import * as THREE from 'three';
import { RegionContext, RegionModule } from '../regionManager';
import { Builder, TreeBatch, bicycle, ferry, fishSchool, gulls, laundryLine } from '../propsFactory';
import { Tex } from '../../textures/proceduralTextures';
import { Surface, rectCollider } from '../worldTypes';
import { hash2, sailboat, shoreProfile, smoothstep, terrainMesh, vnoise2, palm } from './islandKit';

/** REGIÓN 2 — Bahía e isla oriental (Hong Kong / Taiwán). */
export class EastAsiaHarbor extends RegionModule {
  id = 1;
  name = 'Bahía oriental (Hong Kong / Taiwán)';
  sandColor = '#E6DDD0';
  ambience = 'harbor' as const;

  constructor() {
    super();
    this.bounds.set(-95, -85, 95, 100);
    this.waterBounds.set(-160, -160, 320, 320);
    this.spawn.set(10, 1.35, 72);
    this.spawnYaw = Math.PI;
  }

  private sd(x: number, z: number) { return (Math.hypot(x / 78, (z + 10) / 58) - 1) * 58; }
  terrainHeight(x: number, z: number) {
    let y = shoreProfile(this.sd(x, z), 1.8);
    const hd = Math.hypot(x + 15, z + 38);
    y += 24 * smoothstep(40, 0, hd) * (0.85 + 0.3 * vnoise2(x * 0.06, z * 0.06));
    // Calle en pendiente: rampa suave a lo largo de x≈0
    if (Math.abs(x) < 6 && z < 34 && z > 0) y = Math.max(y, 1.8 + (34 - z) * 0.12);
    // Acantilado del templo
    const cd = Math.hypot(x + 62, z + 4);
    if (cd < 17) y = Math.max(y, -4 + 15 * Math.pow(1 - cd / 17, 0.35));
    if (cd < 9) y = Math.max(y, 10);
    return y;
  }
  surfaceAt(x: number, z: number): Surface { const y = this.terrainHeight(x, z); return y < 1.2 ? 'sand' : y > 5 && Math.abs(x) > 6 ? 'grass' : 'concrete'; }
  zoneName(x: number, z: number) {
    if (z > 44) return 'Terminal del ferry';
    if (z > 30) return 'Muelle de la marisquería';
    if (Math.abs(x) < 9 && z > 0) return 'Calle tong lau';
    if (x < -45) return 'Templo del baniano';
    if (x > 50) return 'Cala del socorrista';
    return 'Mirador de la colina';
  }

  build(ctx: RegionContext) {
    const b = new Builder(this);
    const grass = new THREE.Color('#82CA32'), forest = new THREE.Color('#2a6a30'), sand = new THREE.Color(this.sandColor), conc = new THREE.Color('#8c8f92');
    terrainMesh(b, this, -150, 150, -140, 140, 1.6, (x, z, y, out) => {
      if (y < 1.0) out.copy(sand);
      else if (Math.abs(x) < 7 && z > -2 && z < 46) out.copy(conc);
      else if (z > 30 && y < 2.5) out.copy(conc);
      else out.copy(grass).lerp(forest, smoothstep(3, 16, y));
    });
    this.buildFerryTerminal(b, ctx);
    this.buildSeafood(b);
    this.buildTongLau(b);
    this.buildTemple(b);
    this.buildCove(b);
    // Veleros y gaviotas
    for (let i = 0; i < 4; i++) sailboat(b, -40 + i * 28, 95 + (i % 2) * 12, i);
    gulls(b, 20, 70, 12, 2);
    // Islas lejanas
    for (const [x, z, r] of [[150, 160, 30], [-170, 140, 24]] as [number, number, number][]) {
      const m = b.mesh(new THREE.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), b.col('#3f7d3a'), x, -2, z); m.scale.y = 0.5;
    }
    const trees = new TreeBatch();
    for (let i = 0; i < 260; i++) {
      const x = -80 + hash2(i, 1) * 150, z = -70 + hash2(1, i) * 100;
      const y = this.terrainHeight(x, z);
      if (y < 3.5 || Math.abs(x) < 10 || Math.hypot(x + 60, z + 4) < 12) continue;
      trees.add(x, y, z, 1 + hash2(i, i) * 0.8);
    }
    trees.build(b);
    this.postcards = [
      { id: 'hk-ferry', name: 'Terminal del ferry', camPos: new THREE.Vector3(-12, 9, 60), look: new THREE.Vector3(20, 0, 90), spot: new THREE.Vector3(10, 1, 70), spotRadius: 12 },
      { id: 'hk-seafood', name: 'Marisquería con farolillos', camPos: new THREE.Vector3(-4, 5, 52), look: new THREE.Vector3(-22, 2, 38), spot: new THREE.Vector3(-20, 2, 40), spotRadius: 9 },
      { id: 'hk-street', name: 'Calle tong lau hacia el mar', camPos: new THREE.Vector3(0, 8, 2), look: new THREE.Vector3(0, 2, 60), spot: new THREE.Vector3(0, 4, 18), spotRadius: 8 },
      { id: 'hk-temple', name: 'Templo y baniano', camPos: new THREE.Vector3(-40, 15, 12), look: new THREE.Vector3(-62, 10, -6), spot: new THREE.Vector3(-60, 10, -4), spotRadius: 10 },
      { id: 'hk-cove', name: 'Cala del socorrista', camPos: new THREE.Vector3(48, 8, -28), look: new THREE.Vector3(75, 1, -5), spot: new THREE.Vector3(66, 1, -14), spotRadius: 12 },
    ];
  }

  private buildFerryTerminal(b: Builder, ctx: RegionContext) {
    const conc = b.tex(Tex.concrete('#9fa4aa', 'pier'));
    const x = 10, z0 = 40, z1 = 88, top = 1.3;
    b.box(6, 0.6, z1 - z0, conc, x, top - 0.6, (z0 + z1) / 2, 0, undefined, 2);
    for (let z = z0 + 3; z < z1; z += 5) for (const dx of [-2.6, 2.6]) b.cyl(0.25, 0.25, 7, conc, x + dx, top - 7, z, 8);
    this.colliders.push(rectCollider(x - 3, x + 3, -7, top, z0, z1, 'concrete'));
    for (const dz of [0, 6]) for (const dx of [-2.6, 2.6]) b.box(0.18, 3, 0.18, b.col('#1e2f66'), x + dx, top, 72 + dz);
    b.box(6.4, 0.25, 8, b.col('#1e2f66'), x, top + 3, 75);
    ferry(b, x + 7, 0, 76, 0);
    this.interactables.push({ pos: new THREE.Vector3(x + 2, top, 76), radius: 3, label: 'Embarcar en el ferry', action: () => ctx.openFerry() });
    this.sounds.push({ kind: 'engine', pos: new THREE.Vector3(x + 7, 1, 76), radius: 25 });
    // Lancha blanca amarrada
    const boat = new THREE.ConeGeometry(1, 5, 4); boat.rotateX(Math.PI / 2); boat.scale(1, 0.5, 1);
    b.mesh(boat, b.col('#f4f6f8'), x - 5, 0.3, 58, Math.PI / 4);
  }

  private buildSeafood(b: Builder) {
    // Edificios portuarios de 2 plantas: persianas metálicas abajo, madera arriba
    const cols = ['#4a7fa8', '#3f8a6a', '#7d8288', '#4a7fa8'];
    for (let i = 0; i < 4; i++) {
      const x = -38 + i * 8.5, z = 34;
      b.box(8, 3.2, 7, b.tex(Tex.shutter(cols[i])), x, 1.8, z);
      b.box(8, 3, 7, b.tex(Tex.planks('#7a5d42')), x, 5.0, z);
      b.box(8.6, 0.3, 7.6, b.col('#3e4a52'), x, 8.0, z);
      this.colliders.push(rectCollider(x - 4, x + 4, 0, 8.3, z - 3.5, z + 3.5, 'concrete', { walkable: false }));
      this.sounds.push({ kind: 'ac', pos: new THREE.Vector3(x, 3, z + 4), radius: 6 });
    }
    // Paseo de hormigón
    this.colliders.push(rectCollider(-44, 4, -1, 1.8, 37.5, 44, 'concrete'));
    b.box(48, 1.8, 6.5, b.tex(Tex.concrete('#9a9ea2', 'quay')), -20, 0, 40.75, 0, undefined, 2);
    // 6 farolillos rojos con borlas doradas
    const red = b.glow('cnLantern', null, '#ff3a2a', 0.2, 1.0, 1.5, '#e8261e');
    const lanterns: THREE.Group[] = [];
    b.cable(new THREE.Vector3(-40, 5.5, 38.2), new THREE.Vector3(-4, 5.5, 38.2), 0.4, 0x222222);
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group(); g.position.set(-36 + i * 6, 4.9, 38.2); b.parent.add(g);
      const s = b.mesh(new THREE.SphereGeometry(0.42, 10, 8), red, 0, 0, 0, 0, g); s.scale.y = 0.85;
      b.cyl(0.03, 0.08, 0.5, b.col('#e8b830'), 0, -0.85, 0, 6, g);
      lanterns.push(g);
    }
    this.updaters.push((_dt, t) => lanterns.forEach((g, i) => { g.rotation.z = Math.sin(t * 1.4 + i) * 0.08; }));
    b.pointLight('#ff6a4a', -20, 4, 40, 18, 2.6, 1.5);
    // Mesas redondas blancas con taburetes de colores
    const stoolCols = ['#e8301e', '#F2C21B', '#18C8EC', '#3ac25a'];
    for (let i = 0; i < 7; i++) {
      const tx = -38 + i * 5.2, tz = 41.5 + (i % 2) * 0.8;
      b.cyl(0.65, 0.65, 0.05, b.col('#f6f6f4'), tx, 2.55, tz, 12);
      b.cyl(0.05, 0.05, 0.75, b.col('#cfcfcf'), tx, 1.8, tz, 6);
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + i;
        b.cyl(0.18, 0.2, 0.45, b.col(stoolCols[(i + k) % 4]), tx + Math.cos(a) * 0.95, 1.8, tz + Math.sin(a) * 0.95, 8);
      }
      this.colliders.push(rectCollider(tx - 0.65, tx + 0.65, 1.8, 2.6, tz - 0.65, tz + 0.65, 'concrete', { walkable: false, camera: false }));
    }
    // Dos cubetas azules con peces naranjas
    for (const [cx, cz] of [[-8, 39], [-6.4, 39]] as [number, number][]) {
      b.cyl(0.6, 0.5, 0.5, b.col('#2a72d8'), cx, 1.8, cz, 12);
      const w = b.mesh(new THREE.CircleGeometry(0.55, 12), b.mat('tubWater', { color: '#7fd8f0', emissive: '#103848' }), cx, 2.25, cz); w.rotation.x = -Math.PI / 2;
      fishSchool(b, cx, 2.27, cz, 0.35, 0.35, 4);
      this.sounds.push({ kind: 'bubbles', pos: new THREE.Vector3(cx, 2, cz), radius: 5 });
    }
  }

  private buildTongLau(b: Builder) {
    // Cañón de bloques de 5-6 pisos a ambos lados de la calle en pendiente
    const apt = b.tex(Tex.apartment());
    let seed = 0;
    for (const side of [-1, 1]) for (let z = 4; z < 30; z += 8.5) {
      const floors = 5 + ((z + side) % 2 ? 1 : 0);
      const h = floors * 3, x = side * 9.5, y0 = this.terrainHeight(x - side * 3, z) - 0.5;
      const m = b.box(7, h, 8, apt, x, y0, z, side < 0 ? Math.PI / 2 : -Math.PI / 2, undefined, 0);
      void m;
      this.colliders.push(rectCollider(x - 3.5, x + 3.5, y0, y0 + h, z - 4, z + 4, 'concrete', { walkable: false }));
      // Balcones con ropa tendida ondeando
      for (let f = 1; f < floors; f += 1) {
        const yy = y0 + f * 3 + 1.8, fx = x - side * 3.6;
        b.box(0.6, 0.1, 7.6, b.col('#6d727a'), fx, yy - 0.9, z);
        if ((f + z) % 2 === 0) laundryLine(b, new THREE.Vector3(fx - side * 0.5, yy, z - 3.5), new THREE.Vector3(fx - side * 0.5, yy, z + 3.5), 5, seed++);
      }
      for (let f = 1; f < floors; f++) b.box(0.6, 0.45, 0.8, b.col('#d8dadc'), x - side * 3.75, y0 + f * 3 + 0.4, z + 2.5); // aire acondicionado
    }
    // Cabina telefónica roja, árboles urbanos y bicicletas aparcadas
    const bx = 4.8, bz = 26;
    const by = this.terrainHeight(bx, bz);
    b.box(1, 2.4, 1, b.col('#d8262a'), bx, by, bz);
    b.box(0.8, 1.4, 0.05, b.mat('booth', { color: '#bfe6ff', emissive: '#203040' }), bx, by + 0.7, bz - 0.51);
    this.colliders.push(rectCollider(bx - 0.5, bx + 0.5, by, by + 2.4, bz - 0.5, bz + 0.5, 'concrete', { walkable: false }));
    const trees = new TreeBatch();
    trees.add(-4.5, this.terrainHeight(-4.5, 30), 30, 1.1); trees.add(4.5, this.terrainHeight(4.5, 14), 14, 1.1);
    trees.build(b, ['#3a8a3f', '#2f7a3a']);
    for (let i = 0; i < 5; i++) bicycle(b, -4.6, this.terrainHeight(-4.6, 8 + i * 1.1) + 0.02, 8 + i * 1.1, Math.PI / 2 + 0.2, ['#2f62c8', '#d8262a', '#3ac25a', '#222', '#F2C21B'][i]);
  }

  private buildTemple(b: Builder) {
    const x = -62, z = -6, y = 10;
    const stone = b.tex(Tex.concrete('#a7a397', 'templeStone'));
    b.box(12, 0.6, 10, stone, x, y - 0.3, z);
    const red = b.col('#b8231c');
    for (const dx of [-2.2, -0.7, 0.7, 2.2]) for (const dz of [-1.8, 1.8]) b.cyl(0.16, 0.16, 3, red, x + dx, y + 0.3, z + dz, 8);
    b.box(5, 2.8, 3, b.col('#e9e0cc'), x, y + 0.3, z);
    b.hip(7.4, 5.6, 1.8, b.mat('greenRoof', { map: Tex.kawara('#128A78'), side: THREE.DoubleSide }), x, y + 3.3, z, 0, undefined, 0.8);
    this.colliders.push(rectCollider(x - 2.5, x + 2.5, y, y + 5, z - 1.5, z + 1.5, 'wood', { walkable: false }));
    // Baniano centenario con raíces aéreas colgantes
    const bx = x + 7, bz = z - 2;
    const bark = b.tex(Tex.bark());
    b.cyl(0.9, 1.4, 6, bark, bx, y, bz, 10);
    for (let i = 0; i < 5; i++) { const br = b.cyl(0.3, 0.45, 5, bark, bx, y + 4, bz, 6); br.rotation.set(Math.cos(i * 1.3) * 0.9, 0, Math.sin(i * 1.3) * 0.9); }
    const leaf = new THREE.MeshLambertMaterial({ map: Tex.leaves('#d4dfca'), color: '#2f7a3a', flatShading: true });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7, r = 2 + (i % 3) * 1.6;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2.4 + (i % 2), 0), leaf);
      m.position.set(bx + Math.cos(a) * r, y + 7 + (i % 3) * 0.8, bz + Math.sin(a) * r); m.castShadow = true; m.receiveShadow = true;
      b.parent.add(m);
    }
    const roots: THREE.Mesh[] = [];
    for (let i = 0; i < 26; i++) {
      const a = i * 2.4, r = 1.5 + (i % 5) * 0.9, len = 2.5 + (i % 4);
      const m = b.box(0.04, len, 0.04, b.col('#6a5a48'), bx + Math.cos(a) * r, y + 6.6 - len, bz + Math.sin(a) * r);
      m.castShadow = true; roots.push(m);
    }
    this.updaters.push((_dt, t) => roots.forEach((m, i) => { m.rotation.z = Math.sin(t * 0.8 + i) * 0.03; }));
    this.colliders.push(rectCollider(bx - 1.2, bx + 1.2, y, y + 6, bz - 1.2, bz + 1.2, 'concrete', { walkable: false }));
    // Banco de piedra para contemplar
    b.box(2, 0.45, 0.6, stone, x + 3, y, z + 4);
    this.interactables.push({ pos: new THREE.Vector3(x + 3, y, z + 4), radius: 1.6, label: 'Sentarse bajo el baniano', action: () => this.ctx.sit({
      pos: new THREE.Vector3(x + 3, y + 0.45, z + 4), yaw: Math.PI * 0.75,
      camPos: new THREE.Vector3(x + 6, y + 2.2, z + 7), look: new THREE.Vector3(x - 30, y - 6, z + 20),
    }) });
  }

  private buildCove(b: Builder) {
    // Torre blanca de socorrista
    const x = 66, z = -14, y = this.terrainHeight(x, z);
    const white = b.col('#f2f4f6');
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(0.15, 2.4, 0.15, white, x + dx, y, z + dz);
    b.box(2.4, 0.15, 2.4, white, x, y + 2.4, z);
    b.box(2.2, 1.4, 2.2, b.col('#ffffff'), x, y + 2.55, z);
    b.box(2.8, 0.15, 2.8, b.col('#d8262a'), x, y + 3.95, z);
    this.colliders.push(rectCollider(x - 1.2, x + 1.2, y, y + 4, z - 1.2, z + 1.2, 'wood', { walkable: false }));
    for (let i = 0; i < 6; i++) palm(b, 58 + (i % 3) * 3, this.terrainHeight(58 + (i % 3) * 3, -30 + i * 6), -30 + i * 6, 6 + (i % 2), 0.4, i);
  }
}
