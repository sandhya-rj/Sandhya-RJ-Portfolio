import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from '../../../public/vendor/CSS3DRenderer.js';
import { createSatinInfinityDome } from './scene/satinDome.js';
import { buildStudioEnvironment } from './scene/studioEnv.js';
import { buildIMacDeskScene, SCREEN_SPEC, IMAC_FACE } from './scene/imacDesk.js';
import { createBlueMacOS } from './os/blueMacOS.js';
import { attachLiquidGlass } from '../hero/liquidGlassButton.js';

const MOBILE_BREAKPOINT = 900;
const isMobileViewport = () => window.innerWidth < MOBILE_BREAKPOINT;

const BASE_IDLE_OFFSET = new THREE.Vector3(-2.60, 1.26, 3.12);
const BASE_IDLE_TARGET = new THREE.Vector3(0, 0.90, 0);

const SCREEN_Z = -0.04 + SCREEN_SPEC.frontZ;

// Focused view: the display fills ~87% of the viewport height, with a slim strip above the iMac for the HUD.
const FOCUS_HEIGHT = 0.865;
const FOCUS_MAX_WIDTH = 0.97;
const FOCUS_HUD_STRIP = 0.041;

/** Nearest integer CSS px that also lands on (or closest to) a whole device pixel. */
function snapToDevicePixel(value) {
  const dpr = window.devicePixelRatio || 1;
  const base = Math.round(value);
  let best = base;
  let bestErr = Infinity;
  for (const offset of [0, -1, 1, -2, 2]) {
    const device = (base + offset) * dpr;
    const err = Math.abs(device - Math.round(device));
    if (err < bestErr - 1e-4) {
      best = base + offset;
      bestErr = err;
    }
  }
  return best;
}

/** Integer-pixel 16:9 box the focused display occupies in a given viewport. */
function computeFocusRect(vw, vh) {
  const unit = Math.max(8, Math.min(Math.round((vh * FOCUS_HEIGHT) / 9), Math.floor((vw * FOCUS_MAX_WIDTH) / 16)));
  const width = unit * 16;
  const height = unit * 9;
  const bezelTop = height * IMAC_FACE.top;
  const bezelBottom = height * IMAC_FACE.bottom;
  const spare = vh - height - bezelTop - bezelBottom;
  const above = Math.max(spare * 0.5, Math.min(spare, vh * FOCUS_HUD_STRIP));
  return {
    left: snapToDevicePixel((vw - width) / 2),
    top: snapToDevicePixel(above + bezelTop),
    width,
    height,
  };
}

function easeQuintInOut(t) {
  return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
}

/**
 * Exact cubic-bezier(0.13, 0.99, 0, 1) solver for monitor hover entry.
 */
function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (t) => ((ax * t + bx) * t + cx) * t;
  const sampleY = (t) => ((ay * t + by) * t + cy) * t;
  const sampleDX = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const dx = sampleDX(t);
      if (Math.abs(dx) < 1e-6) break;
      t -= (sampleX(t) - x) / dx;
      t = Math.max(0, Math.min(1, t));
    }
    return sampleY(t);
  };
}

const easeEnterMonitor = cubicBezier(0.13, 0.99, 0, 1);

const DUR_ENTER_MONITOR = 2.0;
const DUR_LEFT_MONITOR = 1.0;
const DUR_RESETTLE = 1.0; // from the facing view back onto the display
// The enter curve has a long flat tail: past this point the remaining travel is under 0.1px
const ENTER_SETTLED = 1 - 2e-5;

// Resting overview: the camera orbits the desk with the cursor. The focal point leads and the body follows.
const FOCAL_DAMP = 0.05;
const BODY_DAMP = 0.025;
const ORBIT_YAW = 0.16;
const ORBIT_PITCH = 0.06;
const ORBIT_LEAD = 0.12;
// Easing back as the orbit widens keeps the chair casters and desk legs inside the frame
const ORBIT_PULLBACK = 0.08;

// Facing view: the cursor is off the display but the Mac stays front and centre. The camera eases back a
// little and follows the cursor, in fractions of its distance to the display. The body travels further than
// the focal point, which turns the view slightly around the screen.
const FACING_PULLBACK = 0.1;
const FACING_FOCAL = { x: 0.035, y: 0.02 };
const FACING_BODY = { x: 0.11, y: 0.05 };

const softAbs = (v) => Math.sqrt(v * v + 0.01) - 0.1;

// Hover traversal
const LEAVE_DELAY_MS = 150;
const LEAVE_PAD = 10;
const HOVER_FRESH_MS = 250;
const HOLD_RELEASE_PX = 160;
const ARRIVAL_MOVE_PX = 10;

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Per-frame damping factor authored at 60fps, corrected for the real frame time. */
const damp = (factor, dt) => 1 - Math.pow(1 - factor, dt * 60);

