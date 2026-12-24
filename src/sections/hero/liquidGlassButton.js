import { createGlassMaterial } from './glassPills.js';
import { createCrystalPrism } from './crystalPrism.js';

/**
 * Press layer for every glass pill on the site.
 *
 * The glass is clear at rest and on hover. Pressing it sends one prism reflection out from
 * the pressed point. One offscreen WebGL context draws all pills, and each pill owns a small
 * 2D canvas that receives its frame, so the layer moves with its button and never catches
 * the pointer. The loop runs only while a reflection is crossing the glass.
 */

const FLASH_MS = 540;
const STILL_MS = 220; // reduced motion: how long the static glint stays
const GLASS_PAD = 8; // matches .prism-layer.has-glass
const MAX_DPR = 2;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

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
    shared.prism = createCrystalPrism(gl);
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
  const { gl, canvas, prism, glass } = getShared();
  const { width, height, flash } = entry;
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
  if (!flash && !entry.hasGlass) return;

  if (canvas.width < w) canvas.width = w;
  if (canvas.height < h) canvas.height = h;
  gl.viewport(0, 0, w, h);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);

  if (entry.hasGlass) {
    glass.begin({ width: width + pad * 2, height: height + pad * 2, dpr, theme: 0 });
    glass.pill({
      cx: pad + width / 2,
      cy: pad + height / 2,
      hw: width / 2,
      hh: height / 2,
      primary: entry.primary,
      hover: entry.hover,
      press: flash ? flash.rim : 0,
    });
  }
  if (flash) {
    const inset = Math.round(pad * dpr);
    gl.viewport(inset, inset, w - inset * 2, h - inset * 2);
    prism.draw({ ...flash, width, height, dpr, theme: entry.theme });
  }
  entry.ctx.drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, w, h);
}

function step(entry, now, dt) {
  const t = clamp((now - entry.flash.start) / FLASH_MS, 0, 1);
  if (t >= 1) {
    entry.flash = null;
    return;
  }
  const attack = smoothstep(0, 0.06, t);
  entry.flash.travel = 1 - (1 - t) ** 2;
  entry.flash.sweep = attack * (1 - smoothstep(0.45, 0.95, t));
  entry.flash.rim = attack * (1 - smoothstep(0.25, 1, t));
  // The theme button changes the theme under its own reflection
  entry.theme += (entry.getTheme() - entry.theme) * (1 - Math.exp(-dt * 7.2));
}

function loop(now) {
  raf = 0;
  const dt = clamp((now - lastFrame) / 1000, 0, 0.05);
  lastFrame = now;
  let busy = false;
  entries.forEach((entry) => {
    if (!entry.flash) return;
    step(entry, now, dt);
    render(entry);
    if (entry.flash) busy = true;
  });
  if (busy) raf = requestAnimationFrame(loop);
}

function startFlash(entry, origin) {
  entry.theme = entry.getTheme();
  clearTimeout(entry.stillTimer);
  if (reducedMotion.matches) {
    // A still glint on the bevel, no sweep
    entry.flash = { origin, travel: 0, sweep: 0, rim: 1 };
    render(entry);
    entry.stillTimer = setTimeout(() => {
      entry.flash = null;
      render(entry);
    }, STILL_MS);
    return;
  }
  entry.flash = { origin, start: performance.now(), travel: 0, sweep: 0, rim: 0 };
  if (raf) return;
  lastFrame = performance.now();
  raf = requestAnimationFrame(loop);
}

/**
 * Makes `el` a glass pill. `glass: true` also casts the clear glass itself,
 * for pills that are not already drawn into the hero backdrop.
 */
export function attachLiquidGlass(el, { primary = false, glass = false, getTheme = () => 0 } = {}) {
  if (!el || !getShared().gl) {
    el?.classList.add('has-no-webgl');
    return null;
  }

  const layer = document.createElement('span');
  layer.className = `prism-layer${glass ? ' has-glass' : ''}`;
  layer.setAttribute('aria-hidden', 'true');
  const canvas = document.createElement('canvas');
  layer.appendChild(canvas);
  el.prepend(layer);
  el.classList.add('is-liquid-glass');

  const entry = {
    canvas,
    ctx: canvas.getContext('2d'),
    primary,
    hasGlass: glass,
    getTheme,
    width: 0,
    height: 0,
    theme: getTheme(),
    hover: 0,
    flash: null, // { origin, start, travel, sweep, rim } while a reflection is visible
    stillTimer: 0,
  };
  entries.add(entry);
  let pressed = false; // this activation has already flashed

  // Viewport point to unscaled local px. Hit areas may be larger than the glass, so clamp.
  const flashAt = (clientX, clientY) => {
    const r = el.getBoundingClientRect();
    startFlash(entry, {
      x: clamp((clientX - r.left) / Math.max(1, r.width), 0, 1) * entry.width,
      y: clamp((clientY - r.top) / Math.max(1, r.height), 0, 1) * entry.height,
    });
  };
  const flashFrom = (control) => {
    const r = control.getBoundingClientRect();
    flashAt(r.left + r.width / 2, r.top + r.height / 2);
  };

  const onDown = (e) => {
    if (e.button !== 0) return;
    pressed = true;
    flashAt(e.clientX, e.clientY);
  };
  const onKey = (e) => {
    if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
    pressed = true;
    flashFrom(e.target);
  };
  // Assistive tech can click without any press before it
  const onClick = (e) => {
    if (!pressed) flashFrom(e.target.closest('button, a') || el);
    pressed = false;
  };
  // Clear glass only: one redraw with slightly brighter bevel catchlights
  const setHover = (hover) => {
    if (!glass || entry.hover === hover) return;
    entry.hover = hover;
    render(entry);
  };
  // Captured enter and leave events also arrive from the label inside
  const onEnter = (e) => {
    if (e.target === el && e.pointerType !== 'touch') setHover(1);
  };
  const onLeave = (e) => {
    if (e.target === el) setHover(0);
  };

  const listeners = {
    pointerdown: onDown,
    keydown: onKey,
    click: onClick,
    pointerenter: onEnter,
    pointerleave: onLeave,
  };
  // Capture: the pill's own handlers may stop propagation
  const options = { passive: true, capture: true };
  Object.entries(listeners).forEach(([type, fn]) => el.addEventListener(type, fn, options));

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
      flashing: entry.flash !== null,
      looping: raf !== 0,
    }),
    dispose() {
      ro.disconnect();
      clearTimeout(entry.stillTimer);
      window.removeEventListener('resize', measure);
      Object.entries(listeners).forEach(([type, fn]) => el.removeEventListener(type, fn, options));
      entries.delete(entry);
      layer.remove();
    },
  };
}
