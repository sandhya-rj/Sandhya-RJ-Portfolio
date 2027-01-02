import { createGlassPills } from './glassPills.js';
import { RENDER_RATIO } from './renderQuality.js';

/**
 * Ice-Blue Fluted Vertical-Rib Glass WebGL Shader
 * Ported optical architecture: 30 cylindrical lenses, cubic refraction bend,
 * RGB chromatic dispersion, layered sine light field, pointer spotlight, and film grain.
 *
 * Dual Ice-Blue palettes interpolated smoothly via uTheme (0.0 -> 1.0 over ~600ms):
 *   uTheme = 0.0 — Studio Ice   (#F4FAFF highlights, #C3E0FC midtones, #4A8FE2/#1E4D8C rib troughs)
 *   uTheme = 1.0 — Arctic Night (#D8F1FF/#4DA6FF light shafts, #0D3168 cobalt ribs, #030914 troughs)
 */

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 aPos;
  void main() {
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uRes;
  uniform vec2 uMouse;
  uniform float uTheme;

  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  vec3 field(vec2 uv) {
    float t = uTime * 0.30;
    vec2 m = uMouse - 0.5;
    float yr = sin(uv.y * 2.3 - t * 0.6) + 0.6 * sin(uv.y * 1.1 + t * 0.35 + 1.7);
    float phase = t * 0.7 + m.x * 2.0;

    float w =
      sin(uv.x * 8.5 + yr * 1.4 + phase) * 0.60 +
      sin(uv.x * 4.5 - yr * 0.8 + phase * 0.55) * 0.45 +
      sin(uv.x * 15.0 + yr * 0.5 - phase * 0.30) * 0.20;

    float f = clamp(w * 0.5 + 0.5, 0.0, 1.0);

    vec2 asp = vec2(uRes.x / max(uRes.y, 1.0), 1.0);
    float d = distance(uv * asp, uMouse * asp);
    float spot = smoothstep(0.54, 0.0, d);

    // --- Studio Ice (uTheme = 0.0): Balanced ice-blue & cerulean ribs with restrained pearl highlights ---
    float fIce = clamp(pow(f, 1.55) + spot * 0.28, 0.0, 1.0);

    vec3 ice0 = vec3(0.361, 0.600, 0.863); // #5C99DC crisp ice-blue rib trough
    vec3 ice1 = vec3(0.482, 0.714, 0.933); // #7BB6EE cerulean vertical glass midtone
    vec3 ice2 = vec3(0.659, 0.831, 0.980); // #A8D4FA airy glacial-ice band
    vec3 ice3 = vec3(0.847, 0.914, 0.965); // #D8E9F6 silky pearl highlight (never blown-out #FFFFFF)

    vec3 colIce = mix(ice0, ice1, smoothstep(0.04, 0.36, fIce));
    colIce = mix(colIce, ice2, smoothstep(0.32, 0.68, fIce));
    colIce = mix(colIce, ice3, smoothstep(0.64, 0.98, fIce));

    if (uTheme == 0.0) return colIce;

    // --- Arctic Night (uTheme = 1.0) ---
    float fNight = pow(f, 1.75) + spot * 0.46;
    vec3 nt0 = vec3(0.012, 0.035, 0.078); // #030914 abyssal navy trough
    vec3 nt1 = vec3(0.051, 0.192, 0.408); // #0D3168 deep cobalt rib
    vec3 nt2 = vec3(0.302, 0.651, 1.000); // #4DA6FF glowing glacial cyan shaft
    vec3 nt3 = vec3(0.847, 0.945, 1.000); // #D8F1FF luminous ice highlight

    vec3 colNight = mix(nt0, nt1, smoothstep(0.12, 0.55, fNight));
    colNight = mix(colNight, nt2, smoothstep(0.54, 0.92, fNight));
    colNight = mix(colNight, nt3, smoothstep(0.84, 1.18, fNight));
    colNight = mix(colNight, vec3(0.0), smoothstep(0.12, 0.0, fNight) * 0.26);

    return mix(colIce, colNight, uTheme);
  }

  void main() {
    vec2 uv = gl_FragCoord.xy / max(uRes.xy, vec2(1.0));
    float rods = 30.0;
    float x = uv.x * rods;
    float id = floor(x);
    float lens = fract(x) - 0.5;
    float center = (id + 0.5) / rods;

    // Cylindrical glass cubic refraction bend + subtle RGB dispersion
    float mag = 1.7;
    float bend = lens - (lens * lens * lens) * 0.6;
    float sx = center + bend * (mag / rods);
    float disp = lens * (2.0 / rods);

    vec3 col = vec3(
      field(vec2(sx + disp, uv.y)).r,
      field(vec2(sx, uv.y)).g,
      field(vec2(sx - disp, uv.y)).b
    );

    // Crisp vertical rib specular crest + architectural flute valley contrast
    float crest = pow(max(0.0, 1.0 - abs(lens) * 2.35), 10.0);
    float valley = smoothstep(0.36, 0.50, abs(lens));

    col += mix(vec3(0.90, 0.95, 1.00), vec3(0.78, 0.92, 1.00), uTheme) * crest * mix(0.14, 0.18, uTheme);
    col *= 1.0 - valley * mix(0.19, 0.30, uTheme);

    // Soft highlight rolloff in Studio Ice (~0.84-0.90 peak, never solid 1.0 whitewash)
    float iceRoll = 1.0 - uTheme;
    vec3 knee = vec3(0.76);
    vec3 over = max(col - knee, vec3(0.0));
    vec3 iceSoft = min(col, knee) + over / (1.0 + over * 2.8);
    iceSoft = min(iceSoft, vec3(0.88, 0.915, 0.96));
    col = mix(col, iceSoft, iceRoll);

    // Subtle film-grain anti-banding dither
    col += (hash(gl_FragCoord.xy * 1.3) - 0.5) * 0.012;

    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createFlutedBg(canvas, { initialTheme = 0, pills = [] } = {}) {
  let gl = null;
  let program = null;
  let buffer = null;
  let glass = null;
  let ro = null;
  let raf = 0;
  let running = false;
  let startTime = performance.now();
  let lastFrame = performance.now();

  let targetTheme = initialTheme;
  let currentTheme = initialTheme;

  const mouse = [0.68, 0.54];
  const targetMouse = [0.68, 0.54];

  let uTimeLoc = null;
  let uResLoc = null;
  let uMouseLoc = null;
  let uThemeLoc = null;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const onPointerMove = (e) => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    targetMouse[0] = (e.clientX - r.left) / r.width;
    targetMouse[1] = 1.0 - (e.clientY - r.top) / r.height;
  };

  let released = false;

  function resize() {
    if (!gl || released) return;
    const w = Math.max(2, Math.round(canvas.clientWidth * RENDER_RATIO));
    const h = Math.max(2, Math.round(canvas.clientHeight * RENDER_RATIO));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    if (reducedMotion) draw(0);
  }

  function draw(elapsedSec, dt = 0) {
    if (!gl || !program) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(uTimeLoc, elapsedSec);
    gl.uniform2f(uResLoc, canvas.width, canvas.height);
    gl.uniform2f(uMouseLoc, mouse[0], mouse[1]);
    gl.uniform1f(uThemeLoc, currentTheme);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    glass?.draw(currentTheme, dt);
  }

  function loop(now) {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    // Smooth pointer ease
    const mEase = 1 - Math.exp(-dt * 4.2);
    mouse[0] += (targetMouse[0] - mouse[0]) * mEase;
    mouse[1] += (targetMouse[1] - mouse[1]) * mEase;

    // Smooth 600ms theme interpolation (exponential settle)
    const tEase = 1 - Math.exp(-dt * 7.2);
    currentTheme += (targetTheme - currentTheme) * tEase;
    if (Math.abs(targetTheme - currentTheme) < 0.001) currentTheme = targetTheme;

    draw((now - startTime) / 1000, dt);
  }

  return {
    mount() {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      if (!gl) {
        canvas.style.background = initialTheme > 0.5 ? '#030914' : '#c3e0fc';
        canvas.closest('.hero')?.classList.add('has-no-webgl');
        return;
      }

      const compile = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          console.error('Fluted shader compile error:', gl.getShaderInfoLog(s));
        }
        return s;
      };

      program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
      gl.bindAttribLocation(program, 0, 'aPos');
      gl.linkProgram(program);
      gl.useProgram(program);

      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

      gl.enableVertexAttribArray(0);

      glass = createGlassPills(gl, pills, { reducedMotion });

      uTimeLoc = gl.getUniformLocation(program, 'uTime');
      uResLoc = gl.getUniformLocation(program, 'uRes');
      uMouseLoc = gl.getUniformLocation(program, 'uMouse');
      uThemeLoc = gl.getUniformLocation(program, 'uTheme');

      ro = new ResizeObserver(resize);
      ro.observe(canvas);
      resize();

      if (!reducedMotion) {
        window.addEventListener('pointermove', onPointerMove, { passive: true });
      }
      draw(0);
      canvas.classList.add('is-ready');
      // Without a loop, late webfonts would leave the glass at the old label sizes
      if (reducedMotion) document.fonts?.ready.then(() => draw(0));
    },
    setTheme(val, instant = false) {
      targetTheme = Math.max(0, Math.min(1, val));
      if (instant || reducedMotion) {
        currentTheme = targetTheme;
        draw((performance.now() - startTime) / 1000);
      }
    },
    pause() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    },
    resume() {
      if (reducedMotion || running || !gl) return;
      running = true;
      lastFrame = performance.now();
      raf = requestAnimationFrame(loop);
    },
    /** Frees the full-size drawing buffer while the hero is out of sight. */
    release() {
      if (!gl || released) return;
      released = true;
      canvas.width = 1;
      canvas.height = 1;
    },
    /** Brings it back already drawn, so the stripes never blink out. */
    restore() {
      if (!gl || !released) return;
      released = false;
      resize();
      draw((performance.now() - startTime) / 1000);
    },
    setGlassVisible(visible) {
      glass?.setVisible(visible);
      if (reducedMotion) draw(0);
    },
    isRunning() {
      return running;
    },
    resize,
    dispose() {
      this.pause();
      ro?.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      glass?.dispose();
      glass = null;
      if (gl && program) gl.deleteProgram(program);
      if (gl && buffer) gl.deleteBuffer(buffer);
      gl = null;
      program = null;
      buffer = null;
    },
  };
}
