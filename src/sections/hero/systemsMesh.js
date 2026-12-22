import * as THREE from '../../../public/vendor/three.module.js';

const PROJECT_TILES = [
  {
    id: 'litmus',
    title: 'LITMUS',
    desc: 'AI Code Verification',
    logo: '/public/assets/projects/litmus.png',
    tone: 'light',
    initLeft: 21,
    initTop: 34,
    initRot: -5,
    spiralDir: 1,
    spiralSpeed: 3.1,
  },
  {
    id: 'tangled',
    title: 'TANGLED',
    desc: 'Private Data Runtime',
    logo: '/public/assets/projects/tangled.png',
    tone: 'light',
    initLeft: 79,
    initTop: 32,
    initRot: 6,
    spiralDir: -1,
    spiralSpeed: 3.4,
  },
  {
    id: 'dictlo',
    title: 'DICTLO',
    desc: 'Offline Speech Engine',
    logo: '/public/assets/projects/dictlo.jpeg',
    tone: 'dark',
    initLeft: 24,
    initTop: 68,
    initRot: 4,
    spiralDir: -1,
    spiralSpeed: 2.9,
  },
  {
    id: 'rover',
    title: 'ROVER',
    desc: 'Governed Browser Runtime',
    logo: '/public/assets/projects/rover.jpeg',
    tone: 'dark',
    initLeft: 76,
    initTop: 69,
    initRot: -6,
    spiralDir: 1,
    spiralSpeed: 3.6,
  },
];

// Hyperbolic gravity-well curvature parameters
const RIM_RADIUS = 18.0;
const DIVE_START = 0.22;
const FLOW_SPEED = 12.0;
const IDLE_FLOW = 0.28;
const GRID_BRIGHTNESS = 0.94;
const RIM_LIFT = 7.0;
const LIFT_START = 3.0;
const LIFT_CURVE = 2.0;
const END_FLARE = 9.0;
const FLARE_K = 0.35 * Math.max(END_FLARE - 1, 0);

const baseRadius = (depth) => 1.0 + 5.95 / (depth + 0.35);
const funnelRadius = (depth) => baseRadius(depth) + FLARE_K / (40.0 - depth + 0.35);
const funnelHeight = (depth) => {
  const r = baseRadius(depth);
  const t = Math.min(Math.max((r - LIFT_START) / (18.0 - LIFT_START), 0), 1);
  return RIM_LIFT * Math.pow(t, LIFT_CURVE) - depth;
};

const FUNNEL_VERT = /* glsl */ `
  attribute float aS;
  attribute float aDepth;
  varying vec2 vUv;
  varying float vS;
  varying float vDepth;
  varying vec3 vWorld;

  void main() {
    vUv = uv;
    vS = aS;
    vDepth = aDepth;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FUNNEL_FRAG = /* glsl */ `
  uniform float uFlow;
  uniform float uRadialLines;
  uniform float uRingSpacing;
  uniform float uGridBrightness;
  uniform float uTotalArc;
  uniform float uAperture;
  varying vec2 vUv;
  varying float vS;
  varying float vDepth;
  varying vec3 vWorld;

  float gridLine(float c, float w) {
    float fw = max(fwidth(c), 1e-4);
    float d = abs(fract(c - 0.5) - 0.5) / fw;
    float l = 1.0 - clamp(d / w, 0.0, 1.0);
    return l * (1.0 - smoothstep(0.18, 0.45, fw));
  }

  void main() {
    float r = length(vWorld.xz);
    float lines = max(
      gridLine(vUv.x * uRadialLines, 1.3),
      gridLine(vS / uRingSpacing + uFlow, 1.3)
    );

    // Glacial ice-silver wireframe lines brightening cleanly toward the vortex throat
    float throatMix = 1.0 - smoothstep(1.6, ${RIM_RADIUS.toFixed(1)}, r);
    vec3 edgeColor = vec3(0.651, 0.839, 1.000);   // #A6D6FF frosted ice-silver
    vec3 throatColor = vec3(0.855, 0.941, 1.000); // #DAF0FF luminous ice-white
    vec3 wireTint = mix(edgeColor, throatColor, throatMix);
    float lineAlpha = mix(0.28, 0.72, throatMix) * uGridBrightness;

    // Luminous glacial cyan-to-ice-white core depth halo
    float coreGlow = smoothstep(8.0, 32.0, vDepth) * 0.22;
    vec3 coreTint = mix(vec3(0.310, 0.659, 1.000), vec3(0.867, 0.949, 1.000), smoothstep(20.0, 38.0, vDepth));

    vec3 col = wireTint * lines * lineAlpha + coreTint * coreGlow * (0.45 + 0.55 * uAperture);

    // Soft outer rim and bottom flare fade
    float rimFade = pow(smoothstep(0.0, 16.0, vS), 1.7);
    float botFade = pow(smoothstep(0.0, 8.0, uTotalArc - vS), 1.5);
    float alpha = clamp((lines * lineAlpha + coreGlow * 0.55) * rimFade * botFade, 0.0, 1.0);

    gl_FragColor = vec4(col * rimFade * botFade, alpha);
  }
