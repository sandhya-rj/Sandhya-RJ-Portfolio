import * as THREE from 'three';
import { FULLSCREEN_VERT, LIQUID_DOME_FRAG } from './satinFluid.js';

/**
 * Interactive 360-degree seamless Icy Blue liquid-satin cyclorama.
 * Runs a coupled dual-field height + fast-ripple + agitation solver on CPU (~22k cells),
 * uploads as RGBA16F DataTexture (HalfFloatType, LinearFilter), and renders with bicubic
 * B-spline upsampling, crisp studio contour ribbons, and glacial thin-film iridescence
 * along active cursor/touch ripples (zero grain, zero dither, zero speckles).
 */
const DEFAULT_CONFIG = {
  visc: 1.0,
  hs: 0.34,
  folds: 0.42,
  sheen: 0.68,
  chrome: 0.28,
  eps: 0.0085,
  targetCells: 22000,
  maxPixelRatio: 2,
};

const FLOOR = -0.82;
const SUB = 1 / 60;

export function createSatinInfinityDome(scene) {
  const cfg = DEFAULT_CONFIG;
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const quadGeo = new THREE.PlaneGeometry(2, 2);

  // Dual-field simulation state
  let gw = 0;
  let gh = 0;
  let h = null;
  let v = null;
  let v2 = null;
  let a = null;
  let a2 = null;
  let hr = null;
  let vr = null;
  let lapBuf = null;
  let halfData = null;
  let simTex = null;
  let aspect = Math.max(0.5, (window.innerWidth || 1440) / Math.max(1, window.innerHeight || 900));
  let cssWidth = Math.max(1, window.innerWidth || 1440);
  let cssHeight = Math.max(1, window.innerHeight || 900);

  const domeMat = new THREE.ShaderMaterial({
    uniforms: {
      uSim: { value: null },
      uRes: { value: new THREE.Vector2(cssWidth, cssHeight) },
      uSimSize: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uAspect: { value: aspect },
      uHs: { value: cfg.hs },
      uFolds: { value: cfg.folds },
      uSheen: { value: cfg.sheen },
      uChrome: { value: cfg.chrome },
      uEps: { value: cfg.eps },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: LIQUID_DOME_FRAG,
    depthTest: false,
    depthWrite: false,
  });

  const bgQuad = new THREE.Mesh(quadGeo, domeMat);
  bgQuad.renderOrder = -100;
  bgQuad.frustumCulled = false;
  scene.add(bgQuad);

  // Grounded shadow catcher beneath the 24" Ice-Blue iMac desk & chair casters
  const shadowMat = new THREE.ShadowMaterial({
    color: 0x16396b,
    opacity: 0.16,
  });
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), shadowMat);
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = 0.001;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  // Ambient wandering lobes so the resting surface feels alive
  const phase = [0.4, 1.9, 3.1, 0.8, 2.7, 4.2, 1.2, 2.9, 4.5];
  const wander = [{ r: 0.12 }, { r: 0.10 }, { r: 0.14 }];
  let simClock = 0;
  let lastUpdateSec = null;
  let frameCount = 0;

  // Pointer & touch state (in screen-height units, origin bottom-left)
  const ptr = {
    x: 0.5 * aspect,
    y: 0.5,
    px: 0.5 * aspect,
    py: 0.5,
    vx: 0,
    vy: 0,
    down: false,
    inside: false,
    fresh: true,
    grip: 0,
    lastClientX: 0,
    lastClientY: 0,
    lastMoveMs: 0,
  };

  function regrid(nextAspect) {
    aspect = Math.max(0.45, Math.min(2.8, nextAspect || 1.6));
    gw = Math.max(48, Math.round(Math.sqrt(cfg.targetCells * aspect)));
    gh = Math.max(48, Math.round(gw / aspect));
    const n = gw * gh;

    h = new Float32Array(n);
    v = new Float32Array(n);
    v2 = new Float32Array(n);
    a = new Float32Array(n);
    a2 = new Float32Array(n);
    hr = new Float32Array(n);
    vr = new Float32Array(n);
    lapBuf = new Float32Array(n);
    halfData = new Uint16Array(n * 4);

    if (simTex) simTex.dispose();
    simTex = new THREE.DataTexture(halfData, gw, gh, THREE.RGBAFormat, THREE.HalfFloatType);
    simTex.minFilter = THREE.LinearFilter;
    simTex.magFilter = THREE.LinearFilter;
    simTex.wrapS = THREE.ClampToEdgeWrapping;
    simTex.wrapT = THREE.ClampToEdgeWrapping;
    simTex.generateMipmaps = false;
    simTex.needsUpdate = true;

    domeMat.uniforms.uSim.value = simTex;
    domeMat.uniforms.uSimSize.value.set(gw, gh);
    domeMat.uniforms.uAspect.value = aspect;

    // Seed gentle initial ripples so frame 0 looks sculpted
    for (let i = 0; i < 18; i++) {
      ambient(SUB);
      simStep(SUB);
      simClock += SUB;
    }
    uploadSimTexture();
  }

  const toGX = (sx) => (sx / aspect) * gw - 0.5;
  const toGY = (sy) => sy * gh - 0.5;

  function lift(cx, cy, R, S, Ht, dt) {
    const x0 = Math.max(1, Math.floor(cx - 2.3 * R));
    const x1 = Math.min(gw - 2, Math.ceil(cx + 2.3 * R));
    const y0 = Math.max(1, Math.floor(cy - 2.3 * R));
    const y1 = Math.min(gh - 2, Math.ceil(cy + 2.3 * R));
    const ir2 = 1 / (R * R);
    const k = S * dt;
    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      let i = y * gw + x0;
      for (let x = x0; x <= x1; x++, i++) {
        const dx = x - cx;
        const ac = a[i];
        if (ac >= 1) continue;
        v[i] += k * (ac > 0.5 ? 2 - 2 * ac : 1) * Math.exp(-(dx * dx + dy * dy) * ir2) * (Ht - h[i]);
      }
    }
  }

  function injectRingPulse(sx, sy, strength = 1.0) {
    if (!h || reducedMotion) return;
    const cx = toGX(sx);
    const cy = toGY(sy);
    const R = 0.058 * gh;
    const x0 = Math.max(1, Math.floor(cx - 2.8 * R));
    const x1 = Math.min(gw - 2, Math.ceil(cx + 2.8 * R));
    const y0 = Math.max(1, Math.floor(cy - 2.8 * R));
    const y1 = Math.min(gh - 2, Math.ceil(cy + 2.8 * R));
    const ir2 = 1 / (R * R);
    const ringR = 1.15 * R;
    const ringInvW2 = 1 / (0.42 * R * 0.42 * R);

    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      let i = y * gw + x0;
      for (let x = x0; x <= x1; x++, i++) {
        const dx = x - cx;
        const r2 = dx * dx + dy * dy;
        const w = Math.exp(-r2 * ir2);
        const dr = Math.sqrt(r2) - ringR;
        const rw = Math.exp(-dr * dr * ringInvW2);
        v[i] -= 12 * strength * w;
        v[i] += 8 * strength * rw;
        vr[i] -= 20 * strength * rw;
        const an = a[i] + 0.78 * strength * Math.max(w, rw);
        a[i] = an > 1.25 ? 1.25 : an;
      }
    }
  }

  // Velocity-coupled trench, rim bank, bow wave, concentric fast ripples & agitation
  function part(cx, cy, R, ux, uy, sp, pressed, grip, dt) {
    const x0 = Math.max(1, Math.floor(cx - 2.9 * R));
    const x1 = Math.min(gw - 2, Math.ceil(cx + 2.9 * R));
    const y0 = Math.max(1, Math.floor(cy - 2.9 * R));
    const y1 = Math.min(gh - 2, Math.ceil(cy + 2.9 * R));
    const s1 = Math.min(sp / 1.5, 1);
    const ir2 = 1 / (R * R);
    const rr = 1.75 * R;
    const iw2 = 1 / (0.55 * R * 0.55 * R);
    const rip2 = 1 / (0.32 * R * 0.32 * R);
    const depth = -(0.20 + 0.13 * s1);
    const rimH = 0.10 + 0.34 * s1;
    const kTrench = (230 + 640 * Math.min(sp, 3)) * grip * dt;
    const kRim = 110 * grip * dt;
    const kBow = (200 * sp * sp * grip * dt) / R;
    const over = Math.max(sp - 0.16, 0);
    const kAg = (pressed ? 5.6 : 4.2) * Math.pow(over, 1.35) * grip * dt;
    const kRip = 165 * sp * sp * grip * dt;

    for (let y = y0; y <= y1; y++) {
      const dy = y - cy;
      let i = y * gw + x0;
      for (let x = x0; x <= x1; x++, i++) {
        const dx = x - cx;
        const r2 = dx * dx + dy * dy;
        const w = Math.exp(-r2 * ir2);
        const ac = a[i];
        const hc = h[i];
        const tgt = depth;
        let dv = tgt < hc ? kTrench * w * (tgt - hc) : 0;
        if (hc > -0.35 && ac < 1.05) {
          const dr = Math.sqrt(r2) - rr;
          dv += kRim * Math.exp(-dr * dr * iw2) * (rimH - hc);
          const ahead = dx * ux + dy * uy;
          if (ahead > 0) dv += kBow * w * ahead;
        }
        v[i] += dv;
        if (kAg > 0) {
          const an = ac + kAg * w;
          a[i] = an > 1.45 ? 1.45 : an;
        }
        if (kRip > 0) vr[i] -= kRip * Math.exp(-r2 * rip2);
      }
    }
  }

  function pointerForce(x, y, vx, vy, grip, pressed, dt) {
    if (grip < 0.01) return;
    const raw = Math.hypot(vx, vy);
    const sp = Math.min(raw, 3.2);
    const inv = raw > 1e-5 ? 1 / raw : 0;
    const R = (0.052 + 0.016 * Math.min(sp / 2, 1)) * gh;
    const steps = Math.max(1, Math.min(6, Math.ceil((raw * dt * gh) / (0.45 * R))));
    for (let k = 0; k < steps; k++) {
      const back = (1 - (k + 1) / steps) * dt;
      part(toGX(x - vx * back), toGY(y - vy * back), R, vx * inv, vy * inv, sp, pressed, grip, dt / steps);
    }
  }

  function ambient(dt) {
    const paths = [
      [aspect * (0.50 + 0.24 * Math.sin(simClock / 23 + phase[0])), 0.56 + 0.20 * Math.sin(simClock / 31 + phase[1])],
      [aspect * (0.50 + 0.32 * Math.sin(simClock / 37 + phase[2])), 0.36 + 0.16 * Math.cos(simClock / 29 + phase[3])],
      [aspect * (0.50 + 0.27 * Math.cos(simClock / 41 + phase[4])), 0.52 + 0.18 * Math.sin(simClock / 19 + phase[5])],
    ];
    for (let i = 0; i < 3; i++) {
      const breathe = 0.28 + 0.12 * Math.sin(simClock / (9 + 2.3 * i) + phase[6 + i]);
      lift(toGX(paths[i][0]), toGY(paths[i][1]), wander[i].r * gh, 26, breathe, dt);
    }
  }

  function simStep(dt) {
    const damp = Math.exp(-(11 + 30 * cfg.visc) * dt);
    const c2 = 420;
    const k = 6.5;
    const nu = 11;
    const Da = 4.5;
    const aDec = Math.exp(-dt / 3.6);
    const cr2 = 900;
    const rDamp = Math.exp(-2.4 * dt);

    for (let y = 1; y < gh - 1; y++) {
      let i = y * gw + 1;
      for (let x = 1; x < gw - 1; x++, i++) {
        const hc = h[i];
        const vc = v[i];
        const ac = a[i];
        const rc = hr[i];
        const lapH = h[i - 1] + h[i + 1] + h[i - gw] + h[i + gw] - 4 * hc;
        const lapV = v[i - 1] + v[i + 1] + v[i - gw] + v[i + gw] - 4 * vc;
        const hold = ac <= 0.5 ? 1 : ac >= 1.1 ? 0.18 : 1 - (ac - 0.5) * 1.36;
        v2[i] = (vc + dt * ((c2 * lapH - k * hc) * hold + nu * lapV)) * damp;
        a2[i] = (ac + dt * Da * (a[i - 1] + a[i + 1] + a[i - gw] + a[i + gw] - 4 * ac)) * aDec;
        const lapR = hr[i - 1] + hr[i + 1] + hr[i - gw] + hr[i + gw] - 4 * rc;
        vr[i] = (vr[i] + dt * (cr2 * lapR - 9 * rc)) * rDamp;
        lapBuf[i] = lapR;
      }
    }

    let tmp = v; v = v2; v2 = tmp;
    tmp = a; a = a2; a2 = tmp;

    const n = gw * gh;
    for (let i = 0; i < n; i++) {
      const hn = h[i] + dt * v[i];
      if (hn < FLOOR) {
        h[i] = FLOOR;
        if (v[i] < 0) v[i] = 0;
      } else {
        h[i] = hn > 1.6 ? 1.6 : hn;
      }
      const rn = hr[i] + dt * (vr[i] + 4 * lapBuf[i]);
      hr[i] = rn > 1 ? 1 : rn < -1 ? -1 : rn;
    }

    // Reflective closed edges
    for (let x = 0; x < gw; x++) {
      const b = (gh - 1) * gw + x;
      h[x] = h[x + gw];
      h[b] = h[b - gw];
      a[x] = a[x + gw];
      a[b] = a[b - gw];
      hr[x] = hr[x + gw];
      hr[b] = hr[b - gw];
    }
    for (let y = 0; y < gh; y++) {
      const r = y * gw;
      const e = r + gw - 1;
      h[r] = h[r + 1];
      h[e] = h[e - 1];
      a[r] = a[r + 1];
      a[e] = a[e - 1];
      hr[r] = hr[r + 1];
      hr[e] = hr[e - 1];
    }
  }

  function uploadSimTexture() {
    if (!simTex || !halfData) return;
    const toHalf = THREE.DataUtils.toHalfFloat;
    const n = gw * gh;
    const zero = toHalf(0);
    for (let i = 0; i < n; i++) {
      const o = i * 4;
      halfData[o] = toHalf(h[i]);
      halfData[o + 1] = toHalf(a[i]);
      halfData[o + 2] = toHalf(hr[i]);
      halfData[o + 3] = zero;
    }
    simTex.needsUpdate = true;
  }

  // Passive click/press ripple listener (ignores UI overlays and inputs)
  const onDomePointerDown = (e) => {
    if (e.target && e.target.closest && e.target.closest('.macos__win, #ws-hud, input, textarea, select, [contenteditable]')) {
      return;
    }
    const sx = (e.clientX / Math.max(1, cssHeight));
    const sy = 1 - e.clientY / Math.max(1, cssHeight);
    ptr.x = sx;
    ptr.y = sy;
    ptr.px = sx;
    ptr.py = sy;
    ptr.down = true;
    ptr.inside = true;
    ptr.fresh = false;
    ptr.lastMoveMs = performance.now();
    injectRingPulse(sx, sy, 1.15);
  };
  const onDomePointerUp = () => {
    ptr.down = false;
  };
  window.addEventListener('pointerdown', onDomePointerDown, { passive: true });
  window.addEventListener('pointerup', onDomePointerUp, { passive: true });
  window.addEventListener('pointercancel', onDomePointerUp, { passive: true });

  // Initialize simulation grid immediately
  regrid(aspect);

  return {
    setPointerClient(clientX, clientY, isStart = false) {
      ptr.lastClientX = clientX;
      ptr.lastClientY = clientY;
      ptr.lastMoveMs = performance.now();

      const sx = clientX / Math.max(1, cssHeight);
      const sy = 1 - clientY / Math.max(1, cssHeight);
      ptr.x = sx;
      ptr.y = sy;
      if (ptr.fresh || isStart) {
        ptr.px = sx;
        ptr.py = sy;
        ptr.vx = 0;
        ptr.vy = 0;
        ptr.fresh = false;
        if (isStart) injectRingPulse(sx, sy, 0.85);
      }
      ptr.inside = true;
    },

    clearPointer() {
      ptr.inside = false;
      ptr.down = false;
      ptr.fresh = true;
      ptr.vx = 0;
      ptr.vy = 0;
    },

    resize(renderer, w, hPx) {
      cssWidth = Math.max(1, Math.round(w));
      cssHeight = Math.max(1, Math.round(hPx));
      const dpr = Math.min(window.devicePixelRatio || 1, cfg.maxPixelRatio);
      domeMat.uniforms.uRes.value.set(Math.round(cssWidth * dpr), Math.round(cssHeight * dpr));
      const nextAspect = cssWidth / cssHeight;
      if (Math.abs(nextAspect - aspect) > 0.015 || !gw) {
        regrid(nextAspect);
      }
    },

    updateAndRender(renderer, elapsedSec) {
      if (!renderer || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, cfg.maxPixelRatio);
      domeMat.uniforms.uRes.value.set(Math.round(cssWidth * dpr), Math.round(cssHeight * dpr));

      if (reducedMotion) {
        domeMat.uniforms.uTime.value = 0;
        return;
      }

      const rawDt = lastUpdateSec === null ? SUB : Math.min(0.05, Math.max(0.001, elapsedSec - lastUpdateSec));
      lastUpdateSec = elapsedSec;

      // Velocity in screen-heights per second from real frame delta
      if (ptr.inside) {
        const ivx = (ptr.x - ptr.px) / rawDt;
        const ivy = (ptr.y - ptr.py) / rawDt;
        ptr.vx = ptr.vx * 0.45 + ivx * 0.55;
        ptr.vy = ptr.vy * 0.45 + ivy * 0.55;
        ptr.px = ptr.x;
        ptr.py = ptr.y;
        ptr.grip += (1 - ptr.grip) * Math.min(1, rawDt * 18);
      } else {
        ptr.vx *= Math.exp(-rawDt * 8);
        ptr.vy *= Math.exp(-rawDt * 8);
        ptr.grip *= Math.exp(-rawDt * 6);
      }

      // Fixed-step simulation substeps
      const steps = Math.max(1, Math.min(3, Math.round(rawDt / SUB)));
      const dt = rawDt / steps;
      for (let s = 0; s < steps; s++) {
        ambient(dt);
        if (ptr.grip > 0.01) {
          pointerForce(ptr.x, ptr.y, ptr.vx, ptr.vy, ptr.grip, ptr.down, dt);
        }
        simStep(dt);
        simClock += dt;
      }

      uploadSimTexture();
      domeMat.uniforms.uTime.value = simClock;
      frameCount = (frameCount + 1) % 100000;
    },

    getDebugState() {
      return {
        mode: 'rgba16f-dual-field',
        gridSize: { w: gw, h: gh },
        aspect: Number(aspect.toFixed(4)),
        mouseActive: ptr.inside ? 1 : 0,
        pointer: {
          x: Math.round(ptr.lastClientX),
          y: Math.round(ptr.lastClientY),
        },
        frameCount,
        reducedMotion,
      };
    },

    dispose() {
      window.removeEventListener('pointerdown', onDomePointerDown);
      window.removeEventListener('pointerup', onDomePointerUp);
      window.removeEventListener('pointercancel', onDomePointerUp);
      if (simTex) simTex.dispose();
      scene.remove(bgQuad);
      scene.remove(shadowFloor);
      quadGeo.dispose();
      domeMat.dispose();
      shadowFloor.geometry.dispose();
      shadowMat.dispose();
    },
  };
}
