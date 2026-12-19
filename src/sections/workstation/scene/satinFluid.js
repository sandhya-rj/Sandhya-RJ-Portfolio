import * as THREE from 'three';

/**
 * Fullscreen vertex shader (exact clip-space triangle/quad coordinates).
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
 * PASS 1 — Ping-Pong Fluid Advection, Divergence/Pressure & Mouse/Touch Brush.
 * Implements a 4-pass WebGL2 fluid simulation:
 * - 8-step reverse advection of v and quad corners A, B, C, D
 * - 4-neighbor pressure mix vec4(0.15, 0.15, 0.95, 0.0)
 * - Triangle-area divergence + pressure gradient feedback
 * - Exponential velocity & pressure decay
 * - Segment brush falloff sqrt(exp(-1e-4 / uBrushSize * q^3)) + stop decay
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
    return texture(uPrevious, p / uResolution);
  }

  float segment(vec2 p, vec2 a, vec2 b) {
    vec2 ab = b - a;
    float t = dot(ab, ab) > 0.0 ? clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0) : 0.0;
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
    for (int i = 0; i < 8; i++) {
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
    vec4 me = mix(fluid(v), 0.25 * (n + e + s + w), vec4(0.15, 0.15, 0.95, 0.0));
    me.z -= 0.01 * ((triArea(A, B, C) + triArea(B, C, D)) - 4.0);
    me.xy += 100.0 * vec2(e.z - w.z, n.z - s.z) / uResolution;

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
      me.xyw += 0.03 * uBrushStrength * falloff * vec3(m, 10.0);

      if (l < 2.0 * uScale) {
        float influence = exp(-length(U - position) / uScale * 0.01);
        me.xyz *= mix(1.0, uStopDecay, influence);
      }
    }

    gl_FragColor = clamp(me, -0.4, 0.4);
  }
`;

/**
 * PASS 2 — Height Field with Bicubic B-Spline Fluid Distortion.
 * Iterative cos * exp(-2*dot(U,U)) satin fold rotations warped by fluidAt().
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
    vec2 h0 = (i - 0.5 + w1 / g0) / size;
    vec2 h1 = (i + 1.5 + w3 / g1) / size;
    return g0.y * (g0.x * texture(uFluid, h0).xy + g1.x * texture(uFluid, vec2(h1.x, h0.y)).xy)
         + g1.y * (g0.x * texture(uFluid, vec2(h0.x, h1.y)).xy + g1.x * texture(uFluid, h1).xy);
  }

  mat2 rotate2d(float a) {
    return mat2(cos(a), sin(a), -sin(a), cos(a));
  }

  float satinHeight(vec2 pixel) {
    vec2 U = 1.5 * (pixel - 0.5 * uResolution) / uResolution.y;
    U -= fluidAt(pixel / uResolution) * uDistortion;
    vec2 U0 = U;
    float t = uTime;

    U *= rotate2d(1.0 - 0.5 * t);
    U.x += 0.6 * cos(3.0 * U.x + 0.2) * exp(-2.0 * dot(U, U));
    U *= rotate2d(1.0 + t);
    for (int i = 0; i < 3; i++) {
      U.y += 0.2 * U.x * cos(3.0 * U.x + 0.2) * exp(-2.0 * dot(U, U));
    }
    U *= rotate2d(1.0 - t);
    for (int i = 0; i < 4; i++) {
      U.x += 0.2 * cos(3.0 * U.y + 0.2) * exp(-2.0 * dot(U, U));
    }
    U *= rotate2d(1.0 + t);
    U += 0.6 * cos(3.0 * U.x + 0.2) * exp(-2.0 * dot(U, U));

    return exp(-0.5 * dot(U0, U0))
      * (exp(-3.0 * U.x * U.x) * exp(6.0 * U.x) - exp(-3.0 * U.y * U.y) * exp(4.0 * U.y));
  }

  void main() {
    float h = satinHeight(gl_FragCoord.xy);
    gl_FragColor = vec4(h, 0.0, 0.0, 1.0);
  }
`;

/**
 * PASS 3 — Finite-Difference Normal, Roughness-Jittered Lighting & Temporal Accumulation Ping-Pong.
 * Exact lighting math preserved (ambient + exp(-15) key + exp(-15) rim + temporal blend).
 * Output luminance is stored cleanly and remapped to Icy Blue Satin in Pass 4.
 */
