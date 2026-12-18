import * as THREE from 'three';
import { RegionModule } from '../world/regionManager';
import { Collider, Postcard, SeatSpot, Surface, colliderTop } from '../world/worldTypes';

const WALK = 3.8, RUN = 6.5, SWIM = 3.0, GRAVITY = -18, JUMP = 6.2, RADIUS = 0.35, HEIGHT = 1.7;
const WATER_LEVEL = 0, SWIM_DEPTH = -1.25;

type CamMode = 'third' | 'first';

/** Textura de cara pintada a mano (ojos grandes estilo PS2, centrada en la parte frontal de la esfera). */
function faceTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f1c39c'; g.fillRect(0, 0, 512, 256);
  // rubor suave
  const cx = 128;
  for (const s of [-1, 1]) {
    const gr = g.createRadialGradient(cx + s * 46, 150, 0, cx + s * 46, 150, 22);
    gr.addColorStop(0, 'rgba(240,120,110,0.35)'); gr.addColorStop(1, 'rgba(240,120,110,0)');
    g.fillStyle = gr; g.fillRect(cx + s * 46 - 24, 126, 48, 48);
    // ojo: blanco, iris, pupila y brillos
    const ex = cx + s * 26, ey = 118;
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(ex, ey, 13, 17, 0, 0, Math.PI * 2); g.fill();
    const ir = g.createLinearGradient(0, ey - 15, 0, ey + 15);
    ir.addColorStop(0, '#1d3f7a'); ir.addColorStop(1, '#4fa3e8');
    g.fillStyle = ir; g.beginPath(); g.ellipse(ex + s * 1, ey + 2, 9.5, 14, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0b1424'; g.beginPath(); g.ellipse(ex + s * 1, ey + 3, 4.5, 7, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ffffff'; g.beginPath(); g.arc(ex - 3, ey - 5, 3.6, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(ex + 4, ey + 7, 1.6, 0, Math.PI * 2); g.fill();
    // párpado superior y ceja
    g.strokeStyle = '#2a1a12'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.ellipse(ex, ey, 13.5, 17.5, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.lineWidth = 3.5; g.beginPath(); g.moveTo(ex - s * 12, ey - 28); g.quadraticCurveTo(ex, ey - 33, ex + s * 12, ey - 27); g.stroke();
  }
  // nariz y boca sonriente
  g.strokeStyle = 'rgba(160,90,60,0.6)'; g.lineWidth = 2.5;
  g.beginPath(); g.moveTo(cx, 138); g.lineTo(cx - 2, 146); g.stroke();
  g.strokeStyle = '#8a3a2a'; g.lineWidth = 3;
  g.beginPath(); g.arc(cx, 152, 10, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

/** Camiseta pintada a mano para la UV de un torno (u alrededor, empezando por delante; v de abajo arriba). */
function shirtTexture() {
  const W = 512, H = 256;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  // azul cielo con degradado de luz (arriba más claro) y oclusión en la cintura
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, '#9fd6ff'); gr.addColorStop(0.5, '#62b4f0'); gr.addColorStop(1, '#3a86cc');
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // franja blanca sobre los hombros (parte alta del torno = v alta = y baja del lienzo)
  g.fillStyle = '#f6fbff'; g.fillRect(0, 22, W, 20);
  g.fillStyle = 'rgba(60,110,170,0.35)'; g.fillRect(0, 42, W, 2); g.fillRect(0, 21, W, 1.5);
  // cuello redondo azul marino con ribete
  g.fillStyle = '#2a5a9a'; g.fillRect(0, 0, W, 12);
  g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(0, 12, W, 1.5);
  // costuras laterales (u = 0.25 y 0.75) con puntadas
  g.strokeStyle = 'rgba(30,70,130,0.55)'; g.lineWidth = 2;
  for (const u of [0.25, 0.75]) { g.beginPath(); g.moveTo(W * u, 44); g.lineTo(W * u, H); g.stroke(); }
  g.setLineDash([4, 4]); g.strokeStyle = 'rgba(230,245,255,0.5)'; g.lineWidth = 1;
  for (const u of [0.25, 0.75]) { g.beginPath(); g.moveTo(W * u + 3, 44); g.lineTo(W * u + 3, H); g.stroke(); }
  g.beginPath(); g.moveTo(0, H - 12); g.lineTo(W, H - 12); g.stroke(); g.setLineDash([]);
  // pliegues pintados: sombras suaves en diagonal desde los costados hacia la cintura
  const fold = (x: number, y: number, dx: number, dy: number, w: number, dark: boolean) => {
    g.strokeStyle = dark ? 'rgba(25,70,140,0.28)' : 'rgba(230,248,255,0.3)'; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + dx * 0.6, y + dy * 0.4, x + dx, y + dy); g.stroke();
  };
  for (const cx of [0, W / 2]) {
    fold(cx + 90, 150, 30, 80, 7, true); fold(cx + 96, 146, 30, 80, 3, false);
    fold(cx + 160, 140, -30, 90, 6, true); fold(cx + 154, 136, -30, 90, 3, false);
    fold(cx + 40, 110, 20, 60, 5, true);
  }
  // pequeño estampado: ola blanca en el pecho (u = 0 → centro de la imagen en x=0 y x=W)
  for (const x0 of [0, W]) {
    g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x0 - 28, 104); g.bezierCurveTo(x0 - 14, 80, x0 + 8, 82, x0 + 10, 98); g.bezierCurveTo(x0 + 2, 92, x0 - 8, 96, x0 - 4, 106); g.stroke();
    g.beginPath(); g.moveTo(x0 - 30, 116); g.quadraticCurveTo(x0, 108, x0 + 30, 116); g.stroke();
  }
  // dobladillo inferior más oscuro
  g.fillStyle = 'rgba(20,60,120,0.35)'; g.fillRect(0, H - 10, W, 10);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.wrapS = THREE.RepeatWrapping;
  return t;
}

/** Manga corta con franja blanca en el hombro. */
function sleeveTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#9fd6ff'); gr.addColorStop(1, '#4a98dc');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#f6fbff'; g.fillRect(0, 10, 128, 30);
  g.fillStyle = '#2a5a9a'; g.fillRect(0, 112, 128, 16);
  g.strokeStyle = 'rgba(25,70,140,0.3)'; g.lineWidth = 5; g.beginPath(); g.moveTo(40, 60); g.lineTo(60, 108); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Pantalón corto oscuro con costuras, bolsillo y cordón. */
function shortsTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#34405a'); gr.addColorStop(1, '#1e2638');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#151a28'; g.fillRect(0, 0, 256, 16);                 // cinturilla
  g.setLineDash([3, 3]); g.strokeStyle = 'rgba(160,180,220,0.45)'; g.lineWidth = 1;
  for (const u of [64, 192]) { g.beginPath(); g.moveTo(u, 16); g.lineTo(u, 128); g.stroke(); }
  g.beginPath(); g.moveTo(0, 118); g.lineTo(256, 118); g.stroke(); g.setLineDash([]);
  g.strokeStyle = 'rgba(10,14,24,0.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(40, 22); g.quadraticCurveTo(52, 50, 64, 52); g.stroke();
  g.strokeStyle = 'rgba(120,140,190,0.25)'; g.lineWidth = 6; g.beginPath(); g.moveTo(100, 40); g.lineTo(120, 110); g.stroke();
  // franja lateral azul cielo
  g.fillStyle = '#62b4f0'; g.fillRect(60, 16, 8, 112); g.fillRect(188, 16, 8, 112);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Pernera: tela lisa con dobladillo y una franja azul cielo solo en u = 0.25 (se orienta hacia fuera). */
function shortsLegTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#303c56'); gr.addColorStop(1, '#1e2638');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  g.setLineDash([3, 3]); g.strokeStyle = 'rgba(160,180,220,0.45)'; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, 112); g.lineTo(256, 112); g.stroke(); g.setLineDash([]);
  g.strokeStyle = 'rgba(120,140,190,0.22)'; g.lineWidth = 6; g.beginPath(); g.moveTo(150, 30); g.lineTo(170, 100); g.stroke(); // pliegue
  g.fillStyle = '#62b4f0'; g.fillRect(60, 0, 8, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Zapatilla roja con cordones blancos, logotipo curvo y costuras. */
function shoeTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#ff5a48'); gr.addColorStop(1, '#b8201a');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 128);
  // puntera blanca (u≈0.25 → frente cuando la esfera mira +z)
  g.fillStyle = '#f4f4f0'; g.beginPath(); g.ellipse(64, 100, 50, 40, 0, 0, Math.PI * 2); g.fill();
  // cordones
  g.strokeStyle = '#ffffff'; g.lineWidth = 4;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(50, 20 + i * 12); g.lineTo(78, 26 + i * 12); g.stroke(); }
  // curva lateral blanca
  g.lineWidth = 6; g.beginPath(); g.moveTo(110, 80); g.quadraticCurveTo(150, 100, 200, 60); g.stroke();
  g.setLineDash([3, 3]); g.strokeStyle = 'rgba(80,10,10,0.6)'; g.lineWidth = 1.2;
  g.beginPath(); g.moveTo(0, 112); g.lineTo(256, 112); g.stroke(); g.setLineDash([]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Sombra ovalada suave bajo los pies (sustituye a la sombra dura del personaje). */
function blobShadow() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(20,24,48,0.62)'); gr.addColorStop(0.55, 'rgba(20,24,48,0.32)'); gr.addColorStop(1, 'rgba(20,24,48,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.75).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, fog: true }));
  m.renderOrder = 2;
  return m;
}

