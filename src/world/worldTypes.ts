import * as THREE from 'three';

export type Surface = 'sand' | 'concrete' | 'wood' | 'tatami' | 'grass' | 'water' | 'stone' | 'asphalt';

/**
 * Colisionador AABB. Si `top` queda por debajo de los pies + altura de paso, el jugador
 * puede subirse encima (andenes, escalones, tarimas). `ramp` define una rampa lineal
 * cuya cima varía entre `ramp.from` y `ramp.to` a lo largo del eje indicado.
 */
export interface Collider {
  min: THREE.Vector3;
  max: THREE.Vector3;
  surface?: Surface;
  ramp?: { axis: 'x' | 'z'; from: number; to: number };
  walkable?: boolean; // por defecto true (se puede pisar su cima)
  camera?: boolean;   // bloquea la cámara (por defecto true)
}

export interface Interactable {
  pos: THREE.Vector3;
  radius: number;
  label: string;
  action: () => void;
  enabled?: () => boolean;
}

export interface Postcard {
  id: string;
  name: string;
  camPos: THREE.Vector3;
  look: THREE.Vector3;
  fov?: number;
  /** Radio alrededor de camPos/look en que una captura [C] cuenta como esta postal */
  spot: THREE.Vector3;
  spotRadius: number;
}

export interface SeatSpot {
  pos: THREE.Vector3;   // donde queda el personaje sentado
  yaw: number;          // orientación
  camPos: THREE.Vector3;
  look: THREE.Vector3;
}

export interface SoundSource {
  kind: 'hum' | 'furin' | 'fan' | 'fountain' | 'sprinkler' | 'gulls' | 'frogs' | 'ac' | 'engine' | 'bubbles';
  pos: THREE.Vector3;
  radius: number;
}

export function rectCollider(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, surface: Surface = 'concrete', extra: Partial<Collider> = {}): Collider {
  return { min: new THREE.Vector3(Math.min(x0, x1), y0, Math.min(z0, z1)), max: new THREE.Vector3(Math.max(x0, x1), y1, Math.max(z0, z1)), surface, ...extra };
}

export function colliderTop(c: Collider, x: number, z: number) {
  if (!c.ramp) return c.max.y;
  const a = c.ramp.axis === 'x' ? (x - c.min.x) / (c.max.x - c.min.x) : (z - c.min.z) / (c.max.z - c.min.z);
  return c.ramp.from + (c.ramp.to - c.ramp.from) * THREE.MathUtils.clamp(a, 0, 1);
}
