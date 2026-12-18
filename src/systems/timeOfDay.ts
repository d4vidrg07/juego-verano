import * as THREE from 'three';
import { RegionModule } from '../world/regionManager';

/** Preset de iluminación para cada momento del día. */
interface Preset {
  name: string;
  top: string; horizon: string;
  cloudLit: string; cloudShade: string;
  sun: [number, number, number]; sunColor: string; sunIntensity: number; sunSize: number; moon: number;
  hemiSky: string; hemiGround: string; hemiIntensity: number;
  fog: string; fogDensity: number;
  shallow: string; deep: string; foam: string; sparkle: number;
  stars: number; lights: 'day' | 'dusk' | 'night'; cumulus: string;
}

export const PRESETS: Preset[] = [
  {
    name: 'Día', top: '#0526C4', horizon: '#62B8FF', cloudLit: '#F5F9FF', cloudShade: '#6F92D6',
    sun: [0.55, 0.6, 0.45], sunColor: '#fff0d2', sunIntensity: 2.5, sunSize: 1, moon: 0,
    hemiSky: '#a9d0ff', hemiGround: '#7d7f96', hemiIntensity: 1.75,
    fog: '#9cc6f0', fogDensity: 0.0026, shallow: '#2CE4F4', deep: '#0739A6', foam: '#F2FCFF', sparkle: 1,
    stars: 0, lights: 'day', cumulus: '#e4eaf4',
  },
  {
    name: 'Atardecer · Festival', top: '#1F327A', horizon: '#F29A52', cloudLit: '#ffd2b0', cloudShade: '#5b5f9e',
    sun: [0.75, 0.12, -0.35], sunColor: '#ffb070', sunIntensity: 1.5, sunSize: 1.6, moon: 0,
    hemiSky: '#8a8ed8', hemiGround: '#5a4a6e', hemiIntensity: 1.35,
    fog: '#b98aa0', fogDensity: 0.0048, shallow: '#2aa6c8', deep: '#1b3a86', foam: '#ffe6d6', sparkle: 0.7,
    stars: 0.15, lights: 'dusk', cumulus: '#ffc9a8',
  },
  {
    name: 'Noche · Konbini', top: '#071E5C', horizon: '#1d3f8f', cloudLit: '#7B9CD6', cloudShade: '#385594',
    sun: [-0.35, 0.55, 0.6], sunColor: '#d8e4ff', sunIntensity: 0.55, sunSize: 0.6, moon: 1,
    hemiSky: '#4a68c0', hemiGround: '#26305a', hemiIntensity: 0.85,
    fog: '#14306e', fogDensity: 0.0055, shallow: '#1a5fa0', deep: '#0A2259', foam: '#a9c6ff', sparkle: 0.35,
    stars: 1, lights: 'night', cumulus: '#6d86c4',
  },
];

export class TimeOfDay {
  index = 0;
  blend = 1; // 0→1 durante la transición
  from: Preset = PRESETS[0];
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  fog: THREE.FogExp2;
  // valores interpolados actuales
  cur = {
    top: new THREE.Color(), horizon: new THREE.Color(), cloudLit: new THREE.Color(), cloudShade: new THREE.Color(),
    sun: new THREE.Vector3(), sunColor: new THREE.Color(), sunIntensity: 0, sunSize: 1, moon: 0,
    hemiSky: new THREE.Color(), hemiGround: new THREE.Color(), hemiIntensity: 0,
    fog: new THREE.Color(), fogDensity: 0, shallow: new THREE.Color(), deep: new THREE.Color(), foam: new THREE.Color(),
    sparkle: 0, stars: 0, lightDay: 1, lightDusk: 0, lightNight: 0, cumulus: new THREE.Color(),
  };

