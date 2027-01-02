/**
 * Clear glass capsules, drawn into the fluted backdrop's WebGL pass.
 *
 * Every pill is a bevelled 3D capsule mesh fitted to its DOM control each frame.
 * The backdrop passes straight through, pixel for pixel, so the flutes never bend.
 * All of the depth comes from light on the bevelled surface:
 *   Schlick Fresnel over neutral white softboxes, using the bevel's own normals
 * The material has no colour of its own. Anything blue is the backdrop.
 */

const VERTEX_SHADER = /* glsl */ `
  attribute vec4 aRing; // contour direction xy, ring parameter, axis side

  uniform vec2 uView;
  uniform vec2 uCenter;
  uniform vec2 uHalf;
  uniform float uBevel;
  uniform float uDepth;
  uniform vec2 uTilt;

  varying vec2 vDir;
  varying vec2 vLocal;
  varying float vInset;

  void main() {
    float radius = uHalf.y;
    float s = aRing.z;
    // -1: one pixel skirt for antialiasing, 0..1: the bevel, 2: the centre line
    float inset = s < 0.0 ? -1.0 : (s > 1.5 ? radius : s * uBevel);
    vec2 local = vec2(aRing.w * (uHalf.x - radius), 0.0) + aRing.xy * (radius - inset);

    float u = 1.0 - clamp(inset / uBevel, 0.0, 1.0);
    float z = uDepth * sqrt(max(0.0, 1.0 - u * u));

    // Small rotation plus perspective, so a raised face really shifts
    vec2 pos = local + uTilt * z;
    pos *= 1.0 + dot(uTilt, local) / 1400.0;

    vDir = aRing.xy;
    vLocal = local;
    vInset = inset;

    vec2 clip = (uCenter + vec2(pos.x, -pos.y)) / uView * 2.0 - 1.0;
    gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  #ifndef OVERLAY
  uniform sampler2D uBackdrop;
  uniform vec2 uRes;
  #endif
  uniform float uDpr;
  uniform vec2 uHalf;
  uniform float uBevel;
  uniform float uDepth;
  uniform float uIor;
  uniform float uDome;
  uniform float uSpecular;
  uniform vec2 uTilt;
  uniform float uTheme;
  uniform float uOpacity;

  varying vec2 vDir;
  varying vec2 vLocal;
  varying float vInset;

  vec3 toLinear(vec3 c) { return pow(c, vec3(2.2)); }
  vec3 toDisplay(vec3 c) { return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2)); }

  // A rectangular white light facing the origin. half.x runs along z.
  float softbox(vec3 r, vec3 pos, vec2 halfSize) {
    float dist = length(pos);
    vec3 axis = pos / dist;
    float facing = dot(r, axis);
    if (facing <= 0.02) return 0.0;
    vec3 hit = r / facing * dist;
    vec2 q = abs(vec2(hit.z, dot(hit, normalize(cross(vec3(0.0, 0.0, 1.0), axis)))));
    // Wide falloff: the highlight should swell and fade along the bevel, never end in a cut
    vec2 edge = 1.0 - smoothstep(halfSize * vec2(0.1, 0.2), halfSize * vec2(1.15, 1.2), q);
    return edge.x * edge.y;
  }

  float studio(vec3 r) {
    float light = 8.0 * softbox(r, vec3(10.0, 5.0, 0.0), vec2(5.0, 25.0));
    light += 4.0 * softbox(r, vec3(-10.0, 5.0, 0.0), vec2(5.0, 25.0));
    light += 5.0 * softbox(r, vec3(0.0, 12.0, 0.0), vec2(2.0, 25.0));
    // Faint bounce from below, so the lower edge reads as thick glass too
    light += 1.4 * softbox(r, vec3(0.0, -12.0, 0.0), vec2(2.0, 25.0));
    return light * mix(1.0, 0.34, uTheme) + mix(0.16, 0.06, uTheme);
  }

  void main() {
    // Elliptical bevel: steep at the rim, flat where it meets the face
    float u = 1.0 - clamp(vInset / uBevel, 0.0, 1.0);
    u = min(u, 0.985);
    vec2 dir = normalize(vDir + vec2(1e-5));
    vec3 n = vec3(dir * u * (uDepth / uBevel), sqrt(1.0 - u * u));
    // The face is very slightly domed, so the highlights roll across it
    n.xy += vLocal / uHalf * uDome * (1.0 - u);
    n = normalize(n);
    n = normalize(vec3(n.xy + uTilt * n.z, n.z));

    #ifdef OVERLAY
    // Lit against a typical bright backdrop, then solved back into plain light or shade
    const float REFERENCE = 0.82;
    vec3 through = toLinear(vec3(REFERENCE));
    #else
    // Same pixel, no offset: the backdrop is seen through the glass undistorted
    vec3 through = toLinear(texture2D(uBackdrop, gl_FragCoord.xy / uRes).rgb);
    #endif

    // Arctic Night is neutral smoked crystal: absorbs all channels equally
    through *= mix(1.0, 0.18, uTheme);

    float f0 = pow((uIor - 1.0) / (uIor + 1.0), 2.0);
    float fresnel = f0 + (1.0 - f0) * pow(1.0 - n.z, 5.0);
    float light = studio(reflect(vec3(0.0, 0.0, -1.0), n)) * uSpecular;

    vec3 col = through * (1.0 - fresnel) + vec3(light * fresnel);
    float edge = clamp(vInset * uDpr + 0.5, 0.0, 1.0);
    #ifdef OVERLAY
    float lit = min(toDisplay(col).g, 1.0);
    float white = max(lit - REFERENCE, 0.0) / (1.0 - REFERENCE);
    float shade = max(1.0 - lit / REFERENCE, 0.0);
    gl_FragColor = vec4(vec3(white), max(white, shade)) * edge * uOpacity;
    #else
    gl_FragColor = vec4(toDisplay(col), edge * uOpacity);
    #endif
  }
`;

