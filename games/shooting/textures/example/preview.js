import { THREE } from '../../js/assets.js';
import { createSurface, disposeSurface } from '../materials.js';

export function start(viewport) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true });
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 20);
  camera.position.z = 3.9;
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.MeshStandardMaterial());
  sphere.rotation.z = -0.1;
  scene.add(sphere);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new THREE.RoomEnvironment();
  scene.environment = pmrem.fromScene(studio, 0.04).texture;
  scene.environmentIntensity = 0.7;
  studio.dispose();
  pmrem.dispose();
  scene.add(new THREE.HemisphereLight(0xfff5e9, 0x88847c, 1.2));
  const key = new THREE.DirectionalLight(0xfff5e1, 2.4);
  key.position.set(-3, 4, 3);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xd5ebff, 3.2);
  rim.position.set(2, 1, -2);
  scene.add(rim);
  viewport.appendChild(canvas);
  let last, version = 0;
  const draw = () => renderer.render(scene, camera);
  new ResizeObserver(() => {
    const w = viewport.clientWidth, h = viewport.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  }).observe(viewport);
  canvas.onpointerdown = e => { last = e; canvas.setPointerCapture(e.pointerId); };
  canvas.onlostpointercapture = () => { last = null; };
  canvas.onpointermove = e => {
    if (!last) return;
    sphere.rotation.y += (e.clientX - last.clientX) * 0.013;
    sphere.rotation.x += (e.clientY - last.clientY) * 0.013;
    last = e;
    draw();
  };
  return async name => {
    const id = ++version;
    const material = await createSurface(THREE, name, { repeat: [2, 1] });
    if (version !== id) { disposeSurface(material); return; }
    disposeSurface(sphere.material);
    sphere.material = material;
    draw();
  };
}
