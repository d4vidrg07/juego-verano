import * as THREE from 'three';

/**
 * Agua estilo PS2/GameCube: mezcla turquesa→cobalto por profundidad (leída de un mapa
 * de alturas del fondo horneado por la región), cáusticas celulares en doble capa,
 * bandas de espuma burbujeante junto a orillas/rocas/pilotes y destellos solares.
 */
export function createWaterMaterial(depthTex: THREE.Texture, bounds: THREE.Vector4, pool = false) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uDepthTex: { value: depthTex },
      uBounds: { value: bounds },
      uShallow: { value: new THREE.Color('#18C8EC') },
      uDeep: { value: new THREE.Color('#084094') },
      uFoam: { value: new THREE.Color('#F2FCFF') },
      uSunDir: { value: new THREE.Vector3(0.4, 0.6, 0.3).normalize() },
      uSunColor: { value: new THREE.Color(1, 1, 1) },
      uSparkle: { value: 1 },
      uFogColor: { value: new THREE.Color('#8AB8E6') },
      uFogDensity: { value: 0.004 },
      uPool: { value: pool ? 1 : 0 },
      uPoolAlpha: { value: 0.82 },
      uWaveAmp: { value: pool ? 0.02 : 0.12 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uWaveAmp;
      varying vec3 vWorld; varying vec3 vNormalW;
      void main(){
        vec4 wp = modelMatrix * vec4(position,1.0);
        float a = uWaveAmp;
        float w1 = sin(wp.x*0.18 + uTime*0.9) * a;
        float w2 = sin(wp.z*0.23 - uTime*1.1 + wp.x*0.05) * a*0.7;
        float w3 = sin((wp.x+wp.z)*0.41 + uTime*1.7) * a*0.35;
        wp.y += w1 + w2 + w3;
        float dx = cos(wp.x*0.18 + uTime*0.9)*a*0.18 + cos(wp.z*0.23 - uTime*1.1 + wp.x*0.05)*a*0.7*0.05 + cos((wp.x+wp.z)*0.41+uTime*1.7)*a*0.35*0.41;
        float dz = cos(wp.z*0.23 - uTime*1.1 + wp.x*0.05)*a*0.7*0.23 + cos((wp.x+wp.z)*0.41+uTime*1.7)*a*0.35*0.41;
        vNormalW = normalize(vec3(-dx, 1.0, -dz));
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform sampler2D uDepthTex; uniform vec4 uBounds;
      uniform vec3 uShallow; uniform vec3 uDeep; uniform vec3 uFoam;
      uniform vec3 uSunDir; uniform vec3 uSunColor; uniform float uSparkle;
      uniform vec3 uFogColor; uniform float uFogDensity; uniform float uPool; uniform float uPoolAlpha;
      varying vec3 vWorld; varying vec3 vNormalW;

      vec2 hash2(vec2 p){ p = vec2(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3))); return fract(sin(p)*43758.5453); }
      float hash1(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      // Distancia F2-F1 de Voronoi → líneas celulares (cáusticas)
      float cells(vec2 p, float t){
        vec2 ip = floor(p); vec2 fp = fract(p);
        float f1 = 8.0, f2 = 8.0;
        for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){
          vec2 g = vec2(float(i),float(j));
          vec2 o = hash2(ip+g); o = 0.5 + 0.5*sin(t + 6.2831*o);
          float d = length(g + o - fp);
          if(d<f1){ f2=f1; f1=d; } else if(d<f2){ f2=d; }
        }
        return f2 - f1;
      }
      float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f);
        return mix(mix(hash1(i),hash1(i+vec2(1,0)),f.x), mix(hash1(i+vec2(0,1)),hash1(i+vec2(1,1)),f.x), f.y); }

      void main(){
        vec2 uv = (vWorld.xz - uBounds.xy) / uBounds.zw;
        float ground = -12.0;
        if(uv.x>0.0 && uv.x<1.0 && uv.y>0.0 && uv.y<1.0){
          ground = texture2D(uDepthTex, uv).r * 18.0 - 12.0;
        }
        float depth = max(0.0, -ground);
        if(uPool > 0.5) depth = 1.6;
        // Tres tonos: cian cristalino → turquesa → cobalto profundo
        vec3 mid = mix(uShallow, uDeep, 0.38) * 1.08;
        vec3 col = mix(uShallow, mid, smoothstep(0.15, 2.4, depth));
        col = mix(col, uDeep, smoothstep(2.2, 10.0, depth));

        // Cáusticas celulares en doble capa desplazándose en sentidos opuestos
        float c1 = cells(vWorld.xz*0.55 + vec2(uTime*0.12, uTime*0.05), uTime*0.6);
        float c2 = cells(vWorld.xz*0.72 - vec2(uTime*0.09, -uTime*0.07), uTime*0.5 + 3.0);
        float caus = (1.0 - smoothstep(0.0, 0.11, c1)) + (1.0 - smoothstep(0.0, 0.09, c2))*0.8;
        float shallowW = 1.0 - smoothstep(0.3, 4.0, depth);
        if(uPool > 0.5) shallowW = 0.9;
        float shallowW2 = 1.0 - smoothstep(0.3, 7.0, depth);
        if(uPool > 0.5) shallowW2 = 0.9;
        col = mix(col, uFoam, clamp(caus,0.0,1.0) * (shallowW * 0.45 + shallowW2 * 0.15));

        // Espuma: borde fino + bandas animadas que avanzan hacia la orilla
        float n = vnoise(vWorld.xz*1.7 + uTime*0.4);
        float edge = 1.0 - smoothstep(0.0, 0.1 + n*0.12, depth);
        float bands = smoothstep(0.7, 0.95, sin(depth*9.0 - uTime*2.2 + n*2.0)*0.5+0.5) * (1.0 - smoothstep(0.1, 0.9, depth));
        float bubbles = step(0.55, vnoise(vWorld.xz*6.0 + vec2(uTime*0.8, 0.0)));
        float foam = clamp(edge + bands*bubbles*0.9, 0.0, 1.0);
        if(uPool > 0.5) foam = 0.0;

        // Iluminación especular + destellos titilantes
        vec3 V = normalize(cameraPosition - vWorld);
        vec3 N = normalize(vNormalW + vec3(vnoise(vWorld.xz*3.0+uTime)-0.5, 0.0, vnoise(vWorld.zx*3.0-uTime)-0.5)*0.35);
        vec3 R = reflect(-V, N);
        float spec = pow(max(dot(R, normalize(uSunDir)), 0.0), 40.0);
        float cellS = hash1(floor(vWorld.xz*2.2) + floor(uTime*7.0));
        float sparkle = step(0.86, cellS) * smoothstep(0.08, 0.6, spec) * uSparkle;
        float fres = pow(1.0 - max(dot(V, vec3(0,1,0)), 0.0), 3.0);
        col += uSunColor * spec * 0.35;
        col = mix(col, col*1.12 + vec3(0.05,0.08,0.12), fres*0.5);
        col = mix(col, uFoam*0.78, foam*0.92);
        col += uSunColor * sparkle * 2.6;
        // Purpurina de verano: destellos dispersos por toda la superficie, más densos hacia el sol
        vec2 gp = vWorld.xz * 1.3;
        vec2 gc = floor(gp);
        float gr = hash1(gc);
        vec2 go = hash2(gc + 7.0) * 0.7 + 0.15;
        float gd = length(fract(gp) - go);
        float tw = 0.5 + 0.5 * sin(uTime * (3.0 + gr * 5.0) + gr * 40.0);
        float lobe = pow(max(dot(R, normalize(uSunDir)), 0.0), 3.0);
        float dens = mix(0.955, 0.8, lobe);
        float glint = step(dens, gr) * (1.0 - smoothstep(0.03, 0.09, gd)) * tw * uSparkle;
        float distF = length(cameraPosition - vWorld);
        glint *= 1.0 - smoothstep(60.0, 220.0, distF) * 0.6;
        col += vec3(1.0, 0.99, 0.95) * glint * (1.2 + lobe * 2.0);
        // Brillo especular amplio y suave (sol reflejado en el agua)
        col += uSunColor * lobe * 0.12 * uSparkle;

        float alpha = mix(0.55, 0.97, smoothstep(0.0, 3.0, depth));
        alpha = max(alpha, max(foam, clamp(glint,0.0,1.0)));
        if(uPool > 0.5) alpha = max(uPoolAlpha, clamp(glint,0.0,1.0));

        float dist = length(cameraPosition - vWorld);
        float f = 1.0 - exp(-pow(uFogDensity*dist, 2.0));
        col = mix(col, uFogColor, f);
        gl_FragColor = vec4(col, alpha);
      }`,
  });
}

/** Hornea un mapa de alturas (fondo marino, rocas, pilotes) a textura 8 bits. */
export function bakeDepthTexture(heightFn: (x: number, z: number) => number, bounds: THREE.Vector4, res = 256) {
  const data = new Uint8Array(res * res * 4);
  for (let j = 0; j < res; j++) for (let i = 0; i < res; i++) {
    const x = bounds.x + (i + 0.5) / res * bounds.z;
    const z = bounds.y + (j + 0.5) / res * bounds.w;
    const h = heightFn(x, z);
    const v = Math.max(0, Math.min(255, Math.round(((h + 12) / 18) * 255)));
    const k = (j * res + i) * 4;
    data[k] = v; data[k + 1] = v; data[k + 2] = v; data[k + 3] = 255;
  }
  const t = new THREE.DataTexture(data, res, res, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}