export function createWorkstation(stageEl, { onReturnToHero } = {}) {
  const webglMount = stageEl.querySelector('#ws-webgl');
  const cssMount = stageEl.querySelector('#ws-css3d');
  const mobileOsLayer = stageEl.querySelector('#ws-mobile-os');
  const hudEl = stageEl.querySelector('#ws-hud');
  const wakePill = stageEl.querySelector('#ws-wake-pill');
  const introBtn = stageEl.querySelector('#ws-intro-btn');
  const hudClock = stageEl.querySelector('#ws-hud-clock');

  let renderer = null;
  let cssRenderer = null;
  let scene = null;
  let cssScene = null;
  let camera = null;
  let satinDome = null;
  let chair = null;
  let updateProps = null;
  let macOS = null;
  let screenObj = null;
  let screenEl = null;
  let docked = false;
  let lastDpr = window.devicePixelRatio || 1;
  let pmremEnv = null;

  let mounted = false;
  let disposed = false;
  let running = false;
  let raf = 0;
  let clockTimer = 0;
  let hudGlass = [];
  let mobileCrossfadeTimer = null;

  let state = 'monitor'; // 'idle' is the desk overview, 'monitor' faces the Mac
  let facing = false; // in 'monitor': the cursor is off the display, so the camera follows it instead of docking
  let macMountedInMobile = false;
  let hudVisible = false;
  let stageActive = false;

  let transitioning = false;
  let transElapsed = 0;
  let transDur = DUR_LEFT_MONITOR;
  let transEase = easeQuintInOut;

  let activePose = null;
  const curPos = new THREE.Vector3();
  const curTarget = new THREE.Vector3();
  const startPos = new THREE.Vector3();
  const startTarget = new THREE.Vector3();
  const startChairPos = new THREE.Vector3();
  let startChairRotY = 0;

  const diveStartPos = new THREE.Vector3();
  const diveStartTarget = new THREE.Vector3();
  const diveStartChairPos = new THREE.Vector3();
  let diveStartChairRotY = 0;

  // Cursor position for overview camera parallax and hover traversal
  const mouse = {
    x: window.innerWidth * 0.5,
    y: window.innerHeight * 0.5,
    seen: false,
    hovers: false, // the last pointer was a mouse or pen, not a finger
    movedAt: 0,
  };

  const hover = {
    outsideSince: 0, // when the cursor left the focused display, 0 while it is inside
    pressed: false, // a press that began on the display (window drag, selection, slider) locks focus
    hold: null, // focus requested by a control outside the display: cursor position at that moment
    suspended: false, // Escape pulled back while the cursor was still on the display
    arrival: null, // where the cursor rested on landing: it drives nothing until it moves away from there
  };
  let enterFocused = false; // the Hero control in use opens an app, so the entry lands on the display

  // Damped, normalized cursor offsets (focal point, camera body)
  const focal = { x: 0, y: 0 };
  const body = { x: 0, y: 0 };
  let landedAt = 0; // the overview drift starts from rest at each landing
  const livePos = new THREE.Vector3();
  const liveTarget = new THREE.Vector3();
  const orbit = new THREE.Spherical();

  const startTime = performance.now();
  let lastFrame = startTime;

  const corners = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ];

  const updateHudClock = () => {
    if (!hudClock) return;
    hudClock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  function computeHeroLockPose(aspect) {
    const safeAspect = Math.max(0.38, Math.min(2.6, aspect || 1.6));
    const vFov = THREE.MathUtils.degToRad(camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * safeAspect);

    const distV = (SCREEN_SPEC.height * 0.5) / Math.tan(vFov / 2);
    const distH = (SCREEN_SPEC.width * 0.5) / Math.tan(hFov / 2);
    const dist = Math.max(0.28, Math.min(distV, distH) * 0.985);
    const targetY = SCREEN_SPEC.centerY;

    return {
      pos: new THREE.Vector3(0, targetY, SCREEN_Z + dist),
      target: new THREE.Vector3(0, targetY, SCREEN_Z),
      chairPos: new THREE.Vector3(1.25, 0, 2.0),
      chairRotY: -0.78,
    };
  }

  function computeCameraPose(viewState, aspect) {
    const safeAspect = Math.max(0.38, Math.min(2.6, aspect || 1.6));
    const vFov = THREE.MathUtils.degToRad(camera.fov);

    if (viewState === 'idle') {
      const widthScale = safeAspect < 1.45 ? Math.min(2.55, 1.45 / safeAspect) : 1.0;
      const heightBoost = safeAspect < 0.8 ? 1.08 : 1.0;
      const scale = widthScale * heightBoost;
      const offset = BASE_IDLE_OFFSET.clone().multiplyScalar(scale);
      const target = BASE_IDLE_TARGET.clone();
      if (safeAspect < 0.85) target.y = 0.82;
      return {
        pos: target.clone().add(offset),
        target,
        chairPos: new THREE.Vector3(0.08, 0, 0.88),
        chairRotY: 0.14,
      };
    }

    // Exact frustum framing: solve the distance and offset that project the display onto the focus rect
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = computeFocusRect(vw, vh);
    const unitsPerPx = SCREEN_SPEC.height / rect.height;
    const dist = (vh * unitsPerPx) / (2 * Math.tan(vFov / 2));
    const x = (vw * 0.5 - (rect.left + rect.width * 0.5)) * unitsPerPx;
    const y = SCREEN_SPEC.centerY + (rect.top + rect.height * 0.5 - vh * 0.5) * unitsPerPx;
    return {
      pos: new THREE.Vector3(x, y, SCREEN_Z + dist),
      target: new THREE.Vector3(x, y, SCREEN_Z),
      chairPos: new THREE.Vector3(1.25, 0, 2.0),
      chairRotY: -0.78,
    };
  }

  function getScreenViewportRect() {
    if (!camera) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      return {
        x: 0,
        y: 0,
        width: w,
        height: h,
        quad: [
          { x: 0, y: 0 },
          { x: w, y: 0 },
          { x: w, y: h },
          { x: 0, y: h },
        ],
      };
    }
    camera.updateMatrixWorld();
    const hw = SCREEN_SPEC.width * 0.5;
    const hh = SCREEN_SPEC.height * 0.5;
    const cy = SCREEN_SPEC.centerY;

    corners[0].set(-hw, cy + hh, SCREEN_Z); // TL
    corners[1].set(hw, cy + hh, SCREEN_Z);  // TR
    corners[2].set(hw, cy - hh, SCREEN_Z);  // BR
    corners[3].set(-hw, cy - hh, SCREEN_Z); // BL

    const w = window.innerWidth;
    const h = window.innerHeight;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    const quad = [];

    for (let i = 0; i < 4; i++) {
      corners[i].project(camera);
      const sx = (corners[i].x * 0.5 + 0.5) * w;
      const sy = (-corners[i].y * 0.5 + 0.5) * h;
      quad.push({ x: sx, y: sy });
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }

    return {
      x: minX,
      y: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
      quad,
    };
  }

  /** True when the point is on the display as currently projected, perspective included. */
  function isPointOnDisplay(clientX, clientY) {
    const { quad } = getScreenViewportRect();
    return quad.every((a, i) => {
      const b = quad[(i + 1) % 4];
      return (b.x - a.x) * (clientY - a.y) - (b.y - a.y) * (clientX - a.x) >= 0;
    });
  }

  /** True when the point is on the display at its focused size, whatever the camera is doing. */
  function isPointInFocusRect(clientX, clientY, pad = 0) {
    const r = computeFocusRect(window.innerWidth, window.innerHeight);
    return (
      clientX >= r.left - pad &&
      clientX <= r.left + r.width + pad &&
      clientY >= r.top - pad &&
      clientY <= r.top + r.height + pad
    );
  }

  function isPointInsideScreen(clientX, clientY, pad = 18) {
    const r = getScreenViewportRect();
    return (
      clientX >= r.x - pad &&
      clientX <= r.x + r.width + pad &&
      clientY >= r.y - pad &&
      clientY <= r.y + r.height + pad
    );
  }

  /** Size the OS to the focused pixel box, so the focused view is a 1:1 projection in 3D and 2D alike. */
  function layoutScreen() {
    const { width, height } = computeFocusRect(window.innerWidth, window.innerHeight);
    screenEl.style.width = `${width}px`;
    screenEl.style.height = `${height}px`;
    const screenScale = SCREEN_SPEC.width / width;
    screenObj.scale.set(screenScale, screenScale, screenScale);
    macOS.setDisplayScale(macMountedInMobile ? 1 : width / SCREEN_SPEC.cssWidth);
  }

  /**
   * Settled focus renders the OS as plain 2D at integer pixels; any camera motion renders it through CSS3D.
   * Only styles change: the DOM tree stays put, so embedded apps never reload.
   */
  function syncDock() {
    const next = stageActive && state === 'monitor' && !facing && !transitioning && !macMountedInMobile && !isMobileViewport();
    if (next) {
      camera.position.copy(curPos);
      camera.lookAt(curTarget);
      const r = getScreenViewportRect();
      screenEl.style.left = `${Math.round(r.x)}px`;
      screenEl.style.top = `${Math.round(r.y)}px`;
    } else if (docked) {
      screenEl.style.left = '';
      screenEl.style.top = '';
    }
    docked = next;
    cssMount.classList.toggle('is-docked', docked);
  }

  function mountMacInMobile() {
    if (macMountedInMobile || !mobileOsLayer || !macOS) return;
    macMountedInMobile = true;
    macOS.element.style.position = 'relative';
    macOS.element.style.transform = '';
    macOS.element.style.pointerEvents = 'auto';
    macOS.element.style.width = '100%';
    macOS.element.style.height = '100%';
    macOS.setDisplayScale(1);
    macOS.setMobileMode(true);
    mobileOsLayer.appendChild(macOS.element);
    mobileOsLayer.classList.add('is-active');
    mobileOsLayer.setAttribute('aria-hidden', 'false');
  }

  function mountMacIn3D() {
    if (!macMountedInMobile || !mobileOsLayer || !macOS) return;
    macMountedInMobile = false;
    mobileOsLayer.classList.remove('is-active');
    mobileOsLayer.setAttribute('aria-hidden', 'true');
    macOS.setMobileMode(false);
    macOS.element.style.position = '';
    macOS.element.style.width = '';
    macOS.element.style.height = '';
    screenEl.appendChild(macOS.element);
    layoutScreen();
  }

  function updateUI() {
    if (!mounted) return;
    const isIdle = state === 'idle';
    const showMobileOS = isMobileViewport() && state === 'monitor';

    hudEl?.classList.toggle('is-visible', hudVisible && !showMobileOS);
    hudEl?.classList.toggle('is-focused', state === 'monitor');
    wakePill?.classList.toggle('is-hidden', !isIdle || !hudVisible);

    const enable3DMacPointer = stageActive && !isIdle && !macMountedInMobile;
    cssRenderer.domElement.style.pointerEvents = enable3DMacPointer ? 'auto' : 'none';
    screenEl.style.pointerEvents = enable3DMacPointer ? 'auto' : 'none';
    if (!macMountedInMobile) {
      macOS.element.style.pointerEvents = enable3DMacPointer ? 'auto' : 'none';
    }
  }

  function syncMobileMount(instant = false) {
    if (mobileCrossfadeTimer) {
      clearTimeout(mobileCrossfadeTimer);
      mobileCrossfadeTimer = null;
    }

    const shouldUseMobileOverlay = stageActive && isMobileViewport() && state === 'monitor';
    if (shouldUseMobileOverlay) {
      if (instant) {
        mountMacInMobile();
        updateUI();
      } else {
        mobileCrossfadeTimer = setTimeout(() => {
          if (stageActive && isMobileViewport() && state === 'monitor') {
            mountMacInMobile();
            updateUI();
          }
        }, 620);
      }
    } else {
      mountMacIn3D();
      updateUI();
    }
  }

  function renderOnce(elapsedSec = (performance.now() - startTime) * 0.001) {
    if (!renderer || !scene || !camera) return;
    camera.position.copy(curPos);
    camera.lookAt(curTarget);
    satinDome?.updateAndRender(renderer, elapsedSec);
    renderer.render(scene, camera);
    if (!macMountedInMobile && !docked) cssRenderer.render(cssScene, camera);
  }

  function transitionTo(nextState, instant = false) {
    if (!mounted) return;
    if (nextState !== 'idle' && nextState !== 'monitor') return;
    if (!instant && state === nextState) return;

    state = nextState;
    facing = false;
    activePose = computeCameraPose(state, window.innerWidth / window.innerHeight);

    if (instant) {
      transitioning = false;
      curPos.copy(activePose.pos);
      curTarget.copy(activePose.target);
      focal.x = focal.y = body.x = body.y = 0;
      chair.position.copy(activePose.chairPos);
      chair.rotation.y = activePose.chairRotY;
      syncMobileMount(true);
      syncDock();
      updateUI();
      renderOnce();
      return;
    }

    syncMobileMount(false);
    updateUI();
    if (nextState === 'monitor') glide(DUR_ENTER_MONITOR, easeEnterMonitor);
    else glide(DUR_LEFT_MONITOR, easeQuintInOut);
  }

  /** Interruptible: always starts from the exact current camera & chair state. */
  function glide(duration, ease) {
    transitioning = true;
    transElapsed = 0;
    transDur = duration;
    transEase = ease;
    startPos.copy(curPos);
    startTarget.copy(curTarget);
    startChairPos.copy(chair.position);
    startChairRotY = chair.rotation.y;
    if (docked) {
      // Hand back to CSS3D on this same frame, before the camera moves
      syncDock();
      renderOnce();
    }
  }

  /** Between the docked display and the cursor-following view of it. Neither one leaves the Mac. */
  function setFacing(next) {
    if (state !== 'monitor' || facing === next) return;
    facing = next;
    if (facing) glide(DUR_LEFT_MONITOR, easeQuintInOut);
    else glide(DUR_RESETTLE, easeEnterMonitor);
  }

  function isEventOverMonitor(e) {
    if (e.target && e.target.closest && e.target.closest('.macos')) return true;
    return isPointInsideScreen(e.clientX, e.clientY, 12);
  }

  /** Bezel included, so near-miss clicks around the display never pull the camera back. */
  function isEventOverIMac(e) {
    return isEventOverMonitor(e) || isPointInsideScreen(e.clientX, e.clientY, getScreenViewportRect().width * 0.035);
  }

  function resetHover() {
    hover.outsideSince = 0;
    hover.pressed = false;
    hover.hold = null;
    hover.suspended = false;
    hover.arrival = null;
  }

  /** Focus requested away from the display: stay docked until the cursor visits it or clearly roams off. */
  function focusAndHold() {
    if (!stageActive || isMobileViewport()) return;
    hover.outsideSince = 0;
    hover.suspended = false;
    hover.hold = { x: mouse.x, y: mouse.y };
    setFacing(false);
    transitionTo('monitor');
  }

  /**
   * Hover traversal, driven only by real cursor coordinates. Reaching the display focuses it, and leaving it
   * only lets the camera follow the cursor: the way back to the overview is a click outside or Escape.
   * Embedded apps swallow pointer events, and a silent pointer keeps its last known position on the display,
   * so hovering them never reads as leaving.
   */
  function updateHover(now) {
    if (!mouse.seen || !mouse.hovers || isMobileViewport()) return;

    if (hover.arrival) {
      if (Math.hypot(mouse.x - hover.arrival.x, mouse.y - hover.arrival.y) <= ARRIVAL_MOVE_PX) return;
      hover.arrival = null;
    }

    if (state === 'monitor') {
      if (hover.pressed || isPointInFocusRect(mouse.x, mouse.y, facing ? 0 : LEAVE_PAD)) {
        hover.outsideSince = 0;
        if (!hover.pressed) hover.hold = null;
        setFacing(false);
        return;
      }
      if (facing) return;
      if (hover.hold) {
        if (Math.hypot(mouse.x - hover.hold.x, mouse.y - hover.hold.y) < HOLD_RELEASE_PX) return;
        hover.hold = null;
      }
      if (!hover.outsideSince) hover.outsideSince = now;
      else if (now - hover.outsideSince >= LEAVE_DELAY_MS) {
        hover.outsideSince = 0;
        setFacing(true);
      }
      return;
    }

    // The display can drift under a resting cursor, so only a moving one focuses it. A glide out always finishes.
    if (transitioning || now - mouse.movedAt > HOVER_FRESH_MS) return;
    const onDisplay = isPointOnDisplay(mouse.x, mouse.y);
    if (!onDisplay) hover.suspended = false;
    else if (!hover.suspended) transitionTo('monitor');
  }

  // Parallax + hover traversal + fluid satin pointer feed
  const onPointerMove = (e) => {
    satinDome?.setPointerClient(e.clientX, e.clientY, false);

    mouse.hovers = e.pointerType !== 'touch';
    if (!mouse.hovers) return;

    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.seen = true;
    mouse.movedAt = performance.now();
    if (!e.buttons) hover.pressed = false;
  };

  // Crossing straight into an embedded app reports this and then no further moves
  const onScreenPointerOver = (e) => {
    if (e.target.tagName === 'IFRAME') onPointerMove(e);
  };

  // Capture phase: some controls inside the OS stop propagation
  const onPressStart = (e) => {
    mouse.hovers = e.pointerType !== 'touch';
    hover.pressed = mouse.hovers && screenEl.contains(e.target);
  };

  // Capture phase, so this is known before the Hero control starts the entry flight
  const onEntryClick = (e) => {
    if (!stageActive) enterFocused = Boolean(e.target.closest?.('[data-nav="projects"]'));
  };

  const onPressEnd = () => {
    hover.pressed = false;
  };

  const onPointerLeave = (e) => {
    if (!e.relatedTarget) {
      satinDome?.clearPointer();
    }
  };

  const onTouchStart = (e) => {
    if (e.touches && e.touches[0]) {
      satinDome?.setPointerClient(e.touches[0].clientX, e.touches[0].clientY, true);
    }
  };

  const onTouchMove = (e) => {
    if (e.touches && e.touches[0]) {
      satinDome?.setPointerClient(e.touches[0].clientX, e.touches[0].clientY, false);
    }
  };

  const onTouchEnd = () => {
    satinDome?.clearPointer();
  };

  // A click on the display focuses it, a click anywhere outside the iMac returns to the overview
  const onPointerDown = (e) => {
    if (!stageActive) return;
    if (
      e.target.closest('#ws-hud') ||
      e.target.closest('#ws-mobile-os') ||
      e.target.closest('.macos__win, input, textarea, select, [contenteditable]')
    ) {
      return;
    }

    const overScreen = isEventOverMonitor(e);

    if (isMobileViewport()) {
      if (state === 'idle') transitionTo('monitor');
      else if (state === 'monitor' && !overScreen) transitionTo('idle');
      return;
    }

    if (overScreen) transitionTo('monitor');
    else if (state === 'monitor' && !isEventOverIMac(e)) transitionTo('idle');
  };

  const onKeyDown = (e) => {
    if (!stageActive) return;
    const active = document.activeElement;
    const target = e.target;
    const inEditable =
      (active && active.matches?.('input, textarea, select, [contenteditable]')) ||
      (target && target.closest?.('input, textarea, select, [contenteditable]'));
    if (inEditable) {
      if (e.key === 'Escape') active?.blur?.();
      return;
    }
    if (e.key === 'Escape' && state === 'monitor') {
      hover.suspended = true;
      transitionTo('idle');
    }
  };

  /** Cursor tracking runs in every view, so a glide always lands on a pose that is already in motion. */
  function updateLivePose(dt, elapsed) {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const tracking = mouse.seen && !hover.arrival;
    const mx = tracking ? mouse.x - w * 0.5 : 0;
    const my = tracking ? h * 0.5 - mouse.y : 0;

    const mobile = isMobileViewport();
    const wantX = mobile ? 0 : mx / (w * 0.5);
    const wantY = mobile ? 0 : my / (h * 0.5);
    const kFocal = damp(FOCAL_DAMP, dt);
    const kBody = damp(BODY_DAMP, dt);
    focal.x += (wantX - focal.x) * kFocal;
    focal.y += (wantY - focal.y) * kFocal;
    body.x += (wantX - body.x) * kBody;
    body.y += (wantY - body.y) * kBody;

    livePos.copy(activePose.pos);
    liveTarget.copy(activePose.target);
    if (state === 'idle') {
      // Gentle drift + cursor orbit, in fractions of the full cursor range
      const drift = elapsed - landedAt;
      const yaw = body.x + Math.sin(0.08 * drift) * (mobile ? 0.18 : 0.3);
      const pitch = body.y + Math.sin(0.22 * drift) * 0.2;
      orbit.setFromVector3(livePos.sub(liveTarget));
      orbit.theta += yaw * ORBIT_YAW;
      orbit.phi -= pitch * ORBIT_PITCH;
      orbit.radius *= 1 + (softAbs(yaw) + softAbs(pitch)) * ORBIT_PULLBACK;
      liveTarget.x += Math.cos(orbit.theta) * focal.x * ORBIT_LEAD;
      liveTarget.z -= Math.sin(orbit.theta) * focal.x * ORBIT_LEAD;
      livePos.setFromSpherical(orbit).add(liveTarget);
    } else if (facing) {
      const dist = livePos.z - liveTarget.z;
      livePos.z += FACING_PULLBACK * dist; // always leaves some room around the iMac to click
      if (!reducedMotion.matches) {
        livePos.x += body.x * FACING_BODY.x * dist;
        livePos.y += body.y * FACING_BODY.y * dist;
        liveTarget.x += focal.x * FACING_FOCAL.x * dist;
        liveTarget.y += focal.y * FACING_FOCAL.y * dist;
      }
    }
  }

  function tick(now) {
    if (!running || disposed) return;
    raf = requestAnimationFrame(tick);

    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    const elapsed = (now - startTime) * 0.001;

    updateProps(elapsed);
    if ((window.devicePixelRatio || 1) !== lastDpr) resize();

    if (stageActive) {
      updateHover(performance.now());
      updateLivePose(dt, elapsed);

      if (transitioning) {
        transElapsed += dt;
        const p = Math.min(1, transElapsed / Math.max(0.05, transDur));
        let e = transEase(p);
        if (p >= 1 || (state === 'monitor' && e >= ENTER_SETTLED)) {
          e = 1;
          transitioning = false;
        }
        curPos.lerpVectors(startPos, livePos, e);
        curTarget.lerpVectors(startTarget, liveTarget, e);
        chair.position.lerpVectors(startChairPos, activePose.chairPos, e);
        chair.rotation.y = startChairRotY + (activePose.chairRotY - startChairRotY) * e;
        if (!transitioning) syncDock();
      } else {
        curPos.copy(livePos);
        curTarget.copy(liveTarget);
      }
      renderOnce(elapsed);
    }
  }

  function resize(w = window.innerWidth, h = window.innerHeight) {
    if (!mounted) return;
    lastDpr = window.devicePixelRatio || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    cssRenderer.setSize(w, h);
    satinDome?.resize(renderer, w, h);
    layoutScreen();

    activePose = computeCameraPose(state, w / h);
    if (stageActive && !transitioning) {
      updateLivePose(0, (performance.now() - startTime) * 0.001);
      curPos.copy(livePos);
      curTarget.copy(liveTarget);
    }
    syncMobileMount(true);
    syncDock();
    updateUI();
    renderOnce();
  }

  return {
    mount() {
      if (mounted || disposed) return;
      mounted = true;

      updateHudClock();
      clockTimer = setInterval(updateHudClock, 15000);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.00;
      renderer.setClearColor(0x9bc8f0, 1);
      webglMount.appendChild(renderer.domElement);

      cssRenderer = new CSS3DRenderer();
      cssRenderer.setSize(window.innerWidth, window.innerHeight);
      cssRenderer.domElement.style.position = 'absolute';
      cssRenderer.domElement.style.inset = '0';
      cssRenderer.domElement.style.pointerEvents = 'none';
      cssMount.appendChild(cssRenderer.domElement);

      scene = new THREE.Scene();
      cssScene = new THREE.Scene();

      pmremEnv = buildStudioEnvironment(renderer);
      scene.environment = pmremEnv;
      scene.environmentIntensity = 1.12;

      satinDome = createSatinInfinityDome(scene);
      camera = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.05, 60);

      const hemi = new THREE.HemisphereLight(0xf6fbff, 0x7baee0, 1.05);
      hemi.position.set(0, 6, 0);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xffffff, 1.75);
      keyLight.position.set(2.8, 5.6, 3.8);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(2048, 2048);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 14;
      keyLight.shadow.camera.left = -2.8;
      keyLight.shadow.camera.right = 2.8;
      keyLight.shadow.camera.top = 2.8;
      keyLight.shadow.camera.bottom = -2.0;
      keyLight.shadow.bias = -0.0004;
      keyLight.shadow.radius = 8;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0xd8eeff, 1.15);
      rimLight.position.set(-2.2, 3.2, -3.5);
      scene.add(rimLight);

      const fillLight = new THREE.DirectionalLight(0xe4f1ff, 0.55);
      fillLight.position.set(-3.0, 2.0, 2.4);
      scene.add(fillLight);

      ({ chair, updateProps } = buildIMacDeskScene(scene));

      macOS = createBlueMacOS({
        onSwitchToDesk: () => transitionTo('idle'),
        onScreenInteract: () => {
          if (stageActive && state !== 'monitor' && !isMobileViewport()) {
            transitionTo('monitor');
          }
        },
      });

      screenEl = document.createElement('div');
      screenEl.className = 'ws-screen';
      screenEl.appendChild(macOS.element);
      screenObj = new CSS3DObject(screenEl);
      layoutScreen();
      screenObj.position.set(0, SCREEN_SPEC.centerY, SCREEN_Z);
      cssScene.add(screenObj);

      activePose = computeCameraPose(state, window.innerWidth / window.innerHeight);
      const lock = computeHeroLockPose(window.innerWidth / window.innerHeight);
      curPos.copy(lock.pos);
      curTarget.copy(lock.target);
      chair.position.copy(lock.chairPos);
      chair.rotation.y = lock.chairRotY;
      renderOnce();

      hudGlass = [
        attachLiquidGlass(wakePill, { primary: true, glass: true }),
        attachLiquidGlass(introBtn, { glass: true }),
      ].filter(Boolean);

      wakePill?.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isMobileViewport()) transitionTo('monitor');
        else focusAndHold();
      });

      introBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        onReturnToHero?.();
      });

      window.addEventListener('pointermove', onPointerMove, { passive: true });
      document.documentElement.addEventListener('pointerleave', onPointerLeave, { passive: true });
      window.addEventListener('touchstart', onTouchStart, { passive: true });
      window.addEventListener('touchmove', onTouchMove, { passive: true });
      window.addEventListener('touchend', onTouchEnd, { passive: true });
      screenEl.addEventListener('pointerover', onScreenPointerOver, { passive: true });
      window.addEventListener('click', onEntryClick, true);
      window.addEventListener('pointerdown', onPressStart, true);
      window.addEventListener('pointerup', onPressEnd, true);
      window.addEventListener('pointercancel', onPressEnd, true);
      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('keydown', onKeyDown);

      satinDome.resize(renderer, window.innerWidth, window.innerHeight);
      updateUI();
    },

    preparePullback() {
      if (!mounted) return;
      stageActive = false;
      hudVisible = false;
      transitioning = false;
      facing = false;
      mountMacIn3D();
      state = enterFocused || isMobileViewport() ? 'monitor' : 'idle';
      enterFocused = false;
      syncDock();
      activePose = computeCameraPose(state, window.innerWidth / window.innerHeight);
      updateUI();
      this.applyPullbackProgress(0);
    },

    applyPullbackProgress(tRaw) {
      if (!mounted) return { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
      const t = Math.max(0, Math.min(1, tRaw));
      const e = easeQuintInOut(Math.min(1, t / 0.88));
      const aspect = window.innerWidth / window.innerHeight;
      const lock = computeHeroLockPose(aspect);
      const landing = computeCameraPose(state, aspect);

      curPos.lerpVectors(lock.pos, landing.pos, e);
      curTarget.lerpVectors(lock.target, landing.target, e);
      chair.position.lerpVectors(lock.chairPos, landing.chairPos, e);
      chair.rotation.y = lock.chairRotY + (landing.chairRotY - lock.chairRotY) * e;

      const elapsed = (performance.now() - startTime) * 0.001;
      updateProps(elapsed);
      renderOnce(elapsed);
      return getScreenViewportRect();
    },

    prepareDive() {
      if (!mounted) return;
      stageActive = false;
      hudVisible = false;
      mountMacIn3D();
      transitioning = false;
      syncDock();
      diveStartPos.copy(curPos);
      diveStartTarget.copy(curTarget);
      diveStartChairPos.copy(chair.position);
      diveStartChairRotY = chair.rotation.y;
      updateUI();
    },

    applyDiveProgress(tRaw) {
      if (!mounted) return { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
      const t = Math.max(0, Math.min(1, tRaw));
      const e = easeQuintInOut(t);
      const lock = computeHeroLockPose(window.innerWidth / window.innerHeight);

      curPos.lerpVectors(diveStartPos, lock.pos, e);
      curTarget.lerpVectors(diveStartTarget, lock.target, e);
      chair.position.lerpVectors(diveStartChairPos, lock.chairPos, e);
      chair.rotation.y = diveStartChairRotY + (lock.chairRotY - diveStartChairRotY) * e;

      const elapsed = (performance.now() - startTime) * 0.001;
      updateProps(elapsed);
      renderOnce(elapsed);
      return getScreenViewportRect();
    },

    setStageActive(active) {
      stageActive = Boolean(active);
      hudVisible = stageActive;
      facing = false;
      resetHover();
      if (stageActive && mouse.seen) hover.arrival = { x: mouse.x, y: mouse.y };
      if (stageActive) {
        landedAt = (performance.now() - startTime) * 0.001;
        activePose = computeCameraPose(state, window.innerWidth / window.innerHeight);
        focal.x = focal.y = body.x = body.y = 0;
        if (state === 'monitor') {
          curPos.copy(activePose.pos);
          curTarget.copy(activePose.target);
        }
        syncMobileMount(true);
      } else {
        transitioning = false;
        satinDome?.clearPointer();
      }
      syncDock();
      updateUI();
    },

    setHudVisible(visible) {
      hudVisible = Boolean(visible);
      updateUI();
    },

    getScreenViewportRect,
    getHeroLockPose: () => computeHeroLockPose(window.innerWidth / window.innerHeight),
    getSatinUniforms: () => satinDome?.getDebugState() ?? null,
    getCameraDebug: () => ({
      state,
      facing,
      transitioning,
      docked,
      pos: { x: Number(curPos.x.toFixed(4)), y: Number(curPos.y.toFixed(4)), z: Number(curPos.z.toFixed(4)) },
      target: { x: Number(curTarget.x.toFixed(4)), y: Number(curTarget.y.toFixed(4)), z: Number(curTarget.z.toFixed(4)) },
      mouse: { x: Math.round(mouse.x), y: Math.round(mouse.y), seen: mouse.seen },
    }),

    pause() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      macOS?.pause?.();
    },

    resume() {
      if (running || disposed || !mounted) return;
      running = true;
      lastFrame = performance.now();
      raf = requestAnimationFrame(tick);
      macOS?.resume?.();
    },

    isRunning() {
      return running;
    },

    resize,

    setView(viewName, instant = true) {
      transitionTo(viewName, instant);
      return { view: state, mobileMode: macMountedInMobile, openApps: macOS?.getOpenApps() ?? [] };
    },

    getViewState() {
      return state;
    },

    isMobileOSActive() {
      return macMountedInMobile;
    },

    openApp(appId) {
      macOS?.openApp(appId);
      focusAndHold();
      if (!macMountedInMobile) renderOnce();
      return macOS?.getOpenApps() ?? [];
    },

    closeAll() {
      macOS?.closeAll();
      if (!macMountedInMobile) renderOnce();
      return macOS?.getOpenApps() ?? [];
    },

    runTerminal(cmd) {
      macOS?.runTerminal(cmd);
      if (!macMountedInMobile) renderOnce();
      return true;
    },

    getOpenApps() {
      return macOS?.getOpenApps() ?? [];
    },

    dispose() {
      disposed = true;
      this.pause();
      clearInterval(clockTimer);
      hudGlass.forEach((pill) => pill.dispose());
      clearTimeout(mobileCrossfadeTimer);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('click', onEntryClick, true);
      window.removeEventListener('pointerdown', onPressStart, true);
      window.removeEventListener('pointerup', onPressEnd, true);
      window.removeEventListener('pointercancel', onPressEnd, true);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
      satinDome?.dispose();
      macOS?.dispose();
      pmremEnv?.dispose?.();
      renderer?.dispose();
    },
  };
}
