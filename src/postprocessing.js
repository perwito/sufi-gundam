import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ENGINE_CONFIG } from './shotScript.js';

const FilmVignetteShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrainAmount: { value: ENGINE_CONFIG.grainAmount },
    uVignetteOffset: { value: 1.05 },
    uVignetteDarkness: { value: 0.36 },
    uChromaticAberration: { value: 0.0011 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrainAmount;
    uniform float uVignetteOffset;
    uniform float uVignetteDarkness;
    uniform float uChromaticAberration;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      // Subtle 35mm optical edge chromatic aberration (zero at center)
      vec2 offsetVec = vUv - 0.5;
      float r2 = dot(offsetVec, offsetVec);
      vec2 caShift = offsetVec * (r2 * uChromaticAberration);

      float rCh = texture2D(tDiffuse, vUv + caShift).r;
      vec4 baseTex = texture2D(tDiffuse, vUv);
      float bCh = texture2D(tDiffuse, vUv - caShift).b;
      vec4 col = vec4(rCh, baseTex.g, bCh, baseTex.a);

      // Subtle filmic S-curve micro-contrast + warm golden highlight tint
      col.rgb = mix(col.rgb, col.rgb * col.rgb * (3.0 - 2.0 * col.rgb), 0.14);
      float lum = dot(col.rgb, vec3(0.2126, 0.7152, 0.0722));
      col.rgb += vec3(0.025, 0.014, -0.006) * smoothstep(0.45, 1.0, lum);

      // Quantized 24fps film grain
      float frameTime = floor(uTime * 24.0) / 24.0;
      float noise = rand(vUv + vec2(frameTime * 13.37, frameTime * 7.11)) - 0.5;
      col.rgb += noise * uGrainAmount;

      // Light cinematic vignette
      vec2 centered = offsetVec * vec2(uVignetteOffset);
      float dist = dot(centered, centered);
      col.rgb *= smoothstep(1.15, 0.2, dist * uVignetteDarkness + 0.2);

      gl_FragColor = col;
    }
  `,
};

export function createPostProcessing(renderer, scene, camera) {
  const { width, height, bloom } = ENGINE_CONFIG;

  const renderTarget = new THREE.WebGLRenderTarget(width, height, {
    type: THREE.HalfFloatType,
    samples: 4,
  });

  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(1);
  composer.setSize(width, height);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(width, height),
    bloom.strength,
    bloom.radius,
    bloom.threshold
  );
  composer.addPass(bloomPass);

  const filmVignettePass = new ShaderPass(FilmVignetteShader);
  composer.addPass(filmVignettePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  function render(t) {
    filmVignettePass.uniforms.uTime.value = t;
    composer.render();
  }

  return { composer, render };
}
