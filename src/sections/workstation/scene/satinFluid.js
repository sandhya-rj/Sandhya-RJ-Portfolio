import * as THREE from 'three';

/**
 * Fullscreen vertex shader (exact clip-space quad coordinates).
 * Uses Three.js ShaderMaterial with built-in vUv so it works seamlessly with WebGLRenderer.
 */
export const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Background pass vertex shader placed at far clip plane so 3D desk renders cleanly over it.
 */
export const BG_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

/**
 * PASS 1 — Ping-Pong Fluid Advection, Divergence/Pressure & Mouse/Touch Brush (RGBA16F, LinearFilter).
 */
export const FLUID_FRAG = /* glsl */ `
  precision highp float;

  uniform vec2 uResolution;
  uniform sampler2D uPrevious;
  uniform vec4 uMouse;
  uniform float uMouseActive;
  uniform float uScale;
  uniform float uBrushSize;
  uniform float uBrushStrength;
  uniform float uDecay;
  uniform float uPressureDecay;
  uniform float uStopDecay;

  vec4 fluid(vec2 p) {
    return texture(uPrevious, clamp(p / uResolution, vec2(0.001), vec2(0.999)));
  }

  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 ab = b - a;
    float denom = dot(ab, ab);
    float t = denom > 0.0 ? clamp(dot(p - a, ab) / denom, 0.0, 1.0) : 0.0;
    return length(p - a - ab * t);
  }

  float triArea(vec2 a, vec2 b, vec2 c) {
    float A = length(b - c), B = length(c - a), C = length(a - b);
    float s = 0.5 * (A + B + C);
    return sqrt(max(s * (s - A) * (s - B) * (s - C), 0.0));
  }

  void main() {
    vec2 U = gl_FragCoord.xy;

    vec2 v = U;
    vec2 A = v + vec2(1.0, 1.0);
    vec2 B = v + vec2(1.0, -1.0);
    vec2 C = v + vec2(-1.0, 1.0);
    vec2 D = v + vec2(-1.0, -1.0);
    for (int i = 0; i < 6; i++) {
      v -= fluid(v).xy;
      A -= fluid(A).xy;
      B -= fluid(B).xy;
      C -= fluid(C).xy;
      D -= fluid(D).xy;
    }

    vec4 n = fluid(v + vec2(0.0, 1.0));
    vec4 e = fluid(v + vec2(1.0, 0.0));
    vec4 s = fluid(v - vec2(0.0, 1.0));
    vec4 w = fluid(v - vec2(1.0, 0.0));
    vec4 me = mix(fluid(v), 0.25 * (n + e + s + w), vec4(0.22, 0.22, 0.95, 0.0));
    me.z -= 0.01 * ((triArea(A, B, C) + triArea(B, C, D)) - 4.0);
    me.xy += 90.0 * vec2(e.z - w.z, n.z - s.z) / uResolution;

    me.xy *= uDecay;
    me.z *= uPressureDecay;

    if (uMouseActive > 0.0) {
      vec2 position = uMouse.xy;
      vec2 previous = uMouse.zw;
      vec2 m = position - previous;
      float l = length(m);
      if (l > 0.0) m = min(l, 10.0 * uScale) * m / l;

      float q = segment(U, position, previous) / uScale;
      float falloff = sqrt(exp(-1e-4 / uBrushSize * q * q * q));
      me.xyw += 0.032 * uBrushStrength * falloff * vec3(m, 10.0);

      if (l < 2.0 * uScale) {
        float influence = exp(-length(U - position) / uScale * 0.01);
        me.xyz *= mix(1.0, uStopDecay, influence);
      }
    }

    gl_FragColor = clamp(me, -0.35, 0.35);
  }
`;

/**
 * PASS 2 — Smooth Low-Frequency Organic Silk Heightfield with Bicubic B-Spline Fluid Warp.
 * Strictly bounded smooth folds (2-3 broad low-frequency octaves, zero high-frequency spikes).
 */