// Physical constants shared by every pill
const IOR = 1.5;
const SPECULAR = 0.8;

// Same material, two castings. Lengths are CSS px.
const CASTING = {
  primary: { bevel: 17, depth: 19, dome: 0.62 },
  secondary: { bevel: 9, depth: 8, dome: 0.42 },
};

const CAP_STEPS = 40;
const BEVEL_STEPS = 14;
const TILT_MAX = 0.13;
const COPY_PAD_PX = 8; // room for the antialiased skirt and the tilt
const TILT_REACH_PX = 170; // the primary pill starts to follow the pointer this far out

function buildCapsule() {
  const rings = [-1];
  for (let i = 0; i <= BEVEL_STEPS; i += 1) rings.push((i / BEVEL_STEPS) ** 1.6);
  rings.push(2);

  const contour = [];
  [1, -1].forEach((side) => {
    for (let i = 0; i <= CAP_STEPS; i += 1) {
      const a = (i / CAP_STEPS - 0.5) * Math.PI + (side < 0 ? Math.PI : 0);
      contour.push([Math.cos(a), Math.sin(a), side]);
    }
  });

  const vertices = [];
  rings.forEach((s) => contour.forEach(([x, y, side]) => vertices.push(x, y, s, side)));
  const count = contour.length;
  const indices = [];
  for (let r = 0; r < rings.length - 1; r += 1) {
    for (let i = 0; i < count; i += 1) {
      const a = r * count + i;
      const b = r * count + ((i + 1) % count);
      indices.push(a, b, a + count, b, b + count, a + count);
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

/**
 * The glass itself, independent of where it is drawn. With `overlay` there is no
 * backdrop to sample: only the light on the glass is written, for a transparent canvas.
 */
export function createGlassMaterial(gl, { overlay = false } = {}) {
  const compile = (type, src) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      console.error('Glass shader compile error:', gl.getShaderInfoLog(shader));
    }
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `${overlay ? '#define OVERLAY\n' : ''}${FRAGMENT_SHADER}`));
  gl.bindAttribLocation(program, 0, 'aRing');
  gl.linkProgram(program);

  const loc = {};
  const uniformCount = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < uniformCount; i += 1) {
    const { name } = gl.getActiveUniform(program, i);
    loc[name] = gl.getUniformLocation(program, name);
  }

  const mesh = buildCapsule();
  const vertexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
  const indexBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);

  return {
    /** Shared state for a run of pills. `view` is in CSS px. */
    begin({ width, height, dpr, theme, opacity = 1 }) {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(overlay ? gl.ONE : gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.uniform2f(loc.uView, width, height);
      if (!overlay) {
        gl.uniform1i(loc.uBackdrop, 0);
        gl.uniform2f(loc.uRes, gl.canvas.width, gl.canvas.height);
      }
      gl.uniform1f(loc.uDpr, dpr);
      gl.uniform1f(loc.uTheme, theme);
      gl.uniform1f(loc.uOpacity, opacity);
      gl.uniform1f(loc.uIor, IOR);
      gl.uniform1f(loc.uSpecular, SPECULAR);
    },
    pill({ cx, cy, hw, hh, primary = false, hover = 0, press = 0, tilt = [0, 0] }) {
      const { bevel, depth, dome } = primary ? CASTING.primary : CASTING.secondary;
      // Hover raises the glass, a press sinks it back towards the backdrop
      const lift = 1 + hover * 0.12 - press * 0.34;
      gl.uniform2f(loc.uCenter, cx, cy);
      gl.uniform2f(loc.uHalf, hw, hh);
      gl.uniform1f(loc.uBevel, Math.min(bevel, hh - 1));
      gl.uniform1f(loc.uDepth, depth * lift);
      gl.uniform1f(loc.uDome, dome);
      gl.uniform2f(loc.uTilt, tilt[0], tilt[1]);
      gl.drawElements(gl.TRIANGLES, mesh.indices.length, gl.UNSIGNED_SHORT, 0);
    },
    dispose() {
      gl.deleteProgram(program);
      gl.deleteBuffer(vertexBuffer);
      gl.deleteBuffer(indexBuffer);
    },
  };
}

