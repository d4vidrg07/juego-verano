import * as THREE from 'three';
import { RegionModule } from '../world/regionManager';
import { Collider, Postcard, SeatSpot, Surface, colliderTop } from '../world/worldTypes';

const WALK = 3.8, RUN = 6.5, SWIM = 3.0, GRAVITY = -18, JUMP = 6.2, RADIUS = 0.35, HEIGHT = 1.7;
const WATER_LEVEL = 0, SWIM_DEPTH = -1.25;

type CamMode = 'third' | 'first';

/** Personaje low-poly de verano con pivotes para animación procedural. */
function buildCharacter() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const lam = (c: string) => new THREE.MeshLambertMaterial({ color: c });
  const skin = lam('#e8b890'), shirt = lam('#f4f4ee'), shorts = lam('#2d5fa8'), hair = lam('#231a14'), pack = lam('#f2b705'), shoe = lam('#d23a2a');
  const mk = (geo: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = true; parent.add(mesh); return mesh;
  };
  const legs: THREE.Group[] = [], arms: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(0.12 * s, 0.82, 0); body.add(leg);
    mk(new THREE.BoxGeometry(0.17, 0.32, 0.19), shorts, leg, 0, -0.14, 0);
    mk(new THREE.BoxGeometry(0.13, 0.46, 0.13), skin, leg, 0, -0.52, 0);
    mk(new THREE.BoxGeometry(0.15, 0.09, 0.26), shoe, leg, 0, -0.78, 0.04);
    legs.push(leg);
    const arm = new THREE.Group(); arm.position.set(0.31 * s, 1.38, 0); body.add(arm);
    mk(new THREE.BoxGeometry(0.13, 0.22, 0.15), shirt, arm, 0, -0.09, 0);
    mk(new THREE.BoxGeometry(0.1, 0.42, 0.1), skin, arm, 0, -0.38, 0);
    arms.push(arm);
  }
  const torso = mk(new THREE.BoxGeometry(0.5, 0.62, 0.28), shirt, body, 0, 1.13, 0);
  mk(new THREE.BoxGeometry(0.46, 0.14, 0.26), shorts, body, 0, 0.86, 0);
  mk(new THREE.BoxGeometry(0.36, 0.42, 0.16), pack, body, 0, 1.17, -0.22);
  const head = new THREE.Group(); head.position.set(0, 1.5, 0); body.add(head);
  mk(new THREE.BoxGeometry(0.12, 0.1, 0.12), skin, head, 0, 0.03, 0);
  mk(new THREE.IcosahedronGeometry(0.19, 1), skin, head, 0, 0.24, 0);
  const hairM = mk(new THREE.SphereGeometry(0.205, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, head, 0, 0.27, -0.015);
  hairM.rotation.x = -0.25;
  return { root, body, legs, arms, head, torso };
}

export class PlayerController {
  position = new THREE.Vector3();
  velocity = new THREE.Vector3();
  yaw = 0;           // orientación del personaje
  camYaw = 0; camPitch = 0.28;
  camDist = 4.5;
  mode: CamMode = 'third';
  grounded = true; swimming = false;
  surface: Surface = 'concrete';
  postcard: Postcard | null = null;
  seat: SeatSpot | null = null;
  char = buildCharacter();
  keys = new Set<string>();
  private camPos = new THREE.Vector3();
  private camLook = new THREE.Vector3();
  private stepPhase = 0; private lastStepSign = 1;
  private squash = 0; private bob = 0; private turnLean = 0;
  onStep: (s: Surface, speed: number) => void = () => {};
  onSplash: () => void = () => {};
  onLand: () => void = () => {};
  locked = false; dragging = false;
  eRotates = true;

  constructor(public camera: THREE.PerspectiveCamera, scene: THREE.Scene, canvas: HTMLCanvasElement) {
    scene.add(this.char.root);
    window.addEventListener('keydown', (e) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      this.keys.add(e.code);
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (this.postcard) this.postcard = null;
        if (this.seat && e.code !== 'Space') this.standUp();
      }
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('mousedown', () => { this.dragging = true; });
    window.addEventListener('mouseup', () => { this.dragging = false; });
    document.addEventListener('pointerlockchange', () => { this.locked = document.pointerLockElement === canvas; });
    window.addEventListener('mousemove', (e) => {
      if (!this.locked && !this.dragging) return;
      this.camYaw -= e.movementX * 0.0032;
      this.camPitch = THREE.MathUtils.clamp(this.camPitch + e.movementY * 0.0026 * (this.mode === 'first' ? -1 : 1), this.mode === 'first' ? -1.2 : -0.35, this.mode === 'first' ? 1.2 : 1.15);
    });
    canvas.addEventListener('wheel', (e) => { this.camDist = THREE.MathUtils.clamp(this.camDist + Math.sign(e.deltaY) * 0.5, 2.2, 9); }, { passive: true });
  }

