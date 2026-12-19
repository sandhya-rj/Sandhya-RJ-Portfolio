/**
 * Lightweight IntersectionObserver visibility controller for modular WebGL sections.
 * Every registered section implements:
 *   { mount(), pause(), resume(), dispose() }
 * Ensures zero GPU waste or WebGL context leaks when future sections are added below the Hero.
 */
export function createSectionController(sectionEl, moduleInstance, options = {}) {
  const threshold = options.threshold ?? 0.01;
  let mounted = false;
  let visible = false;
  let disposed = false;

  const sync = () => {
    if (disposed || !mounted) return;
    if (visible && !document.hidden) {
      moduleInstance.resume?.();
    } else {
      moduleInstance.pause?.();
    }
  };

  const io = new IntersectionObserver(
    (entries) => {
      const entry = entries[0];
      visible = Boolean(entry?.isIntersecting);
      sync();
    },
    { threshold }
  );

  const onVisibility = () => sync();

  return {
    mount() {
      if (mounted || disposed) return;
      mounted = true;
      moduleInstance.mount?.();
      io.observe(sectionEl);
      document.addEventListener('visibilitychange', onVisibility);
      sync();
    },
    pause() {
      moduleInstance.pause?.();
    },
    resume() {
      sync();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      moduleInstance.dispose?.();
    },
  };
}
