import { createGlassMaterial } from './glassPills.js';

/**
 * Glass-bubble hover for every glass pill on the site.
 *
 * Under the pointer a pill swells like a clear bubble (liquidGlass.css). This module wakes it
 * and rolls the dome highlight after the pointer. The loop runs only while a hovered highlight
 * is still catching up, and stops on leave.
 */

const FOLLOW_RATE = 14; // per second, how quickly the highlight catches the pointer
const SETTLED = 0.002;
const CAST_PAD = 8; // matches .glass-cast
const MAX_DPR = 2;

const clamp01 = (v) => Math.max(0, Math.min(1, v));

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const casts = new Set();
let shared = null;

// One offscreen context casts the clear glass for pills outside the hero backdrop
function getShared() {
  if (shared) return shared;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  shared = { gl, canvas };
  if (!gl) return shared;
  shared.glass = createGlassMaterial(gl, { overlay: true });
  canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  canvas.addEventListener('webglcontextrestored', () => {
    shared.glass = createGlassMaterial(gl, { overlay: true });
    casts.forEach((cast) => cast.draw());
  });
  return shared;
}

function createLayer(className) {
  const layer = document.createElement('span');
  layer.className = `glass-layer ${className}`;
  layer.setAttribute('aria-hidden', 'true');
  return layer;
}

/** The resting glass itself, drawn once per size into a canvas behind the label. */
function createCast(el, primary) {
  const { gl, canvas: source, glass } = getShared();
  if (!gl) {
    el.classList.add('has-no-webgl');
    return null;
  }
  const layer = createLayer('glass-cast');
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  layer.appendChild(canvas);
  el.prepend(layer);

  let width = 0;
  let height = 0;
  let ratio = 0;

  const draw = () => {
    if (gl.isContextLost() || width < 2 || height < 2) return;
    const dpr = Math.min(MAX_DPR, ratio);
    const w = Math.round((width + CAST_PAD * 2) * dpr);
    const h = Math.round((height + CAST_PAD * 2) * dpr);
    canvas.width = w;
    canvas.height = h;
    if (source.width < w) source.width = w;
    if (source.height < h) source.height = h;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    shared.glass.begin({ width: width + CAST_PAD * 2, height: height + CAST_PAD * 2, dpr, theme: 0 });
    shared.glass.pill({
      cx: CAST_PAD + width / 2,
      cy: CAST_PAD + height / 2,
      hw: width / 2,
      hh: height / 2,
      primary,
    });
    ctx.drawImage(source, 0, source.height - h, w, h, 0, 0, w, h);
  };

  // Layout size, untouched by the swell
  const measure = () => {
    const style = getComputedStyle(el);
    const nextWidth = parseFloat(style.width) || 0;
    const nextHeight = parseFloat(style.height) || 0;
    const nextRatio = window.devicePixelRatio || 1;
    if (nextWidth === width && nextHeight === height && nextRatio === ratio) return;
    width = nextWidth;
    height = nextHeight;
    ratio = nextRatio;
    draw();
  };
  const ro = new ResizeObserver(measure);
  ro.observe(el, { box: 'border-box' });
  window.addEventListener('resize', measure);
  measure();

  const cast = {
    draw,
    dispose() {
      ro.disconnect();
      window.removeEventListener('resize', measure);
      casts.delete(cast);
      layer.remove();
    },
  };
  casts.add(cast);
  return cast;
}

/**
 * Makes `el` a glass bubble. `glass: true` also casts the clear glass itself,
 * for pills that are not already drawn into the hero backdrop.
 */
export function attachLiquidGlass(el, { primary = false, glass = false } = {}) {
  if (!el) return null;

  const bubble = createLayer('glass-bubble');
  el.prepend(bubble);
  const cast = glass ? createCast(el, primary) : null;
  el.classList.add('is-liquid-glass');

  let raf = 0;
  let lastFrame = 0;
  const target = { x: 0.5, y: 0.5 };
  const light = { x: 0.5, y: 0.5 };

  const place = () => {
    bubble.style.setProperty('--mx', light.x.toFixed(4));
    bubble.style.setProperty('--my', light.y.toFixed(4));
  };

  const follow = (now) => {
    const ease = 1 - Math.exp(-Math.min(0.05, (now - lastFrame) / 1000) * FOLLOW_RATE);
    lastFrame = now;
    light.x += (target.x - light.x) * ease;
    light.y += (target.y - light.y) * ease;
    place();
    const settled = Math.abs(target.x - light.x) < SETTLED && Math.abs(target.y - light.y) < SETTLED;
    raf = settled ? 0 : requestAnimationFrame(follow);
  };

  const stop = () => {
    cancelAnimationFrame(raf);
    raf = 0;
  };

  const onMove = (e) => {
    const woke = !el.classList.contains('is-awake');
    el.classList.add('is-awake');
    if (reducedMotion.matches) return;
    const r = el.getBoundingClientRect();
    target.x = clamp01((e.clientX - r.left) / Math.max(1, r.width));
    target.y = clamp01((e.clientY - r.top) / Math.max(1, r.height));
    if (woke) {
      Object.assign(light, target);
      place();
    } else if (!raf) {
      lastFrame = performance.now();
      raf = requestAnimationFrame(follow);
    }
  };
  const onLeave = () => {
    stop();
    el.classList.remove('is-awake');
  };

  const listeners = {
    pointerenter: onMove,
    pointermove: onMove,
    pointerleave: onLeave,
    pointercancel: onLeave,
  };
  Object.entries(listeners).forEach(([type, fn]) => el.addEventListener(type, fn, { passive: true }));

  return {
    getState: () => ({
      label: el.textContent.trim().replace(/\s+/g, ' ') || el.getAttribute('aria-label'),
      awake: el.classList.contains('is-awake'),
      looping: raf !== 0,
    }),
    dispose() {
      stop();
      Object.entries(listeners).forEach(([type, fn]) => el.removeEventListener(type, fn));
      cast?.dispose();
      bubble.remove();
      el.classList.remove('is-liquid-glass', 'is-awake');
    },
  };
}
