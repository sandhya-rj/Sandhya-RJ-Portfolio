import { createGlassMaterial, TILT_MAX } from './glassPills.js';
import { createIridescentTouchField, MAX_CONTACTS, CONTACT_LIFE } from './iridescentTouchField.js';

/**
 * Touch layer for every glass pill on the site.
 *
 * One offscreen WebGL context draws all pills. Each pill owns a small 2D canvas that
 * receives its frame, so the layer moves with its button and never catches the pointer.
 * The loop runs only while something is moving, and stops completely at rest.
 */

const ENTER_MS = 280;
const LEAVE_MS = 420;
const REVEAL_MS = 820;
const TAP_HOLD_MS = 240; // a quick tap still gets to bloom before it fades
const PULSE_FADE = 4.6; // per second
const GLASS_PAD = 8; // matches .touch-field.has-glass
const MOVE_CONTACT_GAP = 0.14; // seconds between rings left by a moving pointer
const MAX_DPR = 2;

const easeOut = (t) => 1 - (1 - t) ** 3;
const easeSpread = (t) => 1 - (1 - t) ** 1.8;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

const entries = new Set();
let shared = null;
let raf = 0;
let lastFrame = 0;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function getShared() {
  if (shared) return shared;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) {
    shared = { gl: null };
    return shared;
  }
  const build = () => {
    shared.field = createIridescentTouchField(gl);
    shared.glass = createGlassMaterial(gl, { overlay: true });
  };
  shared = { gl, canvas };
  build();
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    build();
    entries.forEach(render);
  });
  return shared;
}

function render(entry) {
  const { gl, canvas, field, glass } = getShared();
  const { width, height } = entry;
  if (!gl || gl.isContextLost() || width < 2 || height < 2) return;

  const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1);
  const pad = entry.hasGlass ? GLASS_PAD : 0;
  const w = Math.round((width + pad * 2) * dpr);
  const h = Math.round((height + pad * 2) * dpr);
  if (entry.canvas.width !== w || entry.canvas.height !== h) {
    entry.canvas.width = w;
    entry.canvas.height = h;
  } else {
    entry.ctx.clearRect(0, 0, w, h);
  }
  const awake = entry.energy > 0;
  if (!awake && !entry.hasGlass) return;

  if (canvas.width < w) canvas.width = w;
  if (canvas.height < h) canvas.height = h;
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  if (entry.hasGlass) {
    glass.begin({ width: width + pad * 2, height: height + pad * 2, dpr, theme: 0 });
    const reach = entry.primary && !reducedMotion.matches ? TILT_MAX * 0.5 * entry.energy : 0;
    glass.pill({
      cx: pad + width / 2,
      cy: pad + height / 2,
      hw: width / 2,
      hh: height / 2,
      primary: entry.primary,
      hover: entry.primary ? entry.energy : 0,
      press: entry.primary ? entry.pulse : 0,
      tilt: [
        clamp((entry.pointer.x / width) * 2 - 1, -1, 1) * reach,
        -clamp((entry.pointer.y / height) * 2 - 1, -1, 1) * reach,
      ],
    });
  }
  if (awake) {
    const inset = Math.round(pad * dpr);
    gl.viewport(inset, inset, w - inset * 2, h - inset * 2);
    const unit = height / 2;
    field.draw({
      ...entry,
      dpr,
      velocity: { x: entry.velocity.x / unit, y: entry.velocity.y / unit },
    });
  }
  entry.ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
}

function addContact(entry, x, y, strength) {
  entry.contacts.push({ x, y, strength, time: entry.time });
  if (entry.contacts.length > MAX_CONTACTS) entry.contacts.shift();
  entry.lastContact = entry.time;
}

function reset(entry) {
  Object.assign(entry, { energy: 0, reveal: 0, pulse: 0, ramp: null, contacts: [], releaseAt: 0 });
  entry.velocity.x = 0;
  entry.velocity.y = 0;
}

function step(entry, now, dt) {
  if (entry.releaseAt && now >= entry.releaseAt) {
    entry.releaseAt = 0;
    setAwake(entry, false, now);
  }
  if (entry.ramp) {
    const { from, to, start, ms } = entry.ramp;
    const t = clamp((now - start) / ms, 0, 1);
    entry.energy = from + (to - from) * easeOut(t);
    if (t >= 1) entry.ramp = null;
  }
  if (entry.energy <= 0 && !entry.awake) {
    reset(entry);
    return;
  }
  entry.time += dt;
  entry.reveal = Math.max(entry.reveal, easeSpread(clamp((now - entry.wokeAt) / REVEAL_MS, 0, 1)));
  entry.pulse *= Math.exp(-dt * PULSE_FADE);
  if (entry.pulse < 0.001) entry.pulse = 0;
  entry.contacts = entry.contacts.filter((c) => entry.time - c.time < CONTACT_LIFE);

  // Lightly underdamped spring, so the dimple trails the pointer and settles like liquid
  const { pointer, velocity, target } = entry;
  const h = dt / 2;
  for (let i = 0; i < 2; i += 1) {
    velocity.x += ((target.x - pointer.x) * 190 - velocity.x * 21) * h;
    velocity.y += ((target.y - pointer.y) * 190 - velocity.y * 21) * h;
    pointer.x += velocity.x * h;
    pointer.y += velocity.y * h;
  }
  const theme = entry.getTheme();
  entry.theme += (theme - entry.theme) * (1 - Math.exp(-dt * 7.2));
}

