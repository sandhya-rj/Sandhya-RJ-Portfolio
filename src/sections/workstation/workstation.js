import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from '../../../public/vendor/CSS3DRenderer.js';
import { createSatinInfinityDome } from './scene/satinDome.js';
import { buildStudioEnvironment } from './scene/studioEnv.js';
import { buildIMacDeskScene, SCREEN_SPEC, IMAC_FACE } from './scene/imacDesk.js';
import { createBlueMacOS } from './os/blueMacOS.js';
import { attachLiquidGlass } from '../hero/liquidGlassButton.js';
import { MAX_ANISOTROPY, RENDER_RATIO } from '../hero/renderQuality.js';
import { createWorkstationCameraRig, easeQuintInOut } from './workstationCameraRig.js';

const MOBILE_BREAKPOINT = 900;
const isMobileViewport = () => window.innerWidth < MOBILE_BREAKPOINT;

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

// The chair waits at the desk in the overview and rolls aside for the closer views
const CHAIR_AT_DESK = { pos: new THREE.Vector3(0.08, 0, 0.88), rotY: 0.14 };
const CHAIR_ASIDE = { pos: new THREE.Vector3(1.25, 0, 2.0), rotY: -0.78 };
const chairFor = (view) => (view === 'idle' ? CHAIR_AT_DESK : CHAIR_ASIDE);

const HOLD_RELEASE_PX = 160;

// Browsers shrink a 3D-transformed element without mipmaps, which turns small text and icons to grit.
// Softening it first, in proportion to the shrink, does the mipmaps' job. Up to `free` it needs no help.
const SCREEN_PREFILTER = { free: 1.3, perShrink: 0.4 };

// By default a pixel only partly covered by a surface is lit from its centre, outside that surface, which dots
// curved silhouettes with dark specks. Centroid sampling keeps the normal inside the covered part. The highlight
// smoothing compares neighbouring normals, so it needs evenly spaced ones and gets a plain copy.
function useCentroidNormals(shader) {
  const chunk = (name, from, to) => [`#include <${name}>`, THREE.ShaderChunk[name].replaceAll(from, to)];
  const declare = (name) =>
    chunk(name, 'varying vec3 vNormal;', 'centroid varying vec3 vNormal;\nvarying vec3 vEvenNormal;');
  shader.vertexShader = shader.vertexShader
    .replace(...declare('normal_pars_vertex'))
    .replace(...chunk('normal_vertex', 'vNormal = normalize( transformedNormal );', '$&\nvEvenNormal = vNormal;'));
  shader.fragmentShader = shader.fragmentShader
    .replace(...declare('normal_pars_fragment'))
    .replace(...chunk('lights_physical_fragment', /dFd([xy])\( nonPerturbedNormal \)/g, 'dFd$1( vEvenNormal )'));
}

