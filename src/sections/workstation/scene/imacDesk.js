import * as THREE from 'three';
import { RoundedBoxGeometry } from '../../../../public/vendor/RoundedBoxGeometry.js';

export const SCREEN_SPEC = {
  width: 0.90,
  height: 0.50625, // exact 16:9
  centerY: 1.245,
  frontZ: 0.016,
  cssWidth: 1280,
  cssHeight: 720,
};

// Bezel margins around the display, as fractions of the display height
export const IMAC_FACE = { top: 0.057, bottom: 0.0491 };

/* ---------- Procedural Local PBR Micro-Textures (Zero External Assets) ---------- */

function makeBrushedAluminumMaps() {
  const w = 256, h = 256;
  const rc = document.createElement('canvas');
  rc.width = w; rc.height = h;
  const rctx = rc.getContext('2d');
  rctx.fillStyle = '#3e3e3e';
  rctx.fillRect(0, 0, w, h);

  for (let y = 0; y < h; y++) {
    const shade = 48 + Math.floor(Math.random() * 34);
    rctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    rctx.fillRect(0, y, w, 1);
    if (Math.random() < 0.3) {
      const s2 = 75 + Math.floor(Math.random() * 30);
      rctx.fillStyle = `rgba(${s2},${s2},${s2},0.35)`;
      rctx.fillRect(Math.random() * w * 0.5, y, w * 0.5, 1);
    }
  }
  const tex = new THREE.CanvasTexture(rc);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function makePebbledLeatherBump() {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#787878';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 4800; i++) {
    const x = Math.random() * s;
    const y = Math.random() * s;
    const r = 1.0 + Math.random() * 1.9;
    const v = 90 + Math.floor(Math.random() * 95);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  return tex;
}

function makeWovenVelvetBump() {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 4) {
    for (let x = 0; x < s; x += 4) {
      const alt = ((x + y) / 4) % 2 === 0;
      const v = alt ? 105 : 155;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 3, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

function makeContactAOTexture(strength = 0.36) {
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, s * 0.08, s / 2, s / 2, s * 0.49);
  g.addColorStop(0, `rgba(15, 38, 72, ${strength})`);
  g.addColorStop(0.55, `rgba(15, 38, 72, ${strength * 0.42})`);
  g.addColorStop(1, 'rgba(15, 38, 72, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}

function makeDeskMatTexture() {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 1024;
  const ctx = c.getContext('2d');
  ctx.scale(4, 4);
  ctx.fillStyle = '#7aaee0';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = 'rgba(240, 248, 255, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 6]);
  ctx.strokeRect(10, 10, 492, 236);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Build a clean, unmistakable Apple/Mac silhouette icon (body + leaf) */
function createMacIconMesh(scale, material) {
  const group = new THREE.Group();

  const body = new THREE.Shape();
  body.moveTo(0, -0.44);
  body.bezierCurveTo(-0.22, -0.50, -0.42, -0.34, -0.46, -0.06);
  body.bezierCurveTo(-0.50, 0.24, -0.30, 0.44, -0.10, 0.40);
  body.bezierCurveTo(-0.04, 0.39, 0.04, 0.39, 0.10, 0.40);
  body.bezierCurveTo(0.28, 0.44, 0.42, 0.32, 0.45, 0.16);
  body.bezierCurveTo(0.28, 0.12, 0.26, -0.10, 0.45, -0.16);
  body.bezierCurveTo(0.40, -0.36, 0.22, -0.50, 0, -0.44);

  const bodyGeo = new THREE.ExtrudeGeometry(body, {
    depth: 0.055,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.013,
    bevelSegments: 3,
    curveSegments: 22,
  });
  bodyGeo.center();
  group.add(new THREE.Mesh(bodyGeo, material));

  const leaf = new THREE.Shape();
  leaf.moveTo(0.02, 0.44);
  leaf.bezierCurveTo(0.02, 0.62, 0.18, 0.72, 0.26, 0.72);
  leaf.bezierCurveTo(0.26, 0.56, 0.14, 0.44, 0.02, 0.44);

  const leafGeo = new THREE.ExtrudeGeometry(leaf, {
    depth: 0.045,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 14,
  });
  const leafMesh = new THREE.Mesh(leafGeo, material);
  leafMesh.position.set(0.01, -0.02, -0.022);
  group.add(leafMesh);

  group.scale.setScalar(scale);
  return group;
}

/** Add a grounded soft radial contact AO decal plane (non-z-fighting) */
function addContactAO(parent, x, y, z, w, d, aoTex, opacity = 0.85) {
  const mat = new THREE.MeshBasicMaterial({
    map: aoTex,
    transparent: true,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

export function buildIMacDeskScene(scene) {
  const deskGroup = new THREE.Group();
  scene.add(deskGroup);

  // Local procedural textures
  const brushedMap = makeBrushedAluminumMaps();
  const leatherBump = makePebbledLeatherBump();
  const velvetBump = makeWovenVelvetBump();
  const aoTex = makeContactAOTexture(0.38);
  const aoFloorTex = makeContactAOTexture(0.26);

  // --- High-Realism Glossy & Contrasted PBR Materials ---
  const tabletopMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4f6fa,
    roughness: 0.24,
    metalness: 0.02,
    clearcoat: 0.65,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.25,
  });

  const edgeTrimMat = new THREE.MeshPhysicalMaterial({
    color: 0xc9d7e6,
    metalness: 0.72,
    roughness: 0.22,
    bumpMap: brushedMap,
    bumpScale: 0.0008,
    envMapIntensity: 1.6,
  });

  const legIceMat = new THREE.MeshPhysicalMaterial({
    color: 0x8bb6e2,
    metalness: 0.62,
    roughness: 0.26,
    bumpMap: brushedMap,
    bumpScale: 0.001,
    clearcoat: 0.45,
    envMapIntensity: 1.5,
  });

  const chromeMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5f9ff,
    metalness: 0.98,
    roughness: 0.055,
    clearcoat: 0.85,
    clearcoatRoughness: 0.04,
    envMapIntensity: 2.2,
  });

  const darkRubberMat = new THREE.MeshStandardMaterial({
    color: 0x1e2c3d,
    roughness: 0.85,
    metalness: 0.05,
  });

  const matDeskPad = new THREE.MeshPhysicalMaterial({
    map: makeDeskMatTexture(),
    bumpMap: leatherBump,
    bumpScale: 0.0014,
    roughness: 0.55,
    metalness: 0.02,
    sheen: 0.35,
    sheenColor: new THREE.Color(0xeaf4ff),
    envMapIntensity: 0.9,
  });

  const imacBackMat = new THREE.MeshPhysicalMaterial({
    color: 0x6ca6e2,
    metalness: 0.65,
    roughness: 0.24,
    bumpMap: brushedMap,
    bumpScale: 0.001,
    clearcoat: 0.70,
    clearcoatRoughness: 0.14,
    envMapIntensity: 1.65,
  });

  const imacChinMat = new THREE.MeshPhysicalMaterial({
    color: 0xa8cef5,
    metalness: 0.35,
    roughness: 0.16,
    clearcoat: 0.95,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.65,
  });

  const imacBezelMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    metalness: 0.02,
    roughness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.9,
  });

  const kbChassisMat = new THREE.MeshPhysicalMaterial({
    color: 0x5d96d4,
    metalness: 0.62,
    roughness: 0.26,
    bumpMap: brushedMap,
    bumpScale: 0.001,
    clearcoat: 0.75,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.6,
  });

  const keyCreamMat = new THREE.MeshPhysicalMaterial({
    color: 0xfafbfd,
    roughness: 0.18,
    metalness: 0.02,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.4,
  });

  const keyModMat = new THREE.MeshPhysicalMaterial({
    color: 0x6ea4df,
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.88,
    clearcoatRoughness: 0.11,
    envMapIntensity: 1.45,
  });

  const keyAccentMat = new THREE.MeshPhysicalMaterial({
    color: 0x2a4569,
    roughness: 0.24,
    metalness: 0.12,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.4,
  });

  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    roughness: 0.08,
    metalness: 0.02,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.85,
  });

  const mugSkyMat = new THREE.MeshPhysicalMaterial({
    color: 0x76ace3,
    roughness: 0.10,
    metalness: 0.04,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.8,
  });

  const potMat = new THREE.MeshPhysicalMaterial({
    color: 0xedf4fc,
    roughness: 0.12,
    metalness: 0.02,
    clearcoat: 0.95,
    clearcoatRoughness: 0.05,
    envMapIntensity: 1.65,
  });

  const velvetChairMat = new THREE.MeshPhysicalMaterial({
    color: 0x8abaeb,
    bumpMap: velvetBump,
    bumpScale: 0.0018,
    roughness: 0.72,
    metalness: 0.02,
    sheen: 0.92,
    sheenRoughness: 0.42,
    sheenColor: new THREE.Color(0xffffff),
    envMapIntensity: 1.15,
  });

  const lampShadeMat = new THREE.MeshPhysicalMaterial({
    color: 0x7bb1e8,
    metalness: 0.42,
    roughness: 0.18,
    bumpMap: brushedMap,
    bumpScale: 0.0008,
    clearcoat: 0.9,
    clearcoatRoughness: 0.09,
    envMapIntensity: 1.7,
  });

  const hpShellMat = new THREE.MeshPhysicalMaterial({
    color: 0x5e97d6,
    metalness: 0.35,
    roughness: 0.14,
    clearcoat: 0.95,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.8,
  });

  const hpLeatherMat = new THREE.MeshPhysicalMaterial({
    color: 0x2b466b,
    bumpMap: leatherBump,
    bumpScale: 0.0016,
    roughness: 0.65,
    metalness: 0.02,
  });

  const trayMat = new THREE.MeshPhysicalMaterial({
    color: 0x82b3e3,
    metalness: 0.32,
    roughness: 0.22,
    bumpMap: brushedMap,
    bumpScale: 0.0008,
    clearcoat: 0.72,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.5,
  });

  const notebookMat = new THREE.MeshPhysicalMaterial({
    color: 0x3d6fa8,
    bumpMap: leatherBump,
    bumpScale: 0.0014,
    roughness: 0.62,
    metalness: 0.02,
  });

  // --- Desk ---
  const deskY = 0.76;
  const tabletop = new THREE.Mesh(
    new RoundedBoxGeometry(2.22, 0.046, 0.98, 6, 0.020),
    tabletopMat
  );
  tabletop.position.set(0, deskY - 0.023, 0);
  tabletop.castShadow = true;
  tabletop.receiveShadow = true;
  deskGroup.add(tabletop);

  // Subtle chamfered brushed-aluminum edge trim band
  const trim = new THREE.Mesh(
    new RoundedBoxGeometry(2.226, 0.012, 0.986, 4, 0.005),
    edgeTrimMat
  );
  trim.position.set(0, deskY - 0.036, 0);
  deskGroup.add(trim);

  const legPositions = [
    [-0.98, 0.365, -0.37],
    [0.98, 0.365, -0.37],
    [-0.98, 0.365, 0.37],
    [0.98, 0.365, 0.37],
  ];
  legPositions.forEach(([x, y, z]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.72, 24), legIceMat);
    leg.position.set(x, y, z);
    leg.castShadow = true;
    leg.receiveShadow = true;
    deskGroup.add(leg);

    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.022, 0.024, 20), chromeMat);
    foot.position.set(x, 0.012, z);
    deskGroup.add(foot);

    // Soft radial floor AO puddle under each desk leg
    addContactAO(scene, x, 0.002, z, 0.28, 0.28, aoFloorTex, 0.78);
  });

  // Soft wide AO under desk center
  addContactAO(scene, 0, 0.0018, 0, 2.55, 1.35, aoFloorTex, 0.42);

  // Glacier-blue pebbled leather desk mat
  const deskMat = new THREE.Mesh(
    new RoundedBoxGeometry(1.18, 0.006, 0.50, 4, 0.003),
    matDeskPad
  );
  deskMat.position.set(0, deskY + 0.003, 0.14);
  deskMat.receiveShadow = true;
  deskGroup.add(deskMat);

  // --- 24" Ice-Blue iMac (Hero Polish) ---
  const imac = new THREE.Group();
  imac.position.set(0, 0, -0.04);
  deskGroup.add(imac);

  // Hair-thin chamfered mirror-chrome outer rim
  const chromeRim = new THREE.Mesh(
    new RoundedBoxGeometry(0.968, 0.678, 0.020, 6, 0.014),
    chromeMat
  );
  chromeRim.position.set(0, 1.188, -0.001);
  imac.add(chromeRim);

  // Rear anodized ice-blue slab
  const slab = new THREE.Mesh(
    new RoundedBoxGeometry(0.96, 0.67, 0.024, 6, 0.012),
    imacBackMat
  );
  slab.position.set(0, 1.188, -0.002);
  slab.castShadow = true;
  slab.receiveShadow = true;
  imac.add(slab);

  // High-gloss porcelain-white bezel
  const bezel = new THREE.Mesh(
    new RoundedBoxGeometry(0.952, 0.556, 0.006, 4, 0.008),
    imacBezelMat
  );
  bezel.position.set(0, 1.245, 0.011);
  imac.add(bezel);

  // Crisp glossy pastel-blue front chin
  const chin = new THREE.Mesh(
    new RoundedBoxGeometry(0.952, 0.112, 0.006, 4, 0.007),
    imacChinMat
  );
  chin.position.set(0, 0.910, 0.011);
  imac.add(chin);

  // Mirror-Chrome Apple/Mac Icon centered on FRONT chin & larger on REAR shell
  const frontMacIcon = createMacIconMesh(0.056, chromeMat);
  frontMacIcon.position.set(0, 0.912, 0.0172);
  imac.add(frontMacIcon);

  const rearMacIcon = createMacIconMesh(0.16, chromeMat);
  rearMacIcon.position.set(0, 1.22, -0.017);
  rearMacIcon.rotation.y = Math.PI;
  imac.add(rearMacIcon);

  // Dark backing plane inside screen frame
  const screenBack = new THREE.Mesh(
    new THREE.PlaneGeometry(SCREEN_SPEC.width, SCREEN_SPEC.height),
    new THREE.MeshBasicMaterial({ color: 0x163865 })
  );
  screenBack.position.set(0, SCREEN_SPEC.centerY, 0.0148);
  // Front layers first, so the shell hidden behind them is never shaded
  screenBack.renderOrder = -2;
  bezel.renderOrder = -1;
  chin.renderOrder = -1;
  imac.add(screenBack);

  // Glossy webcam lens ring
  const camRing = new THREE.Mesh(new THREE.RingGeometry(0.0052, 0.0072, 24), chromeMat);
  camRing.position.set(0, 1.511, 0.0151);
  imac.add(camRing);
  const camDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.0050, 20),
    new THREE.MeshPhysicalMaterial({ color: 0x111e2e, roughness: 0.08, metalness: 0.85 })
  );
  camDot.position.set(0, 1.511, 0.0150);
  imac.add(camDot);

  // Sleek L-stand via ExtrudeGeometry
  const standShape = new THREE.Shape();
  standShape.moveTo(-0.08, 0);
  standShape.lineTo(0.115, 0);
  standShape.lineTo(0.115, 0.014);
  standShape.lineTo(-0.038, 0.014);
  standShape.lineTo(-0.075, 0.34);
  standShape.lineTo(-0.012, 0.42);
  standShape.lineTo(-0.030, 0.43);
  standShape.lineTo(-0.096, 0.34);
  standShape.closePath();

  const standGeo = new THREE.ExtrudeGeometry(standShape, {
    depth: 0.19,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 3,
  });
  standGeo.translate(0, 0, -0.095);
  const standMesh = new THREE.Mesh(standGeo, legIceMat);
  standMesh.rotation.y = -Math.PI / 2;
  standMesh.position.set(0, deskY, -0.06);
  standMesh.castShadow = true;
  standMesh.receiveShadow = true;
  imac.add(standMesh);

  // Grounded Contact AO under iMac stand foot
  addContactAO(deskGroup, 0, deskY + 0.0068, -0.09, 0.30, 0.28, aoTex, 0.92);

  // --- 75% Glossy Mechanical Keyboard ---
  const kbGroup = new THREE.Group();
  kbGroup.position.set(-0.06, deskY + 0.016, 0.25);
  kbGroup.rotation.x = 0.065;
  deskGroup.add(kbGroup);
  addContactAO(deskGroup, -0.06, deskY + 0.0068, 0.25, 0.50, 0.23, aoTex, 0.85);

  const kbCase = new THREE.Mesh(
    new RoundedBoxGeometry(0.42, 0.022, 0.165, 4, 0.008),
    kbChassisMat
  );
  kbCase.castShadow = true;
  kbCase.receiveShadow = true;
  kbGroup.add(kbCase);

  const capGeo = new RoundedBoxGeometry(0.022, 0.013, 0.022, 2, 0.004);
  const spaceGeo = new RoundedBoxGeometry(0.118, 0.013, 0.022, 2, 0.004);
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 13; c++) {
      if (r === 0 && c === 12) continue;
      if (r === 4 && c >= 4 && c <= 8) {
        if (c === 6) {
          const sp = new THREE.Mesh(spaceGeo, keyModMat);
          sp.position.set(-0.002, 0.014, -0.056 + r * 0.028);
          sp.castShadow = true;
          kbGroup.add(sp);
        }
        continue;
      }
      const isEscOrEnter = (r === 0 && c === 0) || (r === 2 && c === 12);
      const isMod = (c === 0 || c === 12 || (r === 0 && (c < 4 || c > 8)));
      const mat = isEscOrEnter ? keyAccentMat : isMod ? keyModMat : keyCreamMat;
      const cap = new THREE.Mesh(capGeo, mat);
      cap.position.set(-0.172 + c * 0.0282, 0.014, -0.056 + r * 0.028);
      cap.castShadow = true;
      kbGroup.add(cap);
    }
  }
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.0115, 0.0125, 0.017, 24), chromeMat);
  knob.position.set(-0.172 + 12 * 0.0282, 0.016, -0.056);
  knob.castShadow = true;
  kbGroup.add(knob);

  // Coiled braided glacier-blue cable
  const coilPts = [];
  for (let i = 0; i <= 50; i++) {
    const t = i / 50;
    const x = -0.22 + t * 0.24;
    const ang = t * Math.PI * 16;
    coilPts.push(new THREE.Vector3(x, deskY + 0.012 + Math.sin(ang) * 0.008, 0.13 + Math.cos(ang) * 0.008));
  }
  coilPts.push(new THREE.Vector3(0.0, deskY + 0.008, 0.02));
  const cableMesh = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 80, 0.0038, 8, false),
    kbChassisMat
  );
  cableMesh.castShadow = true;
  deskGroup.add(cableMesh);

  // --- Glossy Pebble Mouse + Metallic Scroll Strip ---
  const mouseGeo = new THREE.SphereGeometry(0.052, 28, 18);
  mouseGeo.scale(0.68, 0.34, 1.18);
  const mouse = new THREE.Mesh(mouseGeo, porcelainMat);
  mouse.position.set(0.28, deskY + 0.016, 0.25);
  mouse.castShadow = true;
  mouse.receiveShadow = true;
  deskGroup.add(mouse);

  const scrollStrip = new THREE.Mesh(new RoundedBoxGeometry(0.006, 0.008, 0.022, 2, 0.002), chromeMat);
  scrollStrip.position.set(0.28, deskY + 0.032, 0.222);
  deskGroup.add(scrollStrip);
  addContactAO(deskGroup, 0.28, deskY + 0.0068, 0.25, 0.12, 0.16, aoTex, 0.85);

  // --- Left Props: Articulated Lamp + Tray + Hardcover Notebook + Pen ---
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.82, deskY, -0.26);
  lampGroup.rotation.y = 0.45;
  deskGroup.add(lampGroup);
  addContactAO(deskGroup, -0.82, deskY + 0.001, -0.26, 0.24, 0.24, aoTex, 0.90);

  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.092, 0.024, 28), lampShadeMat);
  lampBase.position.y = 0.012;
  lampBase.castShadow = true;
  lampGroup.add(lampBase);

  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.024, 0),
    new THREE.Vector3(-0.04, 0.29, -0.02),
    new THREE.Vector3(0.09, 0.47, 0.04),
  ]);
  const armMesh = new THREE.Mesh(new THREE.TubeGeometry(armCurve, 26, 0.0115, 14, false), chromeMat);
  armMesh.castShadow = true;
  lampGroup.add(armMesh);

  const shade = new THREE.Mesh(
    new THREE.SphereGeometry(0.078, 26, 18, 0, Math.PI * 2, 0, Math.PI * 0.58),
    lampShadeMat
  );
  shade.position.set(0.115, 0.45, 0.055);
  shade.rotation.z = -0.58;
  shade.castShadow = true;
  lampGroup.add(shade);

  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.024, 16, 12),
    new THREE.MeshBasicMaterial({ color: 0xfff3d4 })
  );
  bulb.position.set(0.132, 0.415, 0.062);
  lampGroup.add(bulb);

  // Warm golden-white desk lamp pool (cinematic warm-vs-cool contrast)
  const lampLight = new THREE.PointLight(0xffdfb0, 1.4, 2.2, 1.6);
  lampLight.position.set(-0.66, deskY + 0.34, -0.17);
  deskGroup.add(lampLight);

  // Two-tier frosted-blue aluminum tray
  const trayGroup = new THREE.Group();
  trayGroup.position.set(-0.76, deskY, 0.14);
  trayGroup.rotation.y = 0.16;
  deskGroup.add(trayGroup);
  addContactAO(deskGroup, -0.76, deskY + 0.001, 0.14, 0.36, 0.42, aoTex, 0.85);

  [0, 0.072].forEach((ty, idx) => {
    const tray = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.018, 0.34, 3, 0.006), trayMat);
    tray.position.y = ty + 0.009;
    tray.castShadow = true;
    tray.receiveShadow = true;
    trayGroup.add(tray);

    const paper = new THREE.Mesh(new RoundedBoxGeometry(0.23, 0.018, 0.28, 2, 0.003), keyCreamMat);
    paper.position.set(0, ty + 0.025, 0.01);
    paper.castShadow = true;
    trayGroup.add(paper);

    if (idx === 0) {
      [-0.12, 0.12].forEach((px) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.072, 12), chromeMat);
        post.position.set(px, 0.045, -0.13);
        trayGroup.add(post);
      });
    }
  });

  // Deeper slate-blue hardcover notebook + elastic band + mirror-chrome pen
  const notebookGroup = new THREE.Group();
  notebookGroup.position.set(-0.48, deskY + 0.007, 0.34);
  notebookGroup.rotation.y = -0.22;
  deskGroup.add(notebookGroup);
  addContactAO(deskGroup, -0.48, deskY + 0.001, 0.34, 0.21, 0.26, aoTex, 0.88);

  const notebook = new THREE.Mesh(new RoundedBoxGeometry(0.15, 0.016, 0.20, 3, 0.004), notebookMat);
  notebook.castShadow = true;
  notebookGroup.add(notebook);

  const elastic = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.018, 0.203), keyModMat);
  elastic.position.set(0.055, 0, 0);
  notebookGroup.add(elastic);

  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.004, 0.14, 14), chromeMat);
  pen.position.set(-0.45, deskY + 0.020, 0.35);
  pen.rotation.set(Math.PI / 2, 0, 0.65);
  deskGroup.add(pen);

  // --- Right Props: Sky-Blue Glazed Mug + Espresso + Steam + Ribbed Plant + Headphones ---
  const mugGroup = new THREE.Group();
  mugGroup.position.set(0.66, deskY, 0.18);
  deskGroup.add(mugGroup);
  addContactAO(deskGroup, 0.66, deskY + 0.001, 0.18, 0.16, 0.16, aoTex, 0.90);

  const mugProfile = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.038, 0),
    new THREE.Vector2(0.047, 0.012),
    new THREE.Vector2(0.050, 0.095),
    new THREE.Vector2(0.045, 0.106),
    new THREE.Vector2(0.040, 0.104),
    new THREE.Vector2(0.038, 0.018),
    new THREE.Vector2(0, 0.018),
  ];
  const mugBody = new THREE.Mesh(new THREE.LatheGeometry(mugProfile, 64), mugSkyMat);
  mugBody.castShadow = true;
  mugBody.receiveShadow = true;
  mugGroup.add(mugBody);

  const mugHandle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.0075, 12, 24, Math.PI), mugSkyMat);
  mugHandle.position.set(0.046, 0.056, 0);
  mugHandle.rotation.z = -Math.PI / 2;
  mugGroup.add(mugHandle);

  const espresso = new THREE.Mesh(
    new THREE.CircleGeometry(0.040, 24),
    new THREE.MeshPhysicalMaterial({ color: 0x2b1a12, roughness: 0.06, clearcoat: 1.0, clearcoatRoughness: 0.03, envMapIntensity: 1.8 })
  );
  espresso.rotation.x = -Math.PI / 2;
  espresso.position.y = 0.091;
  mugGroup.add(espresso);

  const steamWisps = [];
  for (let i = 0; i < 3; i++) {
    const wisp = new THREE.Mesh(
      new THREE.SphereGeometry(0.016, 10, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.16, depthWrite: false })
    );
    wisp.position.set((i - 1) * 0.012, 0.12 + i * 0.035, 0);
    wisp.scale.set(0.7, 1.5, 0.7);
    mugGroup.add(wisp);
    steamWisps.push({ mesh: wisp, offset: i * 2.1 });
  }

  // Glossy ribbed ceramic pot + dark soil + emerald-jade waxy leaves
  const plantGroup = new THREE.Group();
  plantGroup.position.set(0.74, deskY, -0.18);
  deskGroup.add(plantGroup);
  addContactAO(deskGroup, 0.74, deskY + 0.001, -0.18, 0.22, 0.22, aoTex, 0.90);

  const potPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.055, 0),
    new THREE.Vector2(0.078, 0.05),
    new THREE.Vector2(0.072, 0.125),
    new THREE.Vector2(0.064, 0.128),
  ];
  const potMesh = new THREE.Mesh(new THREE.LatheGeometry(potPts, 64), potMat);
  potMesh.castShadow = true;
  potMesh.receiveShadow = true;
  plantGroup.add(potMesh);

  const soil = new THREE.Mesh(
    new THREE.CircleGeometry(0.066, 22),
    new THREE.MeshStandardMaterial({ color: 0x33261e, roughness: 0.96 })
  );
  soil.rotation.x = -Math.PI / 2;
  soil.position.y = 0.122;
  plantGroup.add(soil);

  const leafMatA = new THREE.MeshPhysicalMaterial({ color: 0x2d6e59, roughness: 0.20, clearcoat: 0.75, clearcoatRoughness: 0.16, envMapIntensity: 1.3 });
  const leafMatB = new THREE.MeshPhysicalMaterial({ color: 0x3e8e72, roughness: 0.18, clearcoat: 0.72, clearcoatRoughness: 0.18, envMapIntensity: 1.3 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const leafGeo = new THREE.SphereGeometry(0.055, 40, 28);
    leafGeo.scale(0.64, 0.22, 1.38);
    const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? leafMatA : leafMatB);
    const r = 0.036 + (i % 2) * 0.012;
    leaf.position.set(Math.cos(a) * r, 0.175 + (i % 3) * 0.032, Math.sin(a) * r);
    leaf.rotation.y = -a + Math.PI / 2;
    leaf.rotation.x = 0.50 + (i % 2) * 0.18;
    leaf.castShadow = true;
    plantGroup.add(leaf);
  }

  // Glossy glacier-blue headphones with chrome yokes & navy leather cushions
  const hpGroup = new THREE.Group();
  hpGroup.position.set(0.92, deskY, 0.02);
  hpGroup.rotation.y = -0.55;
  deskGroup.add(hpGroup);
  addContactAO(deskGroup, 0.92, deskY + 0.001, 0.02, 0.20, 0.20, aoTex, 0.88);

  const standBase = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.062, 0.012, 24), chromeMat);
  standBase.position.y = 0.006;
  standBase.castShadow = true;
  hpGroup.add(standBase);

  const standCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.012, 0),
    new THREE.Vector3(0, 0.18, -0.02),
    new THREE.Vector3(0, 0.27, 0),
  ]);
  const hpStand = new THREE.Mesh(new THREE.TubeGeometry(standCurve, 22, 0.008, 12, false), chromeMat);
  hpStand.castShadow = true;
  hpGroup.add(hpStand);

  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.014, 14, 28, Math.PI), hpShellMat);
  headband.position.set(0, 0.195, 0.006);
  headband.castShadow = true;
  hpGroup.add(headband);

  [-0.078, 0.078].forEach((ex) => {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.032, 72), hpShellMat);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(ex, 0.17, 0.006);
    cup.castShadow = true;
    hpGroup.add(cup);

    const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.041, 0.0038, 10, 72), chromeMat);
    yoke.rotation.y = Math.PI / 2;
    yoke.position.set(ex, 0.17, 0.006);
    hpGroup.add(yoke);

    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.030, 0.010, 20, 72), hpLeatherMat);
    cushion.rotation.y = Math.PI / 2;
    cushion.position.set(ex * 0.79, 0.17, 0.006);
    hpGroup.add(cushion);
  });

  // --- Plush, Rounded Velvet Studio Chair with Sleek Curved Chrome-Tube Armrests ---
  const chair = new THREE.Group();
  chair.position.set(0.08, 0, 0.88);
  chair.rotation.y = 0.14;
  scene.add(chair);

  const seat = new THREE.Mesh(
    new RoundedBoxGeometry(0.54, 0.11, 0.50, 8, 0.050),
    velvetChairMat
  );
  seat.position.y = 0.46;
  seat.castShadow = true;
  seat.receiveShadow = true;
  chair.add(seat);

  const backrest = new THREE.Mesh(
    new RoundedBoxGeometry(0.52, 0.41, 0.105, 8, 0.048),
    velvetChairMat
  );
  backrest.position.set(0, 0.72, 0.22);
  backrest.rotation.x = 0.12;
  backrest.castShadow = true;
  chair.add(backrest);

  // Sleek curved chrome-tube + padded pill-top armrests (NO boxy blocks!)
  [-0.27, 0.27].forEach((ax) => {
    const armTube = new THREE.CatmullRomCurve3([
      new THREE.Vector3(ax * 0.84, 0.44, 0.10),
      new THREE.Vector3(ax, 0.48, 0.10),
      new THREE.Vector3(ax, 0.62, 0.06),
      new THREE.Vector3(ax, 0.63, -0.06),
    ]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(armTube, 20, 0.011, 12, false), chromeMat);
    tube.castShadow = true;
    chair.add(tube);

    const pad = new THREE.Mesh(new RoundedBoxGeometry(0.056, 0.026, 0.22, 5, 0.012), velvetChairMat);
    pad.position.set(ax, 0.638, 0.02);
    pad.castShadow = true;
    chair.add(pad);
  });

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.022, 0.36, 20), chromeMat);
  pole.position.y = 0.25;
  chair.add(pole);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.024, 0.030, 3, 0.010), chromeMat);
    arm.position.set(Math.cos(a) * 0.14, 0.06, Math.sin(a) * 0.14);
    arm.rotation.y = -a;
    arm.castShadow = true;
    chair.add(arm);

    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.024, 16), darkRubberMat);
    wheel.rotation.x = Math.PI / 2;
    wheel.position.set(Math.cos(a) * 0.26, 0.028, Math.sin(a) * 0.26);
    chair.add(wheel);
  }

  // Soft floor AO puddle right beneath chair casters
  addContactAO(chair, 0, 0.002, 0, 0.85, 0.85, aoFloorTex, 0.85);

  return {
    deskGroup,
    imac,
    chair,
    updateProps(elapsedSec) {
      steamWisps.forEach(({ mesh, offset }) => {
        const cycle = (elapsedSec * 0.48 + offset) % 1;
        mesh.position.y = 0.11 + cycle * 0.11;
        mesh.position.x = Math.sin(elapsedSec * 1.4 + offset) * 0.012;
        mesh.material.opacity = Math.sin(cycle * Math.PI) * 0.18;
      });
    },
  };
}
