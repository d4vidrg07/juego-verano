import * as THREE from 'three';
import { RetroRenderer } from './engine/retroRenderer';
import { createSkyMaterial, createCumulus } from './shaders/skyShader';
import { createWaterMaterial, bakeDepthTexture } from './shaders/waterShader';
import { TimeOfDay, PRESETS } from './systems/timeOfDay';
import { PlayerController } from './systems/playerController';
import { Interactions } from './systems/interactables';
import { PS2AudioEngine, AmbienceState } from './audio/ps2AudioEngine';
import { HUD } from './ui/hud';
import { RegionManager, RegionModule, RegionContext } from './world/regionManager';
import { JapanCoast } from './world/regions/japanCoast';
import { EastAsiaHarbor } from './world/regions/eastAsiaHarbor';
import { MediterraneanIsland } from './world/regions/mediterraneanIsland';
import { FloridaSprings } from './world/regions/floridaSprings';
import { SeatSpot } from './world/worldTypes';

/* ------------------------------------------------------------------ escena base */
const canvas = document.getElementById('game') as HTMLCanvasElement;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1400);
const retro = new RetroRenderer(canvas, scene, camera);
const hud = new HUD();
const audio = new PS2AudioEngine();
const time = new TimeOfDay(scene);
const player = new PlayerController(camera, scene, canvas);
const interactions = new Interactions();

// Cielo y cúmulos escultóricos lejanos
const skyMat = createSkyMaterial();
const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), skyMat);
sky.frustumCulled = false; sky.renderOrder = -10;
scene.add(sky);
const cloudGroup = new THREE.Group(); scene.add(cloudGroup);
const cumulusMats: THREE.MeshBasicMaterial[] = [];
{
  let s = 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  // Anillo bajo de cúmulos grandes y otro alto de cúmulos más pequeños
  for (let i = 0; i < 26; i++) {
    const low = i < 16;
    const c = createCumulus(rnd);
    const a = (i / (low ? 16 : 10)) * Math.PI * 2 + rnd() * 0.3;
    const r = low ? 760 + rnd() * 120 : 700 + rnd() * 100;
    const wdt = low ? 300 + rnd() * 240 : 150 + rnd() * 120;
    const y = low ? 6 + rnd() * 40 + wdt * 0.12 : 150 + rnd() * 120;
    c.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
    c.scale.set(rnd() < 0.5 ? wdt : -wdt, wdt, 1);
    c.lookAt(0, y, 0);
    cloudGroup.add(c);
    cumulusMats.push(c.userData.mat as THREE.MeshBasicMaterial);
  }
}

/* ------------------------------------------------------------------ regiones */
let water: THREE.Mesh | null = null;
let waterMat: THREE.ShaderMaterial | null = null;
let ferryOpen = false;

const ctx: RegionContext = {
  scene, camera, player: { position: player.position },
  sfx: (name) => audio.sfx(name),
  toast: (m) => hud.toast(m),
  sit: (seat: SeatSpot) => { player.sit(seat); hud.toast('Contemplando… (muévete para levantarte)'); },
  openFerry: () => openFerry(),
};
const regions = new RegionManager([
  () => new JapanCoast(), () => new EastAsiaHarbor(), () => new MediterraneanIsland(), () => new FloridaSprings(),
], ctx);

function loadRegion(i: number) {
  if (water) { water.geometry.dispose(); waterMat?.uniforms.uDepthTex.value.dispose(); waterMat?.dispose(); scene.remove(water); }
  const r = regions.load(i);
  const wb = r.waterBounds;
  const depth = bakeDepthTexture((x, z) => r.bakeHeight(x, z), wb, 384);
  waterMat = createWaterMaterial(depth, wb);
  water = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800, 180, 180).rotateX(-Math.PI / 2), waterMat);
  water.renderOrder = 1;
  water.frustumCulled = false;
  scene.add(water);
  player.teleport(r.spawn, r.spawnYaw);
  return r;
}
let region: RegionModule = loadRegion(0);

function openFerry() {
  ferryOpen = true;
  document.exitPointerLock?.();
  hud.showFerry(['Costa de Shonan (Japón)', 'Bahía oriental (Hong Kong / Taiwán)', 'Isla mediterránea (Cícladas)', 'Manantiales y Golfo de Florida'], region.id, travel);
}
function travel(i: number) {
  hud.hideFerry(); ferryOpen = false;
  if (i === region.id) return;
  audio.sfx('horn');
  hud.fade(true, '⛴  Navegando en el ferry verde y blanco…');
  setTimeout(() => {
    region = loadRegion(i);
    setTimeout(() => { hud.fade(false); hud.toast(region.name, 3000); }, 300);
  }, 1100);
}

