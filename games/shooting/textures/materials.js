// Pass in the THREE namespace your application already uses.
// This module resolves the two texture folders relative to itself.
export const surfaceNames = ['gunmetal', 'walnut', 'olive-paint', 'desert-fabric', 'rubber', 'concrete'];
const atlasSets = { m4: 'shared', ak: 'shared', drum: 'shared', tt: 'shared', operator: 'shared', smoke: 'smoke', frag: 'frag' };

async function load(THREE, directory, files, { gltf = false, repeat = [1, 1] } = {}) {
  const loader = new THREE.TextureLoader();
  const pending = files.map(async (file, i) => {
    const texture = await loader.loadAsync(new URL(directory + '/' + file, import.meta.url).href);
    texture.colorSpace = i === 0 ? THREE.SRGBColorSpace : THREE.LinearSRGBColorSpace;
    texture.flipY = !gltf;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
    texture.anisotropy = 4;
    return texture;
  });
  const result = await Promise.allSettled(pending);
  const error = result.find(item => item.status === 'rejected');
  if (error) {
    for (const item of result) item.value?.dispose();
    throw error.reason;
  }
  return result.map(item => item.value);
}

// For ordinary UV-mapped geometry. Use gltf:true for a mesh imported with GLTFLoader.
export async function createSurface(THREE, name, options = {}) {
  if (!surfaceNames.includes(name)) throw new Error('Unknown surface: ' + name);
  const [map, normalMap, orm] = await load(THREE, 'materials/' + name,
    ['basecolor.png', 'normal-gl.png', 'orm.png'], options);
  const strength = options.normalStrength ?? 1;
  return new THREE.MeshStandardMaterial({
    name, map, normalMap,
    normalScale: new THREE.Vector2(strength, strength),
    aoMap: orm, roughnessMap: orm, metalnessMap: orm,
    aoMapIntensity: 1, roughness: 1, metalness: 1
  });
}

// For the BLACKLINE GLBs. Their vertex colors carry tint and shading.
export async function createAtlas(THREE, modelId) {
  if (!Object.hasOwn(atlasSets, modelId)) throw new Error('Unknown GLB: ' + modelId);
  const [map, normalMap, mr] = await load(THREE, 'atlases/' + atlasSets[modelId],
    ['basecolor.jpg', 'normal-gl.jpg', 'orm.jpg'], { gltf: true });
  return new THREE.MeshStandardMaterial({
    name: 'BLACKLINE ' + modelId, map, normalMap,
    normalScale: new THREE.Vector2(0.78, 0.78), aoMap: mr, aoMapIntensity: 0.72,
    roughnessMap: mr, metalnessMap: mr, vertexColors: true,
    roughness: 1, metalness: 0.71, envMapIntensity: .85
  });
}

// Call after removing the material from every mesh using it.
export function disposeSurface(material) {
  const textures = new Set([material.map, material.normalMap, material.aoMap, material.roughnessMap, material.metalnessMap]);
  for (const texture of textures) texture?.dispose();
  material.dispose();
}