export const HEIGHT_FRAG = /* glsl */ `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform sampler2D uFluid;
  uniform float uDistortion;

  vec2 fluidAt(vec2 uv) {
    vec2 size = vec2(textureSize(uFluid, 0));
    vec2 p = uv * size - 0.5;
    vec2 i = floor(p);
    vec2 f = p - i;
    vec2 f2 = f * f;
    vec2 f3 = f2 * f;
    vec2 w0 = (-f3 + 3.0 * f2 - 3.0 * f + 1.0) / 6.0;
    vec2 w1 = (3.0 * f3 - 6.0 * f2 + 4.0) / 6.0;
    vec2 w2 = (-3.0 * f3 + 3.0 * f2 + 3.0 * f + 1.0) / 6.0;
    vec2 w3 = f3 / 6.0;
    vec2 g0 = w0 + w1;
    vec2 g1 = w2 + w3;
    vec2 h0 = clamp((i - 0.5 + w1 / g0) / size, vec2(0.001), vec2(0.999));
    vec2 h1 = clamp((i + 1.5 + w3 / g1) / size, vec2(0.001), vec2(0.999));
    return g0.y * (g0.x * texture(uFluid, h0).xy + g1.x * texture(uFluid, vec2(h1.x, h0.y)).xy)
         + g1.y * (g0.x * texture(uFluid, vec2(h0.x, h1.y)).xy + g1.x * texture(uFluid, h1).xy);
  }

  mat2 rotate2d(float a) {
    float c = cos(a);
    float s = sin(a);
    return mat2(c, s, -s, c);
  }

  float satinHeight(vec2 pixel) {
    vec2 uv = pixel / uResolution;
    vec2 p = 1.45 * (pixel - 0.5 * uResolution) / uResolution.y;

    // Gentle bicubic fluid distortion from pointer / touch
    p -= fluidAt(uv) * uDistortion * 0.65;

    float t = uTime * 0.22;

    // Smooth broad silk domain warp (3 gentle low-frequency flowing curves)
    vec2 q = rotate2d(0.42 + 0.14 * sin(t * 0.55)) * p;
    q.x += 0.36 * sin(q.y * 1.65 + t * 0.80);
    q.y += 0.30 * cos(q.x * 1.45 - t * 0.65);

    vec2 r = rotate2d(-0.68 + 0.12 * cos(t * 0.42)) * q;
    r.x += 0.24 * cos(r.y * 2.05 - t * 0.72);
    r.y += 0.22 * sin(r.x * 1.85 + t * 0.58);

    // Three sculptural silk ribbon folds (strictly smooth & bounded)
    float fold1 = sin(r.x * 2.15 + r.y * 0.85 + t * 0.45);
    float fold2 = cos(q.y * 1.95 - q.x * 1.10 - t * 0.36);
    float fold3 = sin((p.x * 0.9 - p.y * 1.15) * 1.35 + r.y * 0.95 + t * 0.30);

    // Broad radial drape envelope keeps edges tranquil and center luminous
    float drape = 0.55 * fold1 + 0.32 * fold2 + 0.23 * fold3;
    float sheenCurve = tanh(drape * 1.15);

    // Soft central swell behind the iMac for luxury studio depth
    float swell = 0.22 * exp(-0.85 * dot(p - vec2(-0.08, 0.18), p - vec2(-0.08, 0.18)));

    // Map cleanly into [0, 1] safe HalfFloat range (never clips)
    return 0.5 + 0.36 * sheenCurve + swell * 0.35;
  }

  void main() {
    float h = satinHeight(gl_FragCoord.xy);
    gl_FragColor = vec4(h, h, h, 1.0);
  }
`;

/**
 * PASS 2B — Separable 9-Tap Gaussian Blur on Heightfield (guarantees mathematically smooth slopes).
 */
export const BLUR_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uDirection;

  varying vec2 vUv;

  void main() {
    vec2 texel = uDirection / uResolution;
    float sum = 0.0;
    sum += texture(uTexture, clamp(vUv - 4.0 * texel, vec2(0.001), vec2(0.999))).r * 0.051;
    sum += texture(uTexture, clamp(vUv - 3.0 * texel, vec2(0.001), vec2(0.999))).r * 0.0918;
    sum += texture(uTexture, clamp(vUv - 2.0 * texel, vec2(0.001), vec2(0.999))).r * 0.12245;
    sum += texture(uTexture, clamp(vUv - 1.0 * texel, vec2(0.001), vec2(0.999))).r * 0.1531;
    sum += texture(uTexture, clamp(vUv,               vec2(0.001), vec2(0.999))).r * 0.1633;
    sum += texture(uTexture, clamp(vUv + 1.0 * texel, vec2(0.001), vec2(0.999))).r * 0.1531;
    sum += texture(uTexture, clamp(vUv + 2.0 * texel, vec2(0.001), vec2(0.999))).r * 0.12245;
    sum += texture(uTexture, clamp(vUv + 3.0 * texel, vec2(0.001), vec2(0.999))).r * 0.0918;
    sum += texture(uTexture, clamp(vUv + 4.0 * texel, vec2(0.001), vec2(0.999))).r * 0.051;
    gl_FragColor = vec4(sum, sum, sum, 1.0);
  }