/* ------------------------------------------------------------------ entrada */
let started = false;
hud.start.addEventListener('click', () => {
  started = true; hud.start.style.display = 'none'; hud.showControls();
  audio.start();
  lockPointer();
  hud.toast('Región 1 — Costa de Shonan', 3000);
});
canvas.addEventListener('click', () => { if (started && !ferryOpen && !hud.albumOpen) lockPointer(); });
function lockPointer() {
  // El ratón puede no bloquearse (iframe o navegador): se sigue pudiendo girar arrastrando
  try { const r = canvas.requestPointerLock?.() as unknown as Promise<void> | undefined; r?.catch?.(() => {}); } catch { /* sin pointer lock */ }
}

function capturePostcard() {
  const pc = interactions.matchPostcard(region, camera, player.position);
  audio.sfx('shutter');
  retro.capture((img) => {
    hud.flash();
    if (pc) {
      const isNew = !interactions.album[pc.id];
      interactions.save(pc.id, img);
      hud.toast(isNew ? `📮 ¡Nueva postal! «${pc.name}»` : `📮 Postal actualizada: «${pc.name}»`);
      if (isNew) audio.sfx('chime');
    } else {
      interactions.save('free-' + region.id + '-' + (Date.now() % 100000), img);
      hud.toast('📷 Foto guardada en el álbum');
    }
  });
}

function renderAlbum() {
  const names = ['Costa de Shonan', 'Bahía oriental', 'Isla mediterránea', 'Florida'];
  const all: { name: string; img?: string; region: string }[] = [];
  POSTCARD_NAMES.forEach((list, i) => list.forEach((p) => all.push({ name: p.name, img: interactions.album[p.id], region: names[i] })));
  Object.keys(interactions.album).filter((k) => k.startsWith('free-')).slice(-8).forEach((k) => all.push({ name: 'Foto libre', img: interactions.album[k], region: names[Number(k.split('-')[1])] ?? '' }));
  hud.renderAlbum(all);
}
const POSTCARD_NAMES: { id: string; name: string }[][] = [
  [{ id: 'jp-station', name: 'Apeadero junto a la playa' }, { id: 'jp-konbini', name: 'Konbini de noche' }, { id: 'jp-festival', name: 'Natsumatsuri en el santuario' }, { id: 'jp-road', name: 'Carretera litoral' }, { id: 'jp-washitsu', name: 'Washitsu con sandía' }],
  [{ id: 'hk-ferry', name: 'Terminal del ferry' }, { id: 'hk-seafood', name: 'Marisquería con farolillos' }, { id: 'hk-street', name: 'Calle tong lau hacia el mar' }, { id: 'hk-temple', name: 'Templo y baniano' }, { id: 'hk-cove', name: 'Cala del socorrista' }],
  [{ id: 'med-turtle', name: 'Cala con tortuga marina' }, { id: 'med-terrace', name: 'Terraza sobre el acantilado' }, { id: 'med-harbor', name: 'Puerto de barcas de colores' }, { id: 'med-fountain', name: 'Plaza de la fuente' }, { id: 'med-lighthouse', name: 'Bahía desde el faro' }],
  [{ id: 'fl-spring', name: 'Manantial con cachorro' }, { id: 'fl-bait', name: 'Tienda de cebo' }, { id: 'fl-motel', name: 'Piscina del motel' }, { id: 'fl-cabins', name: 'Casas sobre pilotes' }, { id: 'fl-pier', name: 'Muelle de pelícanos' }],
];

window.addEventListener('keydown', (e) => {
  if (!started) return;
  if (ferryOpen) {
    if (e.code === 'Escape') { hud.hideFerry(); ferryOpen = false; }
    const n = Number(e.key);
    if (n >= 1 && n <= regions.count) travel(n - 1);
    return;
  }
  if (e.code === 'Tab') { e.preventDefault(); if (!hud.albumOpen) { renderAlbum(); document.exitPointerLock?.(); } hud.toggleAlbum(); return; }
  if (hud.albumOpen) { if (e.code === 'Escape') hud.toggleAlbum(false); return; }
  switch (e.code) {
    case 'KeyE': if (interactions.current) interactions.current.action(); break;
    case 'KeyV': hud.toast('Cámara: ' + player.toggleView()); break;
    case 'KeyT': hud.toast('🕒 ' + time.cycle()); break;
    case 'KeyP': hud.toast('Resolución: ' + retro.cycleMode(camera)); break;
    case 'KeyM': hud.toast(audio.toggleMute() ? '🔇 Sonido desactivado' : '🔊 Sonido activado'); break;
    case 'KeyH': hud.toggleControls(); break;
    case 'KeyC': capturePostcard(); break;
    case 'Digit1': case 'Digit2': case 'Digit3': case 'Digit4': case 'Digit5': {
      const pc = region.postcards[Number(e.key) - 1];
      if (pc) {
        player.setPostcard(pc);
        // Ciertas postales piden su momento del día
        if (pc.id === 'jp-konbini' && time.index !== 2) time.set(2);
        if (pc.id === 'jp-festival' && time.index !== 1) time.set(1);
        hud.toast(`📮 ${pc.name} — pulsa C para fotografiarla`);
      }
      break;
    }
  }
});
window.addEventListener('resize', () => retro.resize(camera));