  teleport(p: THREE.Vector3, yaw: number) {
    this.position.copy(p); this.velocity.set(0, 0, 0);
    this.yaw = yaw; this.camYaw = yaw + Math.PI;
    this.postcard = null; this.seat = null;
    this.snapCamera = true;
  }
  private snapCamera = true;

  toggleView() {
    this.mode = this.mode === 'third' ? 'first' : 'third';
    if (this.mode === 'first') { this.camYaw = this.yaw + Math.PI; this.camPitch = 0; } else this.camPitch = 0.28;
    return this.mode === 'first' ? '1.ª persona' : '3.ª persona';
  }

  sit(seat: SeatSpot) {
    this.seat = seat; this.postcard = null;
    this.position.copy(seat.pos); this.yaw = seat.yaw; this.velocity.set(0, 0, 0);
  }
  standUp() {
    if (!this.seat) return;
    this.position.x += Math.sin(this.yaw) * 0.6; this.position.z += Math.cos(this.yaw) * 0.6;
    this.seat = null;
  }

  update(dt: number, region: RegionModule, t: number) {
    const k = this.keys;
    if (k.has('KeyQ')) this.camYaw += dt * 1.8;
    // E gira la cámara solo cuando no hay nada con lo que interactuar cerca
    if (k.has('KeyE') && this.eRotates) this.camYaw -= dt * 1.8;

    const fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    const str = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    const run = k.has('ShiftLeft') || k.has('ShiftRight');

    if (this.seat) {
      this.applyPose(dt, t, 0, true);
      this.updateCamera(dt, region, t);
      return;
    }

    // Dirección relativa a la cámara
    const viewYaw = this.mode === 'first' ? this.camYaw + Math.PI : this.camYaw + Math.PI;
    const dir = new THREE.Vector3(
      Math.sin(viewYaw) * fwd + Math.sin(viewYaw - Math.PI / 2) * str, 0,
      Math.cos(viewYaw) * fwd + Math.cos(viewYaw - Math.PI / 2) * str,
    );
    const moving = dir.lengthSq() > 0;
    if (moving) dir.normalize();
    const maxSpeed = this.swimming ? SWIM : run ? RUN : WALK;
    const target = dir.multiplyScalar(moving ? maxSpeed : 0);
    const accel = moving ? 7 : 9;
    const f = 1 - Math.exp(-accel * dt);
    this.velocity.x += (target.x - this.velocity.x) * f;
    this.velocity.z += (target.z - this.velocity.z) * f;

    // Giro del personaje hacia el movimiento
    const hs = Math.hypot(this.velocity.x, this.velocity.z);
    if (hs > 0.2) {
      const want = Math.atan2(this.velocity.x, this.velocity.z);
      let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.yaw += d * (1 - Math.exp(-10 * dt));
      this.turnLean += (THREE.MathUtils.clamp(-d * 0.6, -0.25, 0.25) - this.turnLean) * (1 - Math.exp(-6 * dt));
    } else this.turnLean *= 1 - Math.min(1, dt * 6);
    if (this.mode === 'first') this.yaw = this.camYaw + Math.PI;

    // Salto / gravedad
    if (k.has('Space') && this.grounded && !this.swimming) { this.velocity.y = JUMP; this.grounded = false; }
    if (k.has('Space') && this.swimming) this.velocity.y = Math.max(this.velocity.y, 1.5);

    const p = this.position;
    const nx = p.x + this.velocity.x * dt, nz = p.z + this.velocity.z * dt;
    p.x = nx; p.z = nz;
    this.resolveCollisions(region);
    const b = region.bounds;
    p.x = THREE.MathUtils.clamp(p.x, b.x, b.z); p.z = THREE.MathUtils.clamp(p.z, b.y, b.w);

    const ground = region.groundAt(p.x, p.z, p.y);
    const wasSwim = this.swimming;
    this.swimming = ground.h < SWIM_DEPTH && p.y < WATER_LEVEL + 0.3;
    if (this.swimming) {
      const floatY = -0.55 + Math.sin(t * 2.2) * 0.06; // cabeza y espalda asoman sobre el agua
      this.velocity.y += (floatY - p.y) * 6 * dt - this.velocity.y * 3 * dt;
      p.y += this.velocity.y * dt;
      if (p.y < ground.h) p.y = ground.h;
      this.grounded = false;
      this.surface = 'water';
      if (!wasSwim) this.onSplash();
    } else {
      const wasGrounded = this.grounded;
      this.velocity.y += GRAVITY * dt;
      p.y += this.velocity.y * dt;
      if (p.y <= ground.h) {
        if (!wasGrounded && this.velocity.y < -4) { this.squash = 1; this.onLand(); }
        p.y = ground.h; this.velocity.y = 0; this.grounded = true;
      } else if (wasGrounded && this.velocity.y <= 0 && p.y - ground.h < 0.6) {
        p.y = ground.h; this.velocity.y = 0; this.grounded = true; // bajar escalones
      } else this.grounded = false;
      this.surface = ground.surface;
      if (ground.surface === 'sand' && ground.h < 0.05) this.surface = 'water';
    }

    this.applyPose(dt, t, hs, false);
    this.updateCamera(dt, region, t);
  }