/** `pills`: [{ el, primary }]. Call draw() straight after the backdrop, in the same frame. */
export function createGlassPills(gl, pills, { reducedMotion = false } = {}) {
  const material = createGlassMaterial(gl);

  const backdrop = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, backdrop);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let textureW = 0;
  let textureH = 0;

  const states = pills
    .filter(({ el }) => el)
    .map(({ el, primary = false }) => ({
      el,
      primary,
      tilt: [0, 0],
      press: 0,
      hover: 0,
      rect: null,
    }));

  let viewRect = null;
  let rectsDirty = true;
  const markDirty = () => {
    rectsDirty = true;
  };
  window.addEventListener('resize', markDirty, { passive: true });
  document.fonts?.ready?.then(markDirty);

  let pointer = null;
  let opacity = 1;
  let targetOpacity = 1;

  const onMove = (e) => {
    pointer = e.pointerType === 'touch' ? null : { x: e.clientX, y: e.clientY };
  };
  const onLeave = () => {
    pointer = null;
  };
  if (!reducedMotion) {
    window.addEventListener('pointermove', onMove, { passive: true });
    document.documentElement.addEventListener('pointerleave', onLeave);
  }

  function animate(state, rect, dt) {
    const ease = 1 - Math.exp(-dt * 11);
    let tx = 0;
    let ty = 0;
    if (state.primary && pointer) {
      const gapX = Math.max(rect.left - pointer.x, 0, pointer.x - rect.right);
      const gapY = Math.max(rect.top - pointer.y, 0, pointer.y - rect.bottom);
      const near = Math.max(0, 1 - Math.hypot(gapX, gapY) / TILT_REACH_PX) ** 2;
      const clamp = (v) => Math.max(-1, Math.min(1, v));
      tx = clamp((pointer.x - rect.left - rect.width / 2) / (rect.width / 2)) * TILT_MAX * near;
      ty = -clamp((pointer.y - rect.top - rect.height / 2) / (rect.height / 2)) * TILT_MAX * near;
    }
    state.tilt[0] += (tx - state.tilt[0]) * ease;
    state.tilt[1] += (ty - state.tilt[1]) * ease;
    const pressed = state.el.matches(':active') ? 1 : 0;
    const hovered = pointer && state.el.matches(':hover') ? 1 : 0;
    state.press += (pressed - state.press) * Math.min(1, ease * 2);
    state.hover += (hovered - state.hover) * ease;
  }

  return {
    setVisible(visible, instant = false) {
      targetOpacity = visible ? 1 : 0;
      if (instant) opacity = targetOpacity;
    },
    draw(theme, dt) {
      const { canvas } = gl;
      opacity += (targetOpacity - opacity) * (reducedMotion ? 1 : 1 - Math.exp(-dt * 14));
      if (Math.abs(targetOpacity - opacity) < 0.004) opacity = targetOpacity;
      if (opacity === 0) return;

      if (rectsDirty || !viewRect) {
        viewRect = canvas.getBoundingClientRect();
        states.forEach((state) => {
          state.rect = state.el.getBoundingClientRect();
        });
        rectsDirty = false;
      }
      const view = viewRect;
      if (!view.width || !view.height) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      // The canvas itself is scaled while the camera pulls back
      const scale = width / view.width;
      const dpr = canvas.width / width;

      const visible = [];
      states.forEach((state) => {
        const r = state.rect;
        if (!r || r.width < 2 || r.height < 2) return;
        animate(state, r, dt);
        visible.push({
          state,
          cx: (r.left + r.width / 2 - view.left) * scale,
          cy: (r.top + r.height / 2 - view.top) * scale,
          hw: (r.width / 2) * scale,
          hh: (r.height / 2) * scale,
        });
      });

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, backdrop);
      if (textureW !== canvas.width || textureH !== canvas.height) {
        textureW = canvas.width;
        textureH = canvas.height;
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, textureW, textureH, 0, gl.RGB, gl.UNSIGNED_BYTE, null);
      }
      // Copy only what sits behind each pill, and all of it before any glass is drawn
      visible.forEach(({ cx, cy, hw, hh }) => {
        const pad = COPY_PAD_PX;
        const x0 = Math.max(0, Math.floor((cx - hw - pad) * dpr));
        const x1 = Math.min(textureW, Math.ceil((cx + hw + pad) * dpr));
        const y0 = Math.max(0, Math.floor((height - cy - hh - pad) * dpr));
        const y1 = Math.min(textureH, Math.ceil((height - cy + hh + pad) * dpr));
        if (x1 > x0 && y1 > y0) gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, x0, y0, x0, y0, x1 - x0, y1 - y0);
      });

      material.begin({ width, height, dpr, theme, opacity });
      visible.forEach(({ state, cx, cy, hw, hh }) => {
        material.pill({ cx, cy, hw, hh, primary: state.primary, hover: state.hover, press: state.press, tilt: state.tilt });
      });
      gl.disable(gl.BLEND);
    },
    dispose() {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('resize', markDirty);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      material.dispose();
      gl.deleteTexture(backdrop);
    },
  };
}
