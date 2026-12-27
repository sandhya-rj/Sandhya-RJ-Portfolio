/**
 * Coupled dual-field liquid surface simulation shaders & studio cyclorama optics.
 * Channels in uSim (RGBA16F, LinearFilter, bicubic B-spline upsampled):
 *   r = primary viscous liquid heightfield
 *   g = agitation energy (activates thin-film glacial prism dispersion along active ripples)
 *   b = fast lightly damped secondary ripple field
 *   a = reserved
 */

export const FULLSCREEN_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0); // on the far plane
  }
`;

export const LIQUID_DOME_FRAG = /* glsl */ `
  precision highp float;
  precision highp sampler2D;

  uniform sampler2D uSim;
  uniform vec2 uRes;
  uniform vec2 uSimSize;
  uniform float uTime;
  uniform float uAspect;
  uniform float uHs;
  uniform float uFolds;
  uniform float uSheen;
  uniform float uChrome;
  uniform float uEps;

  varying vec2 vUv;

  const float PI = 3.14159265;
  const float RIP = 0.085;

  // Slow organic folds keeping the resting cyclorama alive
  float folds(vec2 p) {
    float t = uTime * 0.085;
    vec2 q = p * 1.15;
    q += 0.55 * vec2(sin(q.y * 1.3 + t * 1.7), cos(q.x * 1.1 - t * 1.3));
    q += 0.28 * vec2(sin(q.y * 2.7 - t * 2.1), cos(q.x * 2.3 + t * 1.9));
    return sin(q.x * 1.9 + t) * cos(q.y * 1.7 - t * 0.8);
  }

  // Bicubic B-spline lookup from four bilinear taps for C2-smooth normals
  vec4 cubicW(float v) {
    vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v;
    vec4 s = n * n * n;
    float x = s.x;
    float y = s.y - 4.0 * s.x;
    float z = s.z - 4.0 * s.y + 6.0 * s.x;
    return vec4(x, y, z, 6.0 - x - y - z) / 6.0;
  }

  vec4 simSmooth(vec2 uv) {
    vec2 inv = 1.0 / max(uSimSize, vec2(1.0));
    vec2 p = uv * uSimSize - 0.5;
    vec2 f = fract(p);
    p -= f;
    vec4 xc = cubicW(f.x);
    vec4 yc = cubicW(f.y);
    vec4 c = p.xxyy + vec2(-0.5, 1.5).xyxy;
    vec4 s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);
    vec4 off = (c + vec4(xc.yw, yc.yw) / s) * inv.xxyy;
    float sx = s.x / (s.x + s.y);
    float sy = s.z / (s.z + s.w);
    return mix(
      mix(texture(uSim, clamp(off.yw, vec2(0.001), vec2(0.999))),
          texture(uSim, clamp(off.xw, vec2(0.001), vec2(0.999))), sx),
      mix(texture(uSim, clamp(off.yz, vec2(0.001), vec2(0.999))),
          texture(uSim, clamp(off.xz, vec2(0.001), vec2(0.999))), sx),
      sy
    );
  }

  // Combined surface height: r = primary height, g = agitation, b = fast ripple field
  vec3 sampleSurface(vec2 uv) {
    vec2 suv = clamp(uv, vec2(0.001), vec2(0.999));
    vec4 t = simSmooth(suv);
    vec2 wp = (suv - 0.5) * vec2(uAspect * 1.9, 1.9);
    float h = (t.r + RIP * t.b) * uHs + uFolds * 0.048 * folds(wp);
    return vec3(h, t.g, t.b);
  }

  float sdBox(vec2 p, vec2 b) {
    vec2 d = abs(p) - b;
    return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
  }

  float contourLine(float d, float w) {
    return exp(-(d * d) / (w * w));
  }

  // Studio contour light rig: thin bright ribbons trace every fold & ripple crest
  float studioRibbons(vec3 r) {
    float yAbs = max(abs(r.y), 0.045);
    vec2 q = r.xz / yAbs;

    float rib = 0.0;
    // Crisp primary contour light ribbons that hug curving liquid crests
    rib += 0.95 * contourLine(sdBox(q - vec2(0.0, -0.52), vec2(1.65, 0.0)), 0.036);
    rib += 1.25 * contourLine(sdBox(q - vec2(0.0, -1.85), vec2(2.10, 0.0)), 0.060);
    rib += 1.05 * contourLine(sdBox(q - vec2(-1.28, -1.15), vec2(0.0, 0.72)), 0.044);
    rib += 1.05 * contourLine(sdBox(q - vec2( 1.28, -1.15), vec2(0.0, 0.72)), 0.044);

    // Broad soft studio softboxes for liquid satin body sheen
    float sb = 1.0 - smoothstep(0.35, 1.15, length((q - vec2(0.0, -1.15)) / vec2(1.35, 0.70)));
    rib += 0.28 * sb * sb;
    rib += 0.42 * (1.0 - smoothstep(0.0, 0.85, sdBox(q - vec2(0.0, 1.50), vec2(1.85, 0.55))));
    vec2 sp = q - vec2(-0.72, 0.28);
    rib += 0.92 * exp(-dot(sp, sp) / 0.055);
    rib += 0.65 * contourLine(sdBox(q - vec2(2.7, -0.65), vec2(0.06, 1.9)), 0.34);
    rib += 0.55 * contourLine(sdBox(q - vec2(-2.9, -0.45), vec2(0.05, 1.7)), 0.34);

    return clamp(rib, 0.0, 2.2);
  }

  // Chromatic prism bands bent along the surface normal
  vec3 prismBands(vec3 r) {
    vec2 q = r.xz / max(abs(r.y), 0.20);
    vec3 off = vec3(-0.62, 0.0, 0.62);
    vec3 k = vec3(0.97, 1.0, 1.03);
    float u1 = dot(q, vec2(0.80, 0.60)) + 0.35;
    float u2 = dot(q, vec2(-0.55, 0.84)) - 0.90;
    vec3 b1 = pow(0.5 + 0.5 * cos(u1 * 4.6 * k + off), vec3(6.0));
    vec3 b2 = pow(0.5 + 0.5 * cos(u2 * 6.2 * k - off), vec3(8.0));
    vec3 c = b1 + 0.75 * b2;
    return mix(vec3(dot(c, vec3(0.3, 0.5, 0.2))), c, 0.82);
  }

  // Two-beam thin-film interference (n = 1.4, wavelengths 650 / 532 / 450 nm)
  vec3 thinFilm(float cosI, float d) {
    float sinT2 = (1.0 - cosI * cosI) / (1.4 * 1.4);
    float opd = 2.0 * 1.4 * d * sqrt(max(1.0 - sinT2, 0.0));
    return 0.5 + 0.5 * cos(6.2831853 * opd / vec3(650.0, 532.0, 450.0) + PI);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / max(uRes, vec2(1.0));
    vec2 stepUv = vec2(uEps / max(uAspect, 0.5), uEps);

    vec3 hc = sampleSurface(uv);
    float hx0 = sampleSurface(uv - vec2(stepUv.x, 0.0)).x;
    float hx1 = sampleSurface(uv + vec2(stepUv.x, 0.0)).x;
    float hy0 = sampleSurface(uv - vec2(0.0, stepUv.y)).x;
    float hy1 = sampleSurface(uv + vec2(0.0, stepUv.y)).x;

    // Smooth surface normal + curvature AO
    float gradScale = 2.0 * uEps * 1.55;
    vec3 n = normalize(vec3((hx0 - hx1) * 1.35, gradScale, (hy0 - hy1) * 1.35));
    float lap = (hx0 + hx1 + hy0 + hy1 - 4.0 * hc.x) / max(uEps * uEps, 1e-5);

    // Subtle grazing view ray for curved seamless cyclorama projection
    vec2 ndc = (uv - 0.5) * vec2(uAspect, 1.0);
    vec3 rd = normalize(vec3(ndc.x * 0.72, -0.52 + ndc.y * 0.24, -0.82));
    vec3 v = -rd;
    float nv = clamp(dot(n, v), 0.0, 1.0);
    vec3 r = reflect(rd, n);

    float ag = smoothstep(0.025, 0.75, hc.y);
    float slope = length(n.xz) / max(n.y, 0.08);
    float f0 = mix(0.08 + 0.32 * uChrome, 0.84, ag);
    float fres = f0 + (1.0 - f0) * pow(1.0 - nv, 4.2);

    // Thin-film glacial iridescence strictly along steep active cursor/touch ripples
    vec3 filmRaw = thinFilm(nv, 250.0 + 1150.0 * slope + 380.0 * hc.y);
    filmRaw /= max(max(filmRaw.r, filmRaw.g), max(filmRaw.b, 0.45));
    // Remap spectrum toward luxury glacial cyan (#8EE8FF), frost lavender (#C9D4FF), and pearl (#F5FAFF)
    vec3 cCyan = vec3(0.557, 0.910, 1.000);
    vec3 cLav  = vec3(0.788, 0.831, 1.000);
    vec3 cPrl  = vec3(0.961, 0.980, 1.000);
    vec3 glacialFilm = mix(cCyan, cLav, smoothstep(0.2, 0.8, filmRaw.r * 0.7 + filmRaw.b * 0.3));
    glacialFilm = mix(glacialFilm, cPrl, smoothstep(0.45, 0.95, filmRaw.g) * 0.55);

    float ao = 1.0 / (1.0 + 0.008 * max(lap, 0.0));
    float bend = smoothstep(0.022, 0.24, slope);
    float rib = studioRibbons(r);

    // Sculpted Icy Blue Liquid-Satin base ramp (ZERO grain, ZERO speckles)
    vec3 cTroughDeep = vec3(0.208, 0.427, 0.690); // #356DB0
    vec3 cTroughMid  = vec3(0.341, 0.576, 0.839); // #5793D6
    vec3 cBodySky    = vec3(0.584, 0.788, 0.961); // #95C9F5
    vec3 cBodyMist   = vec3(0.761, 0.886, 0.988); // #C2E2FC
    vec3 cPearl      = vec3(0.961, 0.980, 1.000); // #F5FAFF
    vec3 cWhite      = vec3(1.000, 1.000, 1.000); // #FFFFFF

    // Combine slow heightfield contour + soft dome vignette into balanced icy satin tone
    float domeGrad = 0.56 + 0.18 * smoothstep(0.0, 1.0, uv.y) - 0.14 * length((uv - vec2(0.5, 0.54)) * vec2(1.1, 0.9));
    float foldLight = clamp(domeGrad + hc.x * 0.88 + 0.14 * (dot(n, normalize(vec3(-0.5, 0.72, 0.48))) - 0.4), 0.0, 1.0);

    vec3 color = mix(cTroughDeep, cTroughMid, smoothstep(0.08, 0.34, foldLight));
    color = mix(color, cBodySky, smoothstep(0.28, 0.60, foldLight));
    color = mix(color, cBodyMist, smoothstep(0.54, 0.88, foldLight));

    // Apply subtle dark-blue contour depth inside steep ripple troughs
    float troughShadow = smoothstep(0.04, 0.32, slope) * (1.0 - smoothstep(0.32, 0.75, foldLight));
    color = mix(color, cTroughDeep, troughShadow * 0.52);

    // Sharp glossy liquid-pearl specular edge ribbons along folds & ripple crests
    float ribbonMask = clamp((rib * fres * 0.85 + pow(rib, 1.45) * bend * 0.62) * ao, 0.0, 1.0);
    color = mix(color, cPearl, smoothstep(0.14, 0.68, ribbonMask) * 0.78);
    color = mix(color, cWhite, smoothstep(0.58, 0.96, ribbonMask) * 0.88);

    // Crisp glacial-prism dispersion ring strictly along active cursor/touch ripples
    if (ag > 0.004) {
      vec3 pr = prismBands(r);
      vec3 irisCol = mix(cPearl, glacialFilm, 0.78);
      float irisStrength = ag * uSheen * bend * ao * (0.36 + 0.56 * clamp(length(pr), 0.0, 1.0));
      color = mix(color, irisCol, clamp(irisStrength * 0.92, 0.0, 0.68));
      // Refined pearl crest along the moving ripple ring (keeps interior silky blue)
      float ringCrest = smoothstep(0.14, 0.68, abs(hc.z) * 1.35 + bend * 0.45) * ag;
      color = mix(color, cWhite, clamp(ringCrest * 0.48, 0.0, 0.56));
    }

    // Gentle studio edge softening (keeps corners lush icy blue, never muddy black)
    float edgeVignette = clamp(1.0 - 0.14 * dot((uv - 0.5) * vec2(1.0, 1.25), (uv - 0.5) * vec2(1.0, 1.25)), 0.82, 1.0);
    color *= edgeVignette;

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), 1.0);
  }
`;
