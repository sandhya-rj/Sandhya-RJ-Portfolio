import { initHero } from '../sections/hero/hero.js';

const PULLBACK_MS = 1350;
const DIVE_MS = 1150;
const IDLE_WARMUP_DELAY_MS = 380;

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(0.0001, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function yieldIdle(timeout = 120) {
  return new Promise((resolve) => {
    if (typeof window.requestIdleCallback === 'function') {
      window.requestIdleCallback(() => resolve(), { timeout });
    } else {
      window.setTimeout(resolve, 16);
    }
  });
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
  let pendingAction = null;
  let warmupStarted = false;
  let warmupDone = false;
  let warmupFastRequested = false;
  let warmupPromise = null;
  let warmupTimer = 0;
  let warmupPhase = 'idle'; // 'idle' | 'importing' | 'renderer' | 'scene' | 'os' | 'warmup' | 'ready'

  let hero = null;
  let workstation = null;

  function setTransitionWillChange(active) {
    heroVisual.classList.toggle('is-transitioning', active);
    heroChrome.classList.toggle('is-transitioning', active);
  }

  function runPostEnterAction(action) {
    if (!action || !workstation) return;
    if (action.type === 'app') {
      workstation.openApp(action.appId);
      if (action.focusSelector) {
        requestAnimationFrame(() => {
          setTimeout(() => {
            const el = document.querySelector(action.focusSelector);
            el?.focus?.();
          }, 120);
        });
      }
    } else if (action.type === 'project') {
      workstation.openApp('projects');
      // Deep-link cleanly to the exact project detail page inside the Projects window
      const tryOpen = (attempts = 0) => {
        const trigger = document.querySelector(`[data-proj-open="${action.projectId}"]`);
        if (trigger) {
          trigger.click();
          return;
        }
        if (attempts < 12) {
          requestAnimationFrame(() => tryOpen(attempts + 1));
        }
      };
      requestAnimationFrame(() => tryOpen(0));
    }
  }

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
    setTransitionWillChange(false);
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
    setTransitionWillChange(false);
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

  /**
   * Non-blocking idle background pre-warming of Workstation in small yielded slices.
   * Fast-click safe: calling with fast=true joins the exact same in-flight promise
   * and skips idle yields so the user's click never duplicates initialization.
   */
  function ensureWorkstationReady(fast = false) {
    if (warmupDone && workstation?.isMounted?.()) {
      return Promise.resolve(workstation);
    }
    if (fast) {
      warmupFastRequested = true;
      if (warmupTimer) {
        clearTimeout(warmupTimer);
        warmupTimer = 0;
      }
    }
    if (warmupPromise) return warmupPromise;

    warmupStarted = true;
    const maybeYield = () => (warmupFastRequested ? Promise.resolve() : yieldIdle(160));

    warmupPromise = (async () => {
      warmupPhase = 'importing';
      const mod = await import('../sections/workstation/workstation.js');
      if (!workstation) {
        workstation = mod.createWorkstation(wsStage, {
          onReturnToHero: () => returnToHero(),
        });
      }

      await maybeYield();
      warmupPhase = 'renderer';
      workstation.mountStep('renderer');

      await maybeYield();
      warmupPhase = 'scene';
      workstation.mountStep('scene');

      await maybeYield();
      warmupPhase = 'os';
      workstation.mountStep('os');

      await maybeYield();
      warmupPhase = 'warmup';
      await workstation.mountStep('warmup', { compileAsync: !warmupFastRequested });

      if (stageState === 'hero') {
        workstation.setStageActive(false);
        workstation.pause();
      }
      warmupDone = true;
      warmupPhase = 'ready';
      return workstation;
    })();

    return warmupPromise;
  }

  function scheduleBackgroundWarmup() {
    if (warmupStarted || warmupDone || warmupTimer) return;
    warmupTimer = window.setTimeout(() => {
      warmupTimer = 0;
      if (typeof window.requestIdleCallback === 'function') {
        window.requestIdleCallback(() => {
          ensureWorkstationReady(false).catch((err) => console.error('Workstation warmup failed:', err));
        }, { timeout: 1200 });
      } else {
        ensureWorkstationReady(false).catch((err) => console.error('Workstation warmup failed:', err));
      }
    }, IDLE_WARMUP_DELAY_MS);
  }

  function startPullbackFlight() {
    if (reducedMotion) {
      workstation.preparePullback();
      workstation.applyPullbackProgress(1);
      hideHeroStage();
      hero.pause();
      hero.release();
      workstation.setStageActive(true);
      workstation.resume();
      stageState = 'workstation';
      isTransitioning = false;
      const act = pendingAction;
      pendingAction = null;
      runPostEnterAction(act);
      return;
    }

    // Freeze Hero's last rendered frame crisp (no WebGL contention during pullback)
    hero.pause();
    setTransitionWillChange(true);
    // Do NOT call workstation.resume() during flight: flightRaf drives renderOnce() once per frame
    workstation.preparePullback();
    workstation.pause();

    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / PULLBACK_MS);
      applyPullbackFrame(p);
      if (p < 1) {
        flightRaf = requestAnimationFrame(step);
      } else {
        hideHeroStage();
        hero.release();
        workstation.setStageActive(true);
        workstation.resume();
        stageState = 'workstation';
        isTransitioning = false;
        flightRaf = 0;
        const act = pendingAction;
        pendingAction = null;
        runPostEnterAction(act);
      }
    };
    flightRaf = requestAnimationFrame(step);
  }

  function enterWorkstation(action = null) {
    if (stageState === 'workstation' || stageState === 'pullback') {
      if (stageState === 'workstation' && action) {
        runPostEnterAction(action);
      }
      return;
    }
    if (flightRaf) {
      cancelAnimationFrame(flightRaf);
      flightRaf = 0;
    }
    isTransitioning = true;
    pendingAction = action;
    stageState = 'pullback';
    hero.triggerPullbackBeat();

    if (warmupDone && workstation?.isMounted?.()) {
      startPullbackFlight();
      return;
    }

    // Fast-click before idle warmup completed: finish the shared warmup promise seamlessly
    ensureWorkstationReady(true)
      .then(() => {
        if (stageState !== 'pullback') return;
        startPullbackFlight();
      })
      .catch((err) => {
        console.error('Failed to enter Workstation:', err);
        stageState = 'hero';
        isTransitioning = false;
        resetHeroFullScreen();
        hero.resume();
      });
  }

  function returnToHero() {
    if (stageState === 'hero' || stageState === 'dive' || !workstation) return;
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
      hero.returnHome();
      hero.replayEntrance();
      hero.resume();
      stageState = 'hero';
      isTransitioning = false;
      return;
    }

    // Restore Hero backing buffer & paint 1 crisp static frame, keep RAF paused during dive
    hero.returnHome();
    hero.pause();
    hero.restore();
    setTransitionWillChange(true);
    // Keep workstation RAF paused during dive: flightRaf drives applyDiveProgress once per frame
    workstation.pause();
    workstation.prepareDive();

    const start = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - start) / DIVE_MS);
      applyDiveFrame(p);
      if (p < 1) {
        flightRaf = requestAnimationFrame(step);
      } else {
        resetHeroFullScreen();
        hero.replayEntrance();
        hero.resume();
        workstation.setStageActive(false);
        workstation.pause();
        stageState = 'hero';
        isTransitioning = false;
        flightRaf = 0;
      }
    };
    flightRaf = requestAnimationFrame(step);
  }

  // Instantiate & mount ONLY Hero immediately for instant first paint
  hero = initHero(heroStage, {
    onEnterWorkstation: () => enterWorkstation(null),
    onOpenProjects: () => enterWorkstation({ type: 'app', appId: 'projects' }),
    onReturnHome: () => returnToHero(),
    onFirstFrame: () => scheduleBackgroundWarmup(),
  });

  hero.mount();
  hero.resume();
  resetHeroFullScreen();

  // Safety fallback in case head texture takes unusually long on slow connections
  window.setTimeout(() => scheduleBackgroundWarmup(), 2500);

  // --- Clean 2-Stage Gesture Triggers (Hero <-> Workstation) ---
  window.addEventListener(
    'wheel',
    (e) => {
      if (e.target.closest?.('.macos__win, .macos')) return;
      const now = performance.now();
      if (isTransitioning || now < wheelLockUntil) return;

      if (stageState === 'hero' && e.deltaY > 24) {
        wheelLockUntil = now + 1500;
        enterWorkstation(null);
        return;
      }

      if (
        stageState === 'workstation' &&
        workstation?.getViewState() === 'idle' &&
        !workstation.isMobileOSActive() &&
        e.deltaY < -40
      ) {
        wheelLockUntil = now + 1500;
        returnToHero();
      }
    },
    { passive: true }
  );

  window.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length === 1) touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );

  window.addEventListener(
    'touchend',
    (e) => {
      if (touchStartY === null || isTransitioning) {
        touchStartY = null;
        return;
      }
      const endY = e.changedTouches[0]?.clientY ?? touchStartY;
      const delta = touchStartY - endY;
      touchStartY = null;

      if (stageState === 'hero' && delta > 48) {
        enterWorkstation(null);
      } else if (
        stageState === 'workstation' &&
        workstation?.getViewState() === 'idle' &&
        !workstation.isMobileOSActive() &&
        delta < -65
      ) {
        returnToHero();
      }
    },
    { passive: true }
  );

  window.addEventListener('keydown', (e) => {
    if (isTransitioning) return;
    const active = document.activeElement;
    if (active && active.matches?.('input, textarea, select, [contenteditable]')) return;

    if (stageState === 'hero' && e.key === 'ArrowDown') {
      enterWorkstation(null);
    }
  });

  window.addEventListener('resize', () => {
    hero.resize();
    workstation?.resize(window.innerWidth, window.innerHeight);
    if (stageState === 'hero') resetHeroFullScreen();
  });

  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      hero.resize();
      workstation?.resize(window.innerWidth, window.innerHeight);
      if (stageState === 'hero') resetHeroFullScreen();
    }, 120);
  });

  // --- Clean internal verification hook (zero visible UI) ---
  window.__STAGE_TEST__ = {
    getWarmupState: () => ({ started: warmupStarted, done: warmupDone, phase: warmupPhase }),
    getState: () => ({
      stage: stageState,
      isTransitioning,
      workstationView: workstation?.getViewState() ?? 'unmounted',
      mobileOS: workstation?.isMobileOSActive() ?? false,
      openApps: workstation?.getOpenApps() ?? [],
      viewport: { width: window.innerWidth, height: window.innerHeight },
    }),
    getActiveLoops: () => ({
      hero: hero.isRunning(),
      heroDetail: hero.getLoopStatus(),
      workstation: workstation?.isRunning() ?? false,
    }),
    getScreenViewportRect: () =>
      workstation?.getScreenViewportRect() ?? { x: 0, y: 0, width: window.innerWidth, height: window.innerHeight },
    getSatinUniforms: () => workstation?.getSatinUniforms() ?? null,
    async setProgress(t) {
      if (flightRaf) {
        cancelAnimationFrame(flightRaf);
        flightRaf = 0;
      }
      isTransitioning = false;
      const p = Math.max(0, Math.min(1, Number(t) || 0));
      if (p <= 0) {
        if (workstation) {
          workstation.preparePullback();
          workstation.pause();
        }
        resetHeroFullScreen();
        hero.resume();
        stageState = 'hero';
      } else {
        await ensureWorkstationReady(true);
        if (p >= 1) {
          workstation.preparePullback();
          workstation.applyPullbackProgress(1);
          hideHeroStage();
          hero.pause();
          hero.release();
          workstation.setStageActive(true);
          workstation.resume();
          stageState = 'workstation';
        } else {
          hero.pause();
          hero.restore();
          workstation.preparePullback();
          workstation.pause();
          applyPullbackFrame(p);
          stageState = 'pullback';
        }
      }
      return {
        stage: stageState,
        progress: p,
        rect: workstation?.getScreenViewportRect() ?? null,
        loops: { hero: hero.isRunning(), workstation: workstation?.isRunning() ?? false },
      };
    },
    enterWorkstation(instant = true) {
      if (instant) return this.setProgress(1);
      enterWorkstation();
      return { stage: stageState };
    },
    returnToHero(instant = true) {
      if (instant) {
        hero.returnHome();
        return this.setProgress(0);
      }
      returnToHero();
      return { stage: stageState };
    },
    async setWorkstationView(view, instant = true) {
      await ensureWorkstationReady(true);
      if (stageState !== 'workstation') await this.setProgress(1);
      return workstation.setView(view, instant);
    },
    openApp: (id) => workstation?.openApp(id),
    closeAll: () => workstation?.closeAll(),
    runTerminal: (cmd) => workstation?.runTerminal(cmd),
  };

  return { hero, get workstation() { return workstation; }, enterWorkstation, returnToHero };
}