/** Torno de 10 lados a partir de un perfil [radio, altura]. */
function lathe(profile: [number, number][], segs = 10, phiStart = 0) {
  // las normales salen hacia fuera solo si el perfil va de abajo arriba
  const pts = profile[0][1] > profile[profile.length - 1][1] ? [...profile].reverse() : profile;
  return new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), segs, phiStart);
}

/** Protagonista original de verano: modelo estilizado de polígonos medios al estilo PS2. */
function buildCharacter() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const lam = (c: string, map?: THREE.Texture, flat = false) => new THREE.MeshLambertMaterial({ color: c, map: map ?? null, flatShading: flat });
  const skin = lam('#f3c6a0'), shirt = lam('#ffffff', shirtTexture()), sleeve = lam('#ffffff', sleeveTexture());
  const shorts = new THREE.MeshLambertMaterial({ color: '#ffffff', map: shortsTexture(), side: THREE.DoubleSide }),
    shortsLeg = new THREE.MeshLambertMaterial({ color: '#ffffff', map: shortsLegTexture(), side: THREE.DoubleSide }), hair = lam('#5a3420', undefined, true), hairHi = lam('#7a4a2a', undefined, true), hairSoft = lam('#ffffff', hairTexture());
  const shoe = lam('#ffffff', shoeTexture()), sole = lam('#f6f6f2'), soleLine = lam('#c8202a'), sock = lam('#f8f8f8'), band = lam('#dde5ee');
  const mk = (geo: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D, x: number, y: number, z: number) => {
    const mesh = new THREE.Mesh(geo, m); mesh.position.set(x, y, z); mesh.castShadow = false; mesh.receiveShadow = true; parent.add(mesh); return mesh;
  };
  const legs: THREE.Group[] = [], arms: THREE.Group[] = [], shins: THREE.Group[] = [], forearms: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    /* ---- pierna: muslo, rodilla, gemelo, tobillo ---- */
    const leg = new THREE.Group(); leg.position.set(0.105 * s, 0.68, 0); body.add(leg);
    mk(lathe([[0.0, -0.3], [0.068, -0.3], [0.076, -0.22], [0.084, -0.1], [0.086, 0.0], [0.0, 0.02]]), skin, leg, 0, 0, 0);
    // pernera acampanada con dobladillo
    mk(lathe([[0.112, 0.06], [0.118, -0.02], [0.128, -0.14], [0.142, -0.25], [0.136, -0.265], [0.12, -0.25]], 12, s < 0 ? Math.PI : 0), shortsLeg, leg, 0, 0, 0)
      .scale.set(1, 1, 1.3);
    const shin = new THREE.Group(); shin.position.set(0, -0.29, 0); leg.add(shin);
    mk(lathe([[0.0, -0.27], [0.044, -0.27], [0.05, -0.22], [0.066, -0.12], [0.06, -0.03], [0.064, 0.02], [0.0, 0.03]]), skin, shin, 0, 0, 0);
    mk(lathe([[0.052, -0.3], [0.052, -0.24], [0.047, -0.23]]), sock, shin, 0, 0, 0);
    // zapatilla grande: empeine redondeado + suela blanca extruida + línea roja
    const upper = mk(new THREE.SphereGeometry(0.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), shoe, shin, 0, -0.33, 0.04);
    upper.scale.set(0.95, 0.95, 1.6);
    mk(lathe([[0.0, 0.0], [0.07, 0.0], [0.072, 0.07], [0.06, 0.1]], 10), shoe, shin, 0, -0.33, -0.05);
    const outline = new THREE.Shape();
    outline.moveTo(-0.075, -0.1); outline.quadraticCurveTo(-0.09, 0.05, -0.07, 0.17); outline.quadraticCurveTo(0, 0.24, 0.07, 0.17);
    outline.quadraticCurveTo(0.09, 0.05, 0.075, -0.1); outline.quadraticCurveTo(0, -0.15, -0.075, -0.1);
    const soleGeo = new THREE.ExtrudeGeometry(outline, { depth: 0.045, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 8 });
    soleGeo.rotateX(Math.PI / 2);
    mk(soleGeo, sole, shin, 0, -0.33, 0.0);
    const stripeGeo = new THREE.ExtrudeGeometry(outline, { depth: 0.008, bevelEnabled: false, curveSegments: 8 }); stripeGeo.rotateX(Math.PI / 2); stripeGeo.scale(1.08, 1, 1.05);
    mk(stripeGeo, soleLine, shin, 0, -0.348, 0.0);
    legs.push(leg); shins.push(shin);

    /* ---- brazo: hombro, bíceps, codo, antebrazo, muñeca y mano esculpida ---- */
    const arm = new THREE.Group(); arm.position.set(0.235 * s, 1.0, 0); body.add(arm);
    mk(new THREE.SphereGeometry(0.075, 10, 8), band, arm, 0, 0, 0); // franja blanca del hombro
    mk(lathe([[0.072, 0.02], [0.08, -0.06], [0.086, -0.15], [0.078, -0.16]], 10), sleeve, arm, 0, 0, 0);
    mk(lathe([[0.0, -0.24], [0.04, -0.24], [0.048, -0.17], [0.054, -0.08], [0.056, 0.0], [0.0, 0.02]]), skin, arm, 0, 0, 0);
    const fore = new THREE.Group(); fore.position.set(0, -0.23, 0); arm.add(fore);
    mk(lathe([[0.0, -0.22], [0.033, -0.22], [0.036, -0.19], [0.046, -0.1], [0.044, -0.02], [0.04, 0.02], [0.0, 0.03]]), skin, fore, 0, 0, 0);
    mk(lathe([[0.038, -0.2], [0.04, -0.16], [0.037, -0.155]]), band, fore, 0, 0, 0); // muñequera
    const hand = new THREE.Group(); hand.position.set(0, -0.25, 0.005); fore.add(hand);
    const palm = mk(new THREE.SphereGeometry(0.045, 10, 8), skin, hand, 0, 0, 0); palm.scale.set(0.7, 1.05, 1.05);
    const fingers = mk(new THREE.CapsuleGeometry(0.03, 0.045, 3, 8), skin, hand, -0.004 * s, -0.055, 0.008); fingers.scale.set(0.75, 1, 1.3); fingers.rotation.x = 0.25;
    const thumb = mk(new THREE.CapsuleGeometry(0.014, 0.035, 3, 6), skin, hand, -0.012 * s, -0.012, 0.042); thumb.rotation.set(0.6, 0, 0.5 * s);
    arm.rotation.z = 0.08 * s;
    arms.push(arm); forearms.push(fore);
  }
  /* ---- torso cónico con cintura marcada ---- */
  const torso = mk(lathe([
    [0.0, 0.68], [0.15, 0.68], [0.15, 0.74], [0.17, 0.84], [0.198, 0.93], [0.205, 0.98], [0.17, 1.03], [0.1, 1.06], [0.075, 1.07], [0.0, 1.07],
  ], 14, Math.PI), shirt, body, 0, 0, 0);
  torso.scale.set(1, 1, 0.74);
  (shirt.map as THREE.Texture).offset.x = 0.5;
  // cadera / cintura del pantalón
  // cadera del pantalón: una sola pieza desde la cintura hasta la entrepierna
  mk(lathe([[0.0, 0.55], [0.1, 0.552], [0.15, 0.575], [0.168, 0.62], [0.168, 0.67], [0.16, 0.735], [0.0, 0.74]], 16), shorts, body, 0, 0, 0).scale.set(1, 1, 0.62);
  /* ---- cuello y cabeza ---- */
  const head = new THREE.Group(); head.position.set(0, 1.06, 0); body.add(head);
  mk(lathe([[0.0, -0.02], [0.058, -0.02], [0.052, 0.06], [0.056, 0.11], [0.0, 0.12]], 10), skin, head, 0, 0, 0);
  const face = mk(new THREE.SphereGeometry(0.23, 24, 18), lam('#ffffff', faceTexture()), head, 0, 0.27, 0.0);
  face.scale.set(0.98, 1.06, 0.98);
  // mandíbula: un poco de barbilla
  const chin = mk(new THREE.SphereGeometry(0.12, 12, 8), skin, head, 0, 0.16, 0.09); chin.scale.set(1.15, 0.7, 0.9);
  for (const s of [-1, 1]) mk(new THREE.SphereGeometry(0.045, 8, 6), skin, head, 0.225 * s, 0.25, -0.01).scale.set(0.5, 1, 0.8); // orejas
  /* ---- pelo: casquete facetado + mechones angulares superpuestos ---- */
  const cap = mk(new THREE.SphereGeometry(0.245, 18, 12), hairSoft, head, 0, 0.31, -0.035);
  cap.scale.set(1.0, 0.9, 1.03);
  // coronilla: tapa la parte alta de la cabeza que asomaba entre los mechones
  const crown = mk(new THREE.SphereGeometry(0.17, 14, 10), hairSoft, head, 0, 0.43, 0.0); crown.scale.set(1.15, 0.85, 1.15);
  // nuca cubierta de pelo
  const nape = mk(new THREE.SphereGeometry(0.2, 14, 10), hairSoft, head, 0, 0.24, -0.075); nape.scale.set(1.12, 0.95, 0.95);
  const strand = (len: number, w: number) => {
    // mechón de 4 caras aplanado (como en los modelos de la época)
    const g = new THREE.ConeGeometry(w * 0.8, len * 0.72, 4, 1); g.translate(0, len * 0.36, 0); g.scale(1, 1, 0.42); return g;
  };
  const strands: [number, number, number, number, number, number, number, number][] = [
    // x, y, z, rotX, rotY, rotZ, largo, ancho
    [0.2, 0.24, -0.01, -0.2, 0, -2.6, 0.12, 0.055], [-0.2, 0.24, -0.01, -0.2, 0, 2.6, 0.12, 0.055], // patillas
    // flequillo hacia delante y abajo, en capas
    // flequillo: mechones que caen sobre la frente, de lado a lado
    [0.1, 0.5, 0.13, 2.45, 0, 0.35, 0.26, 0.085], [-0.09, 0.51, 0.14, 2.5, 0, -0.3, 0.25, 0.085], [0.0, 0.52, 0.14, 2.35, 0, 0.1, 0.27, 0.09],
    [0.17, 0.46, 0.1, 2.55, 0, 0.7, 0.22, 0.07], [-0.17, 0.46, 0.1, 2.55, 0, -0.7, 0.22, 0.07],
    [0.05, 0.56, 0.0, -0.3, 0, -0.2, 0.18, 0.07], [-0.06, 0.56, -0.01, -0.35, 0, 0.3, 0.17, 0.07],
  ];
  // Capas de mechones hacia atrás, superpuestas como tejas (de arriba a la nuca)
  const rows: [number, number, number, number, number][] = [[0.55, -0.05, -1.75, 0.3, 3], [0.47, -0.14, -2.25, 0.3, 5], [0.37, -0.2, -2.6, 0.27, 5], [0.26, -0.22, -2.85, 0.21, 4]];
  for (const [y, z, rx, len, n] of rows) for (let k = 0; k < n; k++) {
    const t = n === 1 ? 0 : k / (n - 1) - 0.5;
    strands.push([t * 0.34, y, z + Math.abs(t) * 0.06, rx, t * 0.5, -t * 1.5, len * (1 - Math.abs(t) * 0.35), 0.09]);
  }
  strands.forEach(([x, y, z, rx, ry, rz, len, w], i) => {
    const m = mk(strand(len, w), i % 4 === 0 ? hairHi : hair, head, x, y, z);
    m.rotation.set(rx, ry, rz, 'YXZ');
  });
  return { root, body, legs, arms, head, torso, shins, forearms };
}