`;

/**
 * PASS 3 — Wide ±3px Sobel/Tent Normals & Anisotropic Liquid-Satin / Silk Shading (RGBA16F).
 * Pure continuous analytical specular lobes + anisotropic silk sheen + tight Fresnel.
 */
export const SURFACE_FRAG = /* glsl */ `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uBlend;
  uniform sampler2D uPrevious;
  uniform sampler2D uHeight;

  varying vec2 vUv;

  float sampleH(vec2 uv) {
    return texture(uHeight, clamp(uv, vec2(0.001), vec2(0.999))).r;
  }

  void main() {
    vec2 stepUv = 3.0 / uResolution;

    // 9-tap smooth Sobel gradient across ±3px from the Gaussian-blurred heightfield
    float hTL = sampleH(vUv + vec2(-stepUv.x,  stepUv.y));
    float hTC = sampleH(vUv + vec2(     0.0,   stepUv.y));
    float hTR = sampleH(vUv + vec2( stepUv.x,  stepUv.y));
    float hML = sampleH(vUv + vec2(-stepUv.x,       0.0));
    float hMR = sampleH(vUv + vec2( stepUv.x,       0.0));
    float hBL = sampleH(vUv + vec2(-stepUv.x, -stepUv.y));
    float hBC = sampleH(vUv + vec2(     0.0,  -stepUv.y));
    float hBR = sampleH(vUv + vec2( stepUv.x, -stepUv.y));

    float dx = (hTR + 2.0 * hMR + hBR) - (hTL + 2.0 * hML + hBL);
    float dy = (hTL + 2.0 * hTC + hTR) - (hBL + 2.0 * hBC + hBR);

    float aspectScale = uResolution.y / 720.0;
    vec3 normal = normalize(vec3(-dx * 15.0 * aspectScale, -dy * 15.0 * aspectScale, 1.0));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);

    // Studio silk light rig: raking upper-left key + opposing cool rim fill
    vec3 keyDir = normalize(vec3(-0.68, 0.56, 0.62));
    vec3 rimDir = normalize(vec3(0.76, -0.42, 0.54));
    vec3 keyHalf = normalize(keyDir + viewDir);
    vec3 rimHalf = normalize(rimDir + viewDir);

    // Anisotropic tangent aligned along the silk drape
    vec3 tangent = normalize(cross(normal, vec3(0.32, 0.94, 0.0)));
    float tDotK = dot(tangent, keyHalf);
    float anisoRibbon = pow(sqrt(max(0.0, 1.0 - tDotK * tDotK)), 18.0);

    // Core shading terms (wide dynamic range from deep shadow folds to glossy crests)
    float hVal = sampleH(vUv);
    float diffuse = clamp(dot(normal, keyDir), 0.0, 1.0);
    float specTight = pow(max(dot(normal, keyHalf), 0.0), 30.0);
    float specSilk = pow(max(dot(normal, keyHalf), 0.0), 6.0);
    float rimSheen = pow(max(dot(normal, rimHalf), 0.0), 12.0);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.5);

    // Combine into a sculpted smooth tonal signal [0, 1] + glossy specular ribbon in green channel
    float bodyTone = clamp(
      0.16 +
      0.56 * diffuse +
      0.18 * specSilk +
      0.14 * rimSheen +
      0.20 * fresnel +
      0.18 * (hVal - 0.5),
      0.0,
      1.0
    );
    float specEnergy = clamp(0.78 * specTight + 0.42 * anisoRibbon + 0.25 * rimSheen * fresnel, 0.0, 1.0);

    vec3 current = vec3(bodyTone, specEnergy, hVal);
    vec3 previous = texture(uPrevious, vUv).rgb;
    gl_FragColor = vec4(mix(previous, current, uBlend), 1.0);
  }
`;

/**
 * PASS 4 — Sculpted Glossy Liquid-Satin Color Ramp (ZERO grain, ZERO dither, ZERO noise).
 * Deep Cerulean (#3D78BA) -> Rich Steel Blue (#5592D6) -> Luminous Icy Blue (#8FC6F4) -> Liquid Pearl (#F7FBFF)
 */
export const COMPOSITE_FRAG = /* glsl */ `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uExposure;
  uniform sampler2D uImage;

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution;
    vec3 state = texture(uImage, uv).rgb;
    float body = clamp(state.r * uExposure, 0.0, 1.0);
    float spec = clamp(state.g, 0.0, 1.0);

    // Sculpted contrast curve with subtle vertical studio dome lift
    float tone = smoothstep(0.18, 0.92, body);
    float domeLift = 0.04 * smoothstep(0.0, 0.9, uv.y) - 0.04 * length(uv - vec2(0.5, 0.52));
    tone = clamp(tone + domeLift, 0.0, 1.0);

    // Rich glacial silk palette
    vec3 cShadow = vec3(0.239, 0.471, 0.729); // #3D78BA deep cerulean fold
    vec3 cMid    = vec3(0.333, 0.573, 0.839); // #5592D6 sculpted silk midtone
    vec3 cBody   = vec3(0.561, 0.776, 0.957); // #8FC6F4 luminous icy-blue silk body
    vec3 cSheen  = vec3(0.769, 0.886, 0.988); // #C4E2FC silky highlight transition
    vec3 cPearl  = vec3(0.969, 0.984, 1.000); // #F7FBFF liquid-pearl specular ribbon

    vec3 color = mix(cShadow, cMid, smoothstep(0.0, 0.28, tone));
    color = mix(color, cBody, smoothstep(0.22, 0.58, tone));
    color = mix(color, cSheen, smoothstep(0.50, 0.84, tone));
    color = mix(color, cPearl, smoothstep(0.78, 1.0, tone));

    // Add pure glossy specular silk ribbon gleam on crests
    color = mix(color, cPearl, smoothstep(0.28, 0.92, spec) * 0.55);

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;

export function createPingPongTargets(width, height, options) {
  const a = new THREE.WebGLRenderTarget(width, height, options);
  const b = new THREE.WebGLRenderTarget(width, height, options);
  return [a, b];
}
