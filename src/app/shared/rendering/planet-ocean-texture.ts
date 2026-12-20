import * as THREE from 'three';
import type { PlanetSurfaceMaterial } from './planet-surface.types';

interface OceanTextureState {
  readonly original: THREE.Texture;
  path: string;
  generation: number;
  disposed: boolean;
  ready: THREE.CanvasTexture | null;
  active: THREE.CanvasTexture | null;
}

const states = new WeakMap<PlanetSurfaceMaterial, OceanTextureState>();
const TILE_WIDTH = 1024;
const TILE_HEIGHT = 512;
const ATLAS_HEIGHT = 2048;
const SECOND_TILE = 1024;

/** Packs baseline and selected layer into one sampler. Upload is committed on the next frame. */
export function requestOceanAtlas(material: PlanetSurfaceMaterial, baseline: string | undefined,
  path: string): boolean {
  let state = states.get(material);
  if (!state) {
    state = { original: material.uniforms.uWaterTexture.value, path: '', generation: 0,
      disposed: false, ready: null, active: null };
    states.set(material, state);
    const owned = state;
    material.addEventListener('dispose', () => {
      owned.disposed = true;
      owned.ready?.dispose();
      // The scene disposer owns the currently bound texture.
      if (owned.original !== material.uniforms.uWaterTexture.value) owned.original.dispose();
      if (owned.active && owned.active !== material.uniforms.uWaterTexture.value) owned.active.dispose();
    });
  }
  if (state.path !== path) {
    state.path = path;
    state.generation += 1;
    state.ready?.dispose();
    state.ready = null;
    loadAtlas(state, baseline, path, state.generation);
  }
  if (state.ready) {
    const previous = state.active;
    state.active = state.ready;
    state.ready = null;
    material.uniforms.uWaterTexture.value = state.active;
    previous?.dispose();
  }
  material.uniforms.uWaterTexture.value = state.active?.name === path ? state.active : state.original;
  return state.active !== null && state.active.name === path;
}

export function resetOceanAtlas(material: PlanetSurfaceMaterial): void {
  const state = states.get(material);
  if (!state) return;
  material.uniforms.uWaterTexture.value = state.original;
  material.uniforms.uOceanAtlas.value = false;
}

function loadAtlas(state: OceanTextureState, baseline: string | undefined, path: string,
  generation: number): void {
  const loader = new THREE.ImageLoader();
  const draw = (ocean: HTMLImageElement, original: HTMLImageElement | null): void => {
    if (state.disposed || state.generation !== generation) return;
    const canvas = document.createElement('canvas');
    canvas.width = TILE_WIDTH;
    canvas.height = ATLAS_HEIGHT;
    const context = canvas.getContext('2d');
    if (!context) return;
    if (original) drawTile(context, original, 0);
    drawTile(context, ocean, SECOND_TILE);
    const atlas = new THREE.CanvasTexture(canvas);
    atlas.colorSpace = THREE.SRGBColorSpace;
    atlas.wrapS = THREE.RepeatWrapping;
    atlas.wrapT = THREE.ClampToEdgeWrapping;
    atlas.generateMipmaps = false;
    atlas.minFilter = THREE.LinearFilter;
    atlas.name = path;
    state.ready = atlas;
  };
  loader.load(path, ocean => {
    if (baseline) loader.load(baseline, original => draw(ocean, original));
    else draw(ocean, null);
  });
}

function drawTile(context: CanvasRenderingContext2D, image: HTMLImageElement, offset: number): void {
  context.drawImage(image, 0, offset + 1, TILE_WIDTH, TILE_HEIGHT);
  context.drawImage(image, 0, 0, image.width, 1, 0, offset, TILE_WIDTH, 1);
  context.drawImage(image, 0, image.height - 1, image.width, 1,
    0, offset + TILE_HEIGHT + 1, TILE_WIDTH, 1);
}
