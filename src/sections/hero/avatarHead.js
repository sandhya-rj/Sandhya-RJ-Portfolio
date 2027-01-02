import * as THREE from '../../../public/vendor/three.module.js';
import { MAX_ANISOTROPY, RENDER_RATIO } from './renderQuality.js';

const MAX_YAW = 0.26;      // ±15°
const MAX_PITCH = 0.19;    // ±11°
const MAX_PARALLAX = 0.04;
const DEPTH_SCALE = 0.34;
const IDLE_DOWN_SEC = 8.0;

const THOUGHTS = [
  'the apps inside the Mac actually work',
  "go click Open Workstation, it's cooler in there",
  'the Contact app hits my real inbox',
  "add @sandythebrat if you're here for Roblox",
  "okay that's enough poking, go look around",
  "seriously, the Projects tab won't bite",
  'still poking? fine, hi again.',
];

const VERTEX_SHADER = /* glsl */ `
  uniform sampler2D uDepthMap;
  uniform float uDepthScale;
  uniform float uDepthCenter;

  varying vec2 vUv;
  varying vec3 vViewPos;
  varying vec3 vNx;
  varying vec3 vNy;
  varying vec3 vNz;

  void main() {
    vUv = uv;
    float d = texture2D(uDepthMap, uv).r;
    vec3 displaced = position;
    displaced.z += (d - uDepthCenter) * uDepthScale;

    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vViewPos = mvPos.xyz;
    vNx = normalMatrix[0];
    vNy = normalMatrix[1];
    vNz = normalMatrix[2];
    gl_Position = projectionMatrix * mvPos;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  // Mipmaps keep the small phone-sized head clean. The bias holds full detail at desktop size.
  #define DETAIL_BIAS -0.6

  uniform sampler2D uBaseMap;
  uniform sampler2D uDepthMap;
  uniform vec2 uDepthTexel;
  uniform float uNormalStrength;
  uniform vec2 uPointer;
  uniform float uTheme;

  uniform sampler2D uEyesAtlas;
  uniform sampler2D uEyesMask;
  uniform vec4 uEyesRect;
  uniform vec2 uEyesGrid;
  uniform float uEyeFrameA;
  uniform float uEyeFrameB;
  uniform float uEyeBlend;

  uniform sampler2D uMouthAtlas;
  uniform sampler2D uMouthMask;
  uniform vec4 uMouthRect;
  uniform vec2 uMouthGrid;
  uniform float uMouthFrameA;
  uniform float uMouthFrameB;
  uniform float uMouthBlend;

  varying vec2 vUv;
  varying vec3 vViewPos;
  varying vec3 vNx;
  varying vec3 vNy;
  varying vec3 vNz;

  vec2 atlasCellUv(vec2 localUv, float idx, vec2 grid) {
    float col = mod(idx, grid.x);
    float rowTop = floor(idx / grid.x);
    float rowBottom = (grid.y - 1.0) - rowTop;
    vec2 safeUv = clamp(localUv, vec2(0.002), vec2(0.998));
    return (vec2(col, rowBottom) + safeUv) / grid;
  }

  void main() {
    vec4 base = texture2D(uBaseMap, vUv, DETAIL_BIAS);
    // Slightly tighter cutoff in Arctic Night mode guarantees zero bright rim halo on hair curls
    float cutoff = mix(0.02, 0.14, uTheme);
    if (base.a < cutoff) discard;
    float outAlpha = mix(base.a, smoothstep(0.12, 0.65, base.a), uTheme * 0.85);

    vec3 color = base.rgb;

    // 1. Composable eye expression patch
    vec2 eyeLocal = (vUv - uEyesRect.xy) / (uEyesRect.zw - uEyesRect.xy);
    if (eyeLocal.x >= 0.0 && eyeLocal.x <= 1.0 && eyeLocal.y >= 0.0 && eyeLocal.y <= 1.0) {
      float em = texture2D(uEyesMask, eyeLocal).r;
      if (em > 0.002) {
        vec3 eA = texture2D(uEyesAtlas, atlasCellUv(eyeLocal, uEyeFrameA, uEyesGrid), DETAIL_BIAS).rgb;
        vec3 eB = texture2D(uEyesAtlas, atlasCellUv(eyeLocal, uEyeFrameB, uEyesGrid), DETAIL_BIAS).rgb;
        color = mix(color, mix(eA, eB, uEyeBlend), em);
      }
    }

    // 2. Composable mouth expression patch
    vec2 mouthLocal = (vUv - uMouthRect.xy) / (uMouthRect.zw - uMouthRect.xy);
    if (mouthLocal.x >= 0.0 && mouthLocal.x <= 1.0 && mouthLocal.y >= 0.0 && mouthLocal.y <= 1.0) {
      float mm = texture2D(uMouthMask, mouthLocal).r;
      if (mm > 0.002) {
        vec3 mA = texture2D(uMouthAtlas, atlasCellUv(mouthLocal, uMouthFrameA, uMouthGrid), DETAIL_BIAS).rgb;
        vec3 mB = texture2D(uMouthAtlas, atlasCellUv(mouthLocal, uMouthFrameB, uMouthGrid), DETAIL_BIAS).rgb;
        color = mix(color, mix(mA, mB, uMouthBlend), mm);
      }
    }

    // 3. Smooth depth normals & theme-aware studio lighting
    vec2 stepUv = uDepthTexel * 2.5;
    float dL = texture2D(uDepthMap, vUv - vec2(stepUv.x, 0.0)).r;
    float dR = texture2D(uDepthMap, vUv + vec2(stepUv.x, 0.0)).r;
    float dD = texture2D(uDepthMap, vUv - vec2(0.0, stepUv.y)).r;
    float dU = texture2D(uDepthMap, vUv + vec2(0.0, stepUv.y)).r;

    vec3 nObj = normalize(vec3((dL - dR) * uNormalStrength, (dD - dU) * uNormalStrength, 1.0));
    vec3 N = normalize(vNx * nObj.x + vNy * nObj.y + vNz * nObj.z);
    vec3 V = normalize(-vViewPos);

    vec3 L1 = normalize(vec3(-0.32 + uPointer.x * 0.28, 0.56 - uPointer.y * 0.18, 0.80));
    vec3 H1 = normalize(L1 + V);
    float spec1 = pow(max(dot(N, H1), 0.0), 48.0);

    vec3 L2 = normalize(vec3(0.48 - uPointer.x * 0.15, 0.28, 0.84));
    vec3 H2 = normalize(L2 + V);
    float spec2 = pow(max(dot(N, H2), 0.0), 28.0);

    float dC = texture2D(uDepthMap, vUv).r;
    float glossMask = smoothstep(0.10, 0.48, dC);

    vec3 sheenColor = mix(vec3(0.96, 0.98, 1.0), vec3(0.62, 0.84, 1.0), uTheme);
    vec3 clearcoat = sheenColor * (spec1 * 0.20 + spec2 * 0.065) * glossMask;

    // Gentle exposure harmonization in Arctic Night so head integrates with dark glass
    color *= mix(1.0, 0.90, uTheme);

    // Theme-matched Fresnel rim (cool cyan glow in Arctic Night, soft glacial white in Studio Ice)
    float ndv = max(dot(N, V), 0.0);
    float rim = pow(1.0 - ndv, 3.0) * smoothstep(0.08, 0.45, dC);
    vec3 rimColor = mix(vec3(0.84, 0.92, 1.0), vec3(0.28, 0.64, 1.0), uTheme);
    vec3 rimLight = rimColor * rim * mix(0.16, 0.24, uTheme);

    gl_FragColor = vec4(color + clearcoat + rimLight, outAlpha);
    #include <colorspace_fragment>
  }
`;

