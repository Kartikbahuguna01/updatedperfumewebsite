/**
 * Boot: runs in <head> before first paint.
 *
 * Flags JS support (the page hides animated elements until the motion layer
 * is ready) and installs a fail-safe: if js/features/motion.js has not marked
 * the page ready after 6 s (e.g. the CDN is blocked), content is revealed anyway.
 */
document.documentElement.classList.add('js');

setTimeout(() => {
  if (!window.__essenceReady) {
    document.documentElement.classList.remove('js');
    document.documentElement.classList.add('loaded');
  }
}, 6000);