function loop(now) {
  raf = 0;
  const dt = clamp((now - lastFrame) / 1000, 0, 0.05);
  lastFrame = now;
  let busy = false;
  entries.forEach((entry) => {
    if (!entry.awake && entry.energy <= 0) return;
    step(entry, now, dt);
    render(entry);
    if (entry.awake || entry.energy > 0) busy = true;
  });
  if (busy) raf = requestAnimationFrame(loop);
}

function wakeLoop() {
  if (raf || reducedMotion.matches) return;
  lastFrame = performance.now();
  raf = requestAnimationFrame(loop);
}

function setAwake(entry, awake, now = performance.now()) {
  if (entry.awake === awake) return;
  entry.awake = awake;
  if (reducedMotion.matches) {
    // A still sheen, no motion
    entry.energy = awake ? 1 : 0;
    entry.reveal = 1;
    entry.contacts = [];
    entry.pulse = 0;
    entry.theme = entry.getTheme();
    entry.pointer = { x: entry.width / 2, y: entry.height / 2 };
    render(entry);
    return;
  }
  if (awake) {
    if (entry.energy <= 0) {
      reset(entry);
      entry.theme = entry.getTheme();
      entry.origin = { ...entry.target };
      entry.pointer = { ...entry.target };
      entry.wokeAt = now;
    }
  } else if (entry.energy <= 0) {
    // Released before the first frame: nothing to fade
    reset(entry);
    return;
  }
  entry.ramp = { from: entry.energy, to: awake ? 1 : 0, start: now, ms: awake ? ENTER_MS : LEAVE_MS };
  wakeLoop();
}

/**
 * Makes `el` a liquid glass pill. `glass: true` also casts the clear glass itself,
 * for pills that are not already drawn into the hero backdrop.
 */
export function attachLiquidGlass(el, { primary = false, glass = false, getTheme = () => 0 } = {}) {
  if (!el || !getShared().gl) {
    el?.classList.add('has-no-webgl');
    return null;
  }

  const layer = document.createElement('span');
  layer.className = `touch-field${glass ? ' has-glass' : ''}`;
  layer.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  layer.appendChild(canvas);
  el.prepend(layer);
  el.classList.add('is-liquid-glass');

  const entry = {
    el,
    canvas,
    ctx: canvas.getContext('2d'),
    primary,
    hasGlass: glass,
    getTheme,
    width: 0,
    height: 0,
    awake: false,
    time: 0,
    seed: entries.size * 3.7 + 1,
    theme: getTheme(),
    wokeAt: 0,
    lastContact: 0,
    origin: { x: 0, y: 0 },
    pointer: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
  };
  reset(entry);
  entries.add(entry);

  // Local position in unscaled px, and whether it is on the glass (hit areas may be larger)
  const track = (e) => {
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / Math.max(1, r.width)) * entry.width;
    const y = ((e.clientY - r.top) / Math.max(1, r.height)) * entry.height;
    entry.target = { x: clamp(x, 0, entry.width), y: clamp(y, 0, entry.height) };
    return x >= 0 && y >= 0 && x <= entry.width && y <= entry.height;
  };

  const onMove = (e) => {
    const before = entry.target;
    const inside = track(e);
    if (e.pointerType === 'touch') return;
    entry.releaseAt = 0;
    const wasAwake = entry.awake;
    setAwake(entry, inside);
    if (reducedMotion.matches || !inside) return;
    const travel = Math.hypot(entry.target.x - before.x, entry.target.y - before.y);
    if (!wasAwake) addContact(entry, entry.target.x, entry.target.y, 0.7);
    else if (travel > 0.5 && entry.time - entry.lastContact > MOVE_CONTACT_GAP) {
      addContact(entry, entry.target.x, entry.target.y, clamp(travel / 24, 0.2, 0.6));
    }
  };
  const onDown = (e) => {
    if (!track(e) && e.pointerType !== 'touch') return;
    entry.releaseAt = 0;
    setAwake(entry, true);
    if (reducedMotion.matches) return;
    entry.pulse = 1;
    addContact(entry, entry.target.x, entry.target.y, 1.6);
  };
  const onRelease = (e) => {
    if (e.pointerType !== 'touch') return;
    if (reducedMotion.matches) setAwake(entry, false);
    else if (entry.awake && !entry.releaseAt) entry.releaseAt = performance.now() + TAP_HOLD_MS;
  };
  const onLeave = (e) => {
    if (e.pointerType === 'touch') onRelease(e);
    else setAwake(entry, false);
  };

  const listeners = {
    pointerenter: onMove,
    pointermove: onMove,
    pointerdown: onDown,
    pointerup: onRelease,
    pointercancel: onRelease,
    pointerleave: onLeave,
  };
  Object.entries(listeners).forEach(([type, fn]) => el.addEventListener(type, fn, { passive: true }));

  // Layout size, untouched by press and hover transforms
  const measure = () => {
    const style = getComputedStyle(el);
    const width = parseFloat(style.width) || 0;
    const height = parseFloat(style.height) || 0;
    if (width === entry.width && height === entry.height && entry.dpr === window.devicePixelRatio) return;
    entry.dpr = window.devicePixelRatio;
    entry.width = width;
    entry.height = height;
    render(entry);
  };
  const ro = new ResizeObserver(measure);
  ro.observe(el, { box: 'border-box' });
  window.addEventListener('resize', measure);
  measure();

  return {
    getState: () => ({
      label: el.textContent.trim().replace(/\s+/g, ' ') || el.getAttribute('aria-label'),
      uTouchEnergy: entry.energy,
      uPulse: entry.pulse,
      looping: raf !== 0,
    }),
    dispose() {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      Object.entries(listeners).forEach(([type, fn]) => el.removeEventListener(type, fn));
      entries.delete(entry);
      layer.remove();
    },
  };
}
