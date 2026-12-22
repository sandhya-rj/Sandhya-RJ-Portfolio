import * as THREE from '../../../public/vendor/three.module.js';

const PROJECT_TILES = [
  {
    id: 'litmus',
    title: 'LITMUS',
    desc: 'AI Code Verification',
    logo: '/public/assets/projects/litmus.png',
    tone: 'light',
    initLeft: 18,
    initTop: 31,
    initRot: -7,
    baseTiltX: 24,
    baseTiltY: 32,
    spiralDir: 1,
    spiralSpeed: 3.8,
    throatX: -1.15,
    throatZ: 0.45,
    throatY: -5.2,
  },
  {
    id: 'tangled',
    title: 'TANGLED',
    desc: 'Private Data Runtime',
    logo: '/public/assets/projects/tangled.png',
    tone: 'light',
    initLeft: 82,
    initTop: 30,
    initRot: 8,
    baseTiltX: 22,
    baseTiltY: -34,
    spiralDir: -1,
    spiralSpeed: 4.1,
    throatX: 1.05,
    throatZ: -0.32,
    throatY: -8.6,
  },
  {
    id: 'dictlo',
    title: 'DICTLO',
    desc: 'Offline Speech Engine',
    logo: '/public/assets/projects/dictlo.jpeg',
    tone: 'dark',
    initLeft: 23,
    initTop: 69,
    initRot: 5,
    baseTiltX: 30,
    baseTiltY: 26,
    spiralDir: -1,
    spiralSpeed: 3.5,
    throatX: -0.82,
    throatZ: -0.48,
    throatY: -12.4,
  },
  {
    id: 'rover',
    title: 'ROVER',
    desc: 'Governed Browser Runtime',
    logo: '/public/assets/projects/rover.jpeg',
    tone: 'dark',
    initLeft: 77,
    initTop: 70,
    initRot: -6,
    baseTiltX: 30,
    baseTiltY: -28,
    spiralDir: 1,
    spiralSpeed: 4.3,
    throatX: 0.72,
    throatZ: 0.42,
    throatY: -16.8,
  },
];

// Hyperbolic gravity-well curvature constants
const RIM_RADIUS = 18.0;
const DIVE_START = 0.22;
const FLOW_SPEED = 12.0;
const IDLE_FLOW = 0.28;
const GRID_BRIGHTNESS = 0.88;
const RIM_LIFT = 7.0;
const LIFT_START = 3.0;
const LIFT_CURVE = 2.0;
const END_FLARE = 9.0;
const FLARE_K = 0.35 * Math.max(END_FLARE - 1.0, 0.0);