function sharpenMaterials(root, anisotropy) {
  root.traverse(({ material }) => {
    if (material?.isMeshStandardMaterial) material.onBeforeCompile = useCentroidNormals;
    [material?.map, material?.bumpMap].forEach((texture) => {
      if (!texture) return;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.generateMipmaps = true;
      texture.anisotropy = anisotropy;
    });
  });
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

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
  let screenFilter = '';
  let lastDpr = window.devicePixelRatio || 1;
  let pmremEnv = null;

  let mounted = false;
  let disposed = false;
  let running = false;
  let raf = 0;
  let clockTimer = 0;
  let hudGlass = [];
  let mobileCrossfadeTimer = null;

  let state = 'monitor'; // 'idle' is the desk overview, 'desk' follows the cursor in front of the Mac, 'monitor' is the display
  let macMountedInMobile = false;
  let hudVisible = false;
  let stageActive = false;

  const rig = createWorkstationCameraRig({
    display: { height: SCREEN_SPEC.height, centerY: SCREEN_SPEC.centerY, z: SCREEN_Z },
    getMonitorPose: computeMonitorPose,
    isReducedMotion: () => reducedMotion.matches,
  });
  const curPos = rig.position;
  const curTarget = rig.target;
  const startChairPos = new THREE.Vector3();
  let startChairRotY = 0;

  const diveStartPos = new THREE.Vector3();
  const diveStartTarget = new THREE.Vector3();
  const diveStartChairPos = new THREE.Vector3();
  let diveStartChairRotY = 0;

  // The camera reacts to the cursor crossing the display's edge, not to where it rests
  const hover = {
    inside: false,
    pressed: false, // a press that began on the display (window drag, selection, slider) holds focus
    leaveOnRelease: false, // the cursor left the display during that press
    hold: null, // focus requested by a control outside the display: cursor position at that moment
  };
  let enterFocused = false; // the Hero control in use opens an app, so the entry lands on the display

  const shadowChair = { pos: new THREE.Vector3(Infinity), rotY: 0 }; // where the shadow map last saw the chair

  const startTime = performance.now();
  let lastFrame = startTime;

  const corners = [
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
    new THREE.Vector3(),
  ];
  const heroLockPoseOut = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  const monitorPoseOut = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  const rectQuadOut = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ];
  const rectOut = { x: 0, y: 0, width: 1, height: 1, quad: rectQuadOut };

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

    heroLockPoseOut.pos.set(0, targetY, SCREEN_Z + dist);
    heroLockPoseOut.target.set(0, targetY, SCREEN_Z);
    return heroLockPoseOut;
  }

  function computeMonitorPose() {
    const vFov = THREE.MathUtils.degToRad(camera.fov);

    // Exact frustum framing: solve the distance and offset that project the display onto the focus rect
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rect = computeFocusRect(vw, vh);
    const unitsPerPx = SCREEN_SPEC.height / rect.height;
    const dist = (vh * unitsPerPx) / (2 * Math.tan(vFov / 2));
    const x = (vw * 0.5 - (rect.left + rect.width * 0.5)) * unitsPerPx;
    const y = SCREEN_SPEC.centerY + (rect.top + rect.height * 0.5 - vh * 0.5) * unitsPerPx;
    monitorPoseOut.pos.set(x, y, SCREEN_Z + dist);
    monitorPoseOut.target.set(x, y, SCREEN_Z);
    return monitorPoseOut;
  }

  function getScreenViewportRect() {
    if (!camera) {
      const w = window.innerWidth;
      const h = window.innerHeight;
      rectQuadOut[0].x = 0; rectQuadOut[0].y = 0;
      rectQuadOut[1].x = w; rectQuadOut[1].y = 0;
      rectQuadOut[2].x = w; rectQuadOut[2].y = h;
      rectQuadOut[3].x = 0; rectQuadOut[3].y = h;
      rectOut.x = 0; rectOut.y = 0; rectOut.width = w; rectOut.height = h;
      return rectOut;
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

    for (let i = 0; i < 4; i++) {
      corners[i].project(camera);
      const sx = (corners[i].x * 0.5 + 0.5) * w;
      const sy = (-corners[i].y * 0.5 + 0.5) * h;
      rectQuadOut[i].x = sx;
      rectQuadOut[i].y = sy;
      if (sx < minX) minX = sx;
      if (sx > maxX) maxX = sx;
      if (sy < minY) minY = sy;
      if (sy > maxY) maxY = sy;
    }

    rectOut.x = minX;
    rectOut.y = minY;
    rectOut.width = Math.max(1, maxX - minX);
    rectOut.height = Math.max(1, maxY - minY);
    return rectOut;
  }

  /** True when the point is on the display as currently projected, perspective included. */
  function isPointOnDisplay(clientX, clientY) {
    const { quad } = getScreenViewportRect();
    return quad.every((a, i) => {
      const b = quad[(i + 1) % 4];
      return (b.x - a.x) * (clientY - a.y) - (b.y - a.y) * (clientX - a.x) >= 0;
    });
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
    const next = stageActive && state === 'monitor' && !rig.gliding && !macMountedInMobile && !isMobileViewport();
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
    macOS.setFullDetail(docked || macMountedInMobile);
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
    macOS.setFullDetail(true);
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

    const enable3DMacPointer = stageActive && state === 'monitor' && !macMountedInMobile;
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

  /** Matches the display's prefilter to how far it is shrunk on screen. None at all once it is near full size. */
  function prefilterScreen() {
    const { quad } = getScreenViewportRect();
    const area = Math.abs(quad.reduce((sum, a, i) => {
      const b = quad[(i + 1) % 4];
      return sum + a.x * b.y - b.x * a.y;
    }, 0)) / 2;
    const shrink = Math.sqrt((screenEl.offsetWidth * screenEl.offsetHeight) / Math.max(1, area));
    const radius = docked || macMountedInMobile ? 0 : SCREEN_PREFILTER.perShrink * (shrink - SCREEN_PREFILTER.free);
    const next = radius < 0.15 ? '' : `blur(${radius.toFixed(1)}px)`;
    if (next === screenFilter) return;
    screenFilter = next;
    screenEl.style.filter = next;
  }

  function renderOnce(elapsedSec = (performance.now() - startTime) * 0.001) {
    if (!renderer || !scene || !camera) return;
    camera.position.copy(curPos);
    camera.lookAt(curTarget);
    satinDome?.updateAndRender(renderer, elapsedSec);
    if (!shadowChair.pos.equals(chair.position) || shadowChair.rotY !== chair.rotation.y) {
      shadowChair.pos.copy(chair.position);
      shadowChair.rotY = chair.rotation.y;
      renderer.shadowMap.needsUpdate = true;
    }
    renderer.render(scene, camera);
    prefilterScreen();
    if (!macMountedInMobile && !docked) cssRenderer.render(cssScene, camera);
  }

  function placeChair(view) {
    const chairPose = chairFor(view);
    chair.position.copy(chairPose.pos);
    chair.rotation.y = chairPose.rotY;
  }

  function transitionTo(nextState, instant = false) {
    if (!mounted) return;
    if (nextState !== 'idle' && nextState !== 'desk' && nextState !== 'monitor') return;
    if (!instant && state === nextState) return;

    state = nextState;

    if (instant || reducedMotion.matches) {
      rig.cut(state);
      placeChair(state);
      syncMobileMount(true);
      syncDock();
      updateUI();
      renderOnce();
      return;
    }

    startChairPos.copy(chair.position);
    startChairRotY = chair.rotation.y;
    rig.glideTo(state);
    syncMobileMount(false);
    updateUI();
    if (docked) {
      // Hand back to CSS3D on this same frame, before the camera moves
      syncDock();
      renderOnce();
    }
  }

  function resetHover() {
    hover.inside = false;
    hover.pressed = false;
    hover.leaveOnRelease = false;
    hover.hold = null;
  }

  /** Focus requested away from the display: stay on it until the cursor visits it or clearly roams off. */
  function focusAndHold() {
    if (!stageActive || isMobileViewport()) return;
    hover.hold = { x: rig.cursor.x, y: rig.cursor.y };
    transitionTo('monitor');
  }

  function isEventOnDisplay(e) {
    if (e.target.closest?.('#ws-hud')) return false;
    if (e.target.closest?.('#ws-mobile-os')) return true;
    return isPointOnDisplay(e.clientX, e.clientY);
  }

  // Fluid satin pointer feed
  const onPointerMove = (e) => {
    satinDome?.setPointerClient(e.clientX, e.clientY, false);
  };

  /**
   * Reaching the display focuses it from any view, and leaving it moves back in front of the Mac. Mouse events
   * rather than pointer events: a tap produces them too, a swipe does not. Capture phase, because some
   * controls inside the OS stop propagation.
   */
  const onMouseMove = (e) => {
    rig.cursor.x = e.clientX;
    rig.cursor.y = e.clientY;
    if (!stageActive) return;

    if (hover.pressed && !e.buttons) onMouseUp(); // released outside the window
    const inside = isEventOnDisplay(e);
    if (inside) {
      hover.leaveOnRelease = false;
      hover.hold = null;
      if (!hover.inside) transitionTo('monitor');
    } else if (state === 'monitor') {
      if (hover.inside) {
        if (hover.pressed) hover.leaveOnRelease = true;
        else transitionTo('desk');
      } else if (hover.hold && Math.hypot(e.clientX - hover.hold.x, e.clientY - hover.hold.y) >= HOLD_RELEASE_PX) {
        hover.hold = null;
        transitionTo('desk');
      }
    }
    hover.inside = inside;
  };

  // Crossing straight into an embedded app reports this and then no further moves
  const onScreenMouseOver = (e) => {
    if (e.target.tagName === 'IFRAME') onMouseMove(e);
  };

  /** A press on the display focuses it. Anywhere else it toggles between the overview and the Mac. */
  const onMouseDown = (e) => {
    if (!stageActive || e.target.closest?.('#ws-hud, #ws-mobile-os')) return;
    const inside = isEventOnDisplay(e);
    hover.inside = inside;
    hover.pressed = inside;
    if (inside) transitionTo('monitor');
    else transitionTo(state === 'idle' ? 'desk' : 'idle');
  };

  const onMouseUp = () => {
    hover.pressed = false;
    if (!hover.leaveOnRelease) return;
    hover.leaveOnRelease = false;
    if (state === 'monitor') transitionTo('desk');
  };

  // Capture phase, so this is known before the Hero control starts the entry flight
  const onEntryClick = (e) => {
    if (!stageActive) enterFocused = Boolean(e.target.closest?.('[data-nav="projects"]'));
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
    if (e.key === 'Escape') {
      if (macOS?.closeOverlays?.()) return;
      if (state !== 'idle') transitionTo('idle');
    }
  };

  function tick(now) {
    if (!running || disposed) return;
    raf = requestAnimationFrame(tick);

    const dt = Math.min(0.05, Math.max(0, (now - lastFrame) / 1000));
    lastFrame = now;
    const elapsed = (now - startTime) * 0.001;

    updateProps(elapsed);
    if ((window.devicePixelRatio || 1) !== lastDpr) resize();

    if (stageActive) {
      const wasGliding = rig.gliding;
      const e = rig.update(dt);
      if (wasGliding) {
        const chairPose = chairFor(state);
        chair.position.lerpVectors(startChairPos, chairPose.pos, e);
        chair.rotation.y = startChairRotY + (chairPose.rotY - startChairRotY) * e;
        if (!rig.gliding) syncDock();
      }
      renderOnce(elapsed);
    }
  }

  function resize(w = window.innerWidth, h = window.innerHeight) {
    if (!mounted) return;
    lastDpr = window.devicePixelRatio || 1;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(RENDER_RATIO);
    renderer.setSize(w, h);
    cssRenderer.setSize(w, h);
    satinDome?.resize(renderer, w, h);
    layoutScreen();

    if (stageActive && !rig.gliding) rig.update(0);
    syncMobileMount(true);
    syncDock();
    updateUI();
    renderOnce();
  }

  let mountStage = 0; // 0: none, 1: renderer, 2: scene, 3: os, 4: warmed & ready

  function initRendererStep() {
    if (mountStage >= 1 || disposed) return;
    mountStage = 1;

    updateHudClock();
    clockTimer = setInterval(updateHudClock, 15000);

    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(RENDER_RATIO);
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.shadowMap.autoUpdate = false; // only the chair ever moves, see renderOnce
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
  }

  function initSceneStep() {
    if (mountStage >= 2 || disposed) return;
    if (mountStage < 1) initRendererStep();
    mountStage = 2;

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
    keyLight.shadow.normalBias = 0.006;
    keyLight.shadow.radius = 8;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd8eeff, 1.15);
    rimLight.position.set(-2.2, 3.2, -3.5);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xe4f1ff, 0.55);
    fillLight.position.set(-3.0, 2.0, 2.4);
    scene.add(fillLight);

    ({ chair, updateProps } = buildIMacDeskScene(scene));
    sharpenMaterials(scene, Math.min(renderer.capabilities.getMaxAnisotropy(), MAX_ANISOTROPY));
  }

  function initOSStep() {
    if (mountStage >= 3 || disposed) return;
    if (mountStage < 2) initSceneStep();
    mountStage = 3;

    macOS = createBlueMacOS({
      autoStart: false,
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
  }

  async function initWarmupStep({ compileAsync = true } = {}) {
    if (mountStage >= 4 || disposed) return;
    if (mountStage < 3) initOSStep();
    mountStage = 4;
    mounted = true;

    // Pre-upload textures to GPU VRAM so the first click never stalls on upload
    scene.traverse((obj) => {
      const mat = obj.material;
      if (!mat) return;
      [mat.map, mat.bumpMap, mat.roughnessMap, mat.normalMap].forEach((tex) => {
        if (tex) renderer.initTexture(tex);
      });
    });

    // Pre-compile all WebGL shaders (async where supported, sync fallback)
    if (compileAsync && typeof renderer.compileAsync === 'function') {
      try {
        await renderer.compileAsync(scene, camera);
      } catch {
        renderer.compile(scene, camera);
      }
    } else {
      renderer.compile(scene, camera);
    }

    if (disposed) return;

    const lock = computeHeroLockPose(window.innerWidth / window.innerHeight);
    curPos.copy(lock.pos);
    curTarget.copy(lock.target);
    placeChair('monitor');
    satinDome.resize(renderer, window.innerWidth, window.innerHeight);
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
    screenEl.addEventListener('mouseover', onScreenMouseOver, { passive: true });
    window.addEventListener('click', onEntryClick, true);
    window.addEventListener('mousemove', onMouseMove, true);
    window.addEventListener('mousedown', onMouseDown, true);
    window.addEventListener('mouseup', onMouseUp, true);
    window.addEventListener('keydown', onKeyDown);

    updateUI();
  }

  return {
    mount() {
      if (mounted || disposed) return;
      initRendererStep();
      initSceneStep();
      initOSStep();
      initWarmupStep({ compileAsync: false });
    },
    mountStep(stepName, opts) {
      if (disposed) return undefined;
      if (stepName === 'renderer') return initRendererStep();
      if (stepName === 'scene') return initSceneStep();
      if (stepName === 'os') return initOSStep();
      if (stepName === 'warmup') return initWarmupStep(opts);
      return undefined;
    },
    isMounted() {
      return mounted;
    },

    preparePullback() {
      if (!mounted) return;
      stageActive = false;
      hudVisible = false;
      mountMacIn3D();
      state = enterFocused || isMobileViewport() ? 'monitor' : 'idle';
      enterFocused = false;
      rig.cut(state, false);
      syncDock();
      updateUI();
      this.applyPullbackProgress(0);
    },

    applyPullbackProgress(tRaw) {
      if (!mounted) return { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
      const t = Math.max(0, Math.min(1, tRaw));
      const e = easeQuintInOut(Math.min(1, t / 0.88));
      const aspect = window.innerWidth / window.innerHeight;
      const lock = computeHeroLockPose(aspect);
      const landing = state === 'idle' ? rig.getIdleOpeningPose() : computeMonitorPose();
      const chairPose = chairFor(state);

      curPos.lerpVectors(lock.pos, landing.pos, e);
      curTarget.lerpVectors(lock.target, landing.target, e);
      chair.position.lerpVectors(CHAIR_ASIDE.pos, chairPose.pos, e);
      chair.rotation.y = CHAIR_ASIDE.rotY + (chairPose.rotY - CHAIR_ASIDE.rotY) * e;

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
      rig.cut(state, false);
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
      chair.position.lerpVectors(diveStartChairPos, CHAIR_ASIDE.pos, e);
      chair.rotation.y = diveStartChairRotY + (CHAIR_ASIDE.rotY - diveStartChairRotY) * e;

      const elapsed = (performance.now() - startTime) * 0.001;
      updateProps(elapsed);
      renderOnce(elapsed);
      return getScreenViewportRect();
    },

    setStageActive(active) {
      stageActive = Boolean(active);
      hudVisible = stageActive;
      resetHover();
      if (stageActive) rig.restartIdle();
      rig.cut(state, stageActive);
      if (stageActive) {
        if (state === 'monitor') hover.hold = { x: rig.cursor.x, y: rig.cursor.y };
        syncMobileMount(true);
      } else {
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
      transitioning: rig.gliding,
      docked,
      pos: { x: Number(curPos.x.toFixed(4)), y: Number(curPos.y.toFixed(4)), z: Number(curPos.z.toFixed(4)) },
      target: { x: Number(curTarget.x.toFixed(4)), y: Number(curTarget.y.toFixed(4)), z: Number(curTarget.z.toFixed(4)) },
      cursor: { ...rig.cursor },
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
      window.removeEventListener('mousemove', onMouseMove, true);
      window.removeEventListener('mousedown', onMouseDown, true);
      window.removeEventListener('mouseup', onMouseUp, true);
      window.removeEventListener('keydown', onKeyDown);
      satinDome?.dispose();
      macOS?.dispose();
      pmremEnv?.dispose?.();
      renderer?.dispose();
    },
  };
}
