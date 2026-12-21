import { initHero } from '../sections/hero/hero.js';
import { createWorkstation } from '../sections/workstation/workstation.js';

const PULLBACK_MS = 1350;
const DIVE_MS = 1150;

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function initStageDirector() {
  const heroStage = document.getElementById('hero-stage');
  const heroVisual = document.getElementById('hero-visual-layer');
  const heroChrome = document.getElementById('hero-chrome-layer');
  const wsStage = document.getElementById('workstation-stage');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let stageState = 'hero'; // 'hero' | 'pullback' | 'workstation' | 'dive'
  let isTransitioning = false;
  let flightRaf = 0;
  let wheelLockUntil = 0;
  let touchStartY = null;
  let pendingOpenApp = null;

  let hero = null;
  let workstation = null;

  function applyHeroRectTransform(rect, opacity, chromeOpacity, radiusPx = 10) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const rx = rect.x;
    const ry = rect.y;
    const rw = rect.width;
    const rh = rect.height;

    const scale = Math.max(rw / vw, rh / vh);
    const cx = rx + rw * 0.5;
    const cy = ry + rh * 0.5;
    const tx = cx - vw * 0.5;
    const ty = cy - vh * 0.5;

    heroVisual.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;

    if (rect.quad && rect.quad.length === 4) {
      // Exact inverse mapping from screen-space quad corners (TL, TR, BR, BL) into local #hero-visual-layer coords
      const pts = rect.quad.map((p) => {
        const lx = (p.x - cx) / scale + vw * 0.5;
        const ly = (p.y - cy) / scale + vh * 0.5;
        return `${lx.toFixed(2)}px ${ly.toFixed(2)}px`;
      });
      heroVisual.style.clipPath = `polygon(${pts.join(', ')})`;
    } else {
      const scaledW = vw * scale;
      const scaledH = vh * scale;
      const cropX = Math.max(0, ((scaledW - rw) * 0.5) / scale);
      const cropY = Math.max(0, ((scaledH - rh) * 0.5) / scale);
      const rad = Math.max(0, radiusPx / Math.max(0.01, scale));
      heroVisual.style.clipPath = `inset(${cropY.toFixed(2)}px ${cropX.toFixed(2)}px round ${rad.toFixed(2)}px)`;
    }
    heroVisual.style.opacity = String(opacity.toFixed(3));

    heroChrome.style.opacity = String(chromeOpacity.toFixed(3));
    heroChrome.style.transform = `translate3d(0, ${((1 - chromeOpacity) * -14).toFixed(2)}px, 0)`;
    heroChrome.style.pointerEvents = chromeOpacity > 0.5 ? 'auto' : 'none';
  }

  function resetHeroFullScreen() {
    heroVisual.style.transform = '';
    heroVisual.style.clipPath = '';
    heroVisual.style.opacity = '1';
    heroChrome.style.opacity = '1';
    heroChrome.style.transform = '';
    heroChrome.style.pointerEvents = 'auto';
    heroStage.style.visibility = 'visible';
    heroStage.style.pointerEvents = 'auto';
  }

  function hideHeroStage() {
    heroStage.style.visibility = 'hidden';
    heroStage.style.pointerEvents = 'none';
    heroChrome.style.pointerEvents = 'none';
  }

  function applyPullbackFrame(tRaw) {
    const t = Math.max(0, Math.min(1, tRaw));
    const rect = workstation.applyPullbackProgress(t);
    const chromeOpacity = 1 - smoothstep(0.0, 0.28, t);
    const heroOpacity = 1 - smoothstep(0.62, 0.96, t);
    const radius = smoothstep(0.08, 0.55, t) * 14;

    heroStage.style.visibility = 'visible';
    heroStage.style.pointerEvents = 'none';
    applyHeroRectTransform(rect, heroOpacity, chromeOpacity, radius);

    // Gracefully reveal Workstation HUD as camera nears wide idle Overview
    workstation.setHudVisible(t > 0.68);
  }

  function applyDiveFrame(tRaw) {
    const t = Math.max(0, Math.min(1, tRaw));
    const rect = workstation.applyDiveProgress(t);
    const heroOpacity = smoothstep(0.05, 0.42, t);
    const chromeOpacity = smoothstep(0.72, 1.0, t);
    const radius = (1 - smoothstep(0.45, 0.92, t)) * 14;

    heroStage.style.visibility = 'visible';
    heroStage.style.pointerEvents = 'none';
    applyHeroRectTransform(rect, heroOpacity, chromeOpacity, radius);
    workstation.setHudVisible(false);
  }

  function enterWorkstation(opts = {}) {
    if (stageState === 'workstation' || stageState === 'pullback') return;
    if (flightRaf) {
      cancelAnimationFrame(flightRaf);
      flightRaf = 0;
    }
    isTransitioning = true;
    pendingOpenApp = opts?.openApp ?? null;
    stageState = 'pullback';
    hero.triggerPullbackBeat();

    if (reducedMotion) {
      workstation.preparePullback();
      workstation.applyPullbackProgress(1);
      workstation.setStageActive(true);
      workstation.resume();
      hideHeroStage();
      hero.pause();
      stageState = 'workstation';
      isTransitioning = false;
      if (pendingOpenApp) { workstation.openApp(pendingOpenApp); pendingOpenApp = null; }
      return;
    }

    hero.resume();
    workstation.preparePullback();
    workstation.resume();

    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / PULLBACK_MS);
      applyPullbackFrame(p);
      if (p < 1) {
        flightRaf = requestAnimationFrame(step);
      } else {
        hideHeroStage();
        hero.pause();
        workstation.setStageActive(true);
        stageState = 'workstation';
        isTransitioning = false;
        flightRaf = 0;
        if (pendingOpenApp) {
          workstation.openApp(pendingOpenApp);
          pendingOpenApp = null;
        }
      }
    };
    flightRaf = requestAnimationFrame(step);
  }

  function returnToHero() {
    if (stageState === 'hero' || stageState === 'dive') return;
    if (flightRaf) {
      cancelAnimationFrame(flightRaf);
      flightRaf = 0;
    }
    isTransitioning = true;
    stageState = 'dive';

    if (reducedMotion) {
      workstation.setStageActive(false);
      workstation.pause();
      resetHeroFullScreen();
      hero.replayEntrance();
      hero.resume();
      stageState = 'hero';
      isTransitioning = false;
      return;
    }

    hero.resume();
    workstation.prepareDive();
    workstation.resume();

    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / DIVE_MS);
      applyDiveFrame(p);
      if (p < 1) {
        flightRaf = requestAnimationFrame(step);
      } else {
        resetHeroFullScreen();
        hero.replayEntrance();
        workstation.setStageActive(false);
        workstation.pause();
        stageState = 'hero';
        isTransitioning = false;
        flightRaf = 0;
      }
    };
    flightRaf = requestAnimationFrame(step);
  }

  // Instantiate both scenes cleanly
  hero = initHero(heroStage, {
    onEnterWorkstation: (opts) => enterWorkstation(opts),
  });
  workstation = createWorkstation(wsStage, {
    onReturnToHero: () => returnToHero(),
  });

  // Mount both once; settle immediately in 'hero' with Workstation PAUSED (0 GPU work)
  hero.mount();
  hero.resume();
  workstation.mount();
  workstation.setStageActive(false);
  workstation.pause();
  resetHeroFullScreen();

  // --- Deliberate Gesture Triggers (never hijack desktop/mobile OS scrolling) ---
  window.addEventListener('wheel', (e) => {
    if (e.target.closest?.('.macos__win, .macos')) return;
    const now = performance.now();
    if (isTransitioning || now < wheelLockUntil) return;

    if (stageState === 'hero' && e.deltaY > 40) {
      wheelLockUntil = now + 1500;
      enterWorkstation();
    } else if (
      stageState === 'workstation' &&
      workstation.getViewState() === 'idle' &&
      !workstation.isMobileOSActive() &&
      e.deltaY < -40
    ) {
      wheelLockUntil = now + 1500;
      returnToHero();
    }
  }, { passive: true });

  window.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) touchStartY = e.touches[0].clientY;
  }, { passive: true });

  window.addEventListener('touchend', (e) => {
    if (touchStartY === null || isTransitioning) {
      touchStartY = null;
      return;
    }
    const endY = e.changedTouches[0]?.clientY ?? touchStartY;
    const delta = touchStartY - endY;
    touchStartY = null;

    if (stageState === 'hero' && delta > 55) {
      enterWorkstation();
    } else if (
      stageState === 'workstation' &&
      workstation.getViewState() === 'idle' &&
      !workstation.isMobileOSActive() &&
      delta < -65
    ) {
      returnToHero();
    }
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (isTransitioning) return;
    const active = document.activeElement;
    if (active && active.matches?.('input, textarea, select, [contenteditable]')) return;
    if (stageState === 'hero' && (e.key === 'Enter' || e.key === 'ArrowDown')) {
      const tag = active?.tagName;
      if (tag === 'BUTTON' || tag === 'A') return;
      enterWorkstation();
    }
  });

  window.addEventListener('resize', () => {
    hero.resize();
    workstation.resize(window.innerWidth, window.innerHeight);
    if (stageState === 'hero') resetHeroFullScreen();
  });

  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      hero.resize();
      workstation.resize(window.innerWidth, window.innerHeight);
      if (stageState === 'hero') resetHeroFullScreen();
    }, 120);
  });

  // --- Clean internal verification hook (zero visible UI) ---
  window.__STAGE_TEST__ = {
    getState: () => ({
      stage: stageState,
      isTransitioning,
      workstationView: workstation.getViewState(),
      mobileOS: workstation.isMobileOSActive(),
      openApps: workstation.getOpenApps(),
      viewport: { width: window.innerWidth, height: window.innerHeight },
    }),
    getActiveLoops: () => ({
      hero: hero.isRunning(),
      heroDetail: hero.getLoopStatus(),
      workstation: workstation.isRunning(),
    }),
    getScreenViewportRect: () => workstation.getScreenViewportRect(),
    getSatinUniforms: () => workstation.getSatinUniforms(),
    setProgress(t) {
      if (flightRaf) { cancelAnimationFrame(flightRaf); flightRaf = 0; }
      isTransitioning = false;
      const p = Math.max(0, Math.min(1, Number(t) || 0));
      if (p <= 0) {
        workstation.preparePullback();
        workstation.pause();
        resetHeroFullScreen();
        hero.resume();
        stageState = 'hero';
      } else if (p >= 1) {
        workstation.preparePullback();
        workstation.applyPullbackProgress(1);
        workstation.setStageActive(true);
        workstation.resume();
        hideHeroStage();
        hero.pause();
        stageState = 'workstation';
      } else {
        hero.resume();
        workstation.preparePullback();
        workstation.resume();
        applyPullbackFrame(p);
        stageState = 'pullback';
      }
      return {
        stage: stageState,
        progress: p,
        rect: workstation.getScreenViewportRect(),
        loops: { hero: hero.isRunning(), workstation: workstation.isRunning() },
      };
    },
    enterWorkstation(instant = true) {
      if (instant) return this.setProgress(1);
      enterWorkstation();
      return { stage: stageState };
    },
    returnToHero(instant = true) {
      if (instant) return this.setProgress(0);
      returnToHero();
      return { stage: stageState };
    },
    setWorkstationView(view, instant = true) {
      if (stageState !== 'workstation') this.setProgress(1);
      return workstation.setView(view, instant);
    },
    openApp: (id) => workstation.openApp(id),
    closeAll: () => workstation.closeAll(),
    runTerminal: (cmd) => workstation.runTerminal(cmd),
  };

  return { hero, workstation, enterWorkstation, returnToHero };
}