/* ------------------------------------------------------------------ bucle principal */
const clock = new THREE.Clock();
let elapsed = 0;
const amb: AmbienceState = { sea: 0, day: 1, dusk: 0, night: 0, hum: 0, furin: 0, fan: 0, train: 0, fountain: 0, sprinkler: 0, gulls: 0, frogs: 0, ac: 0, engine: 0, bubbles: 0, festival: 0, region: 'japan' };
player.onStep = (s) => audio.footstep(s);
player.onSplash = () => audio.sfx('splash');
player.onLand = () => audio.sfx('land');

function seaProximity(r: RegionModule, p: THREE.Vector3) {
  let wet = 0;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    for (const d of [8, 20]) if (r.terrainHeight(p.x + Math.cos(a) * d, p.z + Math.sin(a) * d) < 0) wet += d === 8 ? 1.4 : 0.6;
  }
  return Math.min(1, wet / 12);
}

let hudTimer = 0;
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;
  if (started && !ferryOpen && !hud.albumOpen) player.update(dt, region, elapsed);
  else if (!started) {
    // Cámara de presentación orbitando el apeadero
    const a = elapsed * 0.05;
    camera.position.set(-2 + Math.cos(a) * 26, 14, -66 + Math.sin(a) * 26);
    camera.lookAt(6, 2, -70);
  }
  region.update(dt, elapsed);
  sky.position.copy(camera.position);
  cloudGroup.position.set(camera.position.x, 0, camera.position.z);
  cloudGroup.rotation.y = elapsed * 0.0015;
  skyMat.uniforms.uTime.value = elapsed;
  const waters = [...(waterMat ? [waterMat] : []), ...region.waterMats];
  for (const w of waters) w.uniforms.uTime.value = elapsed;
  if (water) water.position.set(Math.round(camera.position.x / 10) * 10, 0, Math.round(camera.position.z / 10) * 10);
  time.update(dt, player.position, region, skyMat, waters, cumulusMats);
  // El resplandor veraniego es fuerte de día; de noche se contiene para que los neones no se quemen
  retro.bloom.strength = 0.3 + 0.3 * time.cur.lightDay + 0.12 * time.cur.lightDusk;
  retro.bloom.threshold = 0.74 + 0.12 * time.cur.lightNight;

  // Interacciones de proximidad
  const near = started && !player.seat ? interactions.nearest(region, player.position) : null;
  player.eRotates = !near;
  hud.showPrompt(near && !ferryOpen && !hud.albumOpen ? near.label : null);

  // Mezcla de audio ambiental
  hudTimer -= dt;
  if (hudTimer <= 0) {
    hudTimer = 0.25;
    const p = player.position, c = time.cur;
    amb.sea = seaProximity(region, p);
    amb.day = c.lightDay; amb.dusk = c.lightDusk; amb.night = c.lightNight; amb.region = region.ambience;
    const kinds: (keyof AmbienceState)[] = ['hum', 'furin', 'fan', 'fountain', 'sprinkler', 'gulls', 'frogs', 'ac', 'engine', 'bubbles'];
    for (const k of kinds) (amb as unknown as Record<string, number>)[k] = 0;
    for (const s of region.sounds) {
      if (s.radius <= 0) continue;
      const v = Math.max(0, 1 - p.distanceTo(s.pos) / s.radius);
      const key = s.kind as keyof AmbienceState;
      (amb as unknown as Record<string, number>)[key] = Math.max((amb as unknown as Record<string, number>)[key] as number, v);
    }
    if (region instanceof JapanCoast) {
      amb.train = Math.min(1, region.trainSpeed / 10) * Math.max(0, 1 - p.distanceTo(region.trainPos) / 70);
      amb.festival = Math.max(0, 1 - p.distanceTo(region.festivalCenter) / 30);
      amb.gulls = amb.sea * 0.6;
    } else { amb.train = 0; amb.festival = 0; amb.gulls = Math.max(amb.gulls, amb.sea * 0.7); }
    audio.update(amb);
    const zone = region.zoneName(p.x, p.z);
    hud.setZone(zone, '🕒 ' + PRESETS[time.index].name, player.swimming ? 'nadando' : player.seat ? 'sentado' : '');
    const got = Object.keys(interactions.album).filter((k) => !k.startsWith('free-')).length;
    hud.setStats(started ? `📮 ${got}/20 postales` : '');
  }
  retro.render(dt);
}
frame();

// Acceso de depuración desde la consola
(window as unknown as Record<string, unknown>).__game = { player, time, regions, travel, get region() { return region; }, camera, retro };
