/**
 * Fly to cart: a bottle image arcs from the "Add to cart" button into the cart
 * icon, leaving a short glowing trail. When it lands the cart bumps and a ring
 * ripples out, then `onLand` runs (the shop updates the badge and opens the drawer).
 *
 *   Essence.flyToCart({ from: buttonEl, image: url, target: cartEl, onLand: () => {} })
 *
 * Plays even when the OS asks for reduced motion, because it is a short reply to
 * the person's own click; in that case it is a quick straight hop with no spin or trail.
 */
(() => {
  'use strict';

  const SPRITE = { width: 72, height: 90 };
  const FLIGHT_MS = 1000;
  const REDUCED_FLIGHT_MS = 450;
  const TRAIL = [
    { delay: 70, opacity: 0.35 },
    { delay: 140, opacity: 0.2 },
    { delay: 210, opacity: 0.1 },
  ];
  const KEYFRAME_COUNT = 16;
  const ARC_LIFT = 140; // px the bottle rises above the straight line

  const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const centerOf = (el) => {
    const rect = el.getBoundingClientRect();
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  };

  /** Point at `t` (0–1) on a quadratic Bezier from `start` to `end`, bowed upward by `lift`. */
  function arcPoint(start, end, lift, t) {
    const control = { x: (start.x + end.x) / 2, y: Math.min(start.y, end.y) - lift };
    const u = 1 - t;
    return {
      x: u * u * start.x + 2 * u * t * control.x + t * t * end.x,
      y: u * u * start.y + 2 * u * t * control.y + t * t * end.y,
    };
  }

  /** Keyframes that move the sprite from `start` to `end`, shrinking and spinning as it goes. */
  function flightKeyframes(start, end, { lift, spin }) {
    return Array.from({ length: KEYFRAME_COUNT + 1 }, (_, i) => {
      const t = i / KEYFRAME_COUNT;
      const eased = easeInOut(t);
      const point = arcPoint(start, end, lift, eased);
      const scale = 1 - 0.8 * eased;
      const fade = t > 0.85 ? 1 - ((t - 0.85) / 0.15) * 0.7 : 1;
      return {
        offset: t,
        opacity: fade,
        transform: `translate(${point.x - start.x}px, ${point.y - start.y}px) rotate(${spin * eased}deg) scale(${scale})`,
      };
    });
  }

  function createSprite(image, start, extraClass = '') {
    const sprite = new Image();
    sprite.src = image;
    sprite.alt = '';
    sprite.className = `fly ${extraClass}`.trim();
    sprite.style.left = `${start.x - SPRITE.width / 2}px`;
    sprite.style.top = `${start.y - SPRITE.height / 2}px`;
    document.body.appendChild(sprite);
    return sprite;
  }

  /** Cart icon bump + expanding ring where the bottle lands. */
  function celebrateLanding(target) {
    target.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.35) rotate(-8deg)' },
        { transform: 'scale(0.92)' },
        { transform: 'scale(1)' },
      ],
      { duration: 550, easing: 'cubic-bezier(.3,1.5,.5,1)' },
    );

    const ring = document.createElement('span');
    ring.className = 'fly-ring';
    target.appendChild(ring);
    ring.addEventListener('animationend', () => ring.remove(), { once: true });
  }

  function flyToCart({ from, image, target, onLand }) {
    if (!from || !image || !target) return onLand?.();

    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = centerOf(from);
    const targetCenter = centerOf(target);
    // If the cart is scrolled out of view, aim for the top edge of the screen.
    const end = {
      x: targetCenter.x,
      y: Math.min(Math.max(targetCenter.y, 24), window.innerHeight - 24),
    };

    const options = {
      lift: reduced ? 0 : ARC_LIFT,
      spin: reduced ? 0 : 340,
    };
    const duration = reduced ? REDUCED_FLIGHT_MS : FLIGHT_MS;
    const frames = flightKeyframes(start, end, options);
    const timing = { duration, easing: 'linear', fill: 'both' };

    const lead = createSprite(image, start);
    const ghosts = reduced
      ? []
      : TRAIL.map(({ delay, opacity }) => {
          const ghost = createSprite(image, start, 'fly--ghost');
          ghost.animate(
            frames.map((frame) => ({ ...frame, opacity: frame.opacity * opacity })),
            { ...timing, delay },
          ).onfinish = () => ghost.remove();
          return ghost;
        });

    lead.animate(frames, timing).onfinish = () => {
      lead.remove();
      ghosts.forEach((ghost) => ghost.remove());
      celebrateLanding(target);
      onLand?.();
    };
  }

  Essence.flyToCart = flyToCart;
})();
