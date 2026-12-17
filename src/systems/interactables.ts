import * as THREE from 'three';
import { RegionModule } from '../world/regionManager';
import { Interactable, Postcard } from '../world/worldTypes';

/** Prompt de proximidad [E] y álbum de postales coleccionables (persistido en localStorage). */
export class Interactions {
  current: Interactable | null = null;
  album: Record<string, string> = {};
  constructor() {
    try { this.album = JSON.parse(localStorage.getItem('verano-album') || '{}'); } catch { this.album = {}; }
  }

  nearest(region: RegionModule, p: THREE.Vector3): Interactable | null {
    let best: Interactable | null = null, bd = Infinity;
    for (const it of region.interactables) {
      if (it.enabled && !it.enabled()) continue;
      const d = it.pos.distanceTo(p);
      if (d < it.radius && d < bd) { bd = d; best = it; }
    }
    this.current = best;
    return best;
  }

  /** Devuelve la postal clave que encuadra la cámara actual (si la hay). */
  matchPostcard(region: RegionModule, cam: THREE.Camera, player: THREE.Vector3): Postcard | null {
    for (const pc of region.postcards) {
      if (cam.position.distanceTo(pc.camPos) < 2.5) return pc;
      if (player.distanceTo(pc.spot) < pc.spotRadius) return pc;
    }
    return null;
  }

  save(key: string, img: string) {
    this.album[key] = img;
    try { localStorage.setItem('verano-album', JSON.stringify(this.album)); } catch { /* sin espacio: se mantiene en memoria */ }
  }
}
