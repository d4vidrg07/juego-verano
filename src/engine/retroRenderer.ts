import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';

/**
 * Pipeline retro PS2: se renderiza a un canvas de baja resolución interna (480x360 por
 * defecto) que el CSS estira a pantalla completa con `image-rendering: pixelated`.
 * Pases: escena → bloom de umbral alto (solo sol, destellos y luces) → salida sRGB →
 * gradación final (saturación, contraste, cuantización y dithering Bayer 4x4).
 */
export const RESOLUTION_MODES = [
  // smooth: escalado bilineal + FXAA (sin píxeles gordos), como la salida de una PS2 por componentes
  { name: 'PS2 (480p suavizado)', height: 480, smooth: true },
  { name: 'PS2 HD Remaster', height: 0, smooth: true },
  { name: 'PS2 Retro (480x360 pixelado)', height: 360, smooth: false },
];

const FinalShader = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    uResolution: { value: new THREE.Vector2(480, 360) },
    uSaturation: { value: 1.3 },
    uContrast: { value: 1.07 },
    uDither: { value: 1.0 },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform vec2 uResolution; uniform float uSaturation; uniform float uContrast; uniform float uDither;
    varying vec2 vUv;
    float bayer4(vec2 p){
      int x = int(mod(p.x,4.0)); int y = int(mod(p.y,4.0)); int i = x + y*4;
      float m[16];
      m[0]=0.0; m[1]=8.0; m[2]=2.0; m[3]=10.0; m[4]=12.0; m[5]=4.0; m[6]=14.0; m[7]=6.0;
      m[8]=3.0; m[9]=11.0; m[10]=1.0; m[11]=9.0; m[12]=15.0; m[13]=7.0; m[14]=13.0; m[15]=5.0;
      float v = 0.0;
      for(int k=0;k<16;k++){ if(k==i) v = m[k]; }
      return v/16.0 - 0.5;
    }
    void main(){
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float l = dot(c, vec3(0.299,0.587,0.114));
      c = mix(vec3(l), c, uSaturation);
      c = (c - 0.5) * uContrast + 0.5;
      // Brillo de verano: las luces altas se abren hacia el blanco (look sobreexpuesto)
      float hl = smoothstep(0.62, 1.0, l);
      c = mix(c, vec3(1.0, 0.99, 0.96), hl * 0.18);
      // Viñeta muy suave
      vec2 q = vUv - 0.5;
      c *= 1.0 - dot(q, q) * 0.28;
      // Cuantización ligera (~5-6 bits por canal) con dithering ordenado muy sutil
      float levels = 48.0;
      if(uDither > 0.0){
        c += bayer4(gl_FragCoord.xy) / levels * uDither;
        c = floor(c * levels + 0.5) / levels;
      }
      gl_FragColor = vec4(clamp(c,0.0,1.0), 1.0);
    }`,
};

export class RetroRenderer {
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  renderPass: RenderPass;
  bloom: UnrealBloomPass;
  final: ShaderPass;
  fxaa: ShaderPass;
  modeIndex = 0;
  width = 480; height = 360;
  private captureCb: ((url: string) => void) | null = null;

  constructor(public canvas: HTMLCanvasElement, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(1);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(scene, camera);
    this.composer.addPass(this.renderPass);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(480, 360), 0.6, 0.6, 0.74);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());
    this.final = new ShaderPass(FinalShader);
    this.composer.addPass(this.final);
    this.fxaa = new ShaderPass(FXAAShader);
    this.composer.addPass(this.fxaa);
    this.resize(camera);
  }

  cycleMode(camera: THREE.PerspectiveCamera) {
    this.modeIndex = (this.modeIndex + 1) % RESOLUTION_MODES.length;
    this.resize(camera);
    return RESOLUTION_MODES[this.modeIndex].name;
  }

  resize(camera: THREE.PerspectiveCamera) {
    const vw = window.innerWidth, vh = window.innerHeight;
    const aspect = vw / vh;
    const mode = RESOLUTION_MODES[this.modeIndex];
    const h = mode.height === 0 ? Math.min(vh * Math.min(window.devicePixelRatio, 1.5), 1200) : mode.height;
    this.height = Math.round(h);
    this.width = Math.round(h * aspect);
    this.renderer.setSize(this.width, this.height, false);
    this.composer.setSize(this.width, this.height);
    this.bloom.resolution.set(this.width, this.height);
    (this.final.uniforms.uResolution.value as THREE.Vector2).set(this.width, this.height);
    this.final.uniforms.uDither.value = mode.smooth ? 0.0 : 1.0;
    this.fxaa.enabled = mode.smooth;
    (this.fxaa.uniforms.resolution.value as THREE.Vector2).set(1 / this.width, 1 / this.height);
    this.canvas.style.imageRendering = mode.smooth ? 'auto' : 'pixelated';
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  }

  /** Captura el siguiente fotograma como miniatura JPEG (para el álbum de postales). */
  capture(cb: (url: string) => void) { this.captureCb = cb; }

  render(dt: number) {
    this.composer.render(dt);
    if (this.captureCb) {
      const cb = this.captureCb; this.captureCb = null;
      const tw = 240, th = Math.round(240 * this.height / this.width);
      const c = document.createElement('canvas'); c.width = tw; c.height = th;
      const g = c.getContext('2d')!;
      g.imageSmoothingEnabled = false;
      g.drawImage(this.canvas, 0, 0, tw, th);
      cb(c.toDataURL('image/jpeg', 0.82));
    }
  }
}
