import * as THREE from 'three';

/** Cúpula de cielo: degradado reactivo, disco solar con halo, estrellas de 1 px y nubes FBM. */
export function createSkyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uTop: { value: new THREE.Color('#062BB5') },
      uHorizon: { value: new THREE.Color('#4DA6FF') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.6, 0.3).normalize() },
      uSunColor: { value: new THREE.Color('#fff8e8') },
      uSunSize: { value: 1 },
      uCloudLit: { value: new THREE.Color('#F5F9FF') },
      uCloudShade: { value: new THREE.Color('#6F92D6') },
      uStars: { value: 0 },
      uMoon: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main(){
        vDir = normalize(position);
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        gl_Position = p.xyww;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uTop; uniform vec3 uHorizon;
      uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uSunSize;
      uniform vec3 uCloudLit; uniform vec3 uCloudShade; uniform float uStars; uniform float uMoon;
      varying vec3 vDir;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1,311.7,74.7)))*43758.5453); }
      float hash2(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x), mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }
      void main(){
        vec3 d = normalize(vDir);
        float h = max(d.y, 0.0);
        vec3 col = mix(uHorizon, uTop, pow(h, 0.38));
        // Bruma blanquecina pegada al horizonte
        col = mix(col, mix(uHorizon, vec3(1.0), 0.35), (1.0 - smoothstep(0.0, 0.07, h)) * 0.6);
        if(d.y < 0.0) col = mix(uHorizon, uHorizon*0.8, clamp(-d.y*3.0,0.0,1.0));

        // Estrellas de un píxel
        if(uStars > 0.0 && d.y > 0.02){
          vec3 c = floor(d*340.0);
          float s = step(0.9975, hash(c));
          col += vec3(s) * uStars * (0.6 + 0.4*sin(uTime*2.0 + hash(c+1.0)*30.0));
        }

        // Sol / luna
        float sd = dot(d, normalize(uSunDir));
        float disc = smoothstep(0.9993 - 0.0006*uSunSize, 0.9996 - 0.0006*uSunSize, sd);
        col += uSunColor * (disc * 3.0 + pow(max(sd,0.0), 280.0)*0.9 + pow(max(sd,0.0), 9.0)*0.22*(1.0-uMoon) + pow(max(sd,0.0), 2.5)*0.12*(1.0-uMoon));

        // Nubes FBM: cumbres blancas, base azul grisácea
        if(d.y > 0.0){
          vec2 uv = d.xz / (d.y + 0.12) * 0.9 + vec2(uTime*0.004, uTime*0.0015);
          float n = fbm(uv*1.3);
          float dens = 0.75 * smoothstep(0.56, 0.8, n) * smoothstep(0.0, 0.18, d.y) * (1.0 - smoothstep(0.55, 0.95, d.y));
          float n2 = fbm(uv*1.3 + vec2(0.0, 0.09) + normalize(uSunDir).xz*0.05);
          float lit = clamp(0.55 + (n - n2)*5.0, 0.0, 1.0);
          vec3 cc = mix(uCloudShade, uCloudLit, lit);
          col = mix(col, cc, dens*0.92);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

/** Pinta en canvas un cúmulo de "coliflor" al estilo de los fondos pintados de PS2. */
function paintCumulus(seed: number, w = 512, h = 320) {
  let s = (seed * 9301 + 49297) % 233280 || 1;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d')!;
  const base = h * 0.84;
  type P = { x: number; y: number; r: number };
  const puffs: P[] = [];
  const n = 30 + Math.floor(rnd() * 10);
  const peak = 0.3 + rnd() * 0.4; // posición de la torre principal
  const towerH = 0.35 + rnd() * 0.3;
  for (let i = 0; i < n; i++) {
    const x = w * (0.14 + 0.72 * rnd());
    const dx = Math.abs(x / w - peak) / 0.55;
    const tower = Math.max(0, 1 - dx);
    const r = h * (0.07 + 0.17 * rnd() * (0.35 + tower));
    const y = Math.max(r * 1.08 + 3, base - r * 0.5 - rnd() * h * towerH * tower * 1.4);
    puffs.push({ x: Math.min(w - r - 3, Math.max(r + 3, x)), y, r });
  }
  // Fila de base: bolas bajas que forman la panza plana
  for (let x = w * 0.12; x < w * 0.88; x += h * 0.11) {
    const r = h * (0.08 + rnd() * 0.06);
    puffs.push({ x: Math.min(w - r - 3, Math.max(r + 3, x + rnd() * 12)), y: base - r * 0.55, r });
  }
  // Rizos pequeños en el contorno superior (coliflor)
  const big = puffs.slice();
  for (const p of big) for (let k = 0; k < 3; k++) {
    const a = -Math.PI * (0.15 + rnd() * 0.7);
    const r = p.r * (0.3 + rnd() * 0.25);
    const x = p.x + Math.cos(a) * p.r * 0.85, y = p.y + Math.sin(a) * p.r * 0.85;
    if (y - r > 3 && x - r > 3 && x + r < w - 3) puffs.push({ x, y, r });
  }
  puffs.sort((a, b) => a.y - b.y); // arriba (detrás) primero, abajo (delante) encima
  // 1) Silueta con sombra azulada (todas las bolas, algo mayores)
  g.filter = 'blur(1.5px)';
  for (const p of puffs) {
    const low = p.y / h;
    g.fillStyle = `rgb(${Math.round(150 - low * 30)},${Math.round(178 - low * 30)},${Math.round(228 - low * 18)})`;
    g.beginPath(); g.arc(p.x, p.y + p.r * 0.08, p.r * 1.02, 0, Math.PI * 2); g.fill();
  }
  // 2) Volumen iluminado desde arriba: cada bola con su luz desplazada hacia el sol
  g.filter = 'blur(1px)';
  for (const p of puffs) {
    const gr = g.createRadialGradient(p.x - p.r * 0.3, p.y - p.r * 0.55, p.r * 0.05, p.x - p.r * 0.12, p.y - p.r * 0.25, p.r * 0.92);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.5, 'rgba(248,251,255,0.97)');
    gr.addColorStop(0.8, 'rgba(214,226,248,0.7)');
    gr.addColorStop(1, 'rgba(180,200,240,0)');
    g.fillStyle = gr;
    g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
  }
  g.filter = 'none';
  // Sombra azulada hacia la base
  g.globalCompositeOperation = 'source-atop';
  const vg = g.createLinearGradient(0, h * 0.25, 0, base);
  vg.addColorStop(0, 'rgba(120,150,215,0)');
  vg.addColorStop(1, 'rgba(105,135,205,0.35)');
  g.fillStyle = vg; g.fillRect(0, 0, w, h);
  // Base plana que se funde
  g.globalCompositeOperation = 'destination-out';
  const bg = g.createLinearGradient(0, base - h * 0.06, 0, base + h * 0.02);
  bg.addColorStop(0, 'rgba(0,0,0,0)'); bg.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = bg; g.fillRect(0, base - h * 0.06, w, h);
  // Bordes laterales suaves
  const sg = g.createLinearGradient(0, 0, w, 0);
  sg.addColorStop(0, 'rgba(0,0,0,1)'); sg.addColorStop(0.06, 'rgba(0,0,0,0)');
  sg.addColorStop(0.94, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = sg; g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
  return t;
}

/**
 * Cúmulos pintados: carteles en canvas (cumbre blanca brillante, panza azulada),
 * orientados hacia la cámara. Material básico sin niebla, como los fondos de PS2.
 */
export function createCumulus(rand: () => number) {
  const seed = Math.floor(rand() * 100000);
  const mat = new THREE.MeshBasicMaterial({ map: paintCumulus(seed), transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 320 / 512), mat);
  m.renderOrder = -9;
  m.userData.mat = mat;
  return m;
}
