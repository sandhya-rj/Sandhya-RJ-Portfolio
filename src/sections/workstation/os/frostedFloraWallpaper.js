import * as THREE from 'three';
import { MAX_ANISOTROPY, RENDER_RATIO } from '../../hero/renderQuality.js';

const MAX_WIPES = 1024;
const REFOG_SECONDS = 46.0;
const CLEAR_CAP = 0.38;
const CELL_SIZE = 12;
const FLORA_BASE = '/public/assets/wallpapers/flora';

/* ---------------- Shared Vertex Shader ---------------- */
const QUAD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/* ---------------- Live Botanical Garden Layer Shaders ---------------- */
const GARDEN_BG_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec2 uSize;
  uniform vec2 uLight;
  uniform float uLightSize;
  uniform vec3 uLightCol;
  uniform vec3 uAir;
  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = p * 2.02 + vec2(13.7, 29.1);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float asp = uSize.x / max(uSize.y, 1.0);
    vec2 p = vec2((vUv.x - uLight.x) * asp, vUv.y - (1.0 - uLight.y));
    float d2 = dot(p, p);
    float r = max(uLightSize, 0.1);
    float lamp = exp(-d2 / (r * r * 1.45));
    float wide = exp(-d2 / (r * r * 4.8));

    // Airy sunlit ice-blue conservatory backdrop (cerulean shadows -> pastel ice glow)
    vec3 base = mix(uAir, uLightCol, wide * 0.56);
    base = mix(base, vec3(0.76, 0.89, 1.0), lamp * 0.34);

    // Gentle upper frost-sky lift so canopy vines float in luminous pastel ice air
    float topGrad = smoothstep(0.42, 1.0, vUv.y);
    base = mix(base, vec3(0.68, 0.84, 0.99), topGrad * 0.22);

    // Soft drifting background haze clouds (cool glacial mist)
    float n1 = fbm(vec2(vUv.x * 2.6 + uTime * 0.018, vUv.y * 1.8 - uTime * 0.008));
    float n2 = fbm(vec2(vUv.x * 4.2 - uTime * 0.014, vUv.y * 2.8 + 4.1));
    float haze = smoothstep(0.32, 0.84, n1 * 0.65 + n2 * 0.35);
    base = mix(base, vec3(0.82, 0.92, 1.0), haze * 0.22);

    gl_FragColor = vec4(clamp(base, 0.0, 1.0), 1.0);
  }
`;

const FLORA_VERT = /* glsl */ `
  uniform vec2 uAt;      // anchor position in screen pixels (bottom-left origin)
  uniform vec2 uSizePx;  // quad width, height in screen pixels
  uniform vec2 uHold;    // pivot uv (x, y)
  uniform float uHang;   // 1.0 hanging from top, 0.0 rooted from bottom
  uniform float uRot;    // base tilt radians
  uniform float uFlip;   // 1.0 or -1.0
  uniform float uSway;   // wind sway offset ratio
  uniform vec2 uView;    // viewport width, height in pixels
  varying vec2 vUv;
  varying float vT;

  void main() {
    vUv = uv;
    float v = 1.0 - uv.y;
    vec2 l = vec2((uv.x - uHold.x) * uSizePx.x * uFlip, (uv.y - uHold.y) * uSizePx.y);
    float t = uHang > 0.5
      ? clamp(v / max(uHold.y, 0.25), 0.0, 1.0)
      : clamp(uv.y / max(1.0 - uHold.y, 0.25), 0.0, 1.0);
    vT = t;

    float len = uSizePx.y * 0.85;
    float bend = uHang > 0.5 ? t * (0.55 + 0.45 * t) : t * t;
    l.x += uSway * len * bend;

    float c = cos(uRot);
    float s = sin(uRot);
    vec2 p = uAt + vec2(c * l.x - s * l.y, s * l.x + c * l.y);
    vec2 clip = (p / uView) * 2.0 - 1.0;
    gl_Position = vec4(clip, 0.0, 1.0);
  }
`;

const FLORA_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uMap;
  uniform vec3 uTint;
  uniform float uAlpha;
  uniform float uMute;
  uniform float uPale;
  uniform vec3 uAir;
  uniform float uGlowAmt;
  uniform vec3 uLightCol;
  varying vec2 vUv;
  varying float vT;

  void main() {
    vec4 c = texture2D(uMap, vUv);
    if (c.a < 0.015) discard;
    vec3 src = c.rgb;
    float srcLum = dot(src, vec3(0.299, 0.587, 0.114));

    // Remap luminance into an airy ice-blue botanical ramp (zero dark navy / black):
    // deep stems/shadows -> cerulean-glacier (#4F8FD6), petal shadows -> pale periwinkle (#7BB8EE),
    // bright petals -> crisp luminous frost-white (#F6FBFF -> #FFFFFF)
    vec3 shadowCol = vec3(0.31, 0.56, 0.84);
    vec3 midCol = vec3(0.49, 0.72, 0.94);
    vec3 highCol = vec3(0.975, 0.992, 1.0);
    vec3 ramp = mix(shadowCol, midCol, smoothstep(0.06, 0.44, srcLum));
    ramp = mix(ramp, highCol, smoothstep(0.44, 0.82, srcLum));

    // Preserve natural subtle petal hues and crisp crease separation
    vec3 tinted = src * uTint;
    float tLum = dot(tinted, vec3(0.299, 0.587, 0.114));
    tinted = mix(tinted, vec3(tLum), uMute * 0.48);
    vec3 lifted = max(tinted, ramp * 0.84);
    vec3 rgb = mix(ramp, lifted, 0.52);

    // Subtle sunlit backlight glow through translucent petal edges only
    rgb = mix(rgb, highCol, (0.03 + 0.08 * vT) * uGlowAmt * smoothstep(0.42, 0.94, srcLum));
    rgb = mix(rgb, uAir, uPale);
    gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), c.a * uAlpha);
  }
`;

const GARDEN_MIST_FRAG = /* glsl */ `
  precision highp float;
  uniform float uTime;
  uniform vec2 uSize;
  uniform vec3 uMistCol;
  uniform float uOpacity;
  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = p * 2.03 + vec2(11.3, 19.7);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float asp = uSize.x / max(uSize.y, 1.0);
    vec2 q = vec2(vUv.x * asp, vUv.y);
    float n1 = fbm(q * vec2(1.5, 2.2) + vec2(uTime * 0.032, -uTime * 0.006));
    float n2 = fbm(q * vec2(2.7, 3.1) - vec2(uTime * 0.022, 2.4));
    float lowMask = smoothstep(0.66, 0.04, vUv.y);
    float a = smoothstep(0.30, 0.80, n1 * 0.62 + n2 * 0.38) * lowMask * uOpacity;
    if (a < 0.004) discard;
    gl_FragColor = vec4(uMistCol, a);
  }
`;

const BOKEH_VERT = /* glsl */ `
  uniform vec2 uPos;
  uniform float uRadius;
  uniform vec2 uView;
  varying vec2 vL;
  void main() {
    vL = (uv - 0.5) * 2.0;
    vec2 px = uPos + vL * uRadius;
    vec2 clip = (px / uView) * 2.0 - 1.0;
    gl_Position = vec4(clip, 0.0, 1.0);
  }
`;

const BOKEH_FRAG = /* glsl */ `
  precision highp float;
  uniform vec3 uColor;
  uniform float uAlpha;
  varying vec2 vL;
  void main() {
    float d = length(vL);
    if (d > 1.0) discard;
    float core = exp(-d * d * 9.5);
    float halo = pow(max(0.0, 1.0 - d), 2.4) * 0.55;
    vec3 c = uColor * (core * 1.45 + halo);
    gl_FragColor = vec4(c * uAlpha, 0.0);
  }
`;

const WING_VERT = /* glsl */ `
  uniform vec2 uPos;
  uniform float uScale;
  uniform float uFlap;
  uniform float uRot;
  uniform vec2 uView;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec2 l = (uv - 0.5) * vec2(uScale * uFlap, uScale);
    float c = cos(uRot);
    float s = sin(uRot);
    vec2 px = uPos + vec2(c * l.x - s * l.y, s * l.x + c * l.y);
    vec2 clip = (px / uView) * 2.0 - 1.0;
    gl_Position = vec4(clip, 0.0, 1.0);
  }
`;