  private resolveCollisions(region: RegionModule) {
    const p = this.position;
    for (let iter = 0; iter < 2; iter++) for (const c of region.colliders) {
      if (p.x < c.min.x - RADIUS || p.x > c.max.x + RADIUS || p.z < c.min.z - RADIUS || p.z > c.max.z + RADIUS) continue;
      const top = colliderTop(c, THREE.MathUtils.clamp(p.x, c.min.x, c.max.x), THREE.MathUtils.clamp(p.z, c.min.z, c.max.z));
      if (c.walkable !== false && top <= p.y + 0.55) continue; // se puede subir
      if (c.min.y >= p.y + HEIGHT || top <= p.y + 0.05) continue;
      const cx = THREE.MathUtils.clamp(p.x, c.min.x, c.max.x), cz = THREE.MathUtils.clamp(p.z, c.min.z, c.max.z);
      let dx = p.x - cx, dz = p.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 > RADIUS * RADIUS) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2); const push = RADIUS - d;
        p.x += (dx / d) * push; p.z += (dz / d) * push;
      } else {
        // Dentro: salir por el lado más cercano
        const l = p.x - c.min.x, r = c.max.x - p.x, n = p.z - c.min.z, s = c.max.z - p.z;
        const m = Math.min(l, r, n, s);
        if (m === l) p.x = c.min.x - RADIUS; else if (m === r) p.x = c.max.x + RADIUS;
        else if (m === n) p.z = c.min.z - RADIUS; else p.z = c.max.z + RADIUS;
        dx = dz = 0;
      }
    }
  }

  private applyPose(dt: number, t: number, speed: number, sitting: boolean) {
    const c = this.char;
    c.root.position.copy(this.position);
    c.root.rotation.y = this.yaw;
    c.root.visible = this.mode === 'third' || !!this.postcard || !!this.seat;
    const sp = speed / WALK;
    if (sitting) {
      c.legs.forEach((l) => { l.rotation.x = -1.45; });
      c.arms.forEach((a, i) => { a.rotation.x = -0.5; a.rotation.z = i ? -0.1 : 0.1; });
      c.body.position.y = -0.4; c.body.rotation.z = 0;
      c.head.rotation.x = Math.sin(t * 0.5) * 0.04 - 0.05;
      return;
    }
    if (speed > 0.15 && (this.grounded || this.swimming)) {
      this.stepPhase += dt * (this.swimming ? 4 : 5.2 + sp * 2.4) * Math.min(1.4, sp + 0.2);
      const s = Math.sin(this.stepPhase);
      const sign = s >= 0 ? 1 : -1;
      if (sign !== this.lastStepSign) { this.lastStepSign = sign; if (!this.swimming) this.onStep(this.surface, speed); else if (sign > 0) this.onStep('water', speed); }
    }
    const amp = Math.min(1, sp) * (this.swimming ? 1.2 : 0.75);
    const s = Math.sin(this.stepPhase);
    c.legs[0].rotation.x = s * amp; c.legs[1].rotation.x = -s * amp;
    c.arms[0].rotation.x = -s * amp * 0.9; c.arms[1].rotation.x = s * amp * 0.9;
    if (this.swimming) { c.arms[0].rotation.x = -2.4 + s * 0.8; c.arms[1].rotation.x = -2.4 - s * 0.8; }
    c.arms.forEach((a, i) => { a.rotation.z = (i ? -1 : 1) * 0.06; });
    if (!this.grounded && !this.swimming) { c.legs[0].rotation.x = -0.5; c.legs[1].rotation.x = 0.3; c.arms.forEach((a) => (a.rotation.z = (a === c.arms[0] ? 1 : -1) * 0.6)); }
    // respiración en reposo + rebote al andar
    const breathe = Math.sin(t * 1.8) * 0.012;
    this.bob = Math.abs(Math.sin(this.stepPhase)) * 0.05 * Math.min(1, sp);
    c.body.position.y = this.bob + breathe;
    c.body.rotation.z = this.turnLean;
    c.body.rotation.x = this.swimming ? 1.2 : Math.min(sp, 1.7) * 0.06;
    this.squash = Math.max(0, this.squash - dt * 4);
    const sq = Math.sin(this.squash * Math.PI) * 0.16;
    c.body.scale.set(1 + sq * 0.5, 1 - sq, 1 + sq * 0.5);
    c.head.rotation.x = 0;
  }

  setPostcard(pc: Postcard) { this.postcard = pc; this.seat = null; }

  private updateCamera(dt: number, region: RegionModule, t: number) {
    const cam = this.camera;
    let wantPos: THREE.Vector3, wantLook: THREE.Vector3, fov = 60;
    if (this.postcard) {
      wantPos = this.postcard.camPos; wantLook = this.postcard.look; fov = this.postcard.fov ?? 55;
    } else if (this.seat) {
      wantPos = this.seat.camPos; wantLook = this.seat.look; fov = 55;
    } else if (this.mode === 'first') {
      const hs = Math.hypot(this.velocity.x, this.velocity.z);
      const bob = this.grounded ? Math.sin(this.stepPhase * 2) * 0.035 * Math.min(1, hs / WALK) : 0;
      const eye = this.position.clone().add(new THREE.Vector3(0, (this.swimming ? 1.25 : 1.62) + bob, 0));
      cam.position.copy(eye);
      const look = new THREE.Vector3(Math.sin(this.camYaw + Math.PI) * Math.cos(this.camPitch), Math.sin(this.camPitch), Math.cos(this.camYaw + Math.PI) * Math.cos(this.camPitch));
      cam.lookAt(eye.clone().add(look));
      this.camPos.copy(cam.position); this.camLook.copy(eye.clone().add(look));
      cam.fov += (68 - cam.fov) * Math.min(1, dt * 5); cam.updateProjectionMatrix();
      return;
    } else {
      const target = this.position.clone().add(new THREE.Vector3(0, 1.45, 0));
      const off = new THREE.Vector3(Math.sin(this.camYaw) * Math.cos(this.camPitch), Math.sin(this.camPitch), Math.cos(this.camYaw) * Math.cos(this.camPitch));
      const dist = this.cameraCollide(region, target, off, this.camDist);
      wantPos = target.clone().addScaledVector(off, dist);
      const minY = region.terrainHeight(wantPos.x, wantPos.z) + 0.4;
      if (wantPos.y < minY) wantPos.y = minY;
      if (wantPos.y < 0.35 && region.terrainHeight(wantPos.x, wantPos.z) < 0) wantPos.y = 0.35; // no hundirse en el mar
      wantLook = target;
    }
    if (this.snapCamera) { this.camPos.copy(wantPos); this.camLook.copy(wantLook); this.snapCamera = false; }
    const k = this.postcard || this.seat ? 3 : 10;
    this.camPos.lerp(wantPos, 1 - Math.exp(-k * dt));
    this.camLook.lerp(wantLook, 1 - Math.exp(-(k + 4) * dt));
    cam.position.copy(this.camPos);
    cam.lookAt(this.camLook);
    cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix();
    void t;
  }

  /** Acorta la distancia de cámara si algo (fachadas, muros) se interpone. */
  private cameraCollide(region: RegionModule, from: THREE.Vector3, dir: THREE.Vector3, maxD: number) {
    let best = maxD;
    const inv = new THREE.Vector3(1 / (dir.x || 1e-9), 1 / (dir.y || 1e-9), 1 / (dir.z || 1e-9));
    for (const c of region.colliders as Collider[]) {
      if (c.camera === false) continue;
      if (c.max.y - c.min.y < 1.2) continue;
      const t1 = (c.min.x - 0.2 - from.x) * inv.x, t2 = (c.max.x + 0.2 - from.x) * inv.x;
      const t3 = (c.min.y - from.y) * inv.y, t4 = (c.max.y - from.y) * inv.y;
      const t5 = (c.min.z - 0.2 - from.z) * inv.z, t6 = (c.max.z + 0.2 - from.z) * inv.z;
      const tmin = Math.max(Math.min(t1, t2), Math.min(t3, t4), Math.min(t5, t6));
      const tmax = Math.min(Math.max(t1, t2), Math.max(t3, t4), Math.max(t5, t6));
      if (tmax >= 0 && tmin <= tmax && tmin > 0.3 && tmin < best) best = tmin;
    }
    // terreno (colina)
    for (let d = 0.5; d < best; d += 0.5) {
      const px = from.x + dir.x * d, py = from.y + dir.y * d, pz = from.z + dir.z * d;
      if (region.terrainHeight(px, pz) > py - 0.2) { best = Math.max(0.8, d - 0.4); break; }
    }
    return Math.max(0.8, best - 0.25);
  }
}
