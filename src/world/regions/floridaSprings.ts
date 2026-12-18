import * as THREE from 'three';
import { RegionContext, RegionModule } from '../regionManager';
import { Builder, TreeBatch, leafCardCluster, leafMaterial, ferry, fishSchool, laundryLine } from '../propsFactory';
import { Tex, Painted } from '../../textures/proceduralTextures';
import { Surface, rectCollider } from '../worldTypes';
import { palm, smoothstep, terrainMesh, vnoise2, hash2 } from './islandKit';
import { createWaterMaterial } from '../../shaders/waterShader';

/** REGIÓN 4 — Manantiales y costa del Golfo de Florida. */
export class FloridaSprings extends RegionModule {
  id = 3;
  name = 'Manantiales y Golfo de Florida';
  sandColor = '#E6DDD0';
  ambience = 'florida' as const;
  fogBoost = 1.25;
  private spring = { x: -48, z: -18, r: 13 };
  private pool = { x0: -14, x1: -4, z0: 26, z1: 34 };

  constructor() {
    super();
    this.bounds.set(-90, -90, 70, 90);
    this.waterBounds.set(-110, -130, 260, 260);
    this.spawn.set(30, 1.35, 60);
    this.spawnYaw = -Math.PI / 2;
  }

  private shoreX(z: number) { return 14 + 4 * Math.sin(z * 0.03); }
  terrainHeight(x: number, z: number) {
    const d = x - this.shoreX(z);
    let y = d < -8 ? 1.4 : d < 0 ? 0.45 + 0.95 * smoothstep(0, -8, d) : Math.max(-10, 0.45 - d * 0.08 - Math.pow(Math.max(0, d - 12), 1.25) * 0.08);
    const s = this.spring, sd = Math.hypot(x - s.x, (z - s.z) * 1.2);
    if (sd < s.r + 3) y = Math.min(y, sd < s.r ? -2.4 * smoothstep(s.r, s.r * 0.3, sd) + 0.2 * smoothstep(s.r * 0.6, s.r, sd) : 0.4 + 1.0 * smoothstep(s.r, s.r + 3, sd));
    const p = this.pool;
    if (x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1) y = 0.1;
    return y + (d < -8 ? vnoise2(x * 0.1, z * 0.1) * 0.15 : 0);
  }
  surfaceAt(x: number, z: number): Surface { const y = this.terrainHeight(x, z); return x > this.shoreX(z) - 8 ? 'sand' : y < 1.2 ? 'sand' : 'grass'; }
  zoneName(x: number, z: number) {
    if (Math.hypot(x - this.spring.x, z - this.spring.z) < 22) return x < -58 ? 'Tienda de cebo' : 'Orilla del manantial';
    if (x > -26 && x < 2 && z > 18 && z < 46) return 'Motel con piscina';
    if (z < -44 && x < -10) return 'Área de picnic';
    if (z < -46) return 'Muelle de los pelícanos';
    return 'Playa del Golfo';
  }

  build(ctx: RegionContext) {
    const b = new Builder(this);
    const sand = new THREE.Color(this.sandColor), grass = new THREE.Color('#7cbf3a'), dark = new THREE.Color('#4f8a2a'), pool = new THREE.Color('#e8f4f8');
    terrainMesh(b, this, -110, 150, -130, 130, 1.6, (x, z, y, out) => {
      if (x > this.pool.x0 - 1 && x < this.pool.x1 + 1 && z > this.pool.z0 - 1 && z < this.pool.z1 + 1) out.copy(pool);
      else if (x > this.shoreX(z) - 8 || y < 0.9) out.copy(sand);
      else out.copy(grass).lerp(dark, vnoise2(x * 0.08, z * 0.08));
    });
    this.buildSpring(b);
    this.buildBaitShop(b);
    this.buildMotel(b);
    this.buildBeach(b);
    this.buildPier(b);
    this.buildPicnic(b);
    // Muelle del ferry
    const deck = b.tex(Tex.planks('#9a7a58'));
    const fx0 = this.shoreX(60) - 2, fx1 = fx0 + 36;
    b.box(fx1 - fx0, 0.4, 3.4, deck, (fx0 + fx1) / 2, 0.9, 60);
    for (let x = fx0 + 2; x < fx1; x += 4) for (const dz of [-1.5, 1.5]) b.cyl(0.2, 0.2, 6, b.col('#6a5040'), x, -5, 60 + dz, 6);
    this.colliders.push(rectCollider(fx0, fx1, -6, 1.3, 58.3, 61.7, 'wood'));
    ferry(b, fx1 - 10, 0, 65, Math.PI / 2);
    this.interactables.push({ pos: new THREE.Vector3(fx1 - 10, 1.3, 61), radius: 3, label: 'Embarcar en el ferry', action: () => ctx.openFerry() });
    this.sounds.push({ kind: 'engine', pos: new THREE.Vector3(fx1 - 10, 1, 65), radius: 22 });
    this.postcards = [
      { id: 'fl-spring', name: 'Manantial con cachorro', camPos: new THREE.Vector3(-36, 4, -6), look: new THREE.Vector3(-50, 0.5, -22), spot: new THREE.Vector3(-40, 1.4, -10), spotRadius: 9 },
      { id: 'fl-bait', name: 'Tienda de cebo', camPos: new THREE.Vector3(-62.5, 3.2, -1), look: new THREE.Vector3(-66, 2.2, -9), spot: new THREE.Vector3(-64, 2, -6), spotRadius: 5 },
      { id: 'fl-motel', name: 'Piscina del motel', camPos: new THREE.Vector3(2, 6, 42), look: new THREE.Vector3(-10, 1, 28), spot: new THREE.Vector3(-9, 1.4, 30), spotRadius: 9 },
      { id: 'fl-cabins', name: 'Casas sobre pilotes', camPos: new THREE.Vector3(28, 3, -8), look: new THREE.Vector3(8, 3, 10), spot: new THREE.Vector3(10, 1, 4), spotRadius: 12 },
      { id: 'fl-pier', name: 'Muelle de pelícanos', camPos: new THREE.Vector3(18, 5, -48), look: new THREE.Vector3(45, 1, -56), spot: new THREE.Vector3(36, 1.5, -56), spotRadius: 12 },
    ];
  }

