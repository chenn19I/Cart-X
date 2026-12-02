import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

declare global {
  interface Window {
    __renderModelThumb?: (file: string, rotY?: number) => Promise<string>;
  }
}

export function mountThumbStudio(): void {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: true,
  });
  renderer.setSize(256, 256);
  renderer.setPixelRatio(1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.setClearColor(0x000000, 0);
  document.body.innerHTML = '';
  document.body.style.background = 'transparent';
  document.body.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRoom = new RoomEnvironment();
  scene.environment = pmrem.fromScene(envRoom, 0.04).texture;
  scene.environmentIntensity = 0.85;
  envRoom.dispose();
  pmrem.dispose();

  const hemi = new THREE.HemisphereLight('#b8e6ff', '#16285a', 1.1);
  const key = new THREE.DirectionalLight('#fff8eb', 2.0);
  key.position.set(6, 10, -7);
  const rim = new THREE.DirectionalLight('#00d2ff', 1.1);
  rim.position.set(-7, 5, 6);
  scene.add(hemi, key, rim);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 500);
  const loader = new GLTFLoader().setDRACOLoader(new DRACOLoader());
  const rawBase = import.meta.env?.BASE_URL ?? './';
  const base = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

  window.__renderModelThumb = async (file: string, rotY = 0): Promise<string> => {
    const gltf = await loader.loadAsync(`${base}assets/models/${file}`);
    const holder = new THREE.Group();
    const root = gltf.scene;
    root.rotation.y = rotY;
    root.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        if (!mat) continue;
        const std = mat as THREE.MeshStandardMaterial;
        if (std.isMeshStandardMaterial) {
          const isClear = (std as THREE.MeshPhysicalMaterial).clearcoat > 0.05;
          if (!isClear && std.metalness < 0.45 && std.roughness < 0.34) {
            std.roughness = 0.34;
          }
          if (std.map) {
            std.map.colorSpace = THREE.SRGBColorSpace;
          }
        }
      }
    });
    holder.add(root);
    scene.add(holder);
    holder.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(holder);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const radius = Math.max(sphere.radius, Math.max(size.x, size.y, size.z) * 0.55, 0.25);

    const isWideSideView = file.startsWith('tires/');
    const dir = isWideSideView
      ? new THREE.Vector3(0.88, 0.34, -0.52).normalize()
      : new THREE.Vector3(0.76, 0.38, -0.82).normalize();

    const dist = (radius / Math.sin(THREE.MathUtils.degToRad(camera.fov * 0.5))) * 0.92;
    camera.position.copy(center).addScaledVector(dir, dist);
    camera.lookAt(center);
    camera.updateProjectionMatrix();

    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/png');

    scene.remove(holder);
    holder.traverse((c) => {
      const m = c as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        const list = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of list) {
          for (const val of Object.values(mat)) {
            if ((val as THREE.Texture)?.isTexture) {
              (val as THREE.Texture).dispose();
            }
          }
          mat.dispose();
        }
      }
    });

    return dataUrl;
  };
}