export const SURFACE_FRAG = /* glsl */ `
  precision highp float;

  #define MAX_SAMPLES 16

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uFrame;
  uniform float uBlend;
  uniform float uRoughness;
  uniform int uSamples;
  uniform sampler2D uPrevious;
  uniform sampler2D uHeight;
  uniform vec3 uAmbient;
  uniform vec3 uKey;
  uniform vec3 uRim;

  vec4 hash4(vec4 p) {
    const vec4 k = vec4(0.1031, 0.11369, 0.13787, 0.16379);
    p = fract(p * k);
    p += dot(p, p.wxyz + k);
    p = fract((p.xxyz + p.yzww) * p.zyxw);
    return fract(sin(p) * 43758.5453);
  }

  float heightAt(vec2 pixel) {
    ivec2 p = clamp(ivec2(pixel), ivec2(0), ivec2(uResolution) - 1);
    return texelFetch(uHeight, p, 0).r;
  }

  vec3 lightSurface(vec3 normal) {
    vec3 col = uAmbient * exp(-max(dot(normal, normalize(vec3(1.0))), 0.0));
    col += uKey * exp(-15.0 * max(1.0 - dot(normal, normalize(vec3(-1.0, 1.0, 1.0))), 0.0));
    col += uRim * exp(-15.0 * max(1.0 - dot(normal, normalize(vec3(1.0, -1.0, 1.0))), 0.0));
    return col;
  }

  void main() {
    vec2 U = gl_FragCoord.xy;

    vec2 slope = vec2(
      heightAt(U + vec2(1.0, 0.0)) - heightAt(U - vec2(1.0, 0.0)),
      heightAt(U + vec2(0.0, 1.0)) - heightAt(U - vec2(0.0, 1.0))
    );
    slope *= uResolution.y / 720.0;
    vec3 normal = normalize(vec3(slope, 0.1));

    vec3 col = vec3(0.0);
    for (int i = 0; i < MAX_SAMPLES; i++) {
      if (i >= uSamples) break;
      vec3 jitter = hash4(vec4(U, uTime, uFrame * float(uSamples) + float(i))).xyz * 2.0 - 1.0;
      col += lightSurface(normal + uRoughness * jitter);
    }
    col /= float(uSamples);

    vec3 previous = texelFetch(uPrevious, ivec2(U), 0).rgb;
    gl_FragColor = vec4(mix(previous, col, uBlend), 1.0);
  }
`;

/**
 * PASS 4 — Final Icy Blue Satin Color Ramp + Exact Film Grain Composite.
 * Only the final color output is remapped from dark obsidian to luminous Icy Blue Satin:
 *   #264E86 -> #3D72B4 -> #8DC2F0 -> #B5D9F8 -> #ECF6FF
 */
export const COMPOSITE_FRAG = /* glsl */ `
  precision highp float;

  uniform vec2 uResolution;
  uniform float uTime;
  uniform float uExposure;
  uniform float uGrainAmount;
  uniform float uGrainSize;
  uniform float uGrainFps;
  uniform float uGrainShadows;
  uniform float uGrainChroma;
  uniform sampler2D uImage;

  float grainHash(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.zyx + 31.32);
    return fract((p.x + p.y) * p.z);
  }

  float grainNoise(vec2 cell, float frame, float seed) {
    return (grainHash(vec3(cell + seed, frame)) + grainHash(vec3(cell + seed + 71.0, frame)) - 1.0) * 2.4495;
  }

  vec3 filmGrain(vec3 color, float time, float amount, float size, float fps, float shadows, float chroma) {
    vec2 cell = floor(gl_FragCoord.xy / max(size, 1.0));
    float frame = fps > 0.0 ? floor(time * fps) : 0.0;
    vec3 noise = vec3(grainNoise(cell, frame, 0.0));
    if (chroma > 0.0) {
      vec3 channels = vec3(
        noise.r,
        grainNoise(cell, frame, 137.0),
        grainNoise(cell, frame, 293.0)
      );
      noise = mix(noise, channels, chroma);
    }
    float luma = clamp(dot(color, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
    float response = mix(shadows, 1.0, 4.0 * luma * (1.0 - luma));
    return color + noise * amount * response;
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / uResolution;
    vec3 raw = uExposure * texture(uImage, uv).rgb;
    float lum = clamp(dot(raw, vec3(0.2126, 0.7152, 0.0722)), 0.0, 1.0);

    // Map the low-key lighting range (0.04..0.38) cleanly onto the full
    // luminous Icy Blue Satin tonal ramp so folds, silk crests, and fluid wakes glow.
    float tone = clamp((lum - 0.03) / 0.30, 0.0, 1.0);
    tone = pow(tone, 0.72);
    float baseLift = 0.22 + 0.14 * smoothstep(0.0, 1.0, uv.y);
    tone = clamp(mix(baseLift, 1.0, tone), 0.0, 1.0);

    // Icy Blue Satin palette:
    //   #264E86 / #3D72B4 shadow troughs -> #8DC2F0 / #B5D9F8 silk midtones -> #ECF6FF specular crests
    vec3 cDeep  = vec3(0.149, 0.306, 0.525); // #264E86 deep trough anchor
    vec3 cSteel = vec3(0.239, 0.447, 0.706); // #3D72B4 cerulean shadow fold
    vec3 cSky   = vec3(0.553, 0.761, 0.941); // #8DC2F0 luminous sky silk midtone
    vec3 cMist  = vec3(0.710, 0.851, 0.973); // #B5D9F8 satin silk body
    vec3 cCrest = vec3(0.925, 0.965, 1.000); // #ECF6FF frosted ice-white crest

    vec3 color = mix(cDeep, cSteel, smoothstep(0.0, 0.22, tone));
    color = mix(color, cSky, smoothstep(0.14, 0.46, tone));
    color = mix(color, cMist, smoothstep(0.38, 0.74, tone));
    color = mix(color, cCrest, smoothstep(0.68, 0.98, tone));

    color = filmGrain(color, uTime, uGrainAmount, uGrainSize, uGrainFps, uGrainShadows, uGrainChroma);
    color = clamp(color, 0.0, 1.0);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createPingPongTargets(width, height, options) {
  const a = new THREE.WebGLRenderTarget(width, height, options);
  const b = new THREE.WebGLRenderTarget(width, height, options);
  return [a, b];
}