function hairTexture() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#5a3420'; g.fillRect(0, 0, 128, 128);
  // brillo anular (anillo de luz típico del pelo pintado)
  const gr = g.createLinearGradient(0, 18, 0, 52);
  gr.addColorStop(0, 'rgba(160,100,60,0)'); gr.addColorStop(0.5, 'rgba(170,112,66,0.85)'); gr.addColorStop(1, 'rgba(160,100,60,0)');
  g.fillStyle = gr; g.fillRect(0, 18, 128, 34);
  for (let i = 0; i < 70; i++) {
    const x = (i * 37) % 128 + Math.sin(i) * 3;
    g.strokeStyle = i % 3 ? 'rgba(40,20,10,0.45)' : 'rgba(150,95,55,0.5)'; g.lineWidth = 1 + (i % 2);
    g.beginPath(); g.moveTo(x, 0); g.quadraticCurveTo(x + 4, 64, x - 2, 128); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping;
  return t;
}

export class PlayerController {
  position = new THREE.Vector3();
  velocity = new THREE.Vector3();
  yaw = 0;           // orientación del personaje
  camYaw = 0; camPitch = 0.2;
  camDist = 3.9;
  mode: CamMode = 'third';
  grounded = true; swimming = false;
  surface: Surface = 'concrete';
  postcard: Postcard | null = null;
  seat: SeatSpot | null = null;
  char = buildCharacter();
  blob = blobShadow();
  private groundH = 0;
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
    scene.add(this.char.root, this.blob);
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
    if (this.mode === 'first') { this.camYaw = this.yaw + Math.PI; this.camPitch = 0; } else this.camPitch = 0.2;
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
    this.groundH = ground.h;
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
    // sombra ovalada pegada al suelo; se encoge y aclara al saltar
    const air = Math.max(0, this.position.y - this.groundH);
    this.blob.visible = c.root.visible && !this.swimming;
    this.blob.position.set(this.position.x, this.groundH + 0.025, this.position.z);
    this.blob.rotation.y = this.yaw;
    const bs = Math.max(0.4, 1 - air * 0.35); this.blob.scale.set(bs, 1, bs);
    (this.blob.material as THREE.MeshBasicMaterial).opacity = Math.max(0.25, 1 - air * 0.4);
    c.shins.forEach((sh) => { sh.rotation.x = 0; }); c.forearms.forEach((f) => { f.rotation.x = -0.25; });
    const sp = speed / WALK;
    if (sitting) {
      c.legs.forEach((l) => { l.rotation.x = -1.45; }); c.shins.forEach((sh) => { sh.rotation.x = 1.35; });
      c.arms.forEach((a, i) => { a.rotation.x = -0.5; a.rotation.z = i ? 0.1 : -0.1; });
      c.body.position.y = -0.58; c.body.rotation.z = 0;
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
    // rodilla que se dobla al llevar la pierna atrás y codo flexionado al correr
    c.shins[0].rotation.x = Math.max(0, -s) * amp * 1.3 + 0.05; c.shins[1].rotation.x = Math.max(0, s) * amp * 1.3 + 0.05;
    c.forearms.forEach((f) => { f.rotation.x = -0.25 - Math.min(1, sp) * 0.7; });
    if (this.swimming) { c.arms[0].rotation.x = -2.4 + s * 0.8; c.arms[1].rotation.x = -2.4 - s * 0.8; }
    c.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.07; });
    if (!this.grounded && !this.swimming) { c.legs[0].rotation.x = -0.5; c.legs[1].rotation.x = 0.3; c.arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * 0.55; a.rotation.x = -0.35; }); c.forearms.forEach((f) => { f.rotation.x = -0.6; }); c.shins[0].rotation.x = 0.7; c.shins[1].rotation.x = 0.25; }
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
    let wantPos: THREE.Vector3, wantLook: THREE.Vector3, fov = 54;
    if (this.postcard) {
      wantPos = this.postcard.camPos; wantLook = this.postcard.look; fov = this.postcard.fov ?? 55;
    } else if (this.seat) {
      wantPos = this.seat.camPos; wantLook = this.seat.look; fov = 55;
    } else if (this.mode === 'first') {
      const hs = Math.hypot(this.velocity.x, this.velocity.z);
      const bob = this.grounded ? Math.sin(this.stepPhase * 2) * 0.035 * Math.min(1, hs / WALK) : 0;
      const eye = this.position.clone().add(new THREE.Vector3(0, (this.swimming ? 1.15 : 1.5) + bob, 0));
      cam.position.copy(eye);
      const look = new THREE.Vector3(Math.sin(this.camYaw + Math.PI) * Math.cos(this.camPitch), Math.sin(this.camPitch), Math.cos(this.camYaw + Math.PI) * Math.cos(this.camPitch));
      cam.lookAt(eye.clone().add(look));
      this.camPos.copy(cam.position); this.camLook.copy(eye.clone().add(look));
      cam.fov += (68 - cam.fov) * Math.min(1, dt * 5); cam.updateProjectionMatrix();
      return;
    } else {
      const target = this.position.clone().add(new THREE.Vector3(0, 1.25, 0));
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
