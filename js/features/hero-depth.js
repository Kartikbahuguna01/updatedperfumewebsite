(() => {
  'use strict';
  const hero = document.querySelector('.hero');
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const img = getComputedStyle(hero).backgroundImage;
  const bg = document.createElement('div'),
    glow = document.createElement('div');
  bg.className = 'hero__bg';
  bg.style.backgroundImage = img;
  glow.className = 'hero__glow';
  hero.insertBefore(glow, hero.firstChild);
  hero.insertBefore(bg, hero.firstChild);
  hero.classList.add('has-depth');
  const title = hero.querySelector('.hero__title'),
    cta = hero.querySelector('.hero__cta');
  let tx = 0,
    ty = 0,
    x = 0,
    y = 0,
    live = true,
    raf = 0,
    last = performance.now(),
    idle = true;
  const set = (e) => {
    const r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    idle = false;
  };
  hero.addEventListener('pointermove', set, { passive: true });
  hero.addEventListener('pointerleave', () => {
    tx = 0;
    ty = 0;
  });
  const frame = (now) => {
    raf = 0;
    if (!live) return;
    const t = now / 1000;
    if (idle) {
      tx = Math.sin(t * 0.35) * 0.35;
      ty = Math.cos(t * 0.28) * 0.25;
    }
    const k = 1 - Math.pow(0.0015, (now - last) / 1000);
    last = now;
    x += (tx - x) * k * 0.9;
    y += (ty - y) * k * 0.9;
    bg.style.transform = `translate3d(${-x * 2.2}%,${-y * 2}%,0) scale(1.06)`;
    if (title) title.style.translate = `${x * 14}px ${y * 10}px`;
    if (cta) cta.style.translate = `${x * 26}px ${y * 18}px`;
    hero.style.setProperty('--gx', 50 + x * 28 + '%');
    hero.style.setProperty('--gy', 50 + y * 28 + '%');
    raf = requestAnimationFrame(frame);
  };
  const go = () => {
    if (!raf && live) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  new IntersectionObserver(([en]) => {
    live = en.isIntersecting;
    if (live) go();
  }).observe(hero);
  go();
})();
