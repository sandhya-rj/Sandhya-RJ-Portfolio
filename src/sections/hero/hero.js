import { createFlutedBg } from './flutedBg.js';
import { createAvatarHead } from './avatarHead.js';
import { createSystemsMesh } from './systemsMesh.js';

const AUTO_DIVE_MS = 4200;
const ACT_3_THRESHOLD = 0.90;
const RESUME_PDF_URL = null;
const RESUME_TOAST_MESSAGE = 'Resume PDF uploading soon — explore builds inside Workstation';
const RESUME_TOAST_MS = 3500;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function formatIstClock(date = new Date()) {
  try {
    const day = new Intl.DateTimeFormat('en-GB', {
      weekday: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(date);
    const num = new Intl.DateTimeFormat('en-GB', {
      day: '2-digit',
      timeZone: 'Asia/Kolkata',
    }).format(date);
    const mon = new Intl.DateTimeFormat('en-GB', {
      month: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(date);
    const time = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Kolkata',
    }).format(date);
    return `${day} ${num} ${mon}, ${time}`;
  } catch {
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }
}

export function initHero(
  heroEl,
  {
    onEnterWorkstation,
    onOpenAbout,
    onOpenContact,
    onSelectProject,
  } = {}
) {
  const flutedCanvas = heroEl.querySelector('.hero__fluted');
  const avatarCanvas = heroEl.querySelector('.hero__avatar');
  const systemsCanvas = heroEl.querySelector('#systems-canvas');
  const systemsCards = heroEl.querySelector('#systems-cards');
  const systemsVignette = heroEl.querySelector('#systems-vignette');
  const systemsProgressStage = heroEl.querySelector('#systems-progress-stage');
  const systemsProgressFill = heroEl.querySelector('#systems-progress-fill');
  const systemsJumpFinale = heroEl.querySelector('#systems-jump-finale');
  const headHit = heroEl.querySelector('#hero-head-hit');
  const thoughtEl = heroEl.querySelector('.hero__thought');
  const themeBtn = heroEl.querySelector('.hero__theme-btn');
  const brandLink = heroEl.querySelector('#hud-brand-link');
  const scrollCueBtn = heroEl.querySelector('#hud-scroll-cue');
  const toastEl = heroEl.querySelector('#hud-toast');
  const clockEl = heroEl.querySelector('#hud-clock');
  const contactBtn = heroEl.querySelector('#hud-contact-btn');
  const workstationBtn = heroEl.querySelector('#hero-workstation-btn');
  const portalBubble = heroEl.querySelector('#portal-bubble');
  const portalHeadHit = heroEl.querySelector('#portal-head-hit');
  const portalOpenBtn = heroEl.querySelector('#portal-open-btn');
  const navItems = Array.from(heroEl.querySelectorAll('.hud-nav__item'));

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let isNight = document.documentElement.getAttribute('data-theme') === 'night';
  let currentAct = 1; // 1 = Hero, 2 = Systems Funnel, 3 = Portal Finale
  let stagePaused = false;
  let systemsProgress = 0;
  let autoDiveRaf = 0;
  let thoughtTimer = 0;
  let toastTimer = 0;
  let clockTimer = 0;

  const showToast = (message) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.setAttribute('aria-hidden', 'false');
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
      toastEl.setAttribute('aria-hidden', 'true');
    }, RESUME_TOAST_MS);
  };

  const updateClock = () => {
    if (clockEl) clockEl.textContent = formatIstClock();
  };

  const showThought = (text) => {
    if (!thoughtEl || currentAct !== 1) return;
    const alreadyVisible = thoughtEl.classList.contains('is-visible');
    thoughtEl.textContent = text;
    if (alreadyVisible && !reducedMotion) {
      thoughtEl.classList.remove('is-swapping');
      void thoughtEl.offsetWidth;
      thoughtEl.classList.add('is-swapping');
    } else {
      thoughtEl.classList.add('is-visible');
    }
    clearTimeout(thoughtTimer);
    thoughtTimer = window.setTimeout(() => {
      thoughtEl.classList.remove('is-visible', 'is-swapping');
    }, 4500);
  };

  const fluted = createFlutedBg(flutedCanvas, { initialTheme: isNight ? 1 : 0 });
  const avatar = createAvatarHead(avatarCanvas, {
    initialTheme: isNight ? 1 : 0,
    onThought: showThought,
  });
  const systems = createSystemsMesh({
    canvas: systemsCanvas,
    cardsContainer: systemsCards,
    vignetteEl: systemsVignette,
    initialTheme: isNight ? 1 : 0,
    onSelectProject: (projectId) => {
      stopAutoDive();
      onSelectProject?.(projectId);
    },
  });

  function updateSystemsProgressHud(val) {
    if (systemsProgressFill) {
      const pct = Math.max(4, Math.min(100, val * 100));
      systemsProgressFill.style.width = `${pct.toFixed(1)}%`;
    }
    if (systemsProgressStage) {
      const num = val < 0.30 ? '01' : val < 0.58 ? '02' : val < 0.82 ? '03' : '04';
      systemsProgressStage.textContent = num;
    }
  }

  function syncNavHighlight() {
    navItems.forEach((btn) => {
      const target = btn.dataset.nav;
      const active = target === 'projects' && (currentAct === 2 || currentAct === 3);
      btn.classList.toggle('is-active', active);
    });
  }

  function syncLoops() {
    if (stagePaused) {
      fluted.pause();
      avatar.pause();
      systems.pause();
      return;
    }

    if (currentAct === 1) {
      systems.pause();
      avatar.setPortalMode(false);
      avatar.setTheme(isNight ? 1 : 0, true);
      fluted.resume();
      avatar.resume();
    } else if (currentAct === 2) {
      fluted.pause();
      avatar.pause();
      systems.resume();
    } else {
      fluted.pause();
      avatar.setPortalMode(true);
      avatar.setTheme(isNight ? 1 : 0, true);
      systems.resume();
      avatar.resume();
    }
  }

  function setAct(nextAct, { silent = false } = {}) {
    const prev = currentAct;
    currentAct = nextAct;
    heroEl.setAttribute('data-act', String(currentAct));
    if (currentAct !== 1) {
      thoughtEl?.classList.remove('is-visible');
    }
    const portalUi = heroEl.querySelector('#portal-ui');
    if (portalUi) {
      portalUi.setAttribute('aria-hidden', String(currentAct !== 3));
    }
    syncNavHighlight();
    if (!silent && prev !== currentAct) {
      syncLoops();
    }
  }

  function stopAutoDive() {
    if (autoDiveRaf) {
      cancelAnimationFrame(autoDiveRaf);
      autoDiveRaf = 0;
    }
  }

  function setSystemsProgress(val, instant = false) {
    systemsProgress = Math.max(0, Math.min(1, Number(val) || 0));
    systems.setProgress(systemsProgress, instant);
    updateSystemsProgressHud(systemsProgress);

    if (systemsProgress <= 0.001) {
      if (currentAct !== 1) setAct(1);
    } else if (systemsProgress >= ACT_3_THRESHOLD) {
      if (currentAct !== 3) setAct(3);
    } else if (currentAct !== 2) {
      setAct(2);
    }
  }

  function glideSystemsTo(targetVal, durationMs = 720) {
    stopAutoDive();
    if (reducedMotion) {
      setSystemsProgress(targetVal, true);
      return;
    }
    const clampedTarget = Math.max(0, Math.min(1, targetVal));
    if (currentAct === 1 && clampedTarget > 0) {
      systemsProgress = 0;
      systems.setProgress(0, true);
      setAct(2);
    }
    const startVal = systemsProgress;
    const t0 = performance.now();
    const step = (now) => {
      const u = Math.min(1, (now - t0) / Math.max(120, durationMs));
      const eased = easeInOutCubic(u);
      setSystemsProgress(startVal + (clampedTarget - startVal) * eased, false);
      if (u < 1) {
        autoDiveRaf = requestAnimationFrame(step);
      } else {
        autoDiveRaf = 0;
        setSystemsProgress(clampedTarget, false);
      }
    };
    autoDiveRaf = requestAnimationFrame(step);
  }

  function startSystemsDive({ autoPlay = true } = {}) {
    stopAutoDive();
    if (reducedMotion) {
      systemsProgress = 1;
      systems.setProgress(1, true);
      setAct(3);
      return;
    }

    if (currentAct === 1) {
      systemsProgress = 0;
      systems.setProgress(0, true);
      setAct(2);
    } else if (currentAct === 3) {
      systemsProgress = 0;
      systems.setProgress(0, true);
      setAct(2);
    }

    if (!autoPlay) return;

    const startVal = systemsProgress;
    const distance = Math.max(0.05, 1 - startVal);
    const duration = AUTO_DIVE_MS * distance;
    const t0 = performance.now();

    const step = (now) => {
      const u = Math.min(1, (now - t0) / duration);
      const eased = easeInOutCubic(u);
      const next = startVal + (1 - startVal) * eased;
      setSystemsProgress(next, false);
      if (u < 1) {
        autoDiveRaf = requestAnimationFrame(step);
      } else {
        autoDiveRaf = 0;
        setSystemsProgress(1, false);
        setAct(3);
      }
    };
    autoDiveRaf = requestAnimationFrame(step);
  }

  function scrubSystems(deltaNormalized) {
    stopAutoDive();
    const next = Math.max(0, Math.min(1, systemsProgress + deltaNormalized));
    if (next <= 0.002 && deltaNormalized < 0) {
      setSystemsProgress(0, true);
      return 'home';
    }
    setSystemsProgress(next, false);
    return currentAct === 3 ? 'portal' : 'systems';
  }

  function returnHome() {
    stopAutoDive();
    systemsProgress = 0;
    systems.setProgress(0, true);
    heroEl.classList.remove('is-exiting');
    setAct(1);
    syncLoops();
  }

  // Theme toggle: Studio Ice (0.0) <-> Arctic Night (1.0)
  const applyTheme = (night, instant = false) => {
    isNight = Boolean(night);
    document.documentElement.setAttribute('data-theme', isNight ? 'night' : 'ice');
    if (themeBtn) {
      themeBtn.setAttribute(
        'aria-label',
        isNight ? 'Switch to Studio Ice theme' : 'Switch to Arctic Night theme'
      );
      themeBtn.setAttribute('aria-pressed', String(isNight));
    }
    const v = isNight ? 1 : 0;
    fluted.setTheme(v, instant);
    systems.setTheme(v, instant);
    if (currentAct === 1 || currentAct === 3) avatar.setTheme(v, instant);
  };

  applyTheme(isNight, true);
  updateClock();
  clockTimer = window.setInterval(updateClock, 15000);

  themeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    applyTheme(!isNight);
  });

  // Subtle magnetic pointer follow on primary CTAs
  const bindMagnetic = (btn, mx = 5, my = 4) => {
    if (!btn) return;
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * mx;
      const dy = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * my;
      btn.style.setProperty('--mag-x', `${dx.toFixed(2)}px`);
      btn.style.setProperty('--mag-y', `${dy.toFixed(2)}px`);
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.setProperty('--mag-x', '0px');
      btn.style.setProperty('--mag-y', '0px');
    });
  };

  bindMagnetic(workstationBtn, 4, 3);
  bindMagnetic(portalOpenBtn, 5, 4);

  // Ice-blue optical prism caustic reflection triggered from exact pointer/click point
  const bindPrismReflection = (el, { subtle = false } = {}) => {
    if (!el) return;
    let flare = el.querySelector('.prism-flare');
    if (!flare) {
      flare = document.createElement('span');
      flare.className = subtle ? 'prism-flare prism-flare--subtle' : 'prism-flare';
      flare.setAttribute('aria-hidden', 'true');
      el.appendChild(flare);
    }

    let clearTimer = 0;
    const trigger = (clientX, clientY) => {
      if (reducedMotion) return;
      const r = el.getBoundingClientRect();
      const px = typeof clientX === 'number' && r.width
        ? Math.max(0, Math.min(r.width, clientX - r.left))
        : r.width * 0.5;
      const py = typeof clientY === 'number' && r.height
        ? Math.max(0, Math.min(r.height, clientY - r.top))
        : r.height * 0.5;

      el.style.setProperty('--px', `${px.toFixed(1)}px`);
      el.style.setProperty('--py', `${py.toFixed(1)}px`);
      el.classList.remove('is-prism-bursting');
      void flare.offsetWidth;
      el.classList.add('is-prism-bursting');

      clearTimeout(clearTimer);
      clearTimer = window.setTimeout(() => {
        el.classList.remove('is-prism-bursting');
      }, 500);
    };

    el.addEventListener('pointerdown', (e) => {
      trigger(e.clientX, e.clientY);
    });
    el.addEventListener('click', (e) => {
      // Handle keyboard activation (Enter/Space) which emits detail === 0 without pointerdown
      if (e.detail === 0) trigger();
    });
  };

  bindPrismReflection(workstationBtn, { subtle: false });
  bindPrismReflection(portalOpenBtn, { subtle: false });
  bindPrismReflection(contactBtn, { subtle: true });
  navItems.forEach((btn) => bindPrismReflection(btn, { subtle: true }));

  // Top-left standalone brand mark returns to Act 1 Hero
  brandLink?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    returnHome();
  });

  // Bottom-center scroll cue glides smoothly into Stage 1 Horizon Gravity Well
  scrollCueBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    glideSystemsTo(0.08, 680);
  });

  // Optional jump link inside the Act 2 progress pill
  systemsJumpFinale?.addEventListener('click', (e) => {
    e.stopPropagation();
    startSystemsDive({ autoPlay: true });
  });

  // Top-center nav pill actions (Projects · Workstation · Resume)
  navItems.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = btn.dataset.nav;
      if (action === 'projects') {
        glideSystemsTo(0.08, 700);
      } else if (action === 'workstation') {
        stopAutoDive();
        onEnterWorkstation?.();
      } else if (action === 'resume') {
        if (RESUME_PDF_URL) {
          window.open(RESUME_PDF_URL, '_blank', 'noopener,noreferrer');
        } else {
          showToast(RESUME_TOAST_MESSAGE);
        }
      }
    });
  });

  // Top-right Contact Me pill is a real Gmail compose link — stop dive without intercepting navigation
  contactBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    stopAutoDive();
  });

  // Act 1 Right Anchor CTA
  workstationBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    stopAutoDive();
    onEnterWorkstation?.();
  });

  // Act 1 avatar hover moods & click reaction
  const bindMood = (el, mood) => {
    el?.addEventListener('pointerenter', () => avatar.setHoverMood(mood));
    el?.addEventListener('pointerleave', () => avatar.setHoverMood(null));
  };

  bindMood(workstationBtn, 'excited');
  bindMood(contactBtn, 'playful');
  bindMood(headHit, 'warm');

  headHit?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (currentAct === 1) avatar.triggerHeadClick();
  });

  // Act 3 Portal Finale interactions (head, speech bubble, and CTA all open Workstation)
  const triggerPortalOpen = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (currentAct !== 3) return;
    stopAutoDive();
    onEnterWorkstation?.();
  };

  portalBubble?.addEventListener('click', triggerPortalOpen);
  portalHeadHit?.addEventListener('click', triggerPortalOpen);
  portalOpenBtn?.addEventListener('click', triggerPortalOpen);

  portalHeadHit?.addEventListener('pointerenter', () => {
    portalBubble?.classList.add('is-hovered');
    avatar.setHoverMood('warm');
  });
  portalHeadHit?.addEventListener('pointerleave', () => {
    portalBubble?.classList.remove('is-hovered');
    avatar.setHoverMood(null);
  });
  portalBubble?.addEventListener('pointerenter', () => {
    avatar.setHoverMood('playful');
  });
  portalBubble?.addEventListener('pointerleave', () => {
    avatar.setHoverMood(null);
  });
  bindMood(portalOpenBtn, 'excited');

  const replayEntrance = () => {
    heroEl.classList.remove('is-exiting', 'is-entered');
    void heroEl.offsetWidth;
    requestAnimationFrame(() => heroEl.classList.add('is-entered'));
  };

  const api = {
    mount() {
      fluted.mount();
      avatar.mount();
      systems.mount();
      setAct(1, { silent: true });
    },
    pause() {
      stagePaused = true;
      stopAutoDive();
      fluted.pause();
      avatar.pause();
      systems.pause();
    },
    resume() {
      stagePaused = false;
      syncLoops();
    },
    resize() {
      fluted.resize();
      avatar.resize();
      systems.resize();
    },
    isRunning() {
      return fluted.isRunning() || avatar.isRunning() || systems.isRunning();
    },
    getLoopStatus() {
      return {
        fluted: fluted.isRunning(),
        avatar: avatar.isRunning(),
        systems: systems.isRunning(),
      };
    },
    getAct() {
      return currentAct;
    },
    getSystemsProgress() {
      return systemsProgress;
    },
    isAutoDiving() {
      return autoDiveRaf !== 0;
    },
    stopAutoDive,
    startSystemsDive,
    scrubSystems,
    setSystemsProgress,
    returnHome,
    triggerPullbackBeat() {
      heroEl.classList.add('is-exiting');
      avatar.setHoverMood('playful');
      setTimeout(() => avatar.setHoverMood(null), 650);
    },
    replayEntrance,
    setTheme(mode, instant = false) {
      applyTheme(mode === 'night', instant);
    },
    setAvatarState(opts) {
      return avatar.setTestState(opts);
    },
    clearAvatarState() {
      avatar.clearTestState();
    },
    triggerHeadClick() {
      avatar.triggerHeadClick();
    },
    getExpressions() {
      return avatar.getLoadedExpressions();
    },
    dispose() {
      stopAutoDive();
      clearTimeout(thoughtTimer);
      clearTimeout(toastTimer);
      clearInterval(clockTimer);
      fluted.dispose();
      avatar.dispose();
      systems.dispose();
    },
  };

  window.__PORTFOLIO_TEST__ = {
    setTheme: (mode, instant = true) => api.setTheme(mode, instant),
    setAvatarState: (opts) => api.setAvatarState(opts),
    clearAvatarState: () => api.clearAvatarState(),
    triggerHeadClick: () => api.triggerHeadClick(),
    getExpressions: () => api.getExpressions(),
    getAct: () => api.getAct(),
    getSystemsProgress: () => api.getSystemsProgress(),
    setSystemsProgress: (val, instant = true) => api.setSystemsProgress(val, instant),
    startSystemsDive: (autoPlay = true) => api.startSystemsDive({ autoPlay }),
    returnHome: () => api.returnHome(),
  };

  return api;
}
