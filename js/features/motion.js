/** Motion layer: one config, one easing family, transform/opacity/clip-path only. */
(() => {
  'use strict';
  const root = document.documentElement;
  if (
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !window.gsap ||
    !window.ScrollTrigger
  ) {
    root.classList.remove('js');
    return;
  }
  window.__essenceReady = true;
  gsap.registerPlugin(ScrollTrigger);
  const C = {
    ease: 'expo.out',
    slow: 1.7,
    mid: 1.2,
    fast: 0.7,
    dist: 24,
    stagger: 0.06,
    parallax: [44, 56],
  };
  gsap.defaults({ ease: C.ease });
  const $ = (s, r = document) => [...r.querySelectorAll(s)];
  const desktop = matchMedia('(min-width:1101px)').matches;

  /* Smooth scroll */
  let lenis;
  if (window.Lenis) {
    lenis = window.__lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    $('a[href^="#"]').forEach((a) =>
      a.addEventListener('click', (e) => {
        const id = a.getAttribute('href'),
          t = id.length > 1 && document.querySelector(id);
        if (t) {
          e.preventDefault();
          lenis.scrollTo(t);
        }
      }),
    );
  }

  /* Intro: hero + nav */
  function intro() {
    lenis && lenis.start();
    gsap
      .timeline()
      .fromTo(
        '.hero__title',
        { clipPath: 'inset(100% 0 0 0)', opacity: 1 },
        { clipPath: 'inset(0% 0 0 0)', duration: C.slow, clearProps: 'clipPath' },
      )
      .to('.topbar', { opacity: 1, duration: C.mid }, 0.2)
      .to('.hero__cta', { opacity: 1, duration: C.mid }, 0.7)
      .to('.site-nav', { opacity: 1, duration: C.mid }, 0.8)
      .from('.site-nav button', { opacity: 0, duration: C.mid, stagger: C.stagger }, 0.9);
  }

  /* Page is ready: reveal the hero */
  root.classList.add('loaded');
  intro();

  /* Collection band */
  gsap.fromTo(
    '.collection-band',
    { clipPath: 'inset(0 100% 0 0)', letterSpacing: '0.3em' },
    {
      clipPath: 'inset(0 0% 0 0)',
      letterSpacing: '0.135em',
      duration: C.slow,
      clearProps: 'clipPath',
      scrollTrigger: { trigger: '.collection-band', start: 'top 90%' },
    },
  );

  /* Product sections */
  $('.product').forEach((sec) => {
    const card = $('.product-card', sec)[0];
    const q = (s) => $(s, card);
    if (desktop) {
      gsap.fromTo(
        sec,
        { backgroundPositionY: C.parallax[0] + '%' },
        {
          backgroundPositionY: C.parallax[1] + '%',
          ease: 'none',
          scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true },
        },
      );
    }
    gsap
      .timeline({ scrollTrigger: { trigger: sec, start: 'top 72%' } })
      .fromTo(
        sec,
        { clipPath: 'inset(10% 0% 0% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: C.slow, clearProps: 'clipPath' },
      )
      .fromTo(card, { y: C.dist, opacity: 0 }, { y: 0, opacity: 1, duration: C.mid }, 0.4)
      .fromTo(
        q('.product-card__name'),
        { clipPath: 'inset(100% 0 0 0)', y: 14 },
        { clipPath: 'inset(0% 0 0 0)', y: 0, duration: C.slow, clearProps: 'clipPath' },
        0.6,
      )
      .fromTo(
        q(
          '.product-card__pricing, .product-card__details, .product-card__quantity, .product-card__add',
        ),
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: C.mid, stagger: C.stagger },
        0.8,
      );
  });

  /* Footer */
  gsap
    .timeline({ scrollTrigger: { trigger: '.site-footer', start: 'top 60%' } })
    .fromTo(
      '.site-footer__panel',
      { opacity: 0, clipPath: 'inset(8% 0 0 0)' },
      { opacity: 1, clipPath: 'inset(0% 0 0 0)', duration: C.slow, clearProps: 'clipPath' },
    )
    .fromTo(
      '.site-footer__logo',
      { opacity: 0, letterSpacing: '0.95em' },
      { opacity: 1, letterSpacing: '0.62em', duration: C.slow },
      0.4,
    )
    .fromTo(
      '.site-footer__columns > *, .site-footer__bottom',
      { opacity: 0, y: 14 },
      { opacity: 1, y: 0, duration: C.mid, stagger: C.stagger },
      0.7,
    );

  /* Micro-interactions */
  document.addEventListener('click', (e) => {
    const step = e.target.closest('[data-step]');
    if (step) {
      const v = step.closest('.product-card').querySelector('.quantity__value');
      gsap.fromTo(
        v,
        { y: Number(step.dataset.step) > 0 ? 10 : -10, opacity: 0 },
        { y: 0, opacity: 1, duration: C.fast },
      );
    }
    const cart = $('.site-nav__icon--cart')[0];
    if (e.target.closest('.product-card__add') && cart) {
      const r = document.createElement('span');
      r.className = 'ring';
      cart.appendChild(r);
      gsap.fromTo(
        r,
        { scale: 0.5, opacity: 0.9 },
        { scale: 1.7, opacity: 0, duration: 1, onComplete: () => r.remove() },
      );
    }
  });

  addEventListener('load', () => ScrollTrigger.refresh());
})();
