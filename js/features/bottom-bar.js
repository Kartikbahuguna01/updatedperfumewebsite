/**
 * Phone bottom bar: Home · Shop · Cart · Account.
 *
 * - Home / Shop scroll the page and highlight whichever section is on screen.
 * - Cart / Account open the same panels as the desktop nav (see Essence.shop).
 * - Search is not here: on phones it sits beside the hamburger in the top bar.
 *
 * The bar is hidden by CSS above 700px, so nothing here needs a screen-size check.
 */
(() => {
  'use strict';

  const { $, $$ } = Essence.utils;

  const bar = $('.bottom-nav');
  const hero = $('.hero');
  if (!bar || !hero) return;

  const items = $$('[data-nav]', bar);
  const SCROLLED_PAST_HERO = 0.55; // share of the hero that must scroll away to count as "Shop"

  /** Smooth scroll through Lenis when it is running, otherwise the browser's own. */
  function scrollToTarget(target) {
    const instant = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (window.__lenis) return window.__lenis.scrollTo(target, { immediate: instant });

    const top = target === 0 ? 0 : $(target).getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top, behavior: instant ? 'auto' : 'smooth' });
  }

  /** Leaves an open product page first (the bar stays on top of it), then runs the action. */
  function leavePage(action) {
    const page = Essence.productPage;
    if (!page || !page.isOpen()) return action();
    page.close();
    setTimeout(action, 160); // let the browser finish going back before scrolling
  }

  const actions = {
    home: () => leavePage(() => scrollToTarget(0)),
    shop: () => leavePage(() => scrollToTarget('#collection')),
    cart: (trigger) => Essence.shop.openCart(trigger),
    account: (trigger) => Essence.shop.openAccount(trigger),
  };

  bar.addEventListener('click', (event) => {
    const item = event.target.closest('[data-nav]');
    if (item) actions[item.dataset.nav](item);
  });

  /** Highlights Home while the hero is in view, Shop afterwards (and while a product is open). */
  function markActiveSection() {
    const productOpen = document.body.classList.contains('pd-open');
    const inHero = !productOpen && window.scrollY < hero.offsetHeight * SCROLLED_PAST_HERO;
    items.forEach((item) => {
      const active = item.dataset.nav === (inHero ? 'home' : 'shop');
      item.classList.toggle('is-active', active);
      if (item.dataset.nav === 'home' || item.dataset.nav === 'shop') {
        item.setAttribute('aria-current', active ? 'true' : 'false');
      }
    });
  }

  window.addEventListener('scroll', markActiveSection, { passive: true });
  document.addEventListener('essence:page', markActiveSection);
  markActiveSection();
})();
