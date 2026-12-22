import * as THREE from '../../../public/vendor/three.module.js';

const PROJECT_TILES = [
  {
    id: 'litmus',
    title: 'Litmus',
    desc: 'AI Code Verification',
    logo: '/public/assets/projects/litmus.png',
    tone: 'light',
    initLeft: 19,
    initTop: 30,
    initRot: -6,
    baseTiltX: 16,
    baseTiltY: 22,
    spiralDir: 1,
    spiralSpeed: 3.8,
    throatX: -0.68,
    throatZ: 0.28,
    throatY: -7.8,
  },
  {
    id: 'tangled',
    title: 'Tangled',
    desc: 'Private Data Runtime',
    logo: '/public/assets/projects/tangled.png',
    tone: 'light',
    initLeft: 77,
    initTop: 35,
    initRot: -14,
    baseTiltX: 14,
    baseTiltY: -24,
    spiralDir: -1,
    spiralSpeed: 4.0,
    throatX: 0.62,
    throatZ: -0.22,
    throatY: -10.8,
  },
  {
    id: 'dictlo',
    title: 'Dictlo',
    desc: 'Offline Speech Engine',
    logo: '/public/assets/projects/dictlo.jpeg',
    tone: 'dark',
    initLeft: 25,
    initTop: 64,
    initRot: 11,
    baseTiltX: 20,
    baseTiltY: 18,
    spiralDir: 1,
    spiralSpeed: 3.5,
    throatX: -0.52,
    throatZ: -0.34,
    throatY: -14.1,
  },
  {
    id: 'rover',
    title: 'Rover',
    desc: 'Governed Browser Runtime',
    logo: '/public/assets/projects/rover.jpeg',
    tone: 'dark',
    initLeft: 69,
    initTop: 68,
    initRot: 16,
    baseTiltX: 20,
    baseTiltY: -20,
    spiralDir: -1,
    spiralSpeed: 4.3,
    throatX: 0.50,
    throatZ: 0.30,
    throatY: -17.6,
  },
];

// Hyperbolic gravity-well curvature constants
const RIM_RADIUS = 18.0;
const DIVE_START = 0.22;
const FLOW_SPEED = 12.0;
const IDLE_FLOW = 0.28;
const GRID_BRIGHTNESS = 0.90;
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
  uniform float uTheme; // 0.0 = Studio Ice (bright), 1.0 = Arctic Night (dark)
  varying vec2 vUv;
  varying float vS;
  varying float vDepth;
  varying vec3 vWorld;

  // Anti-aliased grid line, ~w px wide; fades smoothly where lines compress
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

    // Razor-sharp architectural radial spokes and concentric rings
    float lines = max(gridLine(u, 1.35), gridLine(v, 1.35));
    float specularEdge = max(gridLine(u, 2.6), gridLine(v, 2.6));

    float throatMix = 1.0 - smoothstep(1.6, ${RIM_RADIUS.toFixed(1)}, r);
    float outerFade = pow(smoothstep(0.0, 15.0, vS), 1.65);
    float botFade = mix(pow(smoothstep(0.0, 8.5, uTotalArc - vS), 1.45), 1.0, uAperture * 0.72);
    float fade = outerFade * botFade;

    // Subtle upper specular highlight ridge across the hyperbolic rim
    float specRim = smoothstep(-0.3, 0.9, -vWorld.z / max(r, 0.5)) * (1.0 - uAperture * 0.8);

    // --- Studio Ice (Bright Arctic Aesthetic) ---
    vec3 lightOuter = vec3(0.165, 0.415, 0.710);   // crisp glacial blue
    vec3 lightThroat = vec3(0.051, 0.204, 0.408);  // #0D3468 deep sapphire-cobalt
    vec3 lightWire = mix(lightOuter, lightThroat, throatMix);
    lightWire = mix(lightWire, vec3(0.95, 0.985, 1.0), specRim * 0.22 * (1.0 - throatMix));

    // Bright azure throat tint resolving into luminous diamond ice-white core halo
    float coreDepth = smoothstep(5.5, 34.0, vDepth);
    vec3 lightCore = mix(
      vec3(0.169, 0.455, 0.769), // #2B74C4 crystalline azure
      vec3(0.960, 0.988, 1.000), // #F5FCFF diamond ice-white core
      smoothstep(13.0, 33.0, vDepth)
    );
    float lightCoreAlpha = coreDepth * mix(0.36, 0.14, uAperture);

    float lightLineAlpha = mix(0.42, 0.92, throatMix) * uGridBrightness;
    float lightAlpha = clamp(lines * lightLineAlpha * fade + lightCoreAlpha * fade, 0.0, 1.0);
    // Slight bright white frost rim underneath crisp cobalt lines
    vec3 lightCol = mix(lightCore, lightWire, clamp(lines * 1.15, 0.0, 1.0));
    lightCol += vec3(1.0) * specularEdge * (1.0 - lines) * 0.20 * fade;

    // --- Arctic Night (Deep Sapphire-Midnight) ---
    vec3 darkOuter = vec3(0.420, 0.710, 0.980);
    vec3 darkThroat = vec3(0.920, 0.972, 1.000);
    vec3 darkWire = mix(darkOuter, darkThroat, throatMix);
    float darkLineAlpha = mix(0.38, 0.96, throatMix) * uGridBrightness;
    float halo = max(gridLine(u, 3.6), gridLine(v, 3.6)) * 0.24;
    vec3 darkCore = mix(
      vec3(0.180, 0.560, 0.920),
      vec3(0.840, 0.950, 1.000),
      smoothstep(18.0, 38.0, vDepth)
    );
    float darkCoreAlpha = coreDepth * 0.24 * (1.0 - uAperture * 0.65);
    vec3 darkCol = darkWire * (lines * darkLineAlpha + halo * darkLineAlpha) + darkCore * darkCoreAlpha;
    float darkAlpha = clamp((lines * darkLineAlpha * 0.94 + halo * 0.42 + darkCoreAlpha * 0.65) * fade, 0.0, 1.0);

    vec3 outCol = mix(lightCol, darkCol, uTheme);
    float outAlpha = mix(lightAlpha, darkAlpha, uTheme);
    outAlpha *= 1.0 + uAperture * 0.14;

    gl_FragColor = vec4(outCol, clamp(outAlpha, 0.0, 1.0));
  }
