import * as THREE from 'three';

/**
 * Material de terreno con mezcla de 4 texturas pintadas a mano (atributo `splat` = pesos de
 * césped, arena, tierra y roca). Los bordes entre capas se rompen con ruido para que la hierba
 * se funda con la tierra y la arena como en los decorados pintados de PS2. El color de vértice
 * sigue actuando como tinte y oclusión horneada.
 */
export function createSplatMaterial(layers: [THREE.Texture, THREE.Texture, THREE.Texture, THREE.Texture], scales = [4, 5, 4, 6]) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.tL0 = { value: layers[0] }; sh.uniforms.tL1 = { value: layers[1] };
    sh.uniforms.tL2 = { value: layers[2] }; sh.uniforms.tL3 = { value: layers[3] };
    sh.uniforms.uScales = { value: new THREE.Vector4(...scales) };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 splat;\nvarying vec4 vSplat;\nvarying vec3 vWPos;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSplat = splat;\nvWPos = (modelMatrix * vec4(position, 1.0)).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D tL0; uniform sampler2D tL1; uniform sampler2D tL2; uniform sampler2D tL3; uniform vec4 uScales;
varying vec4 vSplat; varying vec3 vWPos;
float sHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(sHash(i), sHash(i + vec2(1, 0)), f.x), mix(sHash(i + vec2(0, 1)), sHash(i + vec2(1, 1)), f.x), f.y); }
vec3 sTex(sampler2D t, float s) {
  // dos escalas mezcladas para disimular la repetición
  vec2 uv = vWPos.xz / s;
  vec3 a = texture2D(t, uv).rgb;
  vec3 b = texture2D(t, uv * 0.31 + vec2(0.37, 0.71)).rgb;
  return mix(a, b, 0.35);
}`)
      .replace('#include <map_fragment>', `{
  float n = sNoise(vWPos.xz * 0.35) * 0.65 + sNoise(vWPos.xz * 1.7) * 0.35;
  vec4 w = max(vSplat + (n - 0.5) * vec4(0.7, 0.5, 0.7, 0.6), 0.0);
  w = pow(w, vec4(2.5)); w /= max(1e-4, w.x + w.y + w.z + w.w);
  vec3 c = sTex(tL0, uScales.x) * w.x + sTex(tL1, uScales.y) * w.y + sTex(tL2, uScales.z) * w.z + sTex(tL3, uScales.w) * w.w;
  // variación de color a gran escala
  c *= 0.9 + sNoise(vWPos.xz * 0.04) * 0.2;
  diffuseColor.rgb *= c;
}`);
  };
  return m;
}