`;

const STAR_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vTwinkle;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vTwinkle = 0.42 + 0.58 * sin(uTime * (1.4 + aSeed * 2.8) + aSeed * 40.0);
    gl_PointSize = (1.8 + aSeed * 2.1) * uPixelRatio * (6.0 / max(1.0, -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`;

const STAR_FRAG = /* glsl */ `
  varying float vTwinkle;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 iceStar = vec3(0.76, 0.90, 1.0);
    gl_FragColor = vec4(iceStar * a * vTwinkle, a * vTwinkle);
  }
`;

function buildFunnelGeometry(radialSegs = 192, depthSegs = 420) {
  const positions = [];
  const uvs = [];
  const arcArr = [];
  const depthArr = [];
  const indices = [];
  const profile = [];

  let totalArc = 0;
  let prev = null;
  for (let i = 0; i <= depthSegs; i++) {
    const d = 40.0 * (1.0 - Math.cos((i / depthSegs) * Math.PI)) * 0.5;
    const pt = { r: funnelRadius(d), y: funnelHeight(d), d, s: 0 };
    if (prev) totalArc += Math.hypot(pt.r - prev.r, pt.y - prev.y);
    pt.s = totalArc;
    profile.push(pt);
    prev = pt;
  }

  for (let i = 0; i <= depthSegs; i++) {
    const { r, y, s, d } = profile[i];
    for (let j = 0; j <= radialSegs; j++) {
      const f = j / radialSegs;
      const theta = f * Math.PI * 2;
      positions.push(Math.cos(theta) * r, y, Math.sin(theta) * r);
      uvs.push(f, i / depthSegs);
      arcArr.push(s);
      depthArr.push(d);
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < depthSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = a + stride;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('aS', new THREE.Float32BufferAttribute(arcArr, 1));
  geom.setAttribute('aDepth', new THREE.Float32BufferAttribute(depthArr, 1));
  geom.setIndex(indices);
  geom.userData.totalArc = totalArc;
  return geom;
}

function buildStarfield(count = 280) {
  let seed = 1337;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 0x100000000;
  };

  const pos = new Float32Array(count * 3);
  const seeds = new Float32Array(count);
  const meta = [];

  for (let i = 0; i < count; i++) {
    const depth = 0.5 + 16.0 * Math.pow(rand(), 1.5);
    const radius = 0.75 * funnelRadius(depth) * Math.sqrt(rand());
    const angle = rand() * Math.PI * 2;
    pos.set([Math.cos(angle) * radius, -depth, Math.sin(angle) * radius], i * 3);
    seeds[i] = rand();
    meta.push({ angle, radius, depth, speedY: 0.014 + 0.026 * rand() });
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  return { geom, meta };
}

function easeInOutQuad(x) {
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function createSystemsMesh({ canvas, cardsContainer, onSelectProject } = {}) {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let renderer = null;
  let scene = null;
  let camera = null;
  let funnelMesh = null;
  let funnelGeom = null;
  let funnelMat = null;
  let starPoints = null;
  let starGeom = null;
  let starMat = null;
  let starMeta = [];

  let mounted = false;
  let disposed = false;
  let running = false;
  let raf = 0;
  let lastFrame = performance.now();
  let startTime = performance.now();

  let targetProgress = 0;
  let currentProgress = 0;
  let flowAccum = 0;
  let hoveredCardId = null;

  const camPosCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 9, 16),
    new THREE.Vector3(0, 4, 7),
    new THREE.Vector3(0, 0, 2),
    new THREE.Vector3(0, -6, 0.2),
    new THREE.Vector3(0, -25, 0),
    new THREE.Vector3(0, -46, 0),
  ]);

  const camLookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -2.5, 0),
    new THREE.Vector3(0, -5, 0),
    new THREE.Vector3(0, -9, 0),
    new THREE.Vector3(0, -18, 0),
    new THREE.Vector3(0, -40, 0),
    new THREE.Vector3(0, -70, 0),
  ]);

  const upStart = new THREE.Vector3(0, 1, 0);
  const upEnd = new THREE.Vector3(0, 0, -1);
  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();
  const tmpUp = new THREE.Vector3();

  const cardEls = [];

  function buildCards() {
    if (!cardsContainer) return;
    cardsContainer.innerHTML = '';
    cardEls.length = 0;

    PROJECT_TILES.forEach((tile) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sys-card';
      btn.dataset.projectId = tile.id;
      btn.setAttribute('aria-label', `Open ${tile.title} — ${tile.desc}`);
      btn.innerHTML = `
        <span class="sys-card__logo sys-card__logo--${tile.tone}">
          <img src="${tile.logo}" alt="${tile.title} logo" loading="eager" decoding="async" />
        </span>
        <span class="sys-card__meta">
          <span class="sys-card__title">${tile.title}</span>
          <span class="sys-card__desc">${tile.desc}</span>
        </span>
      `;
      btn.addEventListener('pointerenter', () => {
        hoveredCardId = tile.id;
      });
      btn.addEventListener('pointerleave', () => {
        if (hoveredCardId === tile.id) hoveredCardId = null;
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectProject?.(tile.id);
      });
      cardsContainer.appendChild(btn);
      cardEls.push({ el: btn, tile });
    });
  }

  function updateCards(progress, elapsed) {
    if (!cardEls.length) return;
    const isNarrow = window.innerWidth < 768;
    const scaleBase = Math.min(window.innerWidth, 1600);

    // Keep tiles clearly visible & clickable across Phase 1 & Phase 2, then dive cleanly in Phase 3
    const cascade = THREE.MathUtils.clamp((progress - 0.04) / 0.72, 0, 1);
    const spiralPow = Math.pow(cascade, 1.55);

    cardEls.forEach(({ el, tile }, idx) => {
      if (reducedMotion) {
        const left = isNarrow ? (idx % 2 === 0 ? 27 : 73) : tile.initLeft;
        const top = isNarrow ? (idx < 2 ? 28 : 74) : tile.initTop;
        el.style.left = `${left}%`;
        el.style.top = `${top}%`;
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = 'translate(-50%, -50%) scale(1)';
        el.style.zIndex = String(15 + idx);
        return;
      }

      if (cascade >= 0.99 || progress >= 0.80) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      const isHovered = hoveredCardId === tile.id;
      const baseLeft = isNarrow ? (idx % 2 === 0 ? 26 : 74) : tile.initLeft;
      const baseTop = isNarrow ? (idx < 2 ? 29 : 71) : tile.initTop;

      const dx = baseLeft - 50;
      const dy = baseTop - 52;
      const pull = 1 - 0.86 * Math.pow(cascade, 1.38);
      const radius = Math.hypot(dx, dy) * pull;
      const drift = isHovered ? 0 : Math.sin(elapsed * 1.15 + idx * 1.6) * 1.1;
      const theta = Math.atan2(dy, dx) + spiralPow * tile.spiralSpeed * 0.28 * tile.spiralDir;

      const left = 50 + radius * Math.cos(theta);
      const top = 52 + radius * Math.sin(theta) + drift;

      const depthFall = Math.pow(cascade, 2.1);
      const tilt = (isHovered ? 0 : 42) * Math.pow(cascade, 1.35);
      const rx = Math.sin(theta) * tilt;
      const ry = Math.cos(theta) * tilt;
      const rz = isHovered ? 0 : tile.initRot * (1 - cascade * 0.5) + 18 * spiralPow * tile.spiralDir;

      const opacity = (1 - smoothstep(0.68, 0.96, cascade)) * smoothstep(0.0, 0.08, progress + 0.06);
      const hoverScale = isHovered ? 1.07 : 1.0;
      const scale = (1 - 0.16 * depthFall) * hoverScale;
      const tz = isHovered ? 40 : -depthFall * scaleBase * 0.52;

      el.style.left = `${left.toFixed(2)}%`;
      el.style.top = `${top.toFixed(2)}%`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = isHovered ? '40' : String(Math.round((1 - depthFall) * 20));
      el.style.transform = `translate(-50%, -50%) translateZ(${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotate(${rz.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      el.style.pointerEvents = opacity < 0.22 ? 'none' : 'auto';
    });
  }

  function applyCameraAndUniforms(progress, dt, elapsed) {
    if (!camera || !funnelMat) return;
    const clamped = THREE.MathUtils.clamp((progress - DIVE_START) / (1.0 - DIVE_START), 0, 1);
    const dive = easeInOutQuad(clamped);

    camPosCurve.getPoint(dive, tmpPos);
    camLookCurve.getPoint(dive, tmpLook);
    camera.position.copy(tmpPos);
    tmpUp.copy(upStart).lerp(upEnd, dive).normalize();
    camera.up.copy(tmpUp);
    camera.lookAt(tmpLook);

    const aperture = smoothstep(0.80, 1.0, progress);
    funnelMat.uniforms.uFlow.value = flowAccum;
    funnelMat.uniforms.uAperture.value = aperture;

    if (starMat && starPoints) {
      starMat.uniforms.uTime.value = elapsed;
      starMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
      starPoints.rotation.y += 0.06 * dt;
      const attr = starGeom.attributes.position;
      for (let i = 0; i < starMeta.length; i++) {
        const m = starMeta[i];
        m.depth -= m.speedY * (dt * 60);
        if (m.depth < 0.25) m.depth = 16.0;
        attr.setY(i, -m.depth);
      }
      attr.needsUpdate = true;
    }

    updateCards(progress, elapsed);
  }

  function renderFrame(dt, elapsed) {
    if (!renderer || !scene || !camera) return;
    const prev = currentProgress;
    currentProgress = THREE.MathUtils.damp(currentProgress, targetProgress, 7.0, dt);
    if (Math.abs(targetProgress - currentProgress) < 0.0008) {
      currentProgress = targetProgress;
    }
    flowAccum += dt * IDLE_FLOW + (currentProgress - prev) * FLOW_SPEED;
    applyCameraAndUniforms(currentProgress, dt, elapsed);
    renderer.render(scene, camera);
  }

  function tick(now) {
    if (!running || disposed) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    renderFrame(dt, (now - startTime) * 0.001);
  }

  function resize() {
    if (!renderer || !camera) return;
    const w = Math.max(2, window.innerWidth);
    const h = Math.max(2, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    applyCameraAndUniforms(currentProgress, 0, (performance.now() - startTime) * 0.001);
    renderer.render(scene, camera);
  }

  return {
    mount() {
      if (mounted || disposed || !canvas) return;
      mounted = true;

      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.setClearColor(0x040811, 0);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.05, 200);

      funnelGeom = buildFunnelGeometry(192, 420);
      funnelMat = new THREE.ShaderMaterial({
        vertexShader: FUNNEL_VERT,
        fragmentShader: FUNNEL_FRAG,
        uniforms: {
          uFlow: { value: 0 },
          uRadialLines: { value: 28 },
          uRingSpacing: { value: 1.25 },
          uGridBrightness: { value: GRID_BRIGHTNESS },
          uTotalArc: { value: funnelGeom.userData.totalArc },
          uAperture: { value: 0 },
        },
        transparent: true,
        depthWrite: true,
        side: THREE.DoubleSide,
      });
      funnelMesh = new THREE.Mesh(funnelGeom, funnelMat);
      scene.add(funnelMesh);

      const builtStars = buildStarfield(280);
      starGeom = builtStars.geom;
      starMeta = builtStars.meta;
      starMat = new THREE.ShaderMaterial({
        vertexShader: STAR_VERT,
        fragmentShader: STAR_FRAG,
        uniforms: {
          uTime: { value: 0 },
          uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      starPoints = new THREE.Points(starGeom, starMat);
      starPoints.renderOrder = 3;
      scene.add(starPoints);

      buildCards();
      applyCameraAndUniforms(0, 0, 0);
      renderer.render(scene, camera);
    },
    setProgress(val, instant = false) {
      targetProgress = THREE.MathUtils.clamp(val, 0, 1);
      if (instant) {
        currentProgress = targetProgress;
        applyCameraAndUniforms(currentProgress, 0, (performance.now() - startTime) * 0.001);
        if (renderer && scene && camera) renderer.render(scene, camera);
      }
    },
    getProgress() {
      return currentProgress;
    },
    getTargetProgress() {
      return targetProgress;
    },
    pause() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
    resume() {
      if (running || disposed || !renderer) return;
      if (reducedMotion) {
        applyCameraAndUniforms(targetProgress, 0, 0);
        renderer.render(scene, camera);
        return;
      }
      running = true;
      lastFrame = performance.now();
      raf = requestAnimationFrame(tick);
    },
    isRunning() {
      return running;
    },
    resize,
    dispose() {
      disposed = true;
      this.pause();
      funnelGeom?.dispose();
      funnelMat?.dispose();
      starGeom?.dispose();
      starMat?.dispose();
      renderer?.dispose();
      renderer = null;
      if (cardsContainer) cardsContainer.innerHTML = '';
    },
  };
}