const WING_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uMap;
  uniform float uAlpha;
  uniform vec3 uTint;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uMap, vUv);
    if (c.a < 0.02) discard;
    gl_FragColor = vec4(c.rgb * uTint, c.a * uAlpha);
  }
`;

/* ---------------- Separable Blur Pass for Live Foggy Backdrop ---------------- */
const BLUR_FRAG = /* glsl */ `
  precision highp float;
  uniform sampler2D uTex;
  uniform vec2 uDir;
  varying vec2 vUv;
  void main() {
    vec3 c = vec3(0.0);
    c += texture2D(uTex, vUv - uDir * 4.0).rgb * 0.051;
    c += texture2D(uTex, vUv - uDir * 3.0).rgb * 0.0918;
    c += texture2D(uTex, vUv - uDir * 2.0).rgb * 0.12245;
    c += texture2D(uTex, vUv - uDir * 1.0).rgb * 0.1531;
    c += texture2D(uTex, vUv).rgb * 0.1633;
    c += texture2D(uTex, vUv + uDir * 1.0).rgb * 0.1531;
    c += texture2D(uTex, vUv + uDir * 2.0).rgb * 0.12245;
    c += texture2D(uTex, vUv + uDir * 3.0).rgb * 0.0918;
    c += texture2D(uTex, vUv + uDir * 4.0).rgb * 0.051;
    gl_FragColor = vec4(c, 1.0);
  }
`;

/* ---------------- Wipe-Trail FBO Shaders ---------------- */
const DECAY_FRAG = /* glsl */ `
  uniform float uStep;
  void main() {
    gl_FragColor = vec4(uStep, 0.0, 0.0, 0.0);
  }
`;

const WIPE_VERT = /* glsl */ `
  attribute vec4 aSeg;
  attribute vec4 aWipe;
  uniform vec2 uSize;
  varying vec2 vPx;
  varying vec4 vSeg;
  varying vec4 vWipe;
  void main() {
    vec2 a = aSeg.xy;
    vec2 d = aSeg.zw - a;
    float len = length(d);
    vec2 u = len > 1e-3 ? d / len : vec2(1.0, 0.0);
    vec2 v = vec2(-u.y, u.x);
    float R = aWipe.x + 1.5;
    vec2 c = position.xy * 0.5 + 0.5;
    vec2 px = a + u * mix(-R, len + R, c.x) + v * mix(-R, R, c.y);
    vPx = px;
    vSeg = aSeg;
    vWipe = aWipe;
    gl_Position = vec4(px.x / uSize.x * 2.0 - 1.0, 1.0 - px.y / uSize.y * 2.0, 0.0, 1.0);
  }
`;

const WIPE_FRAG = /* glsl */ `
  varying vec2 vPx;
  varying vec4 vSeg;
  varying vec4 vWipe;
  void main() {
    vec2 a = vSeg.xy;
    vec2 d = vSeg.zw - a;
    float t = clamp(dot(vPx - a, d) / max(dot(d, d), 1e-6), 0.0, 1.0);
    float dist = length(vPx - a - d * t);
    float feather = max(10.0, vWipe.x * 0.68);
    float cov = 1.0 - smoothstep(vWipe.x - feather, vWipe.x + 3.0, dist);
    if (cov <= 0.0) discard;
    gl_FragColor = vec4(vWipe.y, vWipe.z, vWipe.w, cov);
  }
