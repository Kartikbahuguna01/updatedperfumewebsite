/**
 * "Coming soon" sections (Nº 10 and Nº 11). Every `.soon` section on the page
 * gets the same three behaviours:
 *
 *  1. Flashlight   A circle of the sharp scene follows the cursor (or finger).
 *                  When nobody is pointing at it, the light drifts around slowly
 *                  by itself, so the effect is visible on phones too.
 *                  Writes three CSS variables on the section: --mx, --my (centre,
 *                  px) and --r (radius, px).
 *  2. Blur         The background eases slightly sharper as the section scrolls
 *                  in (GSAP + ScrollTrigger; skipped if they are not loaded).
 *  3. Notify me    Validates the email and keeps it in localStorage
 *                  (`essence-notify`). There is no backend: nothing is sent.
 *
 * Styles live in css/27-coming-soon.css.
 */
(() => {
  'use strict';

  const { $, storage, shake } = Essence.utils;

  const FLASHLIGHT_RADIUS = 52; // px
  const GLIDE_MS = 180; // time constant of the light's easing: higher = lazier
  const STORAGE_KEY = 'essence-notify';
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const REDUCED_MOTION = matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('.soon').forEach((section) => {
    initFlashlight(section);
    initBlurOnScroll(section);
    initNotifyForm(section);
  });

  /* ---------- 1. Flashlight ---------- */
  function initFlashlight(section) {
    const light = { x: 0, y: 0, r: FLASHLIGHT_RADIUS }; // what is drawn
    const target = { x: 0, y: 0, r: FLASHLIGHT_RADIUS }; // where it is heading
    let pointing = false; // is a cursor / finger on the section?
    let frame = 0;
    let lastTime = 0;

    function paint() {
      section.style.setProperty('--mx', light.x.toFixed(1) + 'px');
      section.style.setProperty('--my', light.y.toFixed(1) + 'px');
      section.style.setProperty('--r', light.r.toFixed(1) + 'px');
    }

    function centre() {
      light.x = target.x = section.clientWidth / 2;
      light.y = target.y = section.clientHeight * 0.52;
      paint();
    }

    function pointAt(event) {
      const box = section.getBoundingClientRect();
      target.x = event.clientX - box.left;
      target.y = event.clientY - box.top;
      pointing = true;
    }

    /** Idle: drift along a slow, smooth path across the scene. */
    function drift(time) {
      const width = section.clientWidth;
      const height = Math.min(section.clientHeight, 805);
      target.x = width * (0.5 + 0.3 * Math.sin(time * 0.0005));
      target.y = height * (0.46 + 0.14 * Math.sin(time * 0.00071 + 1.3));
      target.r = FLASHLIGHT_RADIUS * (0.85 + 0.1 * Math.sin(time * 0.0009));
    }

    function tick(time) {
      if (!pointing && !REDUCED_MOTION) drift(time);

      // Frame-rate independent easing, so the glide feels the same on any screen
      const elapsed = Math.min(64, time - (lastTime || time));
      lastTime = time;
      const ease = REDUCED_MOTION ? 1 : 1 - Math.exp(-elapsed / GLIDE_MS);

      light.x += (target.x - light.x) * ease;
      light.y += (target.y - light.y) * ease;
      light.r += (target.r - light.r) * ease;
      paint();
      frame = requestAnimationFrame(tick);
    }

    function start() {
      if (frame) return;
      lastTime = 0;
      frame = requestAnimationFrame(tick);
    }

    function stop() {
      cancelAnimationFrame(frame);
      frame = 0;
    }

    centre();
    section.addEventListener('pointermove', pointAt);
    section.addEventListener('pointerdown', pointAt);
    section.addEventListener('pointerleave', () => (pointing = false));
    section.addEventListener('pointercancel', () => (pointing = false));
    window.addEventListener('resize', centre);

    // Only animate while the section is on screen
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop())).observe(
        section,
      );
    } else {
      start();
    }
  }

  /* ---------- 2. Blur eases as the section scrolls in ---------- */
  function initBlurOnScroll(section) {
    if (!window.gsap || !window.ScrollTrigger || REDUCED_MOTION) return;

    gsap.fromTo(
      section,
      { '--soon-blur': '36px' },
      {
        '--soon-blur': '26px',
        ease: 'none',
        scrollTrigger: { trigger: section, start: 'top bottom', end: 'center center', scrub: true },
      },
    );
  }

  /* ---------- 3. Notify me ---------- */
  function initNotifyForm(section) {
    const input = $('input[type="email"]', section);
    const button = $('.soon__button', section);
    const status = $('.soon__status', section);
    const row = $('.soon__notify-row', section);

    const say = (message) => {
      status.textContent = message;
    };

    function subscribe() {
      const email = input.value.trim().toLowerCase();

      if (!EMAIL_PATTERN.test(email)) {
        say('Please enter a valid email address.');
        shake(row);
        input.focus();
        return;
      }

      const list = storage.get(STORAGE_KEY, []);
      if (!list.includes(email)) storage.set(STORAGE_KEY, [...list, email]);
      input.value = '';
      say('You are on the list. We will write when it is ready.');
    }

    button.addEventListener('click', subscribe);
    input.addEventListener('input', () => say(''));
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      subscribe();
    });
  }
})();
