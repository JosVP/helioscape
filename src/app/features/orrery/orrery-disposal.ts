import * as THREE from 'three';

type TextureSlotMap = Partial<Record<string, THREE.Texture | null>>;
const disposedInstancedMeshes = new WeakSet<THREE.InstancedMesh>();

export function disposeOrreryMaterial(material: THREE.Material | readonly THREE.Material[]): void {
  const materials: readonly THREE.Material[] = Array.isArray(material) ? material : [material];
  const textureKeys: readonly string[] = [
    'map',
    'alphaMap',
    'aoMap',
    'bumpMap',
    'displacementMap',
    'emissiveMap',
    'envMap',
    'lightMap',
    'metalnessMap',
    'normalMap',
    'roughnessMap',
  ];

  materials.forEach((entry) => {
    const textureBearingMaterial = entry as THREE.Material & TextureSlotMap;
    const disposedTextures = new Set<THREE.Texture>();
    const disposeTexture = (texture: THREE.Texture | null | undefined): void => {
      if (!texture || disposedTextures.has(texture)) return;
      texture.dispose();
      disposedTextures.add(texture);
    };

    textureKeys.forEach((key) => {
      const texture = textureBearingMaterial[key];
      disposeTexture(texture);
      textureBearingMaterial[key] = null;
    });

    if (entry instanceof THREE.ShaderMaterial) {
      Object.values(entry.uniforms).forEach((uniform) => {
        if (uniform.value instanceof THREE.Texture) disposeTexture(uniform.value);
      });
    }

    entry.dispose();
  });
}

export function disposeScene(scene: THREE.Scene, renderer: THREE.WebGLRenderer): void {
  if (scene.background instanceof THREE.Texture) {
    scene.background.dispose();
    scene.background = null;
  }

  scene.traverse((obj) => {
    if (obj instanceof THREE.InstancedMesh && !disposedInstancedMeshes.has(obj)) {
      disposedInstancedMeshes.add(obj);
      obj.dispose();
    }
    const renderObject = obj as THREE.Object3D & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
    };

    renderObject.geometry?.dispose();
    if (renderObject.material) disposeOrreryMaterial(renderObject.material);
  });
  renderer.dispose();
}