const baseRadius = (depth) => 1.0 + 5.95 / (depth + 0.35);
const funnelRadius = (depth) => baseRadius(depth) + FLARE_K / (40.0 - depth + 0.35);
const funnelHeight = (depth) => {
  const r = baseRadius(depth);
  const t = Math.min(Math.max((r - LIFT_START) / (RIM_RADIUS - LIFT_START), 0), 1);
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

  // Anti-aliased grid line, ~w px wide; fades out cleanly where lines compress
  float gridLine(float c, float w) {
    float fw = max(fwidth(c), 1e-4);
    float d = abs(fract(c - 0.5) - 0.5) / fw;
    float l = 1.0 - clamp(d / w, 0.0, 1.0);
    return l * (1.0 - smoothstep(0.18, 0.45, fw));
  }

  void main() {
    float r = length(vWorld.xz);
    float u = vUv.x * uRadialLines;
    float v = vS / uRingSpacing + uFlow;

    // Crisp luminous wireframe lines
    float lines = max(gridLine(u, 1.3), gridLine(v, 1.3));
    // Subtle optical glow halo around each line to match high-contrast bloom feel
    float halo = max(gridLine(u, 3.8), gridLine(v, 3.8)) * 0.24;

    // Glacial ice-white near throat fading to glacier silver at outer rim
    float throatMix = 1.0 - smoothstep(1.8, ${RIM_RADIUS.toFixed(1)}, r);
    vec3 edgeColor = vec3(0.604, 0.831, 1.000);   // #9AD4FF glacier silver
    vec3 throatColor = vec3(0.922, 0.965, 1.000); // #EBF6FF diamond ice-white
    vec3 wireTint = mix(edgeColor, throatColor, throatMix);

    float lineStrength = mix(0.40, 1.0, throatMix) * uGridBrightness;
    vec3 col = wireTint * (lines * lineStrength + halo * lineStrength * 0.85);

    // Soft luminous glacial cyan-to-ice-white core halo inside the vortex throat
    float coreFill = smoothstep(10.0, 36.0, vDepth) * 0.22;
    vec3 coreTint = mix(
      vec3(0.302, 0.686, 1.000), // #4DAFFF glacial cyan
      vec3(0.867, 0.953, 1.000), // #DDF3FF ice-white
      smoothstep(20.0, 39.0, vDepth)
    );
    // Keep the center pure obsidian in Stage 4 aperture framing
    float coreApertureFade = 1.0 - uAperture * 0.65;
    col += coreTint * coreFill * coreApertureFade;

    float rimFade = pow(smoothstep(0.0, 16.0, vS), 1.7);
    float botFade = mix(pow(smoothstep(0.0, 8.0, uTotalArc - vS), 1.5), 1.0, uAperture * 0.68);
    float fade = rimFade * botFade;

    // Keep outer circular aperture bright and refined in Stage 4
    float apertureBoost = 1.0 + uAperture * 0.22;
    float alpha = clamp((lines * lineStrength * 0.90 + halo * 0.48 + coreFill * 0.48 * coreApertureFade) * fade * apertureBoost, 0.0, 1.0);

    gl_FragColor = vec4(col * fade * apertureBoost, alpha);
  }
`;

const STAR_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vTwinkle;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vTwinkle = 0.45 + 0.55 * sin(uTime * (1.5 + aSeed * 3.0) + aSeed * 40.0);
    gl_PointSize = (2.0 + aSeed * 2.2) * uPixelRatio * (6.0 / max(0.5, -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`;

const STAR_FRAG = /* glsl */ `
  varying float vTwinkle;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 iceStar = vec3(0.84, 0.94, 1.0);
    gl_FragColor = vec4(iceStar * a * vTwinkle, a * vTwinkle);
  }
`;

const TILE_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uVelocity;
  uniform float uSeed;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying float vWave;

  float getClothDisplacement(vec2 pos, vec2 uvCoord, float t, float vel, float seed) {
    float ph = seed * 6.283185;
    float f1 = 4.2 + sin(seed * 4.3) * 0.8;
    float f2 = 6.2 + cos(seed * 3.1) * 1.0;

    float w1 = sin(pos.x * f1 + pos.y * (f1 * 0.8) - t * (3.2 + vel * 3.2) - uScroll * 9.0 + ph) * 0.065;
    float w2 = cos(pos.x * 3.5 - pos.y * f2 + t * 3.6 + ph * 1.4) * 0.04;
    float w3 = sin((pos.x * 5.0 + pos.y * 6.0) * 2.2 - t * 7.5 + ph) * 0.015;

    vec2 d = uvCoord - vec2(0.5);
    float edge = pow(length(d) * 1.414, 1.8);
    float edgeFlutter = sin(atan(d.y, d.x) * 3.0 + t * 5.8 + ph) * edge * (0.045 + vel * 0.08);
    float bow = (1.0 - pow(edge, 1.6)) * (0.02 + vel * 0.09);

    return (w1 + w2 + w3 + edgeFlutter) * (0.65 + edge * 0.65) - bow;
  }

  void main() {
    vUv = uv;
    vec3 pos = position;

    float disp = getClothDisplacement(pos.xy, uv, uTime, uVelocity, uSeed);
    pos.z += disp;
    pos.x += sin(pos.y * 3.5 + uTime * 2.0 + uSeed) * 0.014;
    pos.y += cos(pos.x * 3.5 + uTime * 2.0 + uSeed) * 0.012;
    vWave = disp;

    float eps = 0.008;
    float dispX = getClothDisplacement(pos.xy + vec2(eps, 0.0), uv, uTime, uVelocity, uSeed);
    float dispY = getClothDisplacement(pos.xy + vec2(0.0, eps), uv, uTime, uVelocity, uSeed);
    vec3 tangentX = vec3(eps, 0.0, dispX - disp);
    vec3 tangentY = vec3(0.0, eps, dispY - disp);
    vec3 computedNormal = normalize(cross(tangentX, tangentY));

    vNormal = normalize(normalMatrix * computedNormal);
    vec4 mv = modelViewMatrix * vec4(pos, 1.0);
    vViewPosition = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const TILE_FRAG = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uOpacity;
  uniform float uTime;
  uniform float uSeed;
  uniform float uTear;
  uniform float uHover;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying float vWave;

  float hash(vec2 q) {
    return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453);
  }

  float softNoise(vec2 q) {
    vec2 cell = floor(q);
    vec2 f = fract(q);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(cell);
    float b = hash(cell + vec2(1.0, 0.0));
    float c = hash(cell + vec2(0.0, 1.0));
    float d = hash(cell + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  vec3 iceRim(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c0 = vec3(0.867, 0.953, 1.000); // #DDF3FF diamond white-ice
    vec3 c1 = vec3(0.604, 0.831, 1.000); // #9AD4FF glacier silver
    vec3 c2 = vec3(0.302, 0.686, 1.000); // #4DAFFF glacial cyan
    vec3 c3 = vec3(0.840, 0.945, 1.000); // #D6F1FF pale ice
    float x = t * 3.0;
    float idx = floor(x);
    float f = fract(x);
    if (idx < 1.0) return mix(c0, c1, f);
    if (idx < 2.0) return mix(c1, c2, f);
    return mix(c2, c3, f);
  }

  void main() {
    vec2 p = vUv - 0.5;
    vec2 b = vec2(0.47, 0.47);
    float r = 0.095;
    vec2 q = abs(p) - b + r;
    float dist = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
    float cardMask = 1.0 - smoothstep(-0.008, 0.008, dist);
    if (cardMask <= 0.002) discard;

    float border = smoothstep(0.022, 0.0, abs(dist + 0.012));

    vec2 uv = gl_FrontFacing ? vUv : vec2(1.0 - vUv.x, vUv.y);
    vec4 tex = texture2D(uTexture, uv);

    vec3 normal = normalize(vNormal);
    if (!gl_FrontFacing) normal = -normal;
    vec3 viewDir = normalize(vViewPosition);

    vec3 lightDir = normalize(vec3(0.15, 0.35, 0.92));
    float NdotL = clamp(dot(normal, lightDir), 0.0, 1.0);
    float light = 0.90 + 0.28 * NdotL;

    float fresnel = pow(1.0 - clamp(dot(viewDir, normal), 0.0, 1.0), 2.1);
    vec3 sheenCol = vec3(0.86, 0.95, 1.0) * fresnel * (0.36 + 0.22 * uHover);
    float foldShadow = 0.92 + 0.08 * sin(vWave * 11.0);

    vec3 cardBase = vec3(0.03, 0.055, 0.11);
    vec3 content = mix(cardBase, tex.rgb * (1.06 + 0.08 * uHover), tex.a);
    vec3 rimGlow = iceRim(clamp(vUv.x * 0.65 + vUv.y * 0.35, 0.0, 1.0));
    vec3 finalCol = content * light * foldShadow + sheenCol * 0.45 + border * rimGlow * (0.72 + 0.4 * uHover);

    float n = softNoise(vUv * 2.4 + uSeed * 6.0) * 0.72 + softNoise(vUv * 4.6 + uSeed * 2.2) * 0.28;
    float cut = uTear * 1.3;
    if (n < cut) discard;

    float edge = uTear > 0.001 ? 1.0 - smoothstep(0.0, 0.22, n - cut) : 0.0;
    finalCol = mix(finalCol, rimGlow, edge);
    finalCol += rimGlow * edge * 0.55;

    gl_FragColor = vec4(finalCol, uOpacity * cardMask);
  }
`;

function buildFunnelGeometry(radialSegs = 224, depthSegs = 600) {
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

function buildStarfield(count = 300) {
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
    meta.push({ angle, radius, depth, speedY: 0.015 + 0.03 * rand() });
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  return { geom, meta };
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paintTileCanvas(ctx, tile, img) {
  const size = 512;
  ctx.clearRect(0, 0, size, size);

  // Obsidian-glacial frosted card surface
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, 'rgba(13, 24, 44, 0.96)');
  bg.addColorStop(1, 'rgba(4, 9, 20, 0.98)');
  drawRoundedRect(ctx, 18, 18, size - 36, size - 36, 48);
  ctx.fillStyle = bg;
  ctx.fill();

  // Inner ice-white specular rim highlight
  drawRoundedRect(ctx, 22, 22, size - 44, size - 44, 44);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(210, 238, 255, 0.65)';
  ctx.stroke();

  // Tone-matched badge square centered above label
  const badgeSize = 236;
  const bx = (size - badgeSize) * 0.5;
  const by = 82;
  drawRoundedRect(ctx, bx, by, badgeSize, badgeSize, 42);
  ctx.fillStyle = tile.tone === 'light' ? '#FFFFFF' : '#000000';
  ctx.fill();

  ctx.save();
  drawRoundedRect(ctx, bx, by, badgeSize, badgeSize, 42);
  ctx.clip();
  if (img && img.naturalWidth > 0) {
    const pad = 22;
    const maxW = badgeSize - pad * 2;
    const maxH = badgeSize - pad * 2;
    const aspect = img.naturalWidth / img.naturalHeight;
    let dw = maxW;
    let dh = maxW / aspect;
    if (dh > maxH) {
      dh = maxH;
      dw = maxH * aspect;
    }
    ctx.drawImage(img, bx + (badgeSize - dw) * 0.5, by + (badgeSize - dh) * 0.5, dw, dh);
  }
  ctx.restore();

  // Crisp descriptor directly underneath logo
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#F2F8FF';
  ctx.font = '700 34px Geist, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(tile.title, size * 0.5, 378);

  ctx.fillStyle = 'rgba(186, 224, 255, 0.9)';
  ctx.font = '500 24px Geist, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(tile.desc, size * 0.5, 420);
}

function createTileTexture(tile) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  paintTileCanvas(ctx, tile, null);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    paintTileCanvas(ctx, tile, img);
    tex.needsUpdate = true;
  };
  img.src = tile.logo;
  return tex;
}

function easeInOutQuad(x) {
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function createSystemsMesh({ canvas, cardsContainer, vignetteEl, onSelectProject } = {}) {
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

  // Stage 2 & 3 cascading 3D WebGL project tiles inside the throat
  let tileGeom = null;
  const throatTiles = [];
  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2(-10, -10);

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
  let hoveredTileId = null;

  // Exact camera spline diving from angled horizon -> vortex mouth -> overhead tunnel -> aperture
  const camPosCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 9, 16),
    new THREE.Vector3(0, 4, 7),
    new THREE.Vector3(0, 0, 2),
    new THREE.Vector3(0, -6, 0.2),
    new THREE.Vector3(0, -20, 0),
    new THREE.Vector3(0, -32.2, 0),
  ]);

  const camLookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -2.5, 0),
    new THREE.Vector3(0, -5, 0),
    new THREE.Vector3(0, -9, 0),
    new THREE.Vector3(0, -18, 0),
    new THREE.Vector3(0, -40, 0),
    new THREE.Vector3(0, -68, 0),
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

  function updateDomCards(progress, elapsed) {
    if (!cardEls.length) return;
    const isNarrow = window.innerWidth < 768;
    const scaleBase = Math.min(window.innerWidth, 1600);

    // Stage 1 spiral plunge toward the funnel throat (progress 0.00 -> 0.42)
    const h = THREE.MathUtils.clamp((progress - 0.02) / 0.40, 0, 1);
    const spiralPow = Math.pow(h, 1.7);

    cardEls.forEach(({ el, tile }, idx) => {
      if (reducedMotion) {
        const left = isNarrow ? (idx % 2 === 0 ? 27 : 73) : tile.initLeft;
        const top = isNarrow ? (idx < 2 ? 28 : 74) : tile.initTop;
        el.style.left = `${left}%`;
        el.style.top = `${top}%`;
        el.style.opacity = progress < 0.85 ? '1' : '0';
        el.style.pointerEvents = progress < 0.85 ? 'auto' : 'none';
        el.style.transform = 'translate(-50%, -50%) scale(1)';
        el.style.filter = '';
        el.style.zIndex = String(15 + idx);
        return;
      }

      if (h >= 0.99 || progress >= 0.46) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      const isHovered = hoveredCardId === tile.id;
      const initLeft = isNarrow ? (idx % 2 === 0 ? 22 : 78) : tile.initLeft;
      const initTop = isNarrow ? (idx < 2 ? 25 : 75) : tile.initTop;

      const dx = initLeft - 50;
      const dy = initTop - 56;
      const r = Math.hypot(dx, dy) * (1 - 0.94 * Math.pow(h, 1.45));
      const theta = Math.atan2(dy, dx) + spiralPow * tile.spiralSpeed * 0.42 * tile.spiralDir;
      const drift = isHovered ? 0 : Math.sin(elapsed * 1.15 + idx * 1.5) * 0.85;

      const left = 50 + r * Math.cos(theta);
      const top = 56 + r * Math.sin(theta) + drift;

      const depth = Math.pow(h, 2.35);
      // True 3D funnel wall-tangent perspective tilt from the very first frame of Stage 1
      const wallTilt = isHovered ? 0.15 : 1.0;
      const swirlTilt = 68 * Math.pow(h, 1.35);
      const rx = tile.baseTiltX * wallTilt * (1 - h * 0.45) + Math.sin(theta) * swirlTilt * wallTilt;
      const ry = tile.baseTiltY * wallTilt * (1 - h * 0.35) + Math.cos(theta) * swirlTilt * wallTilt;
      const rz = isHovered ? 0 : tile.initRot + 24 * spiralPow * tile.spiralDir;

      const fadeIn = smoothstep(0.0, 0.05, progress + 0.05);
      const opacity = (1 - smoothstep(0.76, 0.99, h)) * fadeIn;
      const blurPx = isHovered ? 0 : depth * depth * 5.2;
      const brightness = isHovered ? 1.08 : 1 - 0.42 * depth;
      const tz = isHovered ? 48 : -depth * scaleBase * 3.1;
      const scale = (1 - 0.1 * depth) * (isHovered ? 1.08 : 1.0);

      el.style.left = `${left.toFixed(2)}%`;
      el.style.top = `${top.toFixed(2)}%`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = isHovered ? '40' : String(Math.round((1 - depth) * 20));
      el.style.filter = blurPx > 0.15 || brightness < 0.99
        ? `blur(${blurPx.toFixed(2)}px) brightness(${brightness.toFixed(3)})`
        : '';
      el.style.transform = `translate(-50%, -50%) translateZ(${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotate(${rz.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      el.style.pointerEvents = opacity < 0.22 ? 'none' : 'auto';
    });
  }

  function updateThroatTiles(progress, velocity, elapsed) {
    if (!throatTiles.length || !camera) return;

    // Fade in seamlessly as Stage 1 hands off into Stage 2 cascade, fade out cleanly before Stage 4 aperture
    const stageWeight = smoothstep(0.24, 0.38, progress) * (1 - smoothstep(0.78, 0.88, progress));

    throatTiles.forEach((entry, idx) => {
      const { mesh, mat, tile } = entry;
      if (stageWeight <= 0.004) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;

      const bob = 0.12 * Math.sin(1.5 * elapsed + 1.3 * idx);
      const y = tile.throatY + bob;
      const spread = 1.0 - 0.42 * smoothstep(0.55, 0.82, progress);
      mesh.position.set(tile.throatX * spread, y, tile.throatZ * spread);
      mesh.up.copy(camera.up);
      mesh.lookAt(camera.position);
      mesh.rotateY(Math.PI);
      mesh.rotateZ(0.14 * Math.sin(1.8 * elapsed + 1.1 * idx) + (idx % 2 === 0 ? -0.11 : 0.11));

      const isHovered = hoveredTileId === tile.id;
      const depthScale = THREE.MathUtils.lerp(1.42, 1.05, idx / 3);
      const scale = (depthScale + 0.06 * Math.sin(1.7 * idx)) * (isHovered ? 1.1 : 1.0);
      mesh.scale.setScalar(scale);

      const dist = camera.position.distanceTo(mesh.position);
      const nearFade = smoothstep(1.85, 3.9, dist);
      const tearRaw = THREE.MathUtils.clamp((tile.throatY + 6.2 - camera.position.y) / 6.0, 0, 1);
      const tear = tearRaw * tearRaw * (3 - 2 * tearRaw) * 0.72;

      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uScroll.value = progress;
      mat.uniforms.uVelocity.value = velocity;
      mat.uniforms.uOpacity.value = stageWeight * nearFade;
      mat.uniforms.uTear.value = tear * (isHovered ? 0.2 : 1.0);
      mat.uniforms.uHover.value = THREE.MathUtils.lerp(mat.uniforms.uHover.value, isHovered ? 1.0 : 0.0, 0.14);
    });
  }

  function applyCameraAndUniforms(progress, velocity, dt, elapsed) {
    if (!camera || !funnelMat) return;
    const clamped = THREE.MathUtils.clamp((progress - DIVE_START) / (1.0 - DIVE_START), 0, 1);
    const dive = easeInOutQuad(clamped);

    camPosCurve.getPoint(dive, tmpPos);
    camLookCurve.getPoint(dive, tmpLook);
    camera.position.copy(tmpPos);
    tmpUp.copy(upStart).lerp(upEnd, dive).normalize();
    camera.up.copy(tmpUp);
    camera.lookAt(tmpLook);

    const aperture = smoothstep(0.78, 1.0, progress);
    funnelMat.uniforms.uFlow.value = flowAccum;
    funnelMat.uniforms.uAperture.value = aperture;

    if (vignetteEl) {
      // Fade vignette smoothly in Stage 4 so outer aperture circular rings illuminate the viewport corners
      vignetteEl.style.opacity = String((1 - smoothstep(0.72, 0.98, dive)).toFixed(3));
    }

    if (starMat && starPoints) {
      starMat.uniforms.uTime.value = elapsed;
      starMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
      starPoints.rotation.y += 0.08 * dt;
      const attr = starGeom.attributes.position;
      for (let i = 0; i < starMeta.length; i++) {
        const m = starMeta[i];
        m.depth -= m.speedY * (dt * 60);
        if (m.depth < 0.2) m.depth = 16.0;
        attr.setY(i, -m.depth);
      }
      attr.needsUpdate = true;
    }

    updateDomCards(progress, elapsed);
    updateThroatTiles(progress, velocity, elapsed);
  }

  function onPointerMove(e) {
    if (!running || !camera || currentProgress < 0.24 || currentProgress > 0.88) {
      hoveredTileId = null;
      return;
    }
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    pointerNDC.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const meshes = throatTiles.filter((t) => t.mesh.visible).map((t) => t.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
    hoveredTileId = hits.length > 0 ? hits[0].object.userData.projectId : null;
    if (canvas) {
      canvas.style.cursor = hoveredTileId ? 'pointer' : '';
    }
  }

  function onCanvasClick(e) {
    if (!camera || currentProgress < 0.24 || currentProgress > 0.88) return;
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    pointerNDC.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointerNDC.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const meshes = throatTiles.filter((t) => t.mesh.visible).map((t) => t.mesh);
    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length > 0) {
      e.stopPropagation();
      const pid = hits[0].object.userData.projectId;
      if (pid) onSelectProject?.(pid);
    }
  }

  function renderFrame(dt, elapsed) {
    if (!renderer || !scene || !camera) return;
    const prev = currentProgress;
    currentProgress = THREE.MathUtils.damp(currentProgress, targetProgress, 6.0, dt);
    if (Math.abs(targetProgress - currentProgress) < 0.0005) {
      currentProgress = targetProgress;
    }
    const velocity = Math.min(Math.abs(currentProgress - prev) / Math.max(dt, 0.001), 8.0);
    flowAccum += dt * IDLE_FLOW + (currentProgress - prev) * FLOW_SPEED;
    applyCameraAndUniforms(currentProgress, velocity, dt, elapsed);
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
    applyCameraAndUniforms(currentProgress, 0, 0, (performance.now() - startTime) * 0.001);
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
      renderer.setClearColor(0x02050c, 0);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.05, 200);

      funnelGeom = buildFunnelGeometry(224, 600);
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

      const builtStars = buildStarfield(300);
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

      // Build 3D cloth-rippling flagship project planes inside the funnel throat (Stages 2 & 3)
      tileGeom = new THREE.PlaneGeometry(1.15, 1.15, 24, 24);
      PROJECT_TILES.forEach((tile, idx) => {
        const tex = createTileTexture(tile);
        const mat = new THREE.ShaderMaterial({
          vertexShader: TILE_VERT,
          fragmentShader: TILE_FRAG,
          uniforms: {
            uTexture: { value: tex },
            uOpacity: { value: 0 },
            uTime: { value: 0 },
            uScroll: { value: 0 },
            uVelocity: { value: 0 },
            uTear: { value: 0 },
            uHover: { value: 0 },
            uSeed: { value: (1.6180339887 * idx) % 1 },
          },
          transparent: true,
          depthTest: false,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const mesh = new THREE.Mesh(tileGeom, mat);
        mesh.renderOrder = 5 + (PROJECT_TILES.length - idx);
        mesh.visible = false;
        mesh.userData.projectId = tile.id;
        scene.add(mesh);
        throatTiles.push({ mesh, mat, tex, tile });
      });

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      canvas.addEventListener('click', onCanvasClick);

      buildCards();
      applyCameraAndUniforms(0, 0, 0, 0);
      renderer.render(scene, camera);
    },
    setProgress(val, instant = false) {
      targetProgress = THREE.MathUtils.clamp(val, 0, 1);
      if (instant) {
        currentProgress = targetProgress;
        applyCameraAndUniforms(currentProgress, 0, 0, (performance.now() - startTime) * 0.001);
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
      hoveredTileId = null;
      if (canvas) canvas.style.cursor = '';
    },
    resume() {
      if (running || disposed || !renderer) return;
      if (reducedMotion) {
        applyCameraAndUniforms(targetProgress, 0, 0, 0);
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
      window.removeEventListener('pointermove', onPointerMove);
      canvas?.removeEventListener('click', onCanvasClick);
      funnelGeom?.dispose();
      funnelMat?.dispose();
      starGeom?.dispose();
      starMat?.dispose();
      tileGeom?.dispose();
      throatTiles.forEach(({ mat, tex }) => {
        mat.dispose();
        tex.dispose();
      });
      renderer?.dispose();
      renderer = null;
      if (cardsContainer) cardsContainer.innerHTML = '';
    },
  };
}
