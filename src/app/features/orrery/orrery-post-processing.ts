import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPixelatedPass } from 'three/examples/jsm/postprocessing/RenderPixelatedPass.js';
import type { OrreryVisualEffectsConfig } from './orrery-scene.types';

export interface OrreryPostProcessing {
  readonly composer: EffectComposer | null;
  readonly pixelatePass: RenderPixelatedPass | null;
  readonly outputPass: OutputPass | null;
}

export function createOrreryPostProcessing(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  canvas: HTMLCanvasElement,
  config: OrreryVisualEffectsConfig
): OrreryPostProcessing {
  const pixelate = config.pixelate;
  if (!pixelate.enabled || pixelate.pixelSize <= 0) {
    return { composer: null, pixelatePass: null, outputPass: null };
  }

  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(canvas.clientWidth, canvas.clientHeight);
  const pixelatePass = new RenderPixelatedPass(pixelate.pixelSize, scene, camera, {
    normalEdgeStrength: 0.01,
    depthEdgeStrength: 0.01,
  });
  const outputPass = new OutputPass();
  composer.addPass(pixelatePass);
  composer.addPass(outputPass);
  return { composer, pixelatePass, outputPass };
}

export function disposeOrreryPostProcessing(post: OrreryPostProcessing): void {
  post.pixelatePass?.dispose();
  post.outputPass?.dispose();
  post.composer?.dispose();
}
