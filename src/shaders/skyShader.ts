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
        vec3 col = mix(uHorizon, uTop, pow(h, 0.55));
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
        col += uSunColor * (disc * 3.0 + pow(max(sd,0.0), 280.0)*0.9 + pow(max(sd,0.0), 9.0)*0.18*(1.0-uMoon));

        // Nubes FBM: cumbres blancas, base azul grisácea
        if(d.y > 0.0){
          vec2 uv = d.xz / (d.y + 0.12) * 0.9 + vec2(uTime*0.004, uTime*0.0015);
          float n = fbm(uv*1.3);
          float dens = smoothstep(0.52, 0.78, n) * smoothstep(0.0, 0.18, d.y) * (1.0 - smoothstep(0.55, 0.95, d.y));
          float n2 = fbm(uv*1.3 + vec2(0.0, 0.09) + normalize(uSunDir).xz*0.05);
          float lit = clamp(0.55 + (n - n2)*5.0, 0.0, 1.0);
          vec3 cc = mix(uCloudShade, uCloudLit, lit);
          col = mix(col, cc, dens*0.92);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

/**
 * Cúmulos escultóricos 3D (racimos de icosaedros con vértices tintados: cumbre blanca,
 * base azulada). Material básico sin niebla, como los decorados pintados de PS2.
 */
export function createCumulus(rand: () => number, puffs = 14) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const top = new THREE.Color('#F5F9FF'), base = new THREE.Color('#6F92D6');
  const pos = geo.attributes.position;
  const cols = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) + 0.4) / 1.2, 0, 1);
    const c = base.clone().lerp(top, t * t * (3 - 2 * t));
    cols.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  for (let i = 0; i < puffs; i++) {
    const m = new THREE.Mesh(geo, mat);
    const ang = rand() * Math.PI * 2;
    const r = rand() * 1.4;
    const s = 0.8 + rand() * 0.9 * (1 - r / 2);
    m.position.set(Math.cos(ang) * r * 1.6, s * 0.6 + rand() * (1.6 - r) * 0.8, Math.sin(ang) * r * 0.8);
    m.scale.setScalar(s);
    g.add(m);
  }
  g.userData.mat = mat;
  return g;
}