`;

const STAR_VERT = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  attribute float aSeed;
  varying float vTwinkle;
  varying float vSeed;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vSeed = aSeed;
    vTwinkle = 0.45 + 0.55 * sin(uTime * (1.5 + aSeed * 3.0) + aSeed * 40.0);
    gl_PointSize = (2.4 + aSeed * 2.8) * uPixelRatio * (6.2 / max(0.5, -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`;

const STAR_FRAG = /* glsl */ `
  uniform float uTheme;
  varying float vTwinkle;
  varying float vSeed;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    vec3 lightSpec = mix(vec3(0.42, 0.72, 0.96), vec3(1.0, 1.0, 1.0), smoothstep(0.25, 0.85, vSeed));
    vec3 darkSpec = vec3(0.86, 0.95, 1.0);
    vec3 col = mix(lightSpec, darkSpec, uTheme);
    float alpha = a * vTwinkle * mix(0.82, 0.95, uTheme);
    gl_FragColor = vec4(col, alpha);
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

    float w1 = sin(pos.x * f1 + pos.y * (f1 * 0.8) - t * (3.5 + vel * 3.5) - uScroll * 10.0 + ph) * 0.072;
    float w2 = cos(pos.x * 3.5 - pos.y * f2 + t * 4.0 + ph * 1.4) * 0.045;
    float w3 = sin((pos.x * 5.0 + pos.y * 6.0) * 2.2 - t * 8.5 + ph) * 0.018;

    vec2 d = uvCoord - vec2(0.5);
    float edge = pow(length(d) * 1.414, 1.8);
    float edgeFlutter = sin(atan(d.y, d.x) * 3.0 + t * 6.5 + ph) * edge * (0.055 + vel * 0.09);
    float bow = (1.0 - pow(edge, 1.6)) * (0.025 + vel * 0.11);

    return (w1 + w2 + w3 + edgeFlutter) * (0.65 + edge * 0.65) - bow;
  }

  void main() {
    vUv = uv;
    vec3 pos = position;

    float disp = getClothDisplacement(pos.xy, uv, uTime, uVelocity, uSeed);
    pos.z += disp;
    pos.x += sin(pos.y * 3.5 + uTime * 2.2 + uSeed) * 0.016;
    pos.y += cos(pos.x * 3.5 + uTime * 2.2 + uSeed) * 0.013;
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
  uniform float uTheme;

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

  // Luminous Arctic Ice-Blue & Diamond-White optical prism sweep (zero warm/pink/purple)
  vec3 prismSweep(float t) {
    t = clamp(t, 0.0, 1.0);
    vec3 c0 = vec3(0.955, 0.988, 1.000); // diamond ice-white
    vec3 c1 = vec3(0.549, 0.878, 1.000); // #8CE0FF glacier cyan
    vec3 c2 = vec3(0.240, 0.625, 0.975); // crystalline azure
    vec3 c3 = vec3(0.840, 0.955, 1.000); // frost highlight
    float x = t * 3.0;
    float idx = floor(x);
    float f = fract(x);
    if (idx < 1.0) return mix(c0, c1, f);
    if (idx < 2.0) return mix(c1, c2, f);
    return mix(c2, c3, f);
  }

  void main() {
    vec2 p = vUv - 0.5;
    vec2 b = vec2(0.46, 0.46);
    float r = 0.092;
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
    float light = 0.92 + 0.22 * NdotL;

    float fresnel = pow(1.0 - clamp(dot(viewDir, normal), 0.0, 1.0), 2.1);
    vec3 sheenCol = vec3(0.92, 0.98, 1.0) * fresnel * (0.42 + 0.22 * uHover);
    float foldShadow = 0.94 + 0.06 * sin(vWave * 12.0);

    vec3 cardBaseLight = vec3(0.93, 0.97, 1.00);
    vec3 cardBaseDark = vec3(0.04, 0.09, 0.18);
    vec3 cardBase = mix(cardBaseLight, cardBaseDark, uTheme);

    vec3 content = mix(cardBase, tex.rgb * (1.03 + 0.06 * uHover), tex.a);
    float sweepCoord = clamp(vUv.x * 0.62 + vUv.y * 0.38 + sin(uTime * 1.4 + uSeed * 6.0) * 0.12, 0.0, 1.0);
    vec3 rimGlow = prismSweep(sweepCoord);
    vec3 finalCol = content * light * foldShadow + sheenCol * 0.45 + border * rimGlow * (0.78 + 0.35 * uHover);

    // Subtle refraction wave shimmer as tile accelerates down the throat
    float shimmer = smoothstep(0.0, 0.6, uTear) * 0.18;
    finalCol = mix(finalCol, rimGlow, shimmer * (0.4 + 0.6 * fresnel));

    float n = softNoise(vUv * 2.4 + uSeed * 6.0) * 0.72 + softNoise(vUv * 4.6 + uSeed * 2.2) * 0.28;
    float cut = uTear * 1.3;
    if (n < cut) discard;

    float edge = uTear > 0.001 ? 1.0 - smoothstep(0.0, 0.22, n - cut) : 0.0;
    finalCol = mix(finalCol, rimGlow, edge);
    finalCol += rimGlow * edge * 0.55;

    gl_FragColor = vec4(finalCol, uOpacity * cardMask);
  }
`;

