import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from '../../../public/vendor/CSS3DRenderer.js';
import { createSatinInfinityDome } from './scene/satinDome.js';
import { buildStudioEnvironment } from './scene/studioEnv.js';
import { buildIMacDeskScene, SCREEN_SPEC } from './scene/imacDesk.js';
import { createBlueMacOS } from './os/blueMacOS.js';

const MOBILE_BREAKPOINT = 900;
const isMobileViewport = () => window.innerWidth < MOBILE_BREAKPOINT;

const BASE_IDLE_OFFSET = new THREE.Vector3(-2.60, 1.26, 3.12);
const BASE_IDLE_TARGET = new THREE.Vector3(0, 0.90, 0);
const BASE_DESK_OFFSET = new THREE.Vector3(0, 0.17, 2.28);
const BASE_DESK_TARGET = new THREE.Vector3(0, 1.12, -0.04);

const SCREEN_Z = -0.04 + SCREEN_SPEC.frontZ;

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
const DUR_IDLE_DESK = 1.0;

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
  let pmremEnv = null;

  let mounted = false;
  let disposed = false;
  let running = false;
  let raf = 0;
  let clockTimer = 0;
  let mobileCrossfadeTimer = null;

  let state = 'idle';
  let macMountedInMobile = false;
  let hudVisible = false;
  let stageActive = false;

  let transitioning = false;
  let transElapsed = 0;
  let transDur = DUR_IDLE_DESK;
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

  // Cursor-driven camera & monitor hover state
  const mouse = {
    x: window.innerWidth * 0.5,
    y: window.innerHeight * 0.5,
    inComputer: false,
    seen: false,
  };
  let prevInComputer = false;
  let mouseClickInProgress = false;
  let shouldLeaveMonitor = false;

  // Damped DeskKeyframe vectors (0.05 focal, 0.025 pos)
  const deskTargetFoc = BASE_DESK_TARGET.clone();
  const deskTargetPos = BASE_DESK_TARGET.clone().add(BASE_DESK_OFFSET);
  // IdleKeyframe cursor parallax vectors (smooth shift on cursor movement alone)
  const idleParallax = { x: 0, y: 0 };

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
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * safeAspect);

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

    if (viewState === 'desk') {
      const scale = safeAspect < 1.38 ? Math.min(2.2, 1.38 / safeAspect) : 1.0;
      const offset = BASE_DESK_OFFSET.clone().multiplyScalar(scale);
      return {
        pos: BASE_DESK_TARGET.clone().add(offset),
        target: BASE_DESK_TARGET.clone(),
        chairPos: new THREE.Vector3(1.05, 0, 1.85),
        chairRotY: -0.62,
      };
    }

    const targetY = SCREEN_SPEC.centerY + 0.015;
    const distV = (SCREEN_SPEC.height * 0.60) / Math.tan(vFov / 2);
    const distH = (SCREEN_SPEC.width * 0.56) / Math.tan(hFov / 2);
    const dist = Math.max(1.24, distV, distH);
    return {
      pos: new THREE.Vector3(0, targetY, -0.04 + dist),
      target: new THREE.Vector3(0, targetY, -0.04),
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

  function isPointInsideScreen(clientX, clientY, pad = 18) {
    const r = getScreenViewportRect();
    return (
      clientX >= r.x - pad &&
      clientX <= r.x + r.width + pad &&
      clientY >= r.y - pad &&
      clientY <= r.y + r.height + pad
    );
  }

  function mountMacInMobile() {
    if (macMountedInMobile || !mobileOsLayer || !macOS) return;
    macMountedInMobile = true;
    cssScene.remove(screenObj);
    macOS.element.style.position = 'relative';
    macOS.element.style.transform = '';
    macOS.element.style.pointerEvents = 'auto';
    macOS.element.style.width = '100%';
    macOS.element.style.height = '100%';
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
    screenObj.element = macOS.element;
    cssScene.add(screenObj);
  }

  function updateUI() {
    if (!mounted) return;
    const isIdle = state === 'idle';
    const showMobileOS = isMobileViewport() && state === 'monitor';

    hudEl?.classList.toggle('is-visible', hudVisible && !showMobileOS);
    wakePill?.classList.toggle('is-hidden', !isIdle || !hudVisible);

    const enable3DMacPointer = stageActive && !isIdle && !macMountedInMobile;
    cssRenderer.domElement.style.pointerEvents = enable3DMacPointer ? 'auto' : 'none';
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
    if (!macMountedInMobile) cssRenderer.render(cssScene, camera);
  }

  function transitionTo(nextState, instant = false, opts = {}) {
    if (!mounted) return;
    if (nextState !== 'idle' && nextState !== 'desk' && nextState !== 'monitor') return;
    if (!instant && state === nextState && !transitioning) return;

    const prevState = state;
    state = nextState;
    activePose = computeCameraPose(state, window.innerWidth / window.innerHeight);

    if (instant) {
      transitioning = false;
      curPos.copy(activePose.pos);
      curTarget.copy(activePose.target);
      deskTargetPos.copy(activePose.pos);
      deskTargetFoc.copy(activePose.target);
      chair.position.copy(activePose.chairPos);
      chair.rotation.y = activePose.chairRotY;
      syncMobileMount(true);
      updateUI();
      renderOnce();
      return;
    }

    // Interruptible transition: always start from the exact current camera & chair state
    syncMobileMount(false);
    updateUI();
    transitioning = true;
    transElapsed = 0;

    if (opts.duration != null) {
      transDur = opts.duration;
    } else if (nextState === 'monitor') {
      transDur = DUR_ENTER_MONITOR; // 2000ms
    } else if (prevState === 'monitor') {
      transDur = DUR_LEFT_MONITOR;  // 1000ms
    } else {
      transDur = DUR_IDLE_DESK;     // 1000ms
    }

    transEase = opts.ease || (nextState === 'monitor' ? easeEnterMonitor : easeQuintInOut);
    startPos.copy(curPos);
    startTarget.copy(curTarget);
    startChairPos.copy(chair.position);
    startChairRotY = chair.rotation.y;
  }

  function isEventOverMonitor(e) {
    if (e.target && e.target.closest && e.target.closest('.macos')) return true;
    return isPointInsideScreen(e.clientX, e.clientY, 12);
  }

  // Cursor-driven monitor hover transitions + fluid satin pointer feed
  const onPointerMove = (e) => {
    const isTouch = e.pointerType === 'touch';
    satinDome?.setPointerClient(e.clientX, e.clientY, false);

    if (isTouch) return;

    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.seen = true;

    if (!stageActive || isMobileViewport()) return;

    // Detect cursor entering/leaving the iMac monitor screen purely via hover (NO click required!)
    const overScreen = isEventOverMonitor(e);
    mouse.inComputer = overScreen;

    if (overScreen && !prevInComputer) {
      if (state !== 'monitor') {
        transitionTo('monitor', false, { duration: DUR_ENTER_MONITOR, ease: easeEnterMonitor });
      }
    } else if (!overScreen && prevInComputer) {
      if (!mouseClickInProgress) {
        if (state === 'monitor') {
          transitionTo('desk', false, { duration: DUR_LEFT_MONITOR, ease: easeQuintInOut });
        }
      } else {
        shouldLeaveMonitor = true;
      }
    }

    prevInComputer = overScreen;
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

  // Clicking desk background toggles idle <-> desk; dragging off monitor defers exit until pointerup.
  const onPointerDown = (e) => {
    if (!stageActive) return;
    if (
      e.target.closest('#ws-hud') ||
      e.target.closest('#ws-mobile-os') ||
      e.target.closest('.macos__win, input, textarea, select, [contenteditable]')
    ) {
      return;
    }

    mouseClickInProgress = true;
    const overScreen = isEventOverMonitor(e);
    mouse.inComputer = overScreen;
    prevInComputer = overScreen;

    if (isMobileViewport()) {
      if (state === 'idle') transitionTo('monitor');
      else if (state === 'monitor' && !overScreen) transitionTo('idle');
      return;
    }

    if (overScreen) {
      if (state !== 'monitor') {
        transitionTo('monitor', false, { duration: DUR_ENTER_MONITOR, ease: easeEnterMonitor });
      }
    } else if (state === 'idle') {
      transitionTo('desk', false, { duration: DUR_IDLE_DESK, ease: easeQuintInOut });
    } else if (state === 'desk') {
      transitionTo('idle', false, { duration: DUR_IDLE_DESK, ease: easeQuintInOut });
    } else if (state === 'monitor') {
      transitionTo('desk', false, { duration: DUR_LEFT_MONITOR, ease: easeQuintInOut });
    }
  };

  const onPointerUp = () => {
    if (shouldLeaveMonitor && stageActive && !isMobileViewport()) {
      shouldLeaveMonitor = false;
      if (state === 'monitor') {
        transitionTo('desk', false, { duration: DUR_LEFT_MONITOR, ease: easeQuintInOut });
      }
    }
    mouseClickInProgress = false;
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
      if (state === 'monitor') transitionTo(isMobileViewport() ? 'idle' : 'desk');
      else if (state === 'desk') transitionTo('idle');
    }
  };

  function tick(now) {
    if (!running || disposed) return;
    raf = requestAnimationFrame(tick);

    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    const elapsed = (now - startTime) * 0.001;

    updateProps(elapsed);

    if (stageActive) {
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const nx = mouse.seen ? (mouse.x - w * 0.5) / (w * 0.5) : 0;
      const ny = mouse.seen ? -(mouse.y - h * 0.5) / (h * 0.5) : 0;

      if (transitioning) {
        transElapsed += dt;
        const p = Math.min(1, transElapsed / Math.max(0.05, transDur));
        const e = transEase(p);
        curPos.lerpVectors(startPos, activePose.pos, e);
        curTarget.lerpVectors(startTarget, activePose.target, e);
        chair.position.lerpVectors(startChairPos, activePose.chairPos, e);
        chair.rotation.y = startChairRotY + (activePose.chairRotY - startChairRotY) * e;
        if (p >= 1) {
          transitioning = false;
          if (state === 'desk') {
            deskTargetPos.copy(curPos);
            deskTargetFoc.copy(curTarget);
          }
        }
      } else if (state === 'idle') {
        // Idle gentle drift + responsive cursor-driven parallax
        const swayScale = isMobileViewport() ? 0.14 : 0.24;
        const pEase = isMobileViewport() ? 0 : 0.04;
        idleParallax.x += (nx - idleParallax.x) * pEase;
        idleParallax.y += (ny - idleParallax.y) * pEase;

        curPos.x = activePose.pos.x + Math.sin(0.08 * (elapsed + 19)) * swayScale + idleParallax.x * 0.72;
        curPos.y = activePose.pos.y + Math.sin(0.22 * (elapsed + 1)) * 0.07 + idleParallax.y * 0.26;
        curPos.z = activePose.pos.z;
        curTarget.x = activePose.target.x + idleParallax.x * 0.24;
        curTarget.y = activePose.target.y + idleParallax.y * 0.12;
        curTarget.z = activePose.target.z;
      } else if (state === 'desk') {
        // Desk keyframe damping formula (0.05 focal, 0.025 pos)
        const basePos = activePose.pos;
        const baseFoc = activePose.target;
        const wantFocX = baseFoc.x + nx * 0.28;
        const wantFocY = baseFoc.y + ny * 0.16;
        const wantPosX = basePos.x + nx * 0.62;
        const wantPosY = basePos.y + ny * 0.28;

        deskTargetFoc.x += 0.05 * (wantFocX - deskTargetFoc.x);
        deskTargetFoc.y += 0.05 * (wantFocY - deskTargetFoc.y);
        deskTargetFoc.z += 0.05 * (baseFoc.z - deskTargetFoc.z);
        deskTargetPos.x += 0.025 * (wantPosX - deskTargetPos.x);
        deskTargetPos.y += 0.025 * (wantPosY - deskTargetPos.y);
        deskTargetPos.z = basePos.z;

        curTarget.copy(deskTargetFoc);
        curPos.copy(deskTargetPos);
      } else {
        // Monitor aspect-responsive focus
        curPos.lerp(activePose.pos, 0.08);
        curTarget.lerp(activePose.target, 0.08);
      }
      renderOnce(elapsed);
    }
  }

  function resize(w = window.innerWidth, h = window.innerHeight) {
    if (!mounted) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    cssRenderer.setSize(w, h);
    satinDome?.resize(renderer, w, h);

    activePose = computeCameraPose(state, w / h);
    if (stageActive && !transitioning) {
      curPos.copy(activePose.pos);
      curTarget.copy(activePose.target);
      deskTargetPos.copy(activePose.pos);
      deskTargetFoc.copy(activePose.target);
    }
    syncMobileMount(true);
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
        onSwitchToDesk: () => {
          if (isMobileViewport()) transitionTo('idle');
          else transitionTo('desk');
        },
        onScreenInteract: () => {
          if (stageActive && state === 'desk' && !isMobileViewport()) {
            transitionTo('monitor');
          }
        },
      });

      screenObj = new CSS3DObject(macOS.element);
      const screenScale = SCREEN_SPEC.width / SCREEN_SPEC.cssWidth;
      screenObj.scale.set(screenScale, screenScale, screenScale);
      screenObj.position.set(0, SCREEN_SPEC.centerY, SCREEN_Z);
      cssScene.add(screenObj);

      activePose = computeCameraPose('idle', window.innerWidth / window.innerHeight);
      const lock = computeHeroLockPose(window.innerWidth / window.innerHeight);
      curPos.copy(lock.pos);
      curTarget.copy(lock.target);
      chair.position.copy(lock.chairPos);
      chair.rotation.y = lock.chairRotY;
      renderOnce();

      wakePill?.addEventListener('click', (e) => {
        e.stopPropagation();
        transitionTo(isMobileViewport() ? 'monitor' : 'desk');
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
      window.addEventListener('pointerdown', onPointerDown);
      window.addEventListener('pointerup', onPointerUp);
      window.addEventListener('keydown', onKeyDown);

      satinDome.resize(renderer, window.innerWidth, window.innerHeight);
      updateUI();
    },

    preparePullback() {
      if (!mounted) return;
      stageActive = false;
      hudVisible = false;
      mountMacIn3D();
      state = 'idle';
      activePose = computeCameraPose('idle', window.innerWidth / window.innerHeight);
      updateUI();
      this.applyPullbackProgress(0);
    },

    applyPullbackProgress(tRaw) {
      if (!mounted) return { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight };
      const t = Math.max(0, Math.min(1, tRaw));
      const e = easeQuintInOut(Math.min(1, t / 0.88));
      const aspect = window.innerWidth / window.innerHeight;
      const lock = computeHeroLockPose(aspect);
      const idle = computeCameraPose('idle', aspect);

      curPos.lerpVectors(lock.pos, idle.pos, e);
      curTarget.lerpVectors(lock.target, idle.target, e);
      chair.position.lerpVectors(lock.chairPos, idle.chairPos, e);
      chair.rotation.y = lock.chairRotY + (idle.chairRotY - lock.chairRotY) * e;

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
      mouse.inComputer = false;
      prevInComputer = false;
      shouldLeaveMonitor = false;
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
      if (stageActive) {
        activePose = computeCameraPose(state, window.innerWidth / window.innerHeight);
        deskTargetPos.copy(activePose.pos);
        deskTargetFoc.copy(activePose.target);
        mouse.inComputer = false;
        prevInComputer = false;
      } else {
        transitioning = false;
        satinDome?.clearPointer();
      }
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
      transitioning,
      inComputer: mouse.inComputer,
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
      clearTimeout(mobileCrossfadeTimer);
      window.removeEventListener('pointermove', onPointerMove);
      document.documentElement.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      satinDome?.dispose();
      macOS?.dispose();
      pmremEnv?.dispose?.();
      renderer?.dispose();
    },
  };
}
