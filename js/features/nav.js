/**
 * Navigation behaviour
 *
 * Desktop / tablet: the nav floats at the bottom of the hero. Once the user
 * scrolls far enough that it would leave the viewport, it is pinned to the
 * top of the screen (.is-fixed).
 *
 * Phone: the nav is always a top bar; it gains a solid background (.is-solid)
 * after a small scroll so it stays readable over the product images.
 */
(() => {
  'use strict';

  const hero = document.querySelector('.hero');
  const nav = document.querySelector('.site-nav');
  if (!hero || !nav) return;

  const PHONE_QUERY = window.matchMedia('(max-width: 700px)');
  const NAV_BOTTOM_OFFSET = 40; // keep in sync with --nav-bottom in css/tokens.css
  const PIN_MARGIN = 16; // distance from the top once pinned
  const SOLID_AFTER = 30; // phone: px scrolled before the bar turns solid

  function update() {
    if (PHONE_QUERY.matches) {
      nav.classList.remove('is-fixed');
      nav.classList.toggle('is-solid', window.scrollY > SOLID_AFTER);
      return;
    }

    nav.classList.remove('is-solid');
    const restingTop = hero.offsetHeight - NAV_BOTTOM_OFFSET - nav.offsetHeight;
    nav.classList.toggle('is-fixed', window.scrollY > restingTop - PIN_MARGIN);
  }

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
})();