function buildFunnelGeometry(radialSegs = 256, depthSegs = 600) {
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

function paintTileCanvas(ctx, tile, img, isDark) {
  const size = 512;
  ctx.clearRect(0, 0, size, size);

  // Dual-theme frosted glass card surface
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  if (isDark) {
    bg.addColorStop(0, 'rgba(18, 40, 74, 0.94)');
    bg.addColorStop(1, 'rgba(7, 19, 38, 0.97)');
  } else {
    bg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    bg.addColorStop(1, 'rgba(226, 241, 255, 0.94)');
  }
  drawRoundedRect(ctx, 18, 18, size - 36, size - 36, 48);
  ctx.fillStyle = bg;
  ctx.fill();

  // Crisp specular rim border
  drawRoundedRect(ctx, 22, 22, size - 44, size - 44, 44);
  ctx.lineWidth = 4;
  ctx.strokeStyle = isDark ? 'rgba(186, 228, 255, 0.72)' : 'rgba(255, 255, 255, 0.98)';
  ctx.stroke();

  // Subtle inner sapphire edge definition in Studio Ice
  if (!isDark) {
    drawRoundedRect(ctx, 26, 26, size - 52, size - 52, 41);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(27, 86, 153, 0.16)';
    ctx.stroke();
  }

  // Tone-matched badge square centered above short descriptor
  const badgeSize = 232;
  const bx = (size - badgeSize) * 0.5;
  const by = 78;
  drawRoundedRect(ctx, bx, by, badgeSize, badgeSize, 42);
  ctx.fillStyle = tile.tone === 'light' ? '#FFFFFF' : '#000000';
  ctx.fill();

  if (tile.tone === 'light' && !isDark) {
    drawRoundedRect(ctx, bx, by, badgeSize, badgeSize, 42);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(18, 66, 128, 0.10)';
    ctx.stroke();
  }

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
  ctx.fillStyle = isDark ? '#F2F8FF' : '#0B1C33';
  ctx.font = '600 38px Geist, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(tile.title, size * 0.5, 374);

  ctx.fillStyle = isDark ? 'rgba(186, 224, 255, 0.88)' : '#1D4674';
  ctx.font = '500 24px Geist, -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillText(tile.desc, size * 0.5, 420);
}

function createTileTextureSet(tile) {
  const cLight = document.createElement('canvas');
  cLight.width = 512;
  cLight.height = 512;
  const ctxLight = cLight.getContext('2d');
  paintTileCanvas(ctxLight, tile, null, false);

  const cDark = document.createElement('canvas');
  cDark.width = 512;
  cDark.height = 512;
  const ctxDark = cDark.getContext('2d');
  paintTileCanvas(ctxDark, tile, null, true);

  const makeTex = (c) => {
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = true;
    return tex;
  };

  const texLight = makeTex(cLight);
  const texDark = makeTex(cDark);

  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    paintTileCanvas(ctxLight, tile, img, false);
    paintTileCanvas(ctxDark, tile, img, true);
    texLight.needsUpdate = true;
    texDark.needsUpdate = true;
  };
  img.src = tile.logo;

  return { texLight, texDark };
}

