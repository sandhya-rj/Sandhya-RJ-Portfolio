import * as THREE from 'three';

/**
 * High-contrast Studio Softbox IBL environment map with negative-fill flags.
 * Placing deep charcoal flags (#0E1A2B) right beside intense white/ice softboxes
 * creates real crisp dark-to-bright specular reflections on chrome, glass, ceramic,
 * and brushed anodized aluminum.
 */
export function buildStudioEnvironment(renderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const envScene = new THREE.Scene();
  // Slightly deeper ambient dome so softbox reflections pop dramatically
  envScene.background = new THREE.Color(0x527dab);

  const addPanel = (color, intensity, size, pos, lookAt = [0, 0, 0]) => {
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color).multiplyScalar(intensity),
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size[0], size[1]), mat);
    mesh.position.set(...pos);
    mesh.lookAt(...lookAt);
    envScene.add(mesh);
  };

  // --- Negative-fill studio flags (deep charcoal-slate contrast cards) ---
  addPanel(0x0e1a2b, 1.0, [9, 6], [-8.2, 2.0, 0.5]);
  addPanel(0x0e1a2b, 1.0, [8, 5], [8.2, 2.5, -2.5]);
  addPanel(0x101d30, 1.0, [14, 14], [0, -6.2, 0], [0, 0, 0]);
  addPanel(0x0f1b2e, 1.0, [6, 3.5], [0, 1.2, 8.5]);

  // --- Intense bright overhead curved key softbox strips ---
  addPanel(0xffffff, 4.4, [9.5, 2.8], [0, 6.4, 1.2]);
  addPanel(0xf4faff, 3.8, [7.0, 1.8], [4.2, 5.2, 4.2]);
  addPanel(0xffffff, 3.5, [6.0, 1.6], [-4.5, 5.6, 2.6]);

  // --- Crisp cool-blue side rim strips ---
  addPanel(0xd8eeff, 3.6, [10, 2.0], [0, 4.0, -7.8]);
  addPanel(0xbde0ff, 2.6, [2.4, 6.0], [-6.8, 2.6, 4.6]);
  addPanel(0xe6f4ff, 2.8, [2.2, 5.5], [7.2, 2.8, 3.2]);

  // --- Subtle warm studio accent card for creamy/gold contrast sparkle ---
  addPanel(0xfff1dc, 1.9, [3.2, 2.8], [-3.8, 1.4, 6.8]);

  const rt = pmrem.fromScene(envScene, 0.025);
  pmrem.dispose();
  return rt.texture;
}