`;

/* ---------------- Condensation Glass Composite Shader ---------------- */
const GLASS_FRAG = /* glsl */ `
  precision highp float;

  uniform sampler2D uFlora;
  uniform sampler2D uFloraFog;
  uniform sampler2D uFog;
  uniform float uFogOwed;
  uniform vec2 uSize;
  uniform vec2 uTexSize;
  uniform float uTime;
  uniform float uRunT;
  uniform vec2 uLight;
  uniform float uLightSize;
  uniform float uGlow;
  uniform vec3 uLightTint;
  uniform vec3 uVeilCol;
  uniform float uHumid;
  uniform float uDensity;
  uniform float uVeil;
  uniform float uWaver;
  uniform float uMistRegrow;
  uniform float uMistReach;
  uniform float uStreak;
  uniform float uMicro;
  uniform float uMicroSize;
  uniform float uBeadShare;
  uniform float uBeadSize;
  uniform float uRunShare;
  uniform float uRunSize;
  uniform float uRunHang;
  uniform float uJolt;
  uniform float uTrack;
  uniform float uLensPx;
  uniform float uRim;
  uniform float uShine;
  uniform float uCaustic;
  uniform float uDropClear;
  uniform vec2 uSeedOff;

  varying vec2 vUv;

  #define FOG_R(p) (texture2D(uFog, (p)).r - uFogOwed)
  #define WET 1.82
  const float EPS = 0.55;

  float hash(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }

  float h21(vec2 c) {
    return hash(c * 0.0731 + 0.37);
  }

  vec3 N13(float p) {
    vec3 p3 = fract(vec3(p) * vec3(0.1031, 0.11369, 0.13787));
    p3 += dot(p3, p3.yzx + 19.19);
    return fract(vec3((p3.x + p3.y) * p3.z, (p3.x + p3.z) * p3.y, (p3.y + p3.z) * p3.x));
  }

  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
      v += a * vnoise(p);
      p = p * 2.03 + vec2(17.1, 31.7);
      a *= 0.5;
    }
    return v;
  }

  float backLight(vec2 uv) {
    vec2 d = (uv - uLight) * vec2(uSize.x / max(uSize.y, 1.0), 1.0);
    return exp(-dot(d, d) / (uLightSize * uLightSize));
  }

  float humidity(vec2 uv) {
    float p = fbm(uv * vec2(2.4, 1.6) + uSeedOff);
    float edgeBoost = smoothstep(0.45, 0.96, length((uv - 0.5) * vec2(1.6, 1.7)));
    float h = 1.0 - 0.26 * (1.0 - smoothstep(0.24, 0.72, p));
    h *= 0.90 + 0.16 * edgeBoost;
    return uHumid * h;
  }

  float saw(float b, float t) {
    return smoothstep(0.0, b, t) * (1.0 - smoothstep(b, 1.0, t));
  }

  float cone(vec2 d, float r) {
    d.y *= d.y > 0.0 ? 0.88 : 1.1;
    return 1.0 - smoothstep(0.0, 1.0, length(d) / (r * 1.55));
  }

  float wander(float y, float wl, float amp) {
    float a = y * 6.2831853 / wl;
    return amp * sin(a + sin(a));
  }

  void runLayer(vec2 px, float k, float salt, inout vec3 f, inout vec2 w, inout float track) {
    float R0 = uRunSize * k;
    float cw = R0 * 6.0;
    float col = floor(px.x / cw);
    float v = 7.0 * R0 * (0.75 + 0.5 * h21(vec2(col, salt)));
    float y0 = 0.6;
    float ch = v * uTrack / y0;
    float ys = px.y - v * uRunT + h21(vec2(salt + 3.0, col)) * ch;
    float j = floor(ys / ch);
    float sy = ys / ch - j;
    vec3 n = N13(col * 35.2 + j * 2376.1 + salt);
    if (n.y > uRunShare) return;
    vec3 m = N13(col * 71.7 + j * 1731.3 + salt * 3.1);
    vec3 q = N13(col * 13.3 + j * 911.7 + salt * 7.3);
    float top = px.y - sy * ch;
    float mid = top + y0 * ch;
    float beat = uRunHang * (0.75 + 0.5 * m.z);
    float A = uJolt * 0.56 * v * beat;
    float dy = mid - (saw(0.85, fract(uRunT / beat + n.z)) - 0.5) * A;
    float s = uSize.y * mix(-0.08, 0.82, pow(m.x, 1.4));
    float e = s + uSize.y * mix(0.14, 1.18, pow(m.y, 0.8));
    float yd = clamp(dy, s, e);
    float R = R0 * (0.75 + 0.5 * q.x);
    float sz = smoothstep(s - (1.0 - y0) * ch * 0.5, s, mid);
    sz *= mix(1.0, 0.55, smoothstep(e, e + 2.0 * R, dy));
    sz *= smoothstep(0.0, 0.15 * ch, e - top);
    float wl = R * (10.0 + 8.0 * q.y);
    float amp = (q.z - 0.5) * 1.2 * R0;
    float cx = (col + 0.5) * cw + (n.x - 0.5) * 1.6 * R0;
    float r = R * sqrt(sz);
    float sp = R * 4.6;
    for (int i = 0; i < 3; i++) {
      vec2 p = px + (i == 1 ? vec2(EPS, 0.0) : (i == 2 ? vec2(0.0, EPS) : vec2(0.0)));
      float x = cx + wander(p.y, wl, amp);
      float c = sz > 0.02 ? cone(vec2(p.x - x, p.y - yd), r) : 0.0;
      float row = floor(p.y / sp);
      vec3 b = N13(row * 7.31 + j * 131.7 + col * 17.9 + salt);
      float bc = 0.0;
      float br = 0.0;
      if (b.y < 0.85 && p.y > s && p.y < yd + R) {
        br = R * (0.62 + 0.28 * b.z);
        float behind = smoothstep(-0.3 * R, 0.3 * R, yd - p.y);
        float keep = step(fract(b.y * 13.7), 0.3);
        float fade = sqrt(clamp((p.y - top) / (y0 * ch), 0.0, 1.0)) * smoothstep(s, s + R, p.y);
        fade *= max(keep, 1.0 - smoothstep(1.5 * R, 4.5 * R, yd - p.y));
        bc = cone(vec2(p.x - x - (b.x - 0.5) * 0.4 * R, p.y - (row + 0.5) * sp), br) * behind * fade;
      }
      if (i == 0) {
        f.x += c + bc;
        w += vec2(c * r + bc * br, c + bc);
      } else if (i == 1) f.y += c + bc;
      else f.z += c + bc;
    }
    if (px.y > s && px.y < yd) {
      float rl = clamp(sy / y0, 0.0, 1.0);
      float hw = R * 0.85 * (0.6 + 0.4 * rl);
      float t = 1.0 - smoothstep(hw - 1.0, hw + 0.5, abs(px.x - cx - wander(px.y, wl, amp)));
      track = max(track, t * smoothstep(0.0, 0.5, rl) * smoothstep(s, s + R, px.y));
    }
  }

  void beadLayer(vec2 px, float mist, inout vec3 f, inout vec2 w) {
    float cell = uBeadSize / 0.18;
    vec2 c = floor(px / cell + uSeedOff * 3.0);
    if (h21(c + 211.0) > uBeadShare) return;
    vec3 n = N13(c.x * 107.45 + c.y * 3543.654);
    float r = uBeadSize * (0.3 + 0.7 * n.z * n.z) * smoothstep(0.2, 1.1, mist);
    if (r < 0.3) return;
    vec2 o = (c + 0.5 + (n.xy - 0.5) * 0.4 - uSeedOff * 3.0) * cell;
    float v = cone(px - o, r);
    f += vec3(v, cone(px + vec2(EPS, 0.0) - o, r), cone(px + vec2(0.0, EPS) - o, r));
    w += vec2(v * r, v);
  }

  void breath(vec2 px, float mist, out float h, out vec2 n, out float rad) {
    h = 0.0;
    n = vec2(0.0);
    rad = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float cell = uMicroSize * (i == 0 ? 3.4 : (i == 1 ? 7.0 : 13.0));
      vec2 p = px / cell + uSeedOff + fi * 3.7;
      vec2 c = floor(p);
      vec2 f = p - c;
      float share = uMicro * (i == 0 ? 0.95 : (i == 1 ? 0.6 : 0.32));
      if (h21(c + fi * 101.0) > share) continue;
      float r = (0.13 + 0.15 * h21(c + 17.0)) * smoothstep(0.12 + fi * 0.2, 0.7 + fi * 0.15, mist);
      if (r * cell <= rad) continue;
      vec2 o = 0.5 + (vec2(h21(c + 41.0), h21(c + 83.0)) - 0.5) * 0.44;
      vec2 d = (f - o) / max(r, 1e-4);
      float q = dot(d, d);
      if (q < 1.0) {
        h = sqrt(1.0 - q);
        n = d;
        rad = r * cell;
      }
    }
  }

  vec3 dropLight(vec3 col, vec2 n, float h, float m, float rad) {
    // Soft glacial-blue droplet rim (keeps droplets crisp over light ice-blue mist without gray dirt)
    vec3 rimCol = mix(col, vec3(0.36, 0.62, 0.88), uRim * m * smoothstep(0.5, 1.0, length(n)) * 0.52 * smoothstep(1.2, 4.0, rad));
    vec3 n3 = normalize(vec3(n * 1.5, max(h, 0.04)));
    float spec1 = pow(max(dot(n3, normalize(vec3(-0.42, -0.62, 0.9))), 0.0), 36.0);
    float spec2 = pow(max(dot(n3, normalize(vec3(0.52, 0.34, 0.78))), 0.0), 16.0) * 0.32;
    return rimCol + uShine * m * (spec1 + spec2);
  }

  vec2 coverUv(vec2 uv) {
    float screenAsp = uSize.x / max(uSize.y, 1.0);
    float texAsp = uTexSize.x / max(uTexSize.y, 1.0);
    vec2 scale = screenAsp > texAsp
      ? vec2(1.0, texAsp / screenAsp)
      : vec2(screenAsp / texAsp, 1.0);
    return (uv - 0.5) * scale + 0.5;
  }

  void deepFog(vec2 uv, float radiusPx, out vec3 nearCol, out vec3 wideCol) {
    vec2 pxStep = radiusPx / max(uSize, vec2(1.0));
    nearCol = vec3(0.0);
    wideCol = vec3(0.0);
    for (int i = 0; i < 16; i++) {
      float fi = float(i);
      float r = sqrt((fi + 0.5) / 16.0);
      float a = fi * 2.3999632;
      vec2 off = vec2(cos(a), sin(a)) * r * pxStep;
      vec3 s = texture2D(uFloraFog, clamp(uv + off, 0.002, 0.998)).rgb;
      if (i < 8) nearCol += s;
      wideCol += s;
    }
    nearCol /= 8.0;
    wideCol /= 16.0;
  }

  void main() {
    vec2 uv = vUv;
    vec2 px = vec2(uv.x, 1.0 - uv.y) * uSize;
    vec2 fogUv = vec2(uv.x, uv.y);

    vec4 glass = texture2D(uFog, fogUv);
    float cleared = clamp(glass.r - uFogOwed, 0.0, 1.0);

    // 6-tap organic misty edge regrowth
    if (uMistRegrow > 0.0 && cleared > 0.01) {
      float wide = 0.0;
      for (int i = 0; i < 6; i++) {
        float a = float(i) * 1.0471976 + 0.5;
        wide += FOG_R(fogUv + vec2(cos(a), sin(a)) * uMistReach / uSize);
      }
      wide = clamp(wide / 6.0, 0.0, 1.0);
      float rag = vnoise(px / 5.0) * 0.6 + vnoise(px / 1.7) * 0.4;
      float eff = min(cleared, wide) - 0.22 * (rag - 0.5) * (1.0 - cleared);
      cleared = clamp(mix(cleared, eff, uMistRegrow * smoothstep(0.93, 0.72, cleared)), 0.0, 1.0);
    }

    float mist = humidity(vec2(uv.x, 1.0 - uv.y)) * smoothstep(0.28, 1.0, 1.0 - cleared);

    vec3 f = vec3(0.0);
    vec2 w = vec2(0.0);
    float track = 0.0;
    runLayer(px, 1.0, 0.0, f, w, track);
    runLayer(px, 0.54, 17.0, f, w, track);
    mist *= 1.0 - track * 0.92;
    beadLayer(px, mist * WET, f, w);

    float h;
    vec2 n;
    float rad;
    breath(px, mist * WET, h, n, rad);
    float m = rad > 0.0 ? clamp((1.0 - length(n)) * rad * 1.6, 0.0, 1.0) : 0.0;
    float caustic = 0.0;

    if (f.x > 0.25) {
      vec2 grad = (f.yz - f.x) / EPS;
      float gl = length(grad);
      float cov = clamp((f.x - 0.3) / max(gl, 1e-3) / 0.6 + 0.5, 0.0, 1.0);
      if (cov > 0.0) {
        float rho = 1.0 - clamp((f.x - 0.3) / 0.7, 0.0, 1.0);
        vec2 n2 = (gl > 1e-5 ? -grad / gl : vec2(0.0)) * rho;
        n = mix(n, n2, cov);
        h = mix(h, sqrt(max(0.0, 1.0 - rho * rho)), cov);
        rad = mix(rad, w.x / max(w.y, 1e-4), cov);
        m = max(m, cov);
        caustic = cov * smoothstep(0.1, 0.8, n2.y) * (1.0 - smoothstep(0.75, 1.0, length(n2)));
      }
    }

    // Subtle organic glass waviness
    vec2 wv = vec2(
      vnoise(uv * 3.0 + vec2(uTime * 0.05, 3.1)),
      vnoise(uv * 3.0 + vec2(7.7, uTime * 0.04))
    ) - 0.5;
    vec2 g = uv + wv * uWaver / uSize;

    // Sample live sharp garden with aspect-preserving cover UV + droplet refraction
    vec2 refrUv = clamp(coverUv(g - n * m * min(uLensPx, rad * 2.5) / uSize), 0.002, 0.998);
    vec3 clearCol = texture2D(uFlora, refrUv).rgb;

    // Multi-tap deep fog blur directly over live blurred garden target
    float fog0 = (1.0 - exp(-mist * uDensity * 2.8)) * (1.0 - m * uDropClear);
    vec3 nearFog, wideFog;
    deepFog(coverUv(g), 11.0 * (0.45 + 0.55 * fog0), nearFog, wideFog);
    vec3 spreadCol = mix(nearFog, wideFog, 0.62);

    vec3 col = mix(clearCol, spreadCol, fog0 * (1.0 - cleared * 0.95));

    // Airy frost-ice mist veil harmonized to sunlit ice-blue glass
    vec3 veil = mix(uVeilCol, uLightTint, clamp(0.28 + uGlow * backLight(vec2(uv.x, 1.0 - uv.y)) * 1.6, 0.0, 0.85));
    col = mix(col, veil, fog0 * (1.0 - cleared * 0.95) * uVeil);

    // Subtle glossy wipe streaks & crisp frost-rim ridge so wiped trails read clearly over light glass
    if (cleared > 0.02 && uStreak > 0.0) {
      float a = 0.5 * atan(glass.b, glass.g);
      vec2 dir = vec2(cos(a), sin(a));
      float st = vnoise(vec2(
        mod(dot(px, vec2(-dir.y, dir.x)) * 0.58, 289.0),
        mod(dot(px, dir) * 0.016, 289.0)
      ));
      float edgeGlow = smoothstep(0.04, 0.34, cleared) * smoothstep(0.92, 0.38, cleared);
      col = mix(col, vec3(0.94, 0.98, 1.0), uStreak * cleared * smoothstep(0.42, 0.84, st) * 0.28);
      // Noticeable contrast boost inside cleared trail so petals & glacial shadows pop beneath the mist
      col = mix(col, (col - 0.64) * 1.32 + 0.60, cleared * 0.58);
      col += vec3(0.08, 0.12, 0.16) * edgeGlow * 0.24;
    }

    // Crisp droplet refraction caustics and dual specular highlights
    col += uCaustic * caustic * vec3(0.26, 0.36, 0.46);
    col = dropLight(col, n, h, m, rad);

    // Gentle airy cerulean-ice edge vignette (zero dark navy/black border)
    vec2 vc = (uv - 0.5) * vec2(1.0, 1.08);
    float vig = smoothstep(0.48, 1.02, dot(vc, vc) * 1.06) * 0.18;
    col = mix(col, vec3(0.44, 0.70, 0.94), vig);

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }
`;

function srgbColor(hex) {
  const n = typeof hex === 'string' ? parseInt(hex.slice(1), 16) : hex;
  return new THREE.Color(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

function pointToSegDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

/* ---------------- Widescreen Botanical Garden Composition ---------------- */
// Normalized coordinates: x in [0..1], y in [0..1] (0 = bottom, 1 = top)
// zOrder: low = deep background, high = hero foreground
const GARDEN_LAYOUT = [
  // Deep ferns, palms & frost-eucalyptus anchors (soft cerulean-glacier framing)
  { file: 'flora-19.webp', x: 0.06, y: -0.06, h: 1.12, hold: [0.5, 0.04], hang: 0, rot: 0.09, flip: 1, mute: 0.32, alpha: 0.90, tint: '#7eb7eb', swayAmp: 0.026, swayFreq: 0.25, phase: 0.4, glow: 0.42 },
  { file: 'flora-19.webp', x: 0.94, y: -0.06, h: 1.14, hold: [0.5, 0.04], hang: 0, rot: -0.10, flip: -1, mute: 0.34, alpha: 0.88, tint: '#78b2e8', swayAmp: 0.024, swayFreq: 0.23, phase: 1.9, glow: 0.40 },
  { file: 'flora-18.webp', x: 0.24, y: -0.04, h: 0.74, hold: [0.5, 0.06], hang: 0, rot: -0.05, flip: 1, mute: 0.28, alpha: 0.88, tint: '#8dc4f2', swayAmp: 0.032, swayFreq: 0.30, phase: 0.9, glow: 0.34 },
  { file: 'flora-17.webp', x: 0.76, y: -0.05, h: 0.72, hold: [0.5, 0.08], hang: 0, rot: 0.04, flip: -1, mute: 0.30, alpha: 0.88, tint: '#86bfef', swayAmp: 0.030, swayFreq: 0.28, phase: 2.3, glow: 0.32 },
  { file: 'flora-20.webp', x: 0.16, y: -0.02, h: 0.38, hold: [0.5, 0.05], hang: 0, rot: 0.0, flip: 1, mute: 0.36, alpha: 0.88, tint: '#70a8df', swayAmp: 0.008, swayFreq: 0.18, phase: 0.2, glow: 0.18 },
  { file: 'flora-21.webp', x: 0.50, y: -0.02, h: 0.28, hold: [0.5, 0.05], hang: 0, rot: 0.0, flip: 1, mute: 0.38, alpha: 0.86, tint: '#6ca4dc', swayAmp: 0.006, swayFreq: 0.16, phase: 1.1, glow: 0.20 },
  { file: 'flora-20.webp', x: 0.86, y: -0.03, h: 0.36, hold: [0.5, 0.05], hang: 0, rot: 0.0, flip: -1, mute: 0.36, alpha: 0.88, tint: '#72a9e0', swayAmp: 0.007, swayFreq: 0.17, phase: 2.7, glow: 0.18 },

  // Mid-ground lush icy-blue & periwinkle flower bunches filling the horizon & upper third
  { file: 'flora-10.webp', x: 0.18, y: -0.04, h: 1.02, hold: [0.5, 0.05], hang: 0, rot: 0.05, flip: 1, mute: 0.16, alpha: 0.96, tint: '#b8d8ff', swayAmp: 0.034, swayFreq: 0.33, phase: 1.5, glow: 0.58 },
  { file: 'flora-06.webp', x: 0.68, y: -0.04, h: 0.84, hold: [0.5, 0.05], hang: 0, rot: -0.03, flip: 1, mute: 0.14, alpha: 0.97, tint: '#bddcff', swayAmp: 0.024, swayFreq: 0.27, phase: 0.7, glow: 0.62 },
  { file: 'flora-11.webp', x: 0.34, y: -0.04, h: 0.92, hold: [0.5, 0.04], hang: 0, rot: 0.02, flip: 1, mute: 0.22, alpha: 0.95, tint: '#c8d6f8', swayAmp: 0.038, swayFreq: 0.37, phase: 2.8, glow: 0.54 },
  { file: 'flora-09.webp', x: 0.83, y: -0.04, h: 0.94, hold: [0.5, 0.05], hang: 0, rot: -0.06, flip: -1, mute: 0.20, alpha: 0.95, tint: '#d4e2fa', swayAmp: 0.033, swayFreq: 0.32, phase: 0.1, glow: 0.50 },
  { file: 'flora-07.webp', x: 0.45, y: -0.04, h: 1.06, hold: [0.5, 0.05], hang: 0, rot: -0.03, flip: 1, mute: 0.16, alpha: 0.98, tint: '#eef6ff', swayAmp: 0.030, swayFreq: 0.28, phase: 1.2, glow: 0.68 },
  { file: 'flora-08.webp', x: 0.60, y: -0.04, h: 0.92, hold: [0.5, 0.06], hang: 0, rot: 0.04, flip: -1, mute: 0.20, alpha: 0.97, tint: '#e2f0ff', swayAmp: 0.026, swayFreq: 0.31, phase: 3.3, glow: 0.58 },
  { file: 'flora-12.webp', x: 0.11, y: -0.04, h: 0.88, hold: [0.5, 0.04], hang: 0, rot: 0.09, flip: 1, mute: 0.24, alpha: 0.95, tint: '#d2e6ff', swayAmp: 0.036, swayFreq: 0.34, phase: 2.0, glow: 0.54 },

  // Hanging top-canopy frosted floral curtains (graceful downward sway)
  { file: 'flora-13.webp', x: 0.22, y: 1.04, h: 0.72, hold: [0.5, 0.94], hang: 1, rot: 0.03, flip: 1, mute: 0.18, alpha: 0.92, tint: '#cfe4ff', swayAmp: 0.042, swayFreq: 0.29, phase: 0.6, glow: 0.48 },
  { file: 'flora-16.webp', x: 0.44, y: 1.04, h: 0.64, hold: [0.5, 0.94], hang: 1, rot: -0.02, flip: 1, mute: 0.14, alpha: 0.96, tint: '#f2f8ff', swayAmp: 0.046, swayFreq: 0.32, phase: 1.8, glow: 0.56 },
  { file: 'flora-14.webp', x: 0.64, y: 1.04, h: 0.68, hold: [0.5, 0.94], hang: 1, rot: 0.02, flip: -1, mute: 0.22, alpha: 0.90, tint: '#d8e8ff', swayAmp: 0.050, swayFreq: 0.27, phase: 2.9, glow: 0.50 },
  { file: 'flora-15.webp', x: 0.84, y: 1.04, h: 0.66, hold: [0.5, 0.94], hang: 1, rot: -0.04, flip: 1, mute: 0.16, alpha: 0.92, tint: '#c0dcff', swayAmp: 0.044, swayFreq: 0.30, phase: 0.3, glow: 0.44 },

  // Hero luminous frost-white & glacial-pearl foreground blooms (fill the center wipe zone!)
  { file: 'flora-03.webp', x: 0.29, y: -0.04, h: 1.02, hold: [0.5, 0.04], hang: 0, rot: -0.04, flip: 1, mute: 0.20, alpha: 0.99, tint: '#eaf4ff', swayAmp: 0.040, swayFreq: 0.35, phase: 1.1, glow: 0.72 },
  { file: 'flora-01.webp', x: 0.50, y: -0.02, h: 1.06, hold: [0.5, 0.04], hang: 0, rot: 0.02, flip: 1, mute: 0.26, alpha: 1.00, tint: '#f4f9ff', swayAmp: 0.028, swayFreq: 0.28, phase: 0.5, glow: 0.76 },
  { file: 'flora-02.webp', x: 0.71, y: -0.02, h: 1.02, hold: [0.5, 0.04], hang: 0, rot: -0.05, flip: -1, mute: 0.24, alpha: 0.99, tint: '#eef6ff', swayAmp: 0.032, swayFreq: 0.30, phase: 2.2, glow: 0.72 },
  { file: 'flora-04.webp', x: 0.39, y: -0.02, h: 0.92, hold: [0.5, 0.04], hang: 0, rot: 0.08, flip: 1, mute: 0.26, alpha: 0.99, tint: '#e4f1ff', swayAmp: 0.034, swayFreq: 0.32, phase: 3.1, glow: 0.68 },
  { file: 'flora-05.webp', x: 0.62, y: -0.02, h: 0.78, hold: [0.5, 0.05], hang: 0, rot: -0.10, flip: 1, mute: 0.22, alpha: 0.99, tint: '#f0f7ff', swayAmp: 0.038, swayFreq: 0.34, phase: 1.7, glow: 0.70 },
];

export function createFrostedFloraWallpaper(container, options = {}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'macos__flora-canvas';
  canvas.setAttribute('aria-hidden', 'true');

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  let width = Math.max(2, container.clientWidth || 1280);
  let height = Math.max(2, container.clientHeight || 720);

  // Offscreen live garden resolution (crisp yet GPU-light inside CSS3D)
  const gardenW = 960;
  const gardenH = 540;
  const gardenScale = 1.5; // enough to show the flowers at their native detail
  const blurW = 240;
  const blurH = 135;

  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false, // one full-screen quad: there are no edges to smooth
      depth: false,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
  } catch {
    canvas.style.background =
      'radial-gradient(ellipse 68% 60% at 50% 60%, #d8eeff 0%, #9ad0fa 52%, #5698dc 100%)';
    return {
      element: canvas,
      pause() {},
      resume() {},
      setActive(active) {
        canvas.style.display = active ? 'block' : 'none';
      },
      resize() {},
      setFullDetail() {},
      wipeAt() {},
      resetFog() {},
      dispose() {},
    };
  }

  // Seen across the room the display is under half size, where one pixel per unit is already past 2x density
  let fullDetail = false;
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.autoClear = true;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  // Render targets: live sharp garden, ping-pong blur for foggy layer, 8-bit wipe trail
  const rtOpts = {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    format: THREE.RGBAFormat,
    type: THREE.UnsignedByteType,
    depthBuffer: false,
    stencilBuffer: false,
  };
  const gardenRT = new THREE.WebGLRenderTarget(gardenW * gardenScale, gardenH * gardenScale, {
    ...rtOpts,
    minFilter: THREE.LinearMipmapLinearFilter,
    generateMipmaps: true,
  });
  const blurART = new THREE.WebGLRenderTarget(blurW, blurH, rtOpts);
  const blurBRT = new THREE.WebGLRenderTarget(blurW, blurH, rtOpts);
  const fogTarget = new THREE.WebGLRenderTarget(
    Math.max(2, Math.round(width * 0.5)),
    Math.max(2, Math.round(height * 0.5)),
    rtOpts
  );

  /* ---------- Live Botanical Garden Scene ---------- */
  const gardenScene = new THREE.Scene();
  const gardenCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const bgMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: new THREE.Vector2(gardenW, gardenH) },
      uLight: { value: new THREE.Vector2(0.5, 0.78) },
      uLightSize: { value: 0.42 },
      uLightCol: { value: srgbColor('#9bd0fc') },
      uAir: { value: srgbColor('#5698dc') },
    },
    vertexShader: QUAD_VERT,
    fragmentShader: GARDEN_BG_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const bgMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat);
  bgMesh.renderOrder = -10;
  bgMesh.frustumCulled = false;
  gardenScene.add(bgMesh);

  // Drifting low atmospheric mist
  const mistMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSize: { value: new THREE.Vector2(gardenW, gardenH) },
      uMistCol: { value: srgbColor('#d8eeff') },
      uOpacity: { value: 0.22 },
    },
    vertexShader: QUAD_VERT,
    fragmentShader: GARDEN_MIST_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const mistMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mistMat);
  mistMesh.renderOrder = 15;
  mistMesh.frustumCulled = false;
  gardenScene.add(mistMesh);

  // Shared 1x1 unit quad with bottom-left UVs
  const floraGeo = new THREE.PlaneGeometry(1, 1);
  // Shift geometry so uv (0..1) maps cleanly to (0..1) in vertex shader
  const floraMeshes = [];
  const texCache = new Map();
  const loader = new THREE.TextureLoader();

  const makeFallbackTex = () => {
    const data = new Uint8Array([0, 0, 0, 0]);
    const t = new THREE.DataTexture(data, 1, 1, THREE.RGBAFormat);
    t.needsUpdate = true;
    return t;
  };
  const emptyTex = makeFallbackTex();

  const loadTex = (file, cb) => {
    const existing = texCache.get(file);
    if (existing) {
      if (existing.loaded) cb(existing.tex);
      else existing.cbs.push(cb);
      return;
    }
    const entry = { tex: emptyTex, loaded: false, cbs: [cb] };
    texCache.set(file, entry);
    loader.load(
      `${FLORA_BASE}/${file}`,
      (tex) => {
        if (disposed) {
          tex.dispose();
          return;
        }
        tex.minFilter = THREE.LinearMipmapLinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.generateMipmaps = true;
        tex.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), MAX_ANISOTROPY);
        tex.colorSpace = THREE.NoColorSpace;
        entry.tex = tex;
        entry.loaded = true;
        for (const fn of entry.cbs) fn(tex);
        entry.cbs.length = 0;
      },
      undefined,
      () => {
        entry.loaded = true;
        entry.cbs.length = 0;
      }
    );
  };

  GARDEN_LAYOUT.forEach((spec, idx) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: emptyTex },
        uAt: { value: new THREE.Vector2(spec.x * gardenW, spec.y * gardenH) },
        uSizePx: { value: new THREE.Vector2(spec.h * gardenH * 0.72, spec.h * gardenH) },
        uHold: { value: new THREE.Vector2(spec.hold[0], spec.hold[1]) },
        uHang: { value: spec.hang },
        uRot: { value: spec.rot },
        uFlip: { value: spec.flip },
        uSway: { value: 0 },
        uView: { value: new THREE.Vector2(gardenW, gardenH) },
        uTint: { value: srgbColor(spec.tint) },
        uAlpha: { value: spec.alpha },
        uMute: { value: spec.mute },
        uPale: { value: 0.04 },
        uAir: { value: srgbColor('#7bb8ee') },
        uGlowAmt: { value: spec.glow },
        uLightCol: { value: srgbColor('#edf7ff') },
      },
      vertexShader: FLORA_VERT,
      fragmentShader: FLORA_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(floraGeo, mat);
    mesh.renderOrder = idx < 7 ? 2 + idx : idx < 14 ? 10 + idx : idx < 18 ? 22 + idx : 30 + idx;
    mesh.frustumCulled = false;
    gardenScene.add(mesh);
    floraMeshes.push({ mesh, mat, spec });

    loadTex(spec.file, (tex) => {
      mat.uniforms.uMap.value = tex;
      const img = tex.image;
      if (img?.width && img?.height) {
        const aspect = img.width / img.height;
        const hPx = spec.h * gardenH;
        mat.uniforms.uSizePx.value.set(hPx * aspect, hPx);
      }
    });
  });

  // 12 twinkling drifting bokeh firefly lights
  const bokehQuad = new THREE.PlaneGeometry(2, 2);
  const bokehItems = [];
  for (let i = 0; i < 12; i++) {
    const seed = (i * 0.6180339) % 1;
    const bx = 0.08 + ((i * 0.371 + 0.11) % 0.84);
    const by = 0.16 + ((i * 0.537 + 0.19) % 0.68);
    const radius = 14 + (i % 4) * 9;
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uPos: { value: new THREE.Vector2(bx * gardenW, by * gardenH) },
        uRadius: { value: radius },
        uView: { value: new THREE.Vector2(gardenW, gardenH) },
        uColor: { value: srgbColor(i % 3 === 0 ? '#ffffff' : '#d8eeff') },
        uAlpha: { value: 0.45 },
      },
      vertexShader: BOKEH_VERT,
      fragmentShader: BOKEH_FRAG,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(bokehQuad, mat);
    mesh.renderOrder = 48;
    mesh.frustumCulled = false;
    gardenScene.add(mesh);
    bokehItems.push({
      mat,
      bx,
      by,
      speedX: 0.12 + seed * 0.16,
      speedY: 0.16 + ((i * 0.29) % 0.18),
      driftX: 0.025 + (i % 3) * 0.015,
      driftY: 0.02 + (i % 2) * 0.015,
      twinkleSpeed: 0.55 + seed * 0.85,
      phase: i * 1.41,
    });
  }

  // 2 live fluttering butterflies
  const wingSpecs = [
    { file: 'wing-01.webp', size: 62, tint: '#e4eeff', speed: 0.22, cx: 0.42, cy: 0.56, rx: 0.26, ry: 0.18, phase: 0.4, flapFreq: 7.4 },
    { file: 'wing-02.webp', size: 58, tint: '#d4e2f8', speed: 0.17, cx: 0.62, cy: 0.48, rx: 0.24, ry: 0.16, phase: 2.8, flapFreq: 6.1 },
  ];
  const wingItems = wingSpecs.map((ws) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: emptyTex },
        uPos: { value: new THREE.Vector2(ws.cx * gardenW, ws.cy * gardenH) },
        uScale: { value: ws.size },
        uFlap: { value: 1.0 },
        uRot: { value: 0 },
        uView: { value: new THREE.Vector2(gardenW, gardenH) },
        uAlpha: { value: 0.92 },
        uTint: { value: srgbColor(ws.tint) },
      },
      vertexShader: WING_VERT,
      fragmentShader: WING_FRAG,
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(floraGeo, mat);
    mesh.renderOrder = 52;
    mesh.frustumCulled = false;
    gardenScene.add(mesh);
    loadTex(ws.file, (tex) => {
      mat.uniforms.uMap.value = tex;
    });
    return { mat, ws };
  });

  /* ---------- 2-Pass Separable Gaussian Blur Scene ---------- */
  const blurScene = new THREE.Scene();
  const blurCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const blurMat = new THREE.ShaderMaterial({
    uniforms: {
      uTex: { value: gardenRT.texture },
      uDir: { value: new THREE.Vector2(1 / blurW, 0) },
    },
    vertexShader: QUAD_VERT,
    fragmentShader: BLUR_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const blurMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMat);
  blurMesh.frustumCulled = false;
  blurScene.add(blurMesh);

  /* ---------- Fog Decay + Instanced Capsule Wipe Scene ---------- */
  let gw = Math.ceil(width / CELL_SIZE);
  let gh = Math.ceil(height / CELL_SIZE);
  let wipedGrid = new Float32Array(gw * gh).fill(-1e6);

  const resetGrid = () => {
    gw = Math.ceil(width / CELL_SIZE);
    gh = Math.ceil(height / CELL_SIZE);
    wipedGrid = new Float32Array(gw * gh).fill(-1e6);
  };

  const fogScene = new THREE.Scene();
  const fogCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const decayMat = new THREE.ShaderMaterial({
    uniforms: { uStep: { value: 0 } },
    vertexShader: QUAD_VERT,
    fragmentShader: DECAY_FRAG,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.ReverseSubtractEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendEquationAlpha: THREE.ReverseSubtractEquation,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.OneFactor,
  });
  const decayMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), decayMat);
  decayMesh.frustumCulled = false;
  decayMesh.renderOrder = 0;

  const baseQuad = new THREE.PlaneGeometry(2, 2);
  const wipeGeo = new THREE.InstancedBufferGeometry();
  wipeGeo.index = baseQuad.index;
  wipeGeo.setAttribute('position', baseQuad.getAttribute('position'));
  const aSegAttr = new THREE.InstancedBufferAttribute(new Float32Array(MAX_WIPES * 4), 4);
  aSegAttr.setUsage(THREE.DynamicDrawUsage);
  const aWipeAttr = new THREE.InstancedBufferAttribute(new Float32Array(MAX_WIPES * 4), 4);
  aWipeAttr.setUsage(THREE.DynamicDrawUsage);
  wipeGeo.setAttribute('aSeg', aSegAttr);
  wipeGeo.setAttribute('aWipe', aWipeAttr);
  wipeGeo.instanceCount = 0;

  const wipeMat = new THREE.ShaderMaterial({
    uniforms: { uSize: { value: new THREE.Vector2(width, height) } },
    vertexShader: WIPE_VERT,
    fragmentShader: WIPE_FRAG,
    transparent: true,
    blending: THREE.NormalBlending,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const wipeMesh = new THREE.Mesh(wipeGeo, wipeMat);
  wipeMesh.frustumCulled = false;
  wipeMesh.renderOrder = 1;
  fogScene.add(decayMesh, wipeMesh);

  /* ---------- Final Condensation Glass Composite Scene ---------- */
  const glassScene = new THREE.Scene();
  const glassCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uniforms = {
    uFlora: { value: gardenRT.texture },
    uFloraFog: { value: blurBRT.texture },
    uFog: { value: fogTarget.texture },
    uFogOwed: { value: 0 },
    uSize: { value: new THREE.Vector2(width, height) },
    uTexSize: { value: new THREE.Vector2(gardenW, gardenH) },
    uTime: { value: 0 },
    uRunT: { value: 14.0 },
    uLight: { value: new THREE.Vector2(0.5, 0.81) },
    uLightSize: { value: 0.38 },
    uGlow: { value: 0.18 },
    uLightTint: { value: srgbColor('#edf7ff') },
    uVeilCol: { value: srgbColor('#bfe2ff') },
    uHumid: { value: 0.96 },
    uDensity: { value: 0.92 },
    uVeil: { value: 0.22 },
    uWaver: { value: 1.3 },
    uMistRegrow: { value: 0.72 },
    uMistReach: { value: 182.0 * 0.14 },
    uStreak: { value: 0.27 },
    uMicro: { value: 0.45 },
    uMicroSize: { value: 1.19 },
    uBeadShare: { value: 0.18 },
    uBeadSize: { value: 2.6 },
    uRunShare: { value: 0.18 },
    uRunSize: { value: 4.7 },
    uRunHang: { value: 4.1 },
    uJolt: { value: 0.52 },
    uTrack: { value: 18.0 },
    uLensPx: { value: 30.0 },
    uRim: { value: 0.43 },
    uShine: { value: 0.50 },
    uCaustic: { value: 0.56 },
    uDropClear: { value: 0.70 },
    uSeedOff: { value: new THREE.Vector2(1.7, 2.9) },
  };

  const glassGeo = new THREE.PlaneGeometry(2, 2);
  const glassMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: QUAD_VERT,
    fragmentShader: GLASS_FRAG,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  });
  const glassMesh = new THREE.Mesh(glassGeo, glassMat);
  glassMesh.frustumCulled = false;
  glassScene.add(glassMesh);

  /* ---------- Runtime State ---------- */
  const wipes = [];
  let freshFog = true;
  let owedDecay = 0;
  let simTime = 0;
  let lastWipe = -1e6;
  let lastCapCheck = -1;
  let excessClear = 0;
  let active = true;
  let paused = false;
  let disposed = false;
  let rafId = 0;
  let lastFrame = performance.now();
  let lastPointer = null;
  let pointerIdleTimer = 0;

  const markWipeGrid = (ax, ay, bx, by, r) => {
    const x0 = Math.max(0, Math.floor((Math.min(ax, bx) - r) / CELL_SIZE));
    const x1 = Math.min(gw - 1, Math.floor((Math.max(ax, bx) + r) / CELL_SIZE));
    const y0 = Math.max(0, Math.floor((Math.min(ay, by) - r) / CELL_SIZE));
    const y1 = Math.min(gh - 1, Math.floor((Math.max(ay, by) + r) / CELL_SIZE));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        if (pointToSegDist((x + 0.5) * CELL_SIZE, (y + 0.5) * CELL_SIZE, ax, ay, bx, by) < r + CELL_SIZE * 0.5) {
          wipedGrid[y * gw + x] = simTime;
        }
      }
    }
  };

  const enqueueWipe = (ax, ay, bx, by, radius = 26) => {
    if (wipes.length >= MAX_WIPES * 8) return;
    const ang = Math.atan2(by - ay, bx - ax);
    wipes.push(ax, ay, bx, by, radius, 1.0, Math.cos(2 * ang), Math.sin(2 * ang));
    lastWipe = simTime;
    markWipeGrid(ax, ay, bx, by, radius);
  };

  // Gentle organic dew-wipe ribbon on initial boot so hero blooms shimmer clearly through mist
  const seedInitialPeek = () => {
    const pts = [
      [0.36, 0.56],
      [0.44, 0.49],
      [0.52, 0.44],
      [0.60, 0.42],
    ];
    for (let i = 0; i < pts.length - 1; i++) {
      enqueueWipe(
        pts[i][0] * width,
        pts[i][1] * height,
        pts[i + 1][0] * width,
        pts[i + 1][1] * height,
        36
      );
    }
  };

  const clearColorTmp = new THREE.Color();

  const updateGardenScene = (t) => {
    bgMat.uniforms.uTime.value = t;
    mistMat.uniforms.uTime.value = t;

    const gust = 0.5 + 0.5 * Math.sin(t * 0.21) * Math.cos(t * 0.09);
    for (let i = 0; i < floraMeshes.length; i++) {
      const { mat, spec } = floraMeshes[i];
      const wave =
        Math.sin(t * spec.swayFreq + spec.phase) * 0.72 +
        Math.sin(t * (spec.swayFreq * 1.93) + spec.phase * 1.7) * 0.28;
      mat.uniforms.uSway.value = wave * spec.swayAmp * (0.75 + 0.55 * gust);
    }

    for (let i = 0; i < bokehItems.length; i++) {
      const b = bokehItems[i];
      const x = (b.bx + Math.sin(t * b.speedX + b.phase) * b.driftX) * gardenW;
      const y = (b.by + Math.cos(t * b.speedY + b.phase * 1.3) * b.driftY) * gardenH;
      b.mat.uniforms.uPos.value.set(x, y);
      const tw = 0.5 + 0.5 * Math.sin(t * b.twinkleSpeed + b.phase * 2.1);
      b.mat.uniforms.uAlpha.value = 0.14 + tw * 0.52;
    }

    for (let i = 0; i < wingItems.length; i++) {
      const { mat, ws } = wingItems[i];
      const u = t * ws.speed + ws.phase;
      const px = ws.cx + Math.sin(u) * ws.rx;
      const py = ws.cy + Math.sin(u * 2.0 + 0.6) * ws.ry * 0.55;
      const dx = Math.cos(u) * ws.rx * ws.speed;
      const dy = Math.cos(u * 2.0 + 0.6) * ws.ry * 1.1 * ws.speed;
      mat.uniforms.uPos.value.set(px * gardenW, py * gardenH);
      mat.uniforms.uFlap.value = 0.26 + 0.74 * Math.abs(Math.cos(t * ws.flapFreq + ws.phase));
      mat.uniforms.uRot.value = Math.atan2(dy, dx) - Math.PI * 0.5;
    }
  };

  const renderGardenAndBlur = () => {
    const prevTarget = renderer.getRenderTarget();
    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = true;

    renderer.setRenderTarget(gardenRT);
    renderer.render(gardenScene, gardenCam);

    // 2-pass separable Gaussian blur for live moving misty layer
    blurMat.uniforms.uTex.value = gardenRT.texture;
    blurMat.uniforms.uDir.value.set(2.2 / blurW, 0);
    renderer.setRenderTarget(blurART);
    renderer.render(blurScene, blurCam);

    blurMat.uniforms.uTex.value = blurART.texture;
    blurMat.uniforms.uDir.value.set(0, 2.2 / blurH);
    renderer.setRenderTarget(blurBRT);
    renderer.render(blurScene, blurCam);

    renderer.autoClear = prevAutoClear;
    renderer.setRenderTarget(prevTarget);
  };

  const stepFog = (dt) => {
    const count = Math.min(MAX_WIPES, wipes.length / 8);
    if (count > 0) {
      const segArr = aSegAttr.array;
      const wipeArr = aWipeAttr.array;
      for (let i = 0; i < count; i++) {
        const base = i * 8;
        const o = i * 4;
        segArr[o] = wipes[base];
        segArr[o + 1] = wipes[base + 1];
        segArr[o + 2] = wipes[base + 2];
        segArr[o + 3] = wipes[base + 3];
        wipeArr[o] = wipes[base + 4];
        wipeArr[o + 1] = wipes[base + 5];
        wipeArr[o + 2] = wipes[base + 6];
        wipeArr[o + 3] = wipes[base + 7];
      }
      wipes.splice(0, count * 8);
      aSegAttr.needsUpdate = true;
      aWipeAttr.needsUpdate = true;
    }

    wipeGeo.instanceCount = count;
    wipeMesh.visible = count > 0;

    let extraDecay = 0;
    if (simTime - lastCapCheck > 0.3 || simTime < lastCapCheck) {
      lastCapCheck = simTime;
      let clearedCells = 0;
      const total = wipedGrid.length;
      const threshold = REFOG_SECONDS * 0.65;
      for (let i = 0; i < total; i++) {
        if (simTime - wipedGrid[i] < threshold) clearedCells++;
      }
      excessClear = Math.max(0, clearedCells / Math.max(1, total) - CLEAR_CAP);
    }
    if (excessClear > 0) {
      extraDecay = Math.min(0.4, excessClear * 1.65) * Math.min(dt, 0.1);
      const shift = extraDecay * REFOG_SECONDS;
      for (let i = 0; i < wipedGrid.length; i++) wipedGrid[i] -= shift;
    }

    const recentlyWiped = simTime - lastWipe < REFOG_SECONDS + 1.0;
    owedDecay = recentlyWiped ? owedDecay + dt / REFOG_SECONDS + extraDecay : 0;

    decayMesh.visible = owedDecay >= 1 / 128;
    if (decayMesh.visible) {
      decayMat.uniforms.uStep.value = owedDecay;
      owedDecay = 0;
    }
    uniforms.uFogOwed.value = owedDecay;

    if (!freshFog && !wipeMesh.visible && !decayMesh.visible) return;

    const prevTarget = renderer.getRenderTarget();
    const prevAutoClear = renderer.autoClear;
    renderer.getClearColor(clearColorTmp);
    const prevAlpha = renderer.getClearAlpha();

    renderer.setRenderTarget(fogTarget);
    if (freshFog) {
      renderer.setClearColor(0x00ff00, 1);
      renderer.clear();
      freshFog = false;
    }
    renderer.autoClear = false;
    renderer.render(fogScene, fogCam);
    renderer.autoClear = prevAutoClear;
    renderer.setRenderTarget(prevTarget);
    renderer.setClearColor(clearColorTmp, prevAlpha);
  };

  // The garden and the glass in front of it are each drawn on alternate frames, which halves the cost.
  // Both drift slowly enough for that to be invisible.
  let gardenTurn = false;
  let pendingDt = 0;

  const renderAlternate = (dt) => {
    pendingDt += dt;
    gardenTurn = !gardenTurn;
    if (gardenTurn) {
      updateGardenScene(simTime);
      renderGardenAndBlur();
      return;
    }
    simTime += pendingDt;
    uniforms.uTime.value = simTime;
    uniforms.uRunT.value += pendingDt * 0.85;
    stepFog(pendingDt);
    pendingDt = 0;
    renderer.render(glassScene, glassCam);
  };

  const renderFrame = (dt) => {
    simTime += dt;
    uniforms.uTime.value = simTime;
    uniforms.uRunT.value += dt * 0.85;
    updateGardenScene(simTime);
    renderGardenAndBlur();
    stepFog(dt);
    renderer.render(glassScene, glassCam);
  };

  const loop = (now) => {
    if (disposed || paused || !active) {
      rafId = 0;
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
    lastFrame = now;
    renderAlternate(dt);
    rafId = requestAnimationFrame(loop);
  };

  const startLoop = () => {
    if (disposed || paused || !active) return;
    if (prefersReduced) {
      renderFrame(0.016);
      return;
    }
    if (!rafId) {
      lastFrame = performance.now();
      rafId = requestAnimationFrame(loop);
    }
  };

  const stopLoop = () => {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  // Non-blocking pointer/touch wipe listener accurately mapped to CSS3D local UV
  const mapClientToLocal = (clientX, clientY) => {
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const u = (clientX - rect.left) / rect.width;
    const v = (clientY - rect.top) / rect.height;
    if (u < -0.02 || u > 1.02 || v < -0.02 || v > 1.02) return null;
    return {
      x: Math.min(width, Math.max(0, u * width)),
      y: Math.min(height, Math.max(0, v * height)),
    };
  };

  const isOverOpaqueUI = (target) => {
    if (!target || typeof target.closest !== 'function') return false;
    return Boolean(
      target.closest('.macos__win') ||
        target.closest('.macos__bar') ||
        target.closest('.macos__dock') ||
        target.closest('.macos__cc') ||
        target.closest('.macos__ctx')
    );
  };

  const handlePointerMove = (e) => {
    if (!active || paused || prefersReduced) return;
    if (isOverOpaqueUI(e.target)) {
      lastPointer = null;
      return;
    }
    const pt = mapClientToLocal(e.clientX, e.clientY);
    if (!pt) {
      lastPointer = null;
      return;
    }
    const prev = lastPointer;
    lastPointer = pt;
    clearTimeout(pointerIdleTimer);
    pointerIdleTimer = setTimeout(() => {
      lastPointer = null;
    }, 140);

    if (!prev) {
      enqueueWipe(pt.x, pt.y, pt.x + 0.5, pt.y + 0.5, 24);
      return;
    }
    const dist = Math.hypot(pt.x - prev.x, pt.y - prev.y);
    if (dist < 1.2) return;
    if (dist > 180) {
      enqueueWipe(pt.x, pt.y, pt.x + 0.5, pt.y + 0.5, 24);
      return;
    }
    enqueueWipe(prev.x, prev.y, pt.x, pt.y, 26);
  };

  const handleTouchMove = (e) => {
    if (!e.touches?.length) return;
    const t = e.touches[0];
    handlePointerMove({ clientX: t.clientX, clientY: t.clientY, target: e.target });
  };

  const handlePointerLeave = () => {
    lastPointer = null;
  };

  container.addEventListener('pointermove', handlePointerMove, { passive: true });
  container.addEventListener('touchmove', handleTouchMove, { passive: true });
  container.addEventListener('pointerleave', handlePointerLeave, { passive: true });

  const resize = () => {
    if (disposed) return;
    const nw = Math.max(2, container.clientWidth || 1280);
    const nh = Math.max(2, container.clientHeight || 720);
    if (nw === width && nh === height) return;
    width = nw;
    height = nh;
    renderer.setSize(width, height, false);
    fogTarget.setSize(Math.max(2, Math.round(width * 0.5)), Math.max(2, Math.round(height * 0.5)));
    uniforms.uSize.value.set(width, height);
    wipeMat.uniforms.uSize.value.set(width, height);
    resetGrid();
    freshFog = true;
    seedInitialPeek();
    if (active && !paused) renderFrame(0.016);
  };

  seedInitialPeek();
  renderFrame(0.016);
  if (options.autoStart !== false) startLoop();

  return {
    element: canvas,
    pause() {
      paused = true;
      stopLoop();
    },
    resume() {
      paused = false;
      if (active) startLoop();
    },
    setActive(isActive) {
      active = Boolean(isActive);
      canvas.style.opacity = active ? '1' : '0';
      canvas.style.visibility = active ? 'visible' : 'hidden';
      if (active) startLoop();
      else stopLoop();
    },
    resize,
    /** Full supersampling for the focused display. Redraws at once, as resizing clears the canvas. */
    setFullDetail(full) {
      if (disposed || full === fullDetail) return;
      fullDetail = full;
      renderer.setPixelRatio(full ? RENDER_RATIO : 1);
      renderer.render(glassScene, glassCam);
    },
    wipeAt(u, v, radius = 26) {
      enqueueWipe(u * width, v * height, u * width + 1, v * height + 1, radius);
      if (active && !paused && prefersReduced) renderFrame(0.016);
    },
    resetFog() {
      freshFog = true;
      owedDecay = 0;
      resetGrid();
      wipes.length = 0;
      renderFrame(0.016);
    },
    dispose() {
      disposed = true;
      stopLoop();
      clearTimeout(pointerIdleTimer);
      container.removeEventListener('pointermove', handlePointerMove);
      container.removeEventListener('touchmove', handleTouchMove);
      container.removeEventListener('pointerleave', handlePointerLeave);
      gardenRT.dispose();
      blurART.dispose();
      blurBRT.dispose();
      fogTarget.dispose();
      bgMesh.geometry.dispose();
      bgMat.dispose();
      mistMesh.geometry.dispose();
      mistMat.dispose();
      floraGeo.dispose();
      for (const f of floraMeshes) f.mat.dispose();
      bokehQuad.dispose();
      for (const b of bokehItems) b.mat.dispose();
      for (const w of wingItems) w.mat.dispose();
      blurMesh.geometry.dispose();
      blurMat.dispose();
      decayMesh.geometry.dispose();
      decayMat.dispose();
      wipeGeo.dispose();
      baseQuad.dispose();
      wipeMat.dispose();
      glassGeo.dispose();
      glassMat.dispose();
      emptyTex.dispose();
      for (const entry of texCache.values()) {
        if (entry.tex && entry.tex !== emptyTex) entry.tex.dispose();
      }
      renderer.dispose();
    },
  };
}