  private oak(b: Builder, x: number, z: number, s: number, moss: THREE.Mesh[]) {
    const y = this.terrainHeight(x, z);
    const bark = b.tex(Tex.bark());
    const tr = b.cyl(0.35 * s, 0.6 * s, 3 * s, bark, x, y, z, 7); tr.rotation.z = 0.15;
    for (let i = 0; i < 3; i++) { const br = b.cyl(0.15 * s, 0.3 * s, 3.4 * s, bark, x, y + 2.6 * s, z, 5); br.rotation.set(Math.cos(i * 2.1) * 1.0, 0, Math.sin(i * 2.1) * 1.0); }
    const puffs: number[][] = [];
    for (let i = 0; i < 6; i++) puffs.push([x + Math.cos(i * 1.3) * 2 * s, y + 4.2 * s + (i % 2) * 0.6, z + Math.sin(i * 1.3) * 2 * s, 1.7 * s]);
    const canopy = new THREE.Mesh(leafCardCluster(puffs, 7, Math.round(x * 7 + z)), leafMaterial());
    canopy.scale.y = 0.75; canopy.position.y = y * 0.25 + 1 * s;
    (canopy.material as THREE.MeshLambertMaterial).color.set('#cfe0b8');
    canopy.castShadow = canopy.receiveShadow = true; b.parent.add(canopy);
    const mossM = b.mat('moss', { color: '#c8d4c0', map: Painted.moss(), side: THREE.DoubleSide, alphaTest: 0.4 });
    for (let i = 0; i < 9; i++) {
      const g = new THREE.PlaneGeometry(0.5, 1.6 + (i % 3) * 0.6); g.translate(0, -0.8, 0);
      const m = b.mesh(g, mossM, x + Math.cos(i * 0.7) * 2.2 * s, y + 3.8 * s, z + Math.sin(i * 0.7) * 2.2 * s, i, undefined, 0);
      moss.push(m);
    }
    this.colliders.push(rectCollider(x - 0.5 * s, x + 0.5 * s, y, y + 3 * s, z - 0.5 * s, z + 0.5 * s, 'concrete', { walkable: false, camera: false }));
  }