function easeInOutQuad(x) {
  return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function createSystemsMesh({
  canvas,
  cardsContainer,
  vignetteEl,
  initialTheme = 0,
  onSelectProject,
} = {}) {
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
  let targetTheme = initialTheme ? 1 : 0;
  let currentTheme = targetTheme;
  let flowAccum = 0;
  let hoveredChipId = null;
  let hoveredTileId = null;

  // Camera dive spline: angled horizon -> pitched mouth -> straight-down overhead tunnel -> wide circular aperture
  const camPosCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 9, 16),
    new THREE.Vector3(0, 4, 7),
    new THREE.Vector3(0, 0, 2),
    new THREE.Vector3(0, -6, 0.2),
    new THREE.Vector3(0, -25, 0),
    new THREE.Vector3(0, -34.5, 0),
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

  const chipEls = [];

  function buildChips() {
    if (!cardsContainer) return;
    cardsContainer.innerHTML = '';
    chipEls.length = 0;

    PROJECT_TILES.forEach((tile) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'sys-chip';
      btn.dataset.projectId = tile.id;
      btn.setAttribute('aria-label', `Open ${tile.title} — ${tile.desc}`);
      btn.innerHTML = `
        <span class="sys-chip__icon sys-chip__icon--${tile.tone}">
          <img src="${tile.logo}" alt="${tile.title} logo" loading="eager" decoding="async" />
        </span>
        <span class="sys-chip__meta">
          <span class="sys-chip__title">${tile.title}</span>
          <span class="sys-chip__desc">${tile.desc}</span>
        </span>
      `;
      btn.addEventListener('pointerenter', () => {
        hoveredChipId = tile.id;
      });
      btn.addEventListener('pointerleave', () => {
        if (hoveredChipId === tile.id) hoveredChipId = null;
      });
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onSelectProject?.(tile.id);
      });
      cardsContainer.appendChild(btn);
      chipEls.push({ el: btn, tile });
    });
  }

  function updateDomChips(progress, elapsed) {
    if (!chipEls.length) return;
    const isNarrow = window.innerWidth < 768;
    const scaleBase = Math.min(window.innerWidth, 1600);

    // Stage 1 compact horizontal pill spiral suction path (progress 0.00 -> 0.30)
    const h = THREE.MathUtils.clamp(progress / 0.30, 0, 1);
    const spiralPow = Math.pow(h, 1.7);

    chipEls.forEach(({ el, tile }, idx) => {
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

      if (h >= 0.99 || progress >= 0.32) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        return;
      }

      const isHovered = hoveredChipId === tile.id;
      const initLeft = isNarrow ? (idx % 2 === 0 ? 25 : 75) : tile.initLeft;
      const initTop = isNarrow ? (idx < 2 ? 26 : 74) : tile.initTop;

      const dx = initLeft - 50;
      const dy = initTop - 56;
      const r = Math.hypot(dx, dy) * (1 - 0.96 * Math.pow(h, 1.45));
      const theta = Math.atan2(dy, dx) + spiralPow * tile.spiralSpeed * 0.42 * tile.spiralDir;
      const floatY = isHovered ? 0 : Math.sin(elapsed * 1.15 + idx * 1.55) * 0.55;

      const left = 50 + r * Math.cos(theta);
      const top = 56 + r * Math.sin(theta) + floatY;

      const depth = Math.pow(h, 2.5);
      const wallTilt = isHovered ? 0.12 : 1.0;
      const swirlTilt = 72 * Math.pow(h, 1.35);
      const rx = tile.baseTiltX * wallTilt * (1 - h * 0.42) + Math.sin(theta) * swirlTilt * wallTilt;
      const ry = tile.baseTiltY * wallTilt * (1 - h * 0.35) + Math.cos(theta) * swirlTilt * wallTilt;
      const rz = isHovered ? 0 : tile.initRot + 28 * spiralPow * tile.spiralDir;

      const opacity = 1 - smoothstep(0.80, 0.99, h);
      const blurPx = isHovered ? 0 : depth * depth * 5.5;
      const tz = isHovered ? 42 : -depth * scaleBase * 4.2;
      const scale = (1 - 0.14 * depth) * (isHovered ? 1.06 : 1.0);

      el.style.left = `${left.toFixed(2)}%`;
      el.style.top = `${top.toFixed(2)}%`;
      el.style.opacity = opacity.toFixed(3);
      el.style.zIndex = isHovered ? '40' : String(Math.round((1 - depth) * 20));
      el.style.filter = blurPx > 0.18 ? `blur(${blurPx.toFixed(2)}px)` : '';
      el.style.transform = `translate(-50%, -50%) translateZ(${tz.toFixed(1)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotate(${rz.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      el.style.pointerEvents = opacity < 0.2 ? 'none' : 'auto';
    });
  }

  function updateThroatTiles(progress, velocity, elapsed) {
    if (!throatTiles.length || !camera) return;

    // Stage 2 throat cascade (0.26 -> 0.58) & Stage 3 overhead tunnel plunge (0.58 -> 0.86)
    const stageWeight = smoothstep(0.24, 0.34, progress) * (1 - smoothstep(0.80, 0.88, progress));

    throatTiles.forEach((entry, idx) => {
      const { mesh, mat, tile } = entry;
      if (stageWeight <= 0.004) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;

      // Keep the 4 staggered tiles cascading cleanly right down the center throat & overhead tunnel
      const plungeT = THREE.MathUtils.clamp((progress - 0.28) / 0.56, 0, 1);
      const bob = 0.08 * Math.sin(1.5 * elapsed + 1.3 * idx);
      const forwardDist = THREE.MathUtils.lerp(4.4 + idx * 2.05, 3.1 + idx * 1.45, plungeT);
      const y = camera.position.y - forwardDist + bob;

      const spread = THREE.MathUtils.lerp(1.0, 0.62, smoothstep(0.42, 0.82, progress));
      const xOffset = tile.throatX * spread;
      const zOffset = tile.throatZ * spread;
      mesh.position.set(xOffset, y, zOffset);
      mesh.up.copy(camera.up);
      mesh.lookAt(camera.position);
      mesh.rotateY(Math.PI);
      mesh.rotateZ(0.12 * Math.sin(1.8 * elapsed + 1.1 * idx) + (idx % 2 === 0 ? -0.09 : 0.09));

      const isHovered = hoveredTileId === tile.id;
      const depthScale = THREE.MathUtils.lerp(1.16, 0.96, idx / 3);
      const tunnelGrow = THREE.MathUtils.lerp(1.0, 1.12, smoothstep(0.55, 0.78, progress));
      const scale = depthScale * tunnelGrow * (isHovered ? 1.1 : 1.0);
      mesh.scale.setScalar(scale);

      // Subtle ice-cyan prism wave dissolve intensifies as tiles plunge deep into the Stage 3 core
      const tearRaw = smoothstep(0.58, 0.86, progress) * (0.35 + 0.16 * (3 - idx));
      const tear = THREE.MathUtils.clamp(tearRaw, 0, 0.68);

      mat.uniforms.uTime.value = elapsed;
      mat.uniforms.uScroll.value = progress;
      mat.uniforms.uVelocity.value = velocity;
      mat.uniforms.uTheme.value = currentTheme;
      mat.uniforms.uTexture.value = currentTheme >= 0.5 ? entry.texDark : entry.texLight;
      mat.uniforms.uOpacity.value = stageWeight;
      mat.uniforms.uTear.value = tear * (isHovered ? 0.15 : 1.0);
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
    funnelMat.uniforms.uTheme.value = currentTheme;

    if (vignetteEl) {
      vignetteEl.style.opacity = String((1 - smoothstep(0.74, 0.98, dive)).toFixed(3));
    }

    if (starMat && starPoints) {
      starMat.uniforms.uTime.value = elapsed;
      starMat.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio || 1, 2);
      starMat.uniforms.uTheme.value = currentTheme;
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

    updateDomChips(progress, elapsed);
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
    currentTheme = THREE.MathUtils.damp(currentTheme, targetTheme, 8.0, dt);
    if (Math.abs(targetTheme - currentTheme) < 0.001) {
      currentTheme = targetTheme;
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
      renderer.setClearColor(0x000000, 0);

      scene = new THREE.Scene();
      camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.05, 200);

      funnelGeom = buildFunnelGeometry(256, 600);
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
          uTheme: { value: currentTheme },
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
          uTheme: { value: currentTheme },
        },
        transparent: true,
        depthWrite: false,
        blending: THREE.NormalBlending,
      });
      starPoints = new THREE.Points(starGeom, starMat);
      starPoints.renderOrder = 3;
      scene.add(starPoints);

      // Build 3D cloth-rippling rounded-square project tiles cascading down the throat
      tileGeom = new THREE.PlaneGeometry(1.12, 1.12, 32, 32);
      PROJECT_TILES.forEach((tile, idx) => {
        const { texLight, texDark } = createTileTextureSet(tile);
        const mat = new THREE.ShaderMaterial({
          vertexShader: TILE_VERT,
          fragmentShader: TILE_FRAG,
          uniforms: {
            uTexture: { value: currentTheme >= 0.5 ? texDark : texLight },
            uOpacity: { value: 0 },
            uTime: { value: 0 },
            uScroll: { value: 0 },
            uVelocity: { value: 0 },
            uTear: { value: 0 },
            uHover: { value: 0 },
            uTheme: { value: currentTheme },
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
        throatTiles.push({ mesh, mat, texLight, texDark, tile });
      });

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      canvas.addEventListener('click', onCanvasClick);

      buildChips();
      applyCameraAndUniforms(0, 0, 0, 0);
      renderer.render(scene, camera);
    },
    setTheme(val, instant = false) {
      targetTheme = Math.max(0, Math.min(1, Number(val) || 0));
      if (instant) {
        currentTheme = targetTheme;
        applyCameraAndUniforms(currentProgress, 0, 0, (performance.now() - startTime) * 0.001);
        if (renderer && scene && camera) renderer.render(scene, camera);
      }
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
      throatTiles.forEach(({ mat, texLight, texDark }) => {
        mat.dispose();
        texLight.dispose();
        texDark.dispose();
      });
      renderer?.dispose();
      renderer = null;
      if (cardsContainer) cardsContainer.innerHTML = '';
    },
  };
}
