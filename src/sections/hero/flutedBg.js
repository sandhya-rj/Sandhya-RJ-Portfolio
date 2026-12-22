/**
 * Smooth Atmospheric Ice-Blue Sky / Studio Backdrop Shader
 * Replaces the vertical fluted-rib glass shader with a clean, airy pastel ice-blue
 * atmospheric gradient featuring subtle radial depth and gentle pointer warmth.
 * Zero vertical stripes, zero harsh contrast, zero film grain.
 *
 * Dual palettes interpolated smoothly via uTheme (0.0 -> 1.0 over ~600ms):
 *   uTheme = 0.0 — Studio Ice   (#EEF6FF frost -> #CBE4FC glacier -> #9DC9F5 ice-sky)
 *   uTheme = 1.0 — Arctic Night (#071324 deep arctic -> #0F2747 sapphire -> #1A3E6B dusk)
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

  void main() {
    vec2 uv = gl_FragCoord.xy / max(uRes.xy, vec2(1.0));
    float aspect = uRes.x / max(uRes.y, 1.0);
    vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);
    vec2 m = vec2((uMouse.x - 0.5) * aspect, uMouse.y - 0.5);

    // Ultra-subtle slow atmospheric breathing drift
    float t = uTime * 0.14;
    vec2 drift = vec2(sin(t) * 0.045, cos(t * 0.82) * 0.030);

    // Clean vertical atmospheric gradient with very gentle horizon curve
    float vGrad = smoothstep(0.0, 1.0, uv.y + sin(uv.x * 3.14159) * 0.045 - 0.02);

    // --- Studio Ice (uTheme = 0.0) ---
    vec3 iceTop = vec3(0.933, 0.965, 1.000); // #EEF6FF soft luminous frost
    vec3 iceMid = vec3(0.796, 0.894, 0.988); // #CBE4FC airy pastel glacier
    vec3 iceBot = vec3(0.616, 0.788, 0.961); // #9DC9F5 serene ice-sky

    vec3 colIce = mix(iceBot, iceMid, smoothstep(0.0, 0.56, vGrad));
    colIce = mix(colIce, iceTop, smoothstep(0.46, 1.0, vGrad));

    // Soft central studio dome halo behind the living head
    float centerGlow = exp(-dot(p - vec2(0.0, 0.06) - drift, p - vec2(0.0, 0.06) - drift) * 2.1);
    colIce = mix(colIce, vec3(0.965, 0.984, 1.000), centerGlow * 0.38);

    // Subtle pointer-reactive sky sheen (broad and silky, zero edge)
    float ptrGlowIce = exp(-dot(p - m, p - m) * 1.9);
    colIce = mix(colIce, vec3(0.955, 0.982, 1.000), ptrGlowIce * 0.16);

    // --- Arctic Night (uTheme = 1.0) ---
    vec3 ntBot = vec3(0.027, 0.075, 0.141); // #071324 deep arctic-sapphire
    vec3 ntMid = vec3(0.059, 0.153, 0.278); // #0F2747 mid sapphire
    vec3 ntTop = vec3(0.102, 0.243, 0.420); // #1A3E6B dusk arctic blue

    vec3 colNight = mix(ntBot, ntMid, smoothstep(0.0, 0.58, vGrad));
    colNight = mix(colNight, ntTop, smoothstep(0.48, 1.0, vGrad));

    // Soft luminous arctic halo behind the head
    float nightGlow = exp(-dot(p - vec2(0.0, 0.04) - drift, p - vec2(0.0, 0.04) - drift) * 2.4);
    colNight += vec3(0.11, 0.26, 0.46) * nightGlow * 0.34;

    // Gentle pointer light drift
    float ptrGlowNt = exp(-dot(p - m, p - m) * 2.2);
    colNight += vec3(0.09, 0.22, 0.40) * ptrGlowNt * 0.20;

    vec3 col = mix(colIce, colNight, uTheme);
    gl_FragColor = vec4(col, 1.0);
  }
`;

export function createFlutedBg(canvas, { initialTheme = 0 } = {}) {
  let gl = null;
  let program = null;
  let buffer = null;
  let ro = null;
  let raf = 0;
  let running = false;
  let startTime = performance.now();
  let lastFrame = performance.now();

  let targetTheme = initialTheme;
  let currentTheme = initialTheme;

  const mouse = [0.5, 0.56];
  const targetMouse = [0.5, 0.56];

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

  function resize() {
    if (!gl) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(2, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(2, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    if (reducedMotion || !running) draw((performance.now() - startTime) / 1000);
  }

  function draw(elapsedSec) {
    if (!gl || !program) return;
    gl.useProgram(program);
    gl.uniform1f(uTimeLoc, elapsedSec);
    gl.uniform2f(uResLoc, canvas.width, canvas.height);
    gl.uniform2f(uMouseLoc, mouse[0], mouse[1]);
    gl.uniform1f(uThemeLoc, currentTheme);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function loop(now) {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;

    // Smooth pointer ease
    const mEase = 1 - Math.exp(-dt * 3.2);
    mouse[0] += (targetMouse[0] - mouse[0]) * mEase;
    mouse[1] += (targetMouse[1] - mouse[1]) * mEase;

    // Smooth 600ms theme interpolation (exponential settle)
    const tEase = 1 - Math.exp(-dt * 7.2);
    currentTheme += (targetTheme - currentTheme) * tEase;
    if (Math.abs(targetTheme - currentTheme) < 0.001) currentTheme = targetTheme;

    draw((now - startTime) / 1000);
  }

  return {
    mount() {
      gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' });
      if (!gl) {
        canvas.style.background =
          initialTheme > 0.5
            ? 'linear-gradient(180deg, #1a3e6b 0%, #0f2747 50%, #071324 100%)'
            : 'linear-gradient(180deg, #eef6ff 0%, #cbe4fc 54%, #9dc9f5 100%)';
        return;
      }

      const compile = (type, src) => {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
          console.error('Backdrop shader compile error:', gl.getShaderInfoLog(s));
        }
        return s;
      };

      program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
      gl.linkProgram(program);
      gl.useProgram(program);

      buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

      const aPos = gl.getAttribLocation(program, 'aPos');
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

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
    },
    setTheme(val, instant = false) {
      targetTheme = Math.max(0, Math.min(1, val));
      if (instant) {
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
    isRunning() {
      return running;
    },
    resize,
    dispose() {
      this.pause();
      ro?.disconnect();
      window.removeEventListener('pointermove', onPointerMove);
      if (gl && program) gl.deleteProgram(program);
      if (gl && buffer) gl.deleteBuffer(buffer);
      gl = null;
      program = null;
      buffer = null;
    },
  };
}
