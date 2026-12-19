import { createFlutedBg } from './flutedBg.js';
import { createAvatarHead } from './avatarHead.js';

export function initHero(heroEl, { onEnterWorkstation } = {}) {
  const flutedCanvas = heroEl.querySelector('.hero__fluted');
  const avatarCanvas = heroEl.querySelector('.hero__avatar');
  const headHit = heroEl.querySelector('.hero__head-hit');
  const thoughtEl = heroEl.querySelector('.hero__thought');
  const themeBtn = heroEl.querySelector('.hero__theme-btn');
  const enterBtn = heroEl.querySelector('#hero-enter-btn');

  let isNight = document.documentElement.getAttribute('data-theme') === 'night';
  let thoughtTimer = 0;

  const showThought = (text) => {
    if (!thoughtEl) return;
    thoughtEl.textContent = text;
    thoughtEl.classList.add('is-visible');
    clearTimeout(thoughtTimer);
    thoughtTimer = window.setTimeout(() => {
      thoughtEl.classList.remove('is-visible');
    }, 1800);
  };

  const fluted = createFlutedBg(flutedCanvas, { initialTheme: isNight ? 1 : 0 });
  const avatar = createAvatarHead(avatarCanvas, {
    initialTheme: isNight ? 1 : 0,
    onThought: showThought,
  });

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
    avatar.setTheme(v, instant);
  };

  applyTheme(isNight, true);

  themeBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    applyTheme(!isNight);
  });

  // Subtle magnetic pointer follow (+-5px) on Enter Workstation CTA
  if (enterBtn) {
    enterBtn.addEventListener('pointermove', (e) => {
      const r = enterBtn.getBoundingClientRect();
      const dx = ((e.clientX - (r.left + r.width / 2)) / (r.width / 2)) * 5;
      const dy = ((e.clientY - (r.top + r.height / 2)) / (r.height / 2)) * 4;
      enterBtn.style.setProperty('--mag-x', `${dx.toFixed(2)}px`);
      enterBtn.style.setProperty('--mag-y', `${dy.toFixed(2)}px`);
    });
    enterBtn.addEventListener('pointerleave', () => {
      enterBtn.style.setProperty('--mag-x', '0px');
      enterBtn.style.setProperty('--mag-y', '0px');
    });
    enterBtn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      onEnterWorkstation?.();
    });
  }

  // Context-aware facial choreography (using existing expressions.json only)
  const bindMood = (selector, mood) => {
    heroEl.querySelectorAll(selector).forEach((el) => {
      el.addEventListener('pointerenter', () => avatar.setHoverMood(mood));
      el.addEventListener('pointerleave', () => avatar.setHoverMood(null));
    });
  };

  bindMood('.hero__brand', 'warm');
  bindMood('.hero__headline', 'curious');
  bindMood('.hero__status', 'playful');
  bindMood('.hero__cta', 'excited');

  headHit?.addEventListener('click', (e) => {
    e.stopPropagation();
    avatar.triggerHeadClick();
  });
  headHit?.addEventListener('pointerenter', () => avatar.setHoverMood('warm'));
  headHit?.addEventListener('pointerleave', () => avatar.setHoverMood(null));

  const replayEntrance = () => {
    heroEl.classList.remove('is-exiting', 'is-entered');
    void heroEl.offsetWidth;
    requestAnimationFrame(() => heroEl.classList.add('is-entered'));
  };

  const api = {
    mount() {
      fluted.mount();
      avatar.mount();
    },
    pause() {
      fluted.pause();
      avatar.pause();
    },
    resume() {
      fluted.resume();
      avatar.resume();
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
      clearTimeout(thoughtTimer);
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
  };

  return api;
}