function createChannel(initialIdx) {
  return {
    a: initialIdx,
    b: initialIdx,
    blend: 1,
    elapsed: 0,
    dur: 0.05,
    target: initialIdx,
    setTarget(nextIdx, durSec) {
      if (nextIdx === this.target) return;
      this.a = this.blend >= 0.5 ? this.b : this.a;
      this.b = nextIdx;
      this.blend = 0;
      this.elapsed = 0;
      this.dur = Math.max(0.001, durSec);
      this.target = nextIdx;
    },
    step(dt) {
      if (this.blend >= 1) return;
      this.elapsed += dt;
      this.blend = Math.min(1, this.elapsed / this.dur);
      if (this.blend >= 1) this.a = this.b;
    },
  };
}

// The jaw's edge against the hair follows this grid, so its cells must stay near pixel size
const GRID = { cols: 384, rows: 512, band: 16 };

/** The grid the head is raised from, without the empty cells around it. */
function createHeadGrid(width, height, cutout) {
  const { cols, rows, band } = GRID;
  const cv = document.createElement('canvas');
  cv.width = cols;
  cv.height = rows;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  // Spread by a cell each way, so no faint hair at the rim is lost
  for (let dx = -1; dx <= 1; dx++) {
    for (let dy = -1; dy <= 1; dy++) ctx.drawImage(cutout, dx, dy, cols, rows);
  }
  const { data } = ctx.getImageData(0, 0, cols, rows);

  // Narrow bands let the GPU reuse the corners neighbouring cells share
  const index = [];
  for (let start = 0; start < cols; start += band) {
    for (let y = 0; y < rows; y++) {
      for (let x = start; x < Math.min(cols, start + band); x++) {
        if (!data[(y * cols + x) * 4 + 3]) continue;
        const a = y * (cols + 1) + x;
        const b = a + cols + 1;
        index.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }
  const grid = new THREE.PlaneGeometry(width, height, cols, rows);
  grid.setIndex(index);
  return grid;
}

// Exact alpha bounds of public/assets/head/my-head-cutout.webp (1200x1600)
const HEAD_ALPHA_UV = { u0: 0.1142, u1: 0.885, vTop: 0.1231, vBot: 0.8912 };

export function createAvatarHead(canvas, { initialTheme = 0, onThought = null, onFirstFrame = null } = {}) {
  let renderer = null;
  let scene = null;
  let camera = null;
  let headGroup = null;
  let shaderMat = null;
  let geometry = null;
  const loadedTextures = [];
  let meta = null;
  let E = null;
  let M = null;
  let eyeCh = null;
  let mouthCh = null;

  let raf = 0;
  let running = false;
  let mounted = false;
  let disposed = false;
  let ready = false;
  let lastFrame = performance.now();
  let lastMoveTime = performance.now();

  let targetTheme = initialTheme;
  let currentTheme = initialTheme;

  // Context-aware hover mood: null | 'warm' | 'curious' | 'playful' | 'excited'
  let hoverMood = null;

  const pointer = { x: 0, y: 0 };
  let curRotY = 0;
  let curRotX = 0;
  let curRotZ = 0;
  let curPosX = 0;
  let curPosY = 0;
  let curPtrX = 0;
  let curPtrY = 0;
  let gazePtrX = 0;
  let gazePtrY = 0;

  let clickCount = 0;
  let thoughtIdx = 0;

  const blink = {
    stage: 0,
    elapsed: 0,
    nextAt: 3.2 + Math.random() * 2.6,
    doubleQueued: false,
  };

  const reaction = {
    type: null,
    elapsed: 0,
  };

  let testOverride = null;

  const onPointerMove = (e) => {
    pointer.x = THREE.MathUtils.clamp((e.clientX / window.innerWidth) * 2 - 1, -1, 1);
    pointer.y = THREE.MathUtils.clamp((e.clientY / window.innerHeight) * 2 - 1, -1, 1);
    lastMoveTime = performance.now();
  };

  const onPointerLeave = () => {
    pointer.x = 0;
    pointer.y = 0;
  };

  function applyResponsivePlacement() {
    if (!headGroup) return;
    const w = window.innerWidth;
    // Desktop: center stage ~48-52dvh; Tablet/Mobile: upper-center ~34-38dvh
    let scale = 0.74;
    let baseY = -0.02;
    if (w < 600) {
      scale = 0.44;
      baseY = 0.38;
    } else if (w < 1024) {
      scale = 0.52;
      baseY = 0.36;
    }
    headGroup.userData.baseScale = scale;
    headGroup.userData.baseY = baseY;
  }

  let released = false;

  const onResize = () => {
    if (!renderer || !camera || released) return;
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(RENDER_RATIO);
    renderer.setSize(w, h, false);
    applyResponsivePlacement();
  };

  function pickGazeFrame(nx, ny, isIdleDown) {
    if (isIdleDown) return E.look_down;
    const DEAD = 0.24;
    if (Math.abs(nx) < DEAD && Math.abs(ny) < DEAD) return E.neutral;
    if (Math.abs(nx) >= Math.abs(ny)) {
      return nx < -DEAD ? E.look_left : E.look_right;
    }
    return ny < -DEAD ? E.look_up : E.look_down;
  }

  function triggerHeadClick() {
    if (ready) {
      blink.stage = 0;
      if (clickCount % 2 === 0) {
        reaction.type = 'wink_smile';
      } else {
        reaction.type = 'surprise';
      }
      reaction.elapsed = 0;
    }
    clickCount++;
    if (onThought) {
      onThought(THOUGHTS[thoughtIdx % THOUGHTS.length]);
      thoughtIdx++;
    }
  }

  function renderTestState() {
    if (!testOverride || !ready) return;
    const o = testOverride;
    const eIdx = E[o.eye] ?? E.neutral;
    const mIdx = M[o.mouth] ?? M.neutral;
    const baseScale = headGroup.userData.baseScale ?? 0.78;
    const baseY = headGroup.userData.baseY ?? -0.02;
    headGroup.rotation.set(o.ny * MAX_PITCH, o.nx * MAX_YAW, 0);
    headGroup.position.set(o.nx * MAX_PARALLAX, baseY - o.ny * MAX_PARALLAX, 0);
    headGroup.scale.setScalar(baseScale);
    shaderMat.uniforms.uPointer.value.set(o.nx, o.ny);
    shaderMat.uniforms.uTheme.value = o.theme ?? currentTheme;
    shaderMat.uniforms.uEyeFrameA.value = eIdx;
    shaderMat.uniforms.uEyeFrameB.value = eIdx;
    shaderMat.uniforms.uEyeBlend.value = 1;
    shaderMat.uniforms.uMouthFrameA.value = mIdx;
    shaderMat.uniforms.uMouthFrameB.value = mIdx;
    shaderMat.uniforms.uMouthBlend.value = 1;
    renderer.render(scene, camera);
  }

  function tick(now) {
    if (!running || disposed) return;
    raf = requestAnimationFrame(tick);
    if (!ready) return;

    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    const t = now * 0.001;

    if (testOverride) {
      renderTestState();
      return;
    }

    const tEase = 1 - Math.exp(-dt * 7.2);
    currentTheme += (targetTheme - currentTheme) * tEase;
    if (Math.abs(targetTheme - currentTheme) < 0.001) currentTheme = targetTheme;

    const isTouch = window.innerWidth < 900 || window.matchMedia('(pointer: coarse)').matches;
    const idleSec = (now - lastMoveTime) / 1000;
    const isIdleDown = !isTouch && idleSec > IDLE_DOWN_SEC && !hoverMood && !reaction.type;
    let effPtrX = isIdleDown ? 0 : pointer.x;
    let effPtrY = isIdleDown ? 0.52 : pointer.y;

    // On touch devices with no recent pointer movement, gently drift gaze & head
    if (isTouch && idleSec > 2.2 && !hoverMood && !reaction.type) {
      effPtrX = Math.sin(t * 0.55) * 0.36;
      effPtrY = Math.sin(t * 0.38 + 0.8) * 0.16;
    }

    gazePtrX = THREE.MathUtils.damp(gazePtrX, effPtrX, 16.0, dt);
    gazePtrY = THREE.MathUtils.damp(gazePtrY, effPtrY, 16.0, dt);
    const baseGaze = pickGazeFrame(gazePtrX, gazePtrY, isIdleDown);

    let extraTiltZ = 0;
    let extraLiftY = 0;
    let desiredEye = baseGaze;
    let eyeFade = 0.050;
    let desiredMouth = Math.hypot(pointer.x, pointer.y * 0.9) < 0.42 && !isIdleDown ? M.smile_soft : M.neutral;
    let mouthFade = 0.180;

    // Context-aware hover choreography (existing expressions only)
    if (hoverMood === 'warm') {
      desiredMouth = M.smile_soft;
    } else if (hoverMood === 'curious') {
      desiredMouth = M.mouth_part;
      mouthFade = 0.110;
      extraTiltZ = 0.042;
    } else if (hoverMood === 'playful') {
      desiredEye = E.wink;
      eyeFade = 0.045;
      desiredMouth = M.smile_soft;
      extraTiltZ = -0.028;
    } else if (hoverMood === 'excited') {
      desiredEye = E.wink;
      eyeFade = 0.045;
      desiredMouth = M.smile_teeth;
      mouthFade = 0.110;
      extraTiltZ = 0.036;
    }

    // Click reactions take priority
    if (reaction.type === 'wink_smile') {
      reaction.elapsed += dt;
      if (reaction.elapsed < 0.85) {
        desiredEye = E.wink;
        eyeFade = 0.045;
        desiredMouth = M.smile_teeth;
        mouthFade = 0.110;
        const p = reaction.elapsed / 0.85;
        extraTiltZ = Math.sin(p * Math.PI) * 0.052;
        extraLiftY = Math.sin(p * Math.PI) * 0.022;
      } else if (reaction.elapsed < 1.12) {
        desiredEye = baseGaze;
        desiredMouth = M.smile_soft;
        mouthFade = 0.160;
      } else {
        reaction.type = null;
      }
    } else if (reaction.type === 'surprise') {
      reaction.elapsed += dt;
      if (reaction.elapsed < 0.06) {
        desiredEye = E.blink_half;
        eyeFade = 0.030;
        desiredMouth = M.mouth_part;
        mouthFade = 0.085;
      } else if (reaction.elapsed < 0.14) {
        desiredEye = E.blink_closed;
        eyeFade = 0.030;
        desiredMouth = M.mouth_part;
        mouthFade = 0.085;
      } else if (reaction.elapsed < 0.70) {
        desiredEye = baseGaze;
        desiredMouth = M.mouth_part;
        mouthFade = 0.085;
        extraLiftY = Math.sin(((reaction.elapsed - 0.14) / 0.56) * Math.PI) * 0.026;
      } else {
        reaction.type = null;
      }
    } else if (!hoverMood || hoverMood === 'warm' || hoverMood === 'curious') {
      // Natural 3-stage blink scheduler
      if (blink.stage === 0) {
        if (t >= blink.nextAt) {
          blink.stage = 1;
          blink.elapsed = 0;
          blink.doubleQueued = Math.random() < 0.20;
        }
      } else {
        blink.elapsed += dt;
        if (blink.stage === 1) {
          desiredEye = E.blink_half;
          eyeFade = 0.022;
          if (blink.elapsed >= 0.040) { blink.stage = 2; blink.elapsed = 0; }
        } else if (blink.stage === 2) {
          desiredEye = E.blink_closed;
          eyeFade = 0.020;
          if (blink.elapsed >= 0.095) { blink.stage = 3; blink.elapsed = 0; }
        } else if (blink.stage === 3) {
          desiredEye = E.blink_half;
          eyeFade = 0.022;
          if (blink.elapsed >= 0.045) {
            blink.stage = 0;
            blink.nextAt = blink.doubleQueued
              ? ((blink.doubleQueued = false), t + 0.15)
              : t + 3.2 + Math.random() * 2.6;
          }
        }
      }
    }

    eyeCh.setTarget(desiredEye, eyeFade);
    mouthCh.setTarget(desiredMouth, mouthFade);
    eyeCh.step(dt);
    mouthCh.step(dt);

    const targetRotY = effPtrX * MAX_YAW;
    const targetRotX = effPtrY * MAX_PITCH;
    const targetPosX = effPtrX * MAX_PARALLAX;
    const targetPosY = -effPtrY * MAX_PARALLAX;

    curRotY = THREE.MathUtils.damp(curRotY, targetRotY, 6.2, dt);
    curRotX = THREE.MathUtils.damp(curRotX, targetRotX, 6.2, dt);
    curRotZ = THREE.MathUtils.damp(curRotZ, extraTiltZ, 8.0, dt);
    curPosX = THREE.MathUtils.damp(curPosX, targetPosX, 5.2, dt);
    curPosY = THREE.MathUtils.damp(curPosY, targetPosY + extraLiftY, 6.0, dt);
    curPtrX = THREE.MathUtils.damp(curPtrX, effPtrX, 6.0, dt);
    curPtrY = THREE.MathUtils.damp(curPtrY, effPtrY, 6.0, dt);

    const baseScale = headGroup.userData.baseScale ?? 0.78;
    const baseY = headGroup.userData.baseY ?? -0.02;
    const bobY = Math.sin(t * 1.15) * 0.022;
    const swayZ = Math.sin(t * 0.65) * 0.008;
    const breathScale = baseScale * (1.0 + Math.sin(t * 1.15) * 0.005);

    headGroup.rotation.set(curRotX, curRotY, curRotZ + swayZ);
    headGroup.position.set(curPosX, baseY + curPosY + bobY, 0);
    headGroup.scale.setScalar(breathScale);

    shaderMat.uniforms.uPointer.value.set(curPtrX, curPtrY);
    shaderMat.uniforms.uTheme.value = currentTheme;
    shaderMat.uniforms.uEyeFrameA.value = eyeCh.a;
    shaderMat.uniforms.uEyeFrameB.value = eyeCh.b;
    shaderMat.uniforms.uEyeBlend.value = eyeCh.blend;
    shaderMat.uniforms.uMouthFrameA.value = mouthCh.a;
    shaderMat.uniforms.uMouthFrameB.value = mouthCh.b;
    shaderMat.uniforms.uMouthBlend.value = mouthCh.blend;

    renderer.render(scene, camera);
  }

  async function loadAssets() {
    const loadTex = async (url, fallbackUrl, colorSpace) => {
      const fetchImage = (src) =>
        new Promise((resolve, reject) => {
          const img = new Image();
          img.decoding = 'async';
          img.onload = async () => {
            try {
              if (typeof img.decode === 'function') await img.decode();
            } catch {}
            resolve(img);
          };
          img.onerror = reject;
          img.src = src;
        });

      let img;
      try {
        img = await fetchImage(url);
      } catch (err) {
        if (!fallbackUrl) throw err;
        img = await fetchImage(fallbackUrl);
      }
      const tex = new THREE.Texture(img);
      tex.colorSpace = colorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), MAX_ANISOTROPY);
      tex.needsUpdate = true;
      loadedTextures.push(tex);
      return tex;
    };

    const basePath = '/public/assets/head';
    const [mJson, baseMap, depthMap, eyesAtlas, eyesMask, mouthAtlas, mouthMask] = await Promise.all([
      fetch(`${basePath}/expressions/expressions.json`).then((r) => r.json()),
      loadTex(`${basePath}/my-head-cutout.webp`, `${basePath}/my-head-cutout.png`, THREE.SRGBColorSpace),
      loadTex(`${basePath}/my-head-depth.webp`, `${basePath}/my-head-depth.png`, THREE.NoColorSpace),
      loadTex(`${basePath}/expressions/eyes-atlas.webp`, `${basePath}/expressions/eyes-atlas.png`, THREE.SRGBColorSpace),
      loadTex(`${basePath}/expressions/eyes-mask.png`, null, THREE.NoColorSpace),
      loadTex(`${basePath}/expressions/mouth-atlas.webp`, `${basePath}/expressions/mouth-atlas.png`, THREE.SRGBColorSpace),
      loadTex(`${basePath}/expressions/mouth-mask.png`, null, THREE.NoColorSpace),
    ]);

    if (disposed) return;
    meta = mJson;
    E = meta.eyes.frames;
    M = meta.mouth.frames;

    const img = baseMap.image;
    const aspect = img.naturalWidth / img.naturalHeight;
    const height = 1.98;
    const width = height * aspect;

    const sc = document.createElement('canvas');
    const sw = 128;
    const sh = Math.round(128 / aspect);
    sc.width = sw;
    sc.height = sh;
    const ctx = sc.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(depthMap.image, 0, 0, sw, sh);
    const data = ctx.getImageData(0, 0, sw, sh).data;
    let sum = 0;
    let count = 0;
    for (let i = 0; i < data.length; i += 4) {
      const v = data[i] / 255;
      if (v > 0.08) { sum += v; count++; }
    }
    const depthCenter = count > 0 ? sum / count : 0.55;

    const er = meta.eyes.rect;
    const mr = meta.mouth.rect;

    geometry = createHeadGrid(width, height, img);
    shaderMat = new THREE.ShaderMaterial({
      uniforms: {
        uBaseMap: { value: baseMap },
        uDepthMap: { value: depthMap },
        uDepthScale: { value: DEPTH_SCALE },
        uDepthCenter: { value: depthCenter },
        uDepthTexel: { value: new THREE.Vector2(1 / depthMap.image.naturalWidth, 1 / depthMap.image.naturalHeight) },
        uNormalStrength: { value: 2.8 },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uTheme: { value: currentTheme },

        uEyesAtlas: { value: eyesAtlas },
        uEyesMask: { value: eyesMask },
        uEyesRect: { value: new THREE.Vector4(er.u0, er.v0, er.u1, er.v1) },
        uEyesGrid: { value: new THREE.Vector2(meta.eyes.cols, meta.eyes.rows) },
        uEyeFrameA: { value: E.neutral },
        uEyeFrameB: { value: E.neutral },
        uEyeBlend: { value: 1 },

        uMouthAtlas: { value: mouthAtlas },
        uMouthMask: { value: mouthMask },
        uMouthRect: { value: new THREE.Vector4(mr.u0, mr.v0, mr.u1, mr.v1) },
        uMouthGrid: { value: new THREE.Vector2(meta.mouth.cols, meta.mouth.rows) },
        uMouthFrameA: { value: M.neutral },
        uMouthFrameB: { value: M.neutral },
        uMouthBlend: { value: 1 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: true,
      side: THREE.FrontSide,
    });

    const mesh = new THREE.Mesh(geometry, shaderMat);
    headGroup.add(mesh);
    eyeCh = createChannel(E.neutral);
    mouthCh = createChannel(M.neutral);
    ready = true;
    onResize();
    applyResponsivePlacement();
    headGroup.scale.setScalar(headGroup.userData.baseScale ?? 0.74);
    headGroup.position.set(0, headGroup.userData.baseY ?? -0.02, 0);
    if (!released) {
      renderer.render(scene, camera);
    }
    canvas.classList.add('is-ready');
    onFirstFrame?.();
  }

  return {
    mount() {
      if (mounted || disposed) return;
      mounted = true;

      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(RENDER_RATIO);
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x000000, 0);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(34, window.innerWidth / window.innerHeight, 0.1, 20);
      camera.position.set(0, 0, 3.65);

      headGroup = new THREE.Group();
      scene.add(headGroup);

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onPointerLeave);
      window.addEventListener('resize', onResize);

      loadAssets().catch((err) => console.error('Failed to load avatar head:', err));
    },
    pause() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
    resume() {
      if (running || disposed || !renderer) return;
      running = true;
      lastFrame = performance.now();
      raf = requestAnimationFrame(tick);
    },
    /** Frees the full-size drawing buffers while the hero is out of sight. */
    release() {
      if (!renderer || released) return;
      released = true;
      renderer.setSize(1, 1, false);
    },
    /** Brings them back already drawn, so the head never blinks out. */
    restore() {
      if (!renderer || !released) return;
      released = false;
      onResize();
      this.renderStatic();
    },
    isRunning() {
      return running;
    },
    resize: onResize,
    dispose() {
      disposed = true;
      this.pause();
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('resize', onResize);
      loadedTextures.forEach((t) => t.dispose());
      geometry?.dispose();
      shaderMat?.dispose();
      renderer?.dispose();
      renderer = null;
    },
    setTheme(val, instant = false) {
      targetTheme = Math.max(0, Math.min(1, val));
      if (instant) currentTheme = targetTheme;
    },
    setHoverMood(mood) {
      hoverMood = mood;
    },
    triggerHeadClick,
    renderStatic() {
      if (ready && renderer && scene && camera) {
        renderer.render(scene, camera);
      }
    },
    getLoadedExpressions() {
      if (!meta) return { eyes: [], mouth: [] };
      return {
        eyes: Object.keys(meta.eyes.frames),
        mouth: Object.keys(meta.mouth.frames),
      };
    },
    getHeadBounds() {
      if (!ready || !headGroup || !camera || !geometry) return null;
      const params = geometry.parameters;
      if (!params) return null;
      const gw = params.width;
      const gh = params.height;
      const x0 = (HEAD_ALPHA_UV.u0 - 0.5) * gw;
      const x1 = (HEAD_ALPHA_UV.u1 - 0.5) * gw;
      const yTop = (0.5 - HEAD_ALPHA_UV.vTop) * gh;
      const yBot = (0.5 - HEAD_ALPHA_UV.vBot) * gh;

      headGroup.updateMatrixWorld(true);
      camera.updateMatrixWorld(true);

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const corners = [
        new THREE.Vector3(x0, yTop, 0),
        new THREE.Vector3(x1, yTop, 0),
        new THREE.Vector3(x1, yBot, 0),
        new THREE.Vector3(x0, yBot, 0),
      ];

      let left = Infinity;
      let right = -Infinity;
      let top = Infinity;
      let bottom = -Infinity;
      for (const c of corners) {
        c.applyMatrix4(headGroup.matrixWorld);
        c.project(camera);
        const sx = (c.x * 0.5 + 0.5) * vw;
        const sy = (-c.y * 0.5 + 0.5) * vh;
        if (sx < left) left = sx;
        if (sx > right) right = sx;
        if (sy < top) top = sy;
        if (sy > bottom) bottom = sy;
      }

      return {
        left,
        top,
        right,
        bottom,
        width: Math.max(1, right - left),
        height: Math.max(1, bottom - top),
        cx: (left + right) * 0.5,
        cy: (top + bottom) * 0.5,
      };
    },
    setTestState(opts) {
      if (!ready) return null;
      testOverride = {
        eye: opts.eye ?? 'neutral',
        mouth: opts.mouth ?? 'neutral',
        nx: opts.nx ?? 0,
        ny: opts.ny ?? 0,
        theme: opts.theme,
      };
      renderTestState();
      return { ...testOverride, eyes: Object.keys(E), mouthList: Object.keys(M) };
    },
    clearTestState() {
      testOverride = null;
    },
  };
}