  constructor(scene: THREE.Scene) {
    this.sun = new THREE.DirectionalLight(0xffffff, 2.5);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.radius = 3;
    this.sun.shadow.intensity = 0.62;
    const sc = this.sun.shadow.camera;
    sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 1; sc.far = 200;
    this.sun.shadow.bias = -0.0006;
    this.sun.shadow.normalBias = 0.04;
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0x4da6ff, 0x3b4d7a, 1.2);
    scene.add(this.hemi);
    this.fog = new THREE.FogExp2(0x8ab8e6, 0.004);
    scene.fog = this.fog;
    this.apply(1);
  }

  get preset() { return PRESETS[this.index]; }

  cycle() {
    this.from = PRESETS[this.index];
    this.index = (this.index + 1) % PRESETS.length;
    this.blend = 0;
    return PRESETS[this.index].name;
  }

  set(i: number) { this.index = i; this.from = PRESETS[i]; this.blend = 1; this.apply(1); }

  private apply(t: number) {
    const a = this.from, b = PRESETS[this.index], c = this.cur;
    const lc = (out: THREE.Color, x: string, y: string) => out.set(x).lerp(new THREE.Color(y), t);
    const ln = (x: number, y: number) => x + (y - x) * t;
    lc(c.top, a.top, b.top); lc(c.horizon, a.horizon, b.horizon);
    lc(c.cloudLit, a.cloudLit, b.cloudLit); lc(c.cloudShade, a.cloudShade, b.cloudShade);
    c.sun.set(...a.sun).lerp(new THREE.Vector3(...b.sun), t).normalize();
    lc(c.sunColor, a.sunColor, b.sunColor); c.sunIntensity = ln(a.sunIntensity, b.sunIntensity);
    c.sunSize = ln(a.sunSize, b.sunSize); c.moon = ln(a.moon, b.moon);
    lc(c.hemiSky, a.hemiSky, b.hemiSky); lc(c.hemiGround, a.hemiGround, b.hemiGround); c.hemiIntensity = ln(a.hemiIntensity, b.hemiIntensity);
    lc(c.fog, a.fog, b.fog); c.fogDensity = ln(a.fogDensity, b.fogDensity);
    lc(c.shallow, a.shallow, b.shallow); lc(c.deep, a.deep, b.deep); lc(c.foam, a.foam, b.foam);
    c.sparkle = ln(a.sparkle, b.sparkle); c.stars = ln(a.stars, b.stars);
    lc(c.cumulus, a.cumulus, b.cumulus);
    const w = (p: Preset, k: 'day' | 'dusk' | 'night') => (p.lights === k ? 1 : 0);
    c.lightDay = ln(w(a, 'day'), w(b, 'day')); c.lightDusk = ln(w(a, 'dusk'), w(b, 'dusk')); c.lightNight = ln(w(a, 'night'), w(b, 'night'));

    this.sun.color.copy(c.sunColor); this.sun.intensity = c.sunIntensity;
    this.hemi.color.copy(c.hemiSky); this.hemi.groundColor.copy(c.hemiGround); this.hemi.intensity = c.hemiIntensity;
    this.fog.color.copy(c.fog);
  }

  update(dt: number, focus: THREE.Vector3, region: RegionModule | null, sky: THREE.ShaderMaterial, water: THREE.ShaderMaterial[], cumulus: THREE.MeshBasicMaterial[]) {
    if (this.blend < 1) {
      this.blend = Math.min(1, this.blend + dt / 3);
      const s = this.blend * this.blend * (3 - 2 * this.blend);
      this.apply(s);
    }
    const c = this.cur;
    // La luz direccional sigue al jugador para concentrar la resolución de sombras
    this.sun.position.copy(focus).addScaledVector(c.sun, 90);
    this.sun.target.position.copy(focus);
    this.fog.density = c.fogDensity * (region?.fogBoost ?? 1);

    const u = sky.uniforms;
    u.uTop.value.copy(c.top); u.uHorizon.value.copy(c.horizon);
    u.uCloudLit.value.copy(c.cloudLit); u.uCloudShade.value.copy(c.cloudShade);
    u.uSunDir.value.copy(c.sun); u.uSunColor.value.copy(c.sunColor); u.uSunSize.value = c.sunSize;
    u.uStars.value = c.stars; u.uMoon.value = c.moon;
    for (const w of water) {
      const wu = w.uniforms;
      wu.uShallow.value.copy(c.shallow); wu.uDeep.value.copy(c.deep); wu.uFoam.value.copy(c.foam);
      wu.uSunDir.value.copy(c.sun); wu.uSunColor.value.copy(c.sunColor); wu.uSparkle.value = c.sparkle;
      wu.uFogColor.value.copy(c.fog); wu.uFogDensity.value = this.fog.density;
    }
    for (const m of cumulus) m.color.copy(c.cumulus);

    if (region) {
      for (const e of region.emissives) {
        const k = e.day * c.lightDay + e.dusk * c.lightDusk + e.night * c.lightNight;
        e.mat.emissive.copy(e.color).multiplyScalar(k);
      }
      for (const p of region.pointLights) p.light.intensity = p.night * c.lightNight + p.dusk * c.lightDusk + p.day * c.lightDay;
    }
  }
}
