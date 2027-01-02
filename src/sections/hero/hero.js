import { createFlutedBg } from './flutedBg.js';
import { createAvatarHead } from './avatarHead.js';
import { attachLiquidGlass } from './liquidGlassButton.js';

const TOAST_MS = 3500;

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
    onOpenProjects,
    onReturnHome,
    onFirstFrame,
  } = {}
) {
  const flutedCanvas = heroEl.querySelector('.hero__fluted');
  const avatarCanvas = heroEl.querySelector('.hero__avatar');
  const headHit = heroEl.querySelector('#hero-head-hit');
  const thoughtEl = heroEl.querySelector('.hero__thought');
  const themeBtn = heroEl.querySelector('.hero__theme-btn');
  const brandLink = heroEl.querySelector('#hud-brand-link');
  const scrollCueBtn = heroEl.querySelector('#hud-scroll-cue');
  const toastEl = heroEl.querySelector('#hud-toast');
  const clockEl = heroEl.querySelector('#hud-clock');
  const contactBtn = heroEl.querySelector('#hud-contact-btn');
  const workstationBtn = heroEl.querySelector('#hero-workstation-btn');
  const navItems = Array.from(heroEl.querySelectorAll('.hud-nav__item'));

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let isNight = document.documentElement.getAttribute('data-theme') === 'night';
  let stagePaused = false;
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
    }, TOAST_MS);
  };

  const updateClock = () => {
    if (clockEl) clockEl.textContent = formatIstClock();
  };

  const showThought = (text) => {
    if (!thoughtEl) return;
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

  const pills = [
    { el: workstationBtn, primary: true },
    ...Array.from(heroEl.querySelectorAll('.hud-pill, .hero__theme-btn'), (el) => ({ el })),
  ];
  const fluted = createFlutedBg(flutedCanvas, { initialTheme: isNight ? 1 : 0, pills });
  const bubbles = pills.map(({ el }) => attachLiquidGlass(el)).filter(Boolean);
  const avatar = createAvatarHead(avatarCanvas, {
    initialTheme: isNight ? 1 : 0,
    onThought: showThought,
    onFirstFrame,
  });

  function syncLoops() {
    if (stagePaused) {
      fluted.pause();
      avatar.pause();
      return;
    }
    fluted.resume();
    avatar.resume();
  }

  function returnHome() {
    heroEl.classList.remove('is-exiting');
    syncLoops();
  }

  // Theme toggle: Studio Ice (0.0) <-> Arctic Night (1.0)
  const applyTheme = (night, instant = false) => {
    isNight = Boolean(night);
    document.documentElement.setAttribute('data-theme', isNight ? 'night' : 'ice');
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', isNight ? '#030914' : '#c3e0fc');
    });
    if (themeBtn) {
      themeBtn.setAttribute(
        'aria-label',
        isNight ? 'Switch to Studio Ice theme' : 'Switch to Arctic Night theme'
      );
      themeBtn.setAttribute('aria-pressed', String(isNight));
    }
    const v = isNight ? 1 : 0;
    fluted.setTheme(v, instant);
    avatar.setTheme(v, instant);
  };

  applyTheme(isNight, true);
  updateClock();
  clockTimer = window.setInterval(updateClock, 15000);

  themeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    applyTheme(!isNight);
  });

  // Subtle magnetic pointer follow on primary CTA
  const bindMagnetic = (btn, mx = 5, my = 4) => {
    if (!btn || reducedMotion) return;
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      const dx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * mx;
      const dy = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * my;
      // Whole device pixels only, so the label stays sharp while it moves
      const dpr = window.devicePixelRatio || 1;
      const snap = (v) => `${(Math.round(v * dpr) / dpr).toFixed(3)}px`;
      btn.style.setProperty('--mag-x', snap(dx));
      btn.style.setProperty('--mag-y', snap(dy));
    });
    btn.addEventListener('pointerleave', () => {
      btn.style.setProperty('--mag-x', '0px');
      btn.style.setProperty('--mag-y', '0px');
    });
  };

  bindMagnetic(workstationBtn, 3, 1);

  // Top-left standalone brand mark returns cleanly to Hero
  brandLink?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    onReturnHome?.();
    returnHome();
  });

  // Bottom-center scroll cue transitions directly into Workstation
  scrollCueBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    onEnterWorkstation?.();
  });

  // Top-center nav pill actions (Projects · Workstation · Resume opens PDF in a new tab)
  navItems.forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const action = btn.dataset.nav;
      if (action === 'projects') {
        onOpenProjects?.();
      } else if (action === 'workstation') {
        onEnterWorkstation?.();
      }
    });
  });

  contactBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
  });

  // Right Anchor CTA
  workstationBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    onEnterWorkstation?.();
  });

  // Avatar hover moods & click reaction
  const bindMood = (el, mood) => {
    el?.addEventListener('pointerenter', () => avatar.setHoverMood(mood));
    el?.addEventListener('pointerleave', () => avatar.setHoverMood(null));
  };

  bindMood(workstationBtn, 'excited');
  bindMood(contactBtn, 'playful');
  bindMood(headHit, 'warm');

  headHit?.addEventListener('click', (e) => {
    e.stopPropagation();
    avatar.triggerHeadClick();
  });

  const replayEntrance = () => {
    heroEl.classList.remove('is-exiting', 'is-entered');
    void heroEl.offsetWidth;
    requestAnimationFrame(() => heroEl.classList.add('is-entered'));
    fluted.setGlassVisible(true);
  };

  const api = {
    mount() {
      fluted.mount();
      avatar.mount();
    },
    pause() {
      stagePaused = true;
      fluted.pause();
      avatar.pause();
    },
    release() {
      fluted.release();
      avatar.release();
    },
    restore() {
      fluted.restore();
      avatar.restore();
    },
    resume() {
      stagePaused = false;
      fluted.restore();
      avatar.restore();
      syncLoops();
    },
    resize() {
      fluted.resize();
      avatar.resize();
    },
    isRunning() {
      return fluted.isRunning() || avatar.isRunning();
    },
    getLoopStatus() {
      return {
        fluted: fluted.isRunning(),
        avatar: avatar.isRunning(),
      };
    },
    returnHome,
    triggerPullbackBeat() {
      heroEl.classList.add('is-exiting');
      // The glass lives in the visual layer, so it has to leave with its labels
      fluted.setGlassVisible(false);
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
    getHeadBounds() {
      return avatar.getHeadBounds();
    },
    dispose() {
      clearTimeout(thoughtTimer);
      clearTimeout(toastTimer);
      clearInterval(clockTimer);
      bubbles.forEach((bubble) => bubble.dispose());
      fluted.dispose();
      avatar.dispose();
    },
  };

  window.__PORTFOLIO_TEST__ = {
    setTheme: (mode, instant = true) => api.setTheme(mode, instant),
    setAvatarState: (opts) => api.setAvatarState(opts),
    clearAvatarState: () => api.clearAvatarState(),
    triggerHeadClick: () => api.triggerHeadClick(),
    getExpressions: () => api.getExpressions(),
    getHeadBounds: () => api.getHeadBounds(),
    returnHome: () => api.returnHome(),
    getBubbles: () => bubbles.map((bubble) => bubble.getState()),
  };

  return api;
}