  private buildSpring(b: Builder) {
    const s = this.spring;
    const moss: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const a = i * 0.63 + 0.3, r = s.r + 5 + (i % 3) * 3;
      this.oak(b, s.x + Math.cos(a) * r, s.z + Math.sin(a) * r / 1.2, 1 + (i % 3) * 0.2, moss);
    }
    this.updaters.push((_dt, t) => moss.forEach((m, i) => { m.rotation.x = Math.sin(t * 0.9 + i) * 0.12; }));
    // Columpio de cuerda con asiento de tabla balanceándose sobre el agua
    const pivot = new THREE.Group(); pivot.position.set(s.x + 4, 6.5, s.z - 6); b.parent.add(pivot);
    b.box(0.04, 5, 0.04, b.col('#c9b07a'), -0.25, -5, 0, 0, pivot); b.box(0.04, 5, 0.04, b.col('#c9b07a'), 0.25, -5, 0, 0, pivot);
    b.box(0.7, 0.06, 0.25, b.tex(Tex.planks('#8a6a4a')), 0, -5.05, 0, 0, pivot);
    b.cyl(0.18, 0.25, 4, b.tex(Tex.bark()), s.x + 4, 6.4, s.z - 6, 6).rotation.z = Math.PI / 2;
    this.updaters.push((_dt, t) => { pivot.rotation.z = Math.sin(t * 0.9) * 0.35; });
    // Embarcadero con escalera, silla plegable con caña, manta lila y nevera roja
    const deck = b.tex(Tex.planks('#8a6a4a'));
    const dx = s.x + 9, dz = s.z + 6;
    b.box(6, 0.2, 2.4, deck, dx, 1.2, dz);
    for (const [ox, oz] of [[-2.8, -1], [2.8, -1], [-2.8, 1], [2.8, 1]]) b.cyl(0.12, 0.12, 3, b.col('#5a4435'), dx + ox, -1.6, dz + oz, 6);
    this.colliders.push(rectCollider(dx - 3, dx + 3, -2, 1.4, dz - 1.2, dz + 1.2, 'wood'));
    for (let i = 0; i < 4; i++) b.box(0.6, 0.05, 0.08, b.col('#bbb'), dx - 3.2, 0.9 - i * 0.35, dz);
    const chairX = s.x + 14, chairZ = s.z + 2;
    b.box(0.6, 0.05, 0.6, b.col('#2a8ad8'), chairX, 1.75, chairZ); b.box(0.6, 0.7, 0.05, b.col('#2a8ad8'), chairX, 1.8, chairZ - 0.32).rotation.x = -0.3;
    const rod = b.cyl(0.015, 0.025, 3, b.col('#333'), chairX + 0.4, 1.5, chairZ + 0.3, 4); rod.rotation.x = 0.9;
    b.box(2, 0.02, 1.6, b.col('#b49ae0'), chairX + 2, 1.42, chairZ + 1.5);
    b.box(0.7, 0.45, 0.45, b.col('#d8262a'), chairX + 2.6, 1.42, chairZ + 1.3); b.box(0.72, 0.08, 0.47, b.col('#ffffff'), chairX + 2.6, 1.87, chairZ + 1.3);
    this.interactables.push({ pos: new THREE.Vector3(chairX, 1.4, chairZ), radius: 1.5, label: 'Sentarse en la silla de playa', action: () => this.ctx.sit({
      pos: new THREE.Vector3(chairX, 1.8, chairZ), yaw: -2.4, camPos: new THREE.Vector3(chairX + 3, 3.4, chairZ + 3), look: new THREE.Vector3(s.x, 0.5, s.z),
    }) });
    // Cachorro golden retriever con pelota roja (mueve la cola, ladra al acercarse)
    const pup = new THREE.Group(); pup.position.set(s.x + 12, 1.4, s.z + 5.5); pup.rotation.y = -2.2; b.parent.add(pup);
    const gold = b.col('#e0a650');
    b.box(0.35, 0.3, 0.7, gold, 0, 0.25, 0, 0, pup);
    const head = new THREE.Group(); head.position.set(0, 0.55, 0.38); pup.add(head);
    b.box(0.3, 0.28, 0.3, gold, 0, 0, 0, 0, head); b.box(0.16, 0.12, 0.18, b.col('#d49440'), 0, -0.02, 0.2, 0, head);
    b.box(0.06, 0.05, 0.04, b.col('#1a1a1a'), 0, 0.03, 0.3, 0, head);
    for (const sx of [-0.15, 0.15]) b.box(0.06, 0.18, 0.12, b.col('#c88838'), sx, -0.05, 0, 0, head);
    for (const [lx, lz] of [[-0.12, 0.25], [0.12, 0.25], [-0.12, -0.25], [0.12, -0.25]]) b.box(0.08, 0.25, 0.08, gold, lx, 0, lz, 0, pup);
    const tail = new THREE.Group(); tail.position.set(0, 0.45, -0.35); pup.add(tail);
    b.box(0.06, 0.06, 0.3, gold, 0, 0, -0.12, 0, tail).rotation.x = 0.6;
    const ball = b.mesh(new THREE.SphereGeometry(0.12, 8, 6), b.col('#e8261e'), s.x + 11.4, 1.52, s.z + 4.8);
    let barked = 0;
    this.updaters.push((dt, t) => {
      const near = this.ctx.player.position.distanceTo(pup.position) < 4;
      tail.rotation.y = Math.sin(t * (near ? 18 : 6)) * (near ? 0.8 : 0.4);
      head.rotation.y = near ? Math.atan2(this.ctx.player.position.x - pup.position.x, this.ctx.player.position.z - pup.position.z) - pup.rotation.y : Math.sin(t * 0.5) * 0.2;
      head.rotation.y = Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(head.rotation.y), Math.cos(head.rotation.y))));
      if (near && t - barked > 6) { barked = t; this.ctx.sfx('bark', pup.position); ball.position.x += 0.3; }
      ball.position.x += (s.x + 11.4 - ball.position.x) * dt * 0.3;
    });
    this.sounds.push({ kind: 'frogs', pos: new THREE.Vector3(s.x, 0, s.z), radius: 30 });
  }

  private buildBaitShop(b: Builder) {
    const x = -66, z = -6, F = 1.6;
    const wood = b.tex(Tex.planks('#7a5d42'));
    b.box(8, 0.2, 7, wood, x, F - 0.2, z);
    for (const [ox, oz] of [[-3.8, -3.3], [3.8, -3.3], [-3.8, 3.3], [3.8, 3.3]]) b.cyl(0.15, 0.15, 3, b.col('#5a4435'), x + ox, F - 3, z + oz, 6);
    this.colliders.push(rectCollider(x - 4, x + 4, -2, F, z - 3.5, z + 3.5, 'wood'));
    b.box(8, 3, 0.15, wood, x, F, z - 3.4); b.box(0.15, 3, 7, wood, x - 4, F, z);
    b.box(0.15, 3, 3, wood, x + 4, F, z - 2);
    this.colliders.push(rectCollider(x - 4, x + 4, F, F + 3, z - 3.5, z - 3.2, 'wood', { walkable: false }));
    this.colliders.push(rectCollider(x - 4.1, x - 3.8, F, F + 3, z - 3.5, z + 3.5, 'wood', { walkable: false }));
    b.box(9, 0.15, 8, b.tex(Tex.planks('#5d4632')), x, F + 3, z);
    b.gable(9.4, 8.4, 1.4, b.mat('tin', { color: '#8a9aa0', side: THREE.DoubleSide }), x, F + 3.1, z);
    // Ventilador de techo de 4 aspas
    const fan = new THREE.Group(); fan.position.set(x, F + 2.7, z); b.parent.add(fan);
    b.cyl(0.12, 0.12, 0.2, b.col('#ddd'), 0, 0, 0, 8, fan);
    for (let i = 0; i < 4; i++) { const bl = b.box(1.1, 0.03, 0.22, b.col('#7a5a3c'), 0.6, 0.02, 0, 0, fan); bl.geometry.translate(0, 0, 0); const p = new THREE.Group(); p.rotation.y = i * Math.PI / 2; fan.add(p); p.add(bl); }
    this.updaters.push((dt) => { fan.rotation.y += dt * 5; });
    this.sounds.push({ kind: 'fan', pos: fan.position.clone(), radius: 7 });
    // Acuario iluminado con banco de peces plateados
    const tankM = b.glow('tank', null, '#2ab8d8', 0.3, 0.6, 0.9, '#8ae0f0');
    const tk = b.box(2.6, 1.0, 0.7, b.mat('tankGlass', { color: '#9ae8ff', transparent: true, opacity: 0.45, emissive: '#1a6a80' }), x - 1, F + 0.9, z - 2.8);
    tk.castShadow = false;
    b.box(2.6, 0.9, 0.05, tankM, x - 1, F + 0.95, z - 3.12);
    b.box(2.7, 0.9, 0.8, b.tex(Tex.wood('#4a3628')), x - 1, F, z - 2.8);
    fishSchool(b, x - 1, F + 1.4, z - 2.8, 1.1, 0.2, 24, '#d8e4ee');
    this.sounds.push({ kind: 'bubbles', pos: new THREE.Vector3(x - 1, F + 1, z - 2.8), radius: 6 });
    // Mostrador con radio, nevera azul y salabres colgados
    b.box(0.8, 1.0, 3, wood, x + 1.5, F, z + 0.5);
    b.box(0.4, 0.25, 0.25, b.col('#6a3a2a'), x + 1.5, F + 1.0, z + 1.2);
    b.box(0.8, 0.5, 0.5, b.col('#2a72d8'), x - 3, F, z + 2); b.box(0.82, 0.08, 0.52, b.col('#ffffff'), x - 3, F + 0.5, z + 2);
    for (let i = 0; i < 3; i++) {
      b.box(0.03, 1.2, 0.03, b.col('#8a6a4a'), x - 3.8, F + 1.2, z - 1 + i);
      b.mesh(new THREE.TorusGeometry(0.22, 0.02, 4, 10), b.col('#3a3a3a'), x - 3.8, F + 2.5, z - 1 + i).rotation.y = Math.PI / 2;
    }
    b.pointLight('#ffd9a0', x, F + 2.4, z, 9, 1.4, 0.8);
    // Pasarela desde la orilla
    b.box(1.6, 0.15, 8, wood, x + 5, F - 0.15, z + 1.5);
    this.colliders.push(rectCollider(x + 4.2, x + 5.8, -2, F, z - 2.5, z + 5.5, 'wood'));
    // Cipreses calvos del canal
    for (let i = 0; i < 6; i++) {
      const cx = x - 8 + (i % 3) * 3, cz = z - 10 + i * 5;
      b.cyl(0.25, 0.8, 9, b.tex(Tex.bark()), cx, -1, cz, 7);
      const cp = new THREE.Mesh(leafCardCluster([[0, 7, 0, 1.6], [0, 8.6, 0, 1.3], [0, 9.9, 0, 0.9]], 6, i + 5), leafMaterial());
      cp.position.set(cx, 0, cz); (cp.material as THREE.MeshLambertMaterial).color.set('#b8cc98'); cp.castShadow = true; b.parent.add(cp);
    }
  }

  private buildMotel(b: Builder) {
    const ox = -24, oz = 18;
    const wall = b.tex(Tex.stucco('#ecd8b8'));
    const doors = ['#2ac0c0', '#f07a6a'];
    // Edificio en L de 2 plantas
    const wings: [number, number, number, number][] = [[ox, oz + 14, 6, 28], [ox + 12, oz - 1, 24, 6]];
    for (const [cx, cz, w, d] of wings) {
      b.box(w, 6.4, d, wall, cx, 1.4, cz, 0, undefined, 3);
      b.box(w + 0.4, 0.3, d + 0.4, b.col('#e0c49a'), cx, 7.8, cz);
      this.colliders.push(rectCollider(cx - w / 2, cx + w / 2, 0, 8, cz - d / 2, cz + d / 2, 'concrete', { walkable: false }));
    }
    for (let i = 0; i < 6; i++) for (const f of [0, 1]) {
      b.box(0.08, 2.1, 1, b.col(doors[(i + f) % 2]), ox + 3.05, 1.4 + f * 3.2, oz + 3 + i * 4.2);
      b.box(1, 2.1, 0.08, b.col(doors[(i + f + 1) % 2]), ox + 6 + i * 3.6, 1.4 + f * 3.2, oz + 2.05);
    }
    // Pasillo superior, barandilla con toallas y escalera metálica
    b.box(1.4, 0.2, 28, b.col('#d8c8a8'), ox + 3.7, 4.4, oz + 14);
    this.colliders.push(rectCollider(ox + 3, ox + 4.4, 4.2, 4.6, oz, oz + 28, 'concrete'));
    b.box(0.06, 1, 28, b.col('#2a8aa0'), ox + 4.4, 4.6, oz + 14);
    for (let i = 0; i < 6; i++) {
      const tz = oz + 3 + i * 4.3;
      const tw = b.plane(0.9, 1.1, b.mat('towel' + i, { map: Tex.stripes(['#ff8ad0', '#F2C21B', '#18C8EC', '#f07a6a'][i % 4], '#ffffff', 6), side: THREE.DoubleSide }), ox + 4.45, 5.0, tz, Math.PI / 2);
      this.updaters.push((_dt, t) => { tw.rotation.z = Math.sin(t * 1.5 + i) * 0.05; });
    }
    for (let i = 0; i < 10; i++) b.box(1.2, 0.1, 0.4, b.col('#3a8aa0'), ox + 5, 1.4 + i * 0.32, oz + 26 - i * 0.4);
    this.colliders.push(rectCollider(ox + 4.4, ox + 5.6, 0, 4.4, oz + 22, oz + 26.5, 'concrete', { ramp: { axis: 'z', from: 4.4, to: 1.4 } }));
    b.box(0.9, 1.8, 0.7, b.col('#2a5ad8'), ox + 3.8, 1.4, oz + 1.4); // máquina azul
    // Piscina curva con flotadores, aspersor e iguana en el trampolín
    const p = this.pool;
    const rim = b.tex(Tex.concrete('#e8ecef', 'poolRim'));
    b.box(p.x1 - p.x0 + 1, 0.2, 0.6, rim, (p.x0 + p.x1) / 2, 1.3, p.z0 - 0.3); b.box(p.x1 - p.x0 + 1, 0.2, 0.6, rim, (p.x0 + p.x1) / 2, 1.3, p.z1 + 0.3);
    b.box(0.6, 0.2, p.z1 - p.z0, rim, p.x0 - 0.3, 1.3, (p.z0 + p.z1) / 2); b.box(0.6, 0.2, p.z1 - p.z0, rim, p.x1 + 0.3, 1.3, (p.z0 + p.z1) / 2);
    const dummy = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); dummy.needsUpdate = true;
    const pw = createWaterMaterial(dummy, new THREE.Vector4(0, 0, 1, 1), true);
    this.waterMats.push(pw);
    const wmesh = new THREE.Mesh(new THREE.PlaneGeometry(p.x1 - p.x0, p.z1 - p.z0, 8, 8).rotateX(-Math.PI / 2), pw);
    wmesh.position.set((p.x0 + p.x1) / 2, 1.15, (p.z0 + p.z1) / 2); wmesh.renderOrder = 2;
    b.parent.add(wmesh);
    for (const pw2 of [this.pool]) this.colliders.push(rectCollider(pw2.x0, pw2.x1, -1, 0.35, pw2.z0, pw2.z1, 'water'));
    const floats: THREE.Mesh[] = [];
    for (const [c, fx, fz] of [['#ff8ad0', -11, 29], ['#F2E21B', -7, 31.5]] as [string, number, number][]) {
      const f = b.mesh(new THREE.TorusGeometry(0.45, 0.17, 6, 12), b.col(c), fx, 1.2, fz); f.rotation.x = Math.PI / 2; floats.push(f);
    }
    this.updaters.push((_dt, t) => floats.forEach((f, i) => { f.position.y = 1.18 + Math.sin(t * 1.4 + i) * 0.04; f.position.x += Math.sin(t * 0.2 + i) * 0.002; }));
    // Trampolín
    b.box(0.5, 0.1, 2.4, b.col('#f2f2f2'), p.x1 - 1.5, 1.6, p.z1 + 0.3);
    b.box(0.5, 0.3, 0.5, b.col('#2a8aa0'), p.x1 - 1.5, 1.3, p.z1 + 1.4);
    const iguana = new THREE.Group(); iguana.position.set(p.x1 - 1.5, 1.7, p.z1 - 0.2); b.parent.add(iguana);
    const ig = b.col('#5aa83a');
    b.box(0.18, 0.12, 0.6, ig, 0, 0, 0, 0, iguana);
    const igHead = b.box(0.14, 0.12, 0.2, ig, 0, 0.02, -0.38, 0, iguana);
    b.box(0.06, 0.06, 0.7, ig, 0, 0, 0.6, 0, iguana);
    let dive = -1;
    this.updaters.push((_dt, t) => {
      const near = this.ctx.player.position.distanceTo(iguana.position) < 3;
      if (near && dive < 0) { dive = t; this.ctx.sfx('splash', iguana.position); }
      if (dive >= 0) {
        const u = t - dive;
        if (u < 1) { iguana.position.set(p.x1 - 1.5, 1.7 + Math.sin(u * Math.PI) * 0.6 - u * 0.6, p.z1 - 0.2 - u * 2.5); iguana.rotation.x = u * 0.8; }
        else if (u < 8) { iguana.position.set(p.x1 - 1.5 - (u - 1) * 0.8, 1.05, p.z1 - 2.7); iguana.rotation.x = 0; iguana.rotation.y = -Math.PI / 2; }
        else if (u > 14 && !near) { dive = -1; iguana.position.set(p.x1 - 1.5, 1.7, p.z1 - 0.2); iguana.rotation.set(0, 0, 0); }
      } else igHead.rotation.y = Math.sin(t * 0.7) * 0.4;
    });
    // Aspersor: arco continuo de agua pulverizada
    const n = 60, pos = new Float32Array(n * 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const spr = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#eaf8ff', size: 2, sizeAttenuation: false, transparent: true, opacity: 0.85 }));
    b.parent.add(spr);
    const sx = p.x0 - 4, sz = p.z1 + 4;
    this.updaters.push((_dt, t) => {
      const ang = Math.sin(t * 0.8) * 1.2;
      for (let i = 0; i < n; i++) {
        const u = ((i / n) + t * 0.9) % 1;
        const d = u * 5;
        pos[i * 3] = sx + Math.cos(ang) * d; pos[i * 3 + 1] = 1.5 + d * 1.1 - d * d * 0.22; pos[i * 3 + 2] = sz + Math.sin(ang) * d;
      }
      geo.attributes.position.needsUpdate = true;
    });
    this.sounds.push({ kind: 'sprinkler', pos: new THREE.Vector3(sx, 1.4, sz), radius: 12 });
    this.sounds.push({ kind: 'ac', pos: new THREE.Vector3(ox + 12, 2, oz), radius: 8 });
  }

  private buildBeach(b: Builder) {
    const cols = ['#4ab0b8', '#e8634a', '#F2C21B', '#3a8ad8', '#e8e0d0'];
    for (let i = 0; i < 5; i++) {
      const z = -32 + i * 13, x = this.shoreX(z) - 9;
      const g = new THREE.Group(); g.position.set(x, 1.4, z); g.rotation.y = Math.PI / 2; b.parent.add(g);
      // pilotes hasta el suelo real (el terreno baja hacia la orilla) y algo enterrados
      for (const [px, pz] of [[-2.2, -2], [2.2, -2], [-2.2, 3], [2.2, 3]]) {
        const gy = this.terrainHeight(x + pz, z - px) - 1.4 - 0.3;
        b.box(0.25, 1.6 - gy, 0.25, b.col('#6a5040'), px, gy, pz, 0, g);
      }
      b.box(5, 0.2, 6, b.tex(Tex.planks('#9a7a58')), 0, 1.6, 0.5, 0, g);
      b.box(4.4, 2.8, 4, b.tex(Tex.planks(cols[i])), 0, 1.8, -0.5, 0, g);
      b.gable(5, 4.8, 1.3, b.mat('cabRoof', { color: '#3a3f46', side: THREE.DoubleSide }), 0, 4.6, -0.5, 0, g);
      for (const sx of [-1, 1]) b.box(1.7, 0.9, 0.08, b.col('#f2f2f2'), sx * 1.45, 1.8, 3.4, 0, g); // barandilla con hueco para la escalera
      // Escalera desde la terraza (x + 3.5, altura 3.2) hasta la arena, con zancas y colisión en rampa
      const deckY = 1.4 + 1.8, sx0 = x + 3.5, footX = x + 6.3, footY = this.terrainHeight(footX, z);
      const n = Math.max(3, Math.round((deckY - footY) / 0.24)), run = (footX - sx0) / n, rise = (deckY - footY) / n;
      const stepM = b.tex(Tex.planks('#8a6a4a')), stringerM = b.col('#5a4232');
      for (let k = 0; k < n; k++) {
        const top = deckY - (k + 1) * rise;
        b.box(run + 0.06, 0.1, 1.0, stepM, sx0 + (k + 0.5) * run, top - 0.1, z);
      }
      const len = Math.hypot(footX - sx0, deckY - footY), ang = Math.atan2(deckY - footY, footX - sx0);
      for (const dz of [-0.52, 0.52]) {
        const st = b.box(len, 0.22, 0.06, stringerM, 0, 0, 0);
        st.geometry.translate(0, -0.11, 0);
        st.position.set((sx0 + footX) / 2, (deckY + footY) / 2 - 0.08, z + dz); st.rotation.z = -ang;
      }
      this.colliders.push(rectCollider(sx0, footX, footY - 1, deckY, z - 0.55, z + 0.55, 'wood', { ramp: { axis: 'x', from: deckY, to: footY + 0.05 } }));
      this.colliders.push(rectCollider(x - 2.5, x + 3.5, 0, 3.2, z - 2.5, z + 2.5, 'wood'));
      this.colliders.push(rectCollider(x - 2.5, x + 1.5, 3.2, 6, z - 2.2, z + 2.2, 'wood', { walkable: false }));
    }
    // Ducha exterior y tendal con toallas
    const shx = this.shoreX(-6) - 4, shz = -6;
    b.box(0.15, 2.6, 0.15, b.col('#6a5040'), shx, 1.4, shz); b.box(0.5, 0.06, 0.06, b.col('#bbb'), shx + 0.25, 3.9, shz);
    laundryLine(b, new THREE.Vector3(shx, 3.0, -20), new THREE.Vector3(shx, 3.0, -14), 4, 11);
    for (let i = 0; i < 8; i++) palm(b, this.shoreX(-40 + i * 12) - 12 - (i % 2) * 3, 1.4, -40 + i * 12, 6 + (i % 3), 0.4, i);
  }

  private buildPier(b: Builder) {
    const z = -56, x0 = this.shoreX(z) - 3, x1 = x0 + 52;
    const deck = b.tex(Tex.planks('#9a7a58'));
    b.box(x1 - x0, 0.25, 3, deck, (x0 + x1) / 2, 1.3, z);
    for (let x = x0 + 2; x < x1; x += 4) for (const dz of [-1.4, 1.4]) b.cyl(0.22, 0.22, 7, b.col('#5a4435'), x, -5.5, z + dz, 8);
    this.colliders.push(rectCollider(x0, x1, -6, 1.55, z - 1.5, z + 1.5, 'wood'));
    b.box(4, 2.6, 3, b.tex(Tex.planks('#c8c0b0')), x1 - 3, 1.55, z); // cobertizo pesquero
    this.colliders.push(rectCollider(x1 - 5, x1 - 1, 1.5, 4.2, z - 1.5, z + 1.5, 'wood', { walkable: false }));
    // 3 pelícanos pardos sobre pilotes; uno echa a volar si te acercas
    const pelicans: { g: THREE.Group; home: THREE.Vector3; wing: THREE.Mesh[]; fly: number }[] = [];
    for (let i = 0; i < 3; i++) {
      const home = new THREE.Vector3(x0 + 18 + i * 9, 1.55 + 0.2, z + (i % 2 ? 1.45 : -1.45));
      const g = new THREE.Group(); g.position.copy(home); b.parent.add(g);
      const brown = b.col('#8a7058');
      b.mesh(new THREE.SphereGeometry(0.32, 7, 5), brown, 0, 0.4, 0, 0, g).scale.set(0.9, 1, 1.4);
      b.cyl(0.07, 0.09, 0.5, b.col('#e8e0d0'), 0, 0.55, 0.3, 6, g).rotation.x = -0.4;
      b.mesh(new THREE.SphereGeometry(0.12, 6, 5), b.col('#f2ead8'), 0, 0.95, 0.45, 0, g);
      const beak = new THREE.ConeGeometry(0.06, 0.6, 4); beak.rotateX(Math.PI / 2); beak.translate(0, 0, 0.3);
      b.mesh(beak, b.col('#d8a84a'), 0, 0.9, 0.5, 0, g);
      const wing: THREE.Mesh[] = [];
      for (const s of [-1, 1]) { const w = b.box(0.9, 0.04, 0.5, brown, s * 0.45, 0.45, 0, 0, g); w.visible = false; wing.push(w); }
      pelicans.push({ g, home, wing, fly: -1 });
    }
    this.updaters.push((_dt, t) => {
      const pl = this.ctx.player.position;
      pelicans.forEach((p, i) => {
        if (p.fly < 0 && i === 1 && pl.distanceTo(p.home) < 5) { p.fly = t; this.ctx.sfx('flap', p.home); }
        if (p.fly >= 0) {
          const u = t - p.fly;
          p.wing.forEach((w, k) => { w.visible = true; w.rotation.z = Math.sin(t * 8) * 0.7 * (k ? -1 : 1); });
          const a = u * 0.35;
          p.g.position.set(p.home.x + Math.sin(a) * 14, p.home.y + Math.min(6, u * 2) * (u < 16 ? 1 : Math.max(0, (18 - u) / 2)), p.home.z + (1 - Math.cos(a)) * 10);
          p.g.rotation.y = a + Math.PI / 2;
          if (u > 18) { p.fly = -1; p.g.position.copy(p.home); p.g.rotation.y = 0; p.wing.forEach((w) => (w.visible = false)); }
        } else p.g.rotation.y = Math.sin(t * 0.3 + i) * 0.6;
      });
    });
    this.sounds.push({ kind: 'gulls', pos: new THREE.Vector3((x0 + x1) / 2, 1, z), radius: 26 });
  }

  private buildPicnic(b: Builder) {
    const cx = -30, cz = -58;
    const trees = new TreeBatch();
    for (let i = 0; i < 26; i++) {
      const x = cx - 25 + hash2(i, 5) * 50, z = cz - 25 + hash2(5, i) * 40;
      if (Math.hypot(x - cx, z - cz) < 9) continue;
      trees.add(x, this.terrainHeight(x, z), z, 1.3 + hash2(i, i) * 0.6);
    }
    trees.build(b, ['#2f6a35', '#3a7a3a', '#2a5a30']);
    // Coche familiar azul marino años 80 con paneles de madera y portón abierto
    const car = new THREE.Group(); car.position.set(cx, 1.4, cz); car.rotation.y = 0.4; b.parent.add(car);
    const navy = b.col('#1b2a5a'), woodP = b.tex(Tex.wood('#8a5a32', 'carWood'));
    b.box(2, 0.7, 5.2, navy, 0, 0.35, 0, 0, car);
    b.box(2.02, 0.45, 3.6, woodP, 0, 0.45, -0.4, 0, car);
    b.box(1.9, 0.7, 3.4, b.mat('carGlass', { color: '#9ab8c8' }), 0, 1.05, -0.5, 0, car);
    b.box(1.95, 0.08, 3.5, navy, 0, 1.75, -0.5, 0, car);
    for (const [wx, wz] of [[-1, 1.6], [1, 1.6], [-1, -1.6], [1, -1.6]]) b.cyl(0.33, 0.33, 0.25, b.col('#151515'), wx, 0.33, wz, 10).rotation.z = Math.PI / 2;
    const gate = b.box(1.8, 0.06, 0.9, navy, 0, 1.75, -2.6, 0, car); gate.rotation.x = -0.3;
    b.box(1.6, 0.04, 0.5, b.mat('towelCar', { map: Tex.stripes('#e8634a', '#ffffff', 8) }), 0, 0.72, -2.7, 0, car);
    this.colliders.push(rectCollider(cx - 2.3, cx + 2.3, 1.2, 3.2, cz - 3, cz + 3, 'concrete', { walkable: false }));
    // Ardilla gris sobre nevera roja mordisqueando una patata frita
    const kx = cx + 3, kz = cz + 2.5;
    b.box(0.8, 0.5, 0.5, b.col('#d8262a'), kx, 1.4, kz); b.box(0.82, 0.08, 0.52, b.col('#ffffff'), kx, 1.9, kz);
    const sq = new THREE.Group(); sq.position.set(kx, 1.98, kz); b.parent.add(sq);
    const grey = b.col('#8a8a8a');
    const sqBody = b.mesh(new THREE.SphereGeometry(0.1, 6, 5), grey, 0, 0.1, 0, 0, sq); sqBody.scale.y = 1.4;
    const sqHead = b.mesh(new THREE.SphereGeometry(0.07, 6, 5), grey, 0, 0.27, 0.04, 0, sq);
    const sqTail = b.mesh(new THREE.SphereGeometry(0.09, 6, 5), grey, 0, 0.2, -0.14, 0, sq); sqTail.scale.set(0.7, 1.8, 0.7);
    const chip = b.box(0.06, 0.08, 0.01, b.col('#F2D21B'), 0, 0.2, 0.1, 0, sq);
    this.updaters.push((_dt, t) => {
      const near = this.ctx.player.position.distanceTo(sq.position) < 3;
      sqHead.position.y = near ? 0.32 : 0.27 + Math.abs(Math.sin(t * 9)) * 0.02;
      chip.visible = !near || Math.sin(t * 2) > 0;
      sq.rotation.y = near ? Math.atan2(this.ctx.player.position.x - kx, this.ctx.player.position.z - kz) : Math.sin(t * 0.5) * 0.3;
    });
    b.box(1.8, 0.75, 0.8, b.tex(Tex.planks('#8a6a4a')), cx - 5, 1.4, cz + 3); // mesa de picnic
  }
}
