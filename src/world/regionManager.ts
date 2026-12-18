import * as THREE from 'three';
import { Collider, Interactable, Postcard, SeatSpot, SoundSource, Surface, colliderTop } from './worldTypes';
import { disposeTextureCache } from '../textures/proceduralTextures';

/** Materiales que se encienden de noche (ventanas, farolillos, escaparates…). */
export interface Emissive { mat: THREE.MeshLambertMaterial | THREE.MeshStandardMaterial; color: THREE.Color; night: number; dusk: number; day: number; }

export interface RegionContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  player: { position: THREE.Vector3 };
  sfx: (name: string, at?: THREE.Vector3) => void;
  toast: (msg: string) => void;
  sit: (seat: SeatSpot) => void;
  openFerry: () => void;
}

/**
 * Contrato común de todas las regiones (islas). El gestor carga una región, la pinta en
 * escena y la libera por completo (geometrías, materiales, texturas) al viajar en ferry.
 */
export abstract class RegionModule {
  abstract id: number;
  abstract name: string;
  group = new THREE.Group();
  colliders: Collider[] = [];
  interactables: Interactable[] = [];
  postcards: Postcard[] = [];
  emissives: Emissive[] = [];
  pointLights: { light: THREE.PointLight; night: number; dusk: number; day: number }[] = [];
  sounds: SoundSource[] = [];
  /** Superficies de agua propias (piscinas) que también siguen el ciclo de luz */
  waterMats: THREE.ShaderMaterial[] = [];
  updaters: ((dt: number, t: number) => void)[] = [];
  spawn = new THREE.Vector3();
  spawnYaw = 0;
  /** Límites de juego (x0, z0, x1, z1) */
  bounds = new THREE.Vector4(-100, -100, 100, 100);
  /** Zona usada para horneado del mapa de profundidad del agua (minX, minZ, sizeX, sizeZ) */
  waterBounds = new THREE.Vector4(-150, -150, 300, 300);
  sandColor = '#C6B087';
  fogBoost = 1;
  ambience: 'japan' | 'harbor' | 'med' | 'florida' = 'japan';
  ctx!: RegionContext;

  /** Altura del terreno (sin colisionadores). */
  abstract terrainHeight(x: number, z: number): number;
  /** Altura usada para el mapa de profundidad del agua (terreno + rocas/pilotes). */
  bakeHeight(x: number, z: number) { return this.terrainHeight(x, z); }
  abstract surfaceAt(x: number, z: number): Surface;
  abstract zoneName(x: number, z: number): string;
  abstract build(ctx: RegionContext): void;

  update(dt: number, t: number) { for (const u of this.updaters) u(dt, t); }

  /** Suelo efectivo bajo (x,z) para alguien cuyos pies están en y. */
  groundAt(x: number, z: number, y: number, step = 0.55): { h: number; surface: Surface } {
    let h = this.terrainHeight(x, z);
    let surface = this.surfaceAt(x, z);
    for (const c of this.colliders) {
      if (c.walkable === false) continue;
      if (x < c.min.x || x > c.max.x || z < c.min.z || z > c.max.z) continue;
      const top = colliderTop(c, x, z);
      if (top <= y + step && top > h) { h = top; surface = c.surface ?? 'concrete'; }
    }
    return { h, surface };
  }

  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((x) => x.dispose());
    });
    this.group.removeFromParent();
    disposeTextureCache();
  }
}

export class RegionManager {
  current: RegionModule | null = null;
  constructor(private factories: (() => RegionModule)[], private ctx: RegionContext) {}
  get count() { return this.factories.length; }

  load(index: number): RegionModule {
    if (this.current) this.current.dispose();
    const r = this.factories[index]();
    r.ctx = this.ctx;
    r.build(this.ctx);
    this.ctx.scene.add(r.group);
    this.current = r;
    return r;
  }
}
