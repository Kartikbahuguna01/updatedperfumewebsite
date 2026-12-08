/**
 * Full product page (opens when a perfume with an entry in Essence.data.productPages
 * is clicked by name; see js/data/product-pages.js).
 *
 * Sections, top to bottom: hero with the buy card, intro, notes picture,
 * accordion (Scent story / Good to know / Key notes / Legal details),
 * display picture, reviews.
 *
 *  - Accordion: every section is independent. "+" opens it, "−" closes it.
 *  - Reviews: real cards (photo, name, stars, text, date). Hover lifts them;
 *    click (or Enter) opens the review in a larger view with ← → navigation.
 *  - Buying: works like the product card on the home page. The stepper shows how many of
 *    this perfume are in the bag (0 until one is added); "+" and "-" change the bag directly;
 *    "Add to cart" adds one through the existing product card (so cart logic stays in one
 *    place) and then reads "Go to cart".
 *  - Leaving: the ESSENCE logo, the Esc key or the browser's Back button.
 *
 * Styles live in css/29-product-page.css.
 */
(() => {
  'use strict';

  const { $, $$, escapeHtml: esc } = Essence.utils;
  const pages = Essence.data.productPages || {};

  const MAX_QTY = () => (Essence.bag && Essence.bag.max) || 10;
  const FLASH_MS = 1600;

  const root = document.createElement('div');
  root.className = 'pp';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('data-lenis-prevent', '');
  document.body.appendChild(root);

  let current = null; // { card, name, data, qty, trigger, reviewIndex }

  /* ---------- Footer ----------
     The real site footer (with its live sun-and-birds canvas) is moved into the page while it is
     open and put back, in the same spot, when it closes. A placeholder of the same height keeps
     the home page's scroll position from jumping while the footer is away. */
  const PHONE = window.matchMedia('(max-width: 700px)');
  let footerHome = null; // { footer, parent, placeholder }
  let footerTimer = 0;

  function takeFooter() {
    clearTimeout(footerTimer);
    if (footerHome) return footerHome.footer;
    const footer = $('.site-footer');
    if (!footer || !footer.parentNode) return null;
    const placeholder = document.createElement('div');
    placeholder.style.height = footer.offsetHeight + 'px';
    placeholder.setAttribute('aria-hidden', 'true');
    footer.parentNode.insertBefore(placeholder, footer);
    footerHome = { footer, placeholder };
    return footer;
  }

  function returnFooter() {
    clearTimeout(footerTimer);
    if (!footerHome) return;
    const { footer, placeholder } = footerHome;
    if (placeholder.parentNode) placeholder.parentNode.replaceChild(footer, placeholder);
    footerHome = null;
  }

  const announce = () => document.dispatchEvent(new CustomEvent('essence:page'));

  /* ---------- Markup ---------- */

  const icons = {
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>',
    // Menu, search, account and bag are copied from the site navigation so the icons match exactly
    menu: () => navIcon('.site-nav__menu'),
    search: () => navIcon('.site-nav__icon--search'),
    user: () => navIcon('.site-nav__icon--user'),
    bag: () => navIcon('.site-nav__icon--cart'),
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.2 2.9 6.6 7.1.6-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 9.4l7.1-.6z"/></svg>',
  };

  function navIcon(selector) {
    const svg = document.querySelector(selector + ' svg');
    return svg ? svg.outerHTML : '';
  }

  const stars = (rating) =>
    `<span class="pp-stars" role="img" aria-label="${rating} out of 5 stars">${icons.star.repeat(rating)}</span>`;

  function accordionItem(item, index) {
    const body = item.text
      ? `<p>${esc(item.text)}</p>`
      : item.rows
          .map(([label, value]) => `<p><span>${esc(label)}:</span> ${esc(value)}</p>`)
          .join('');
    return `
      <section class="pp-acc" data-acc>
        <h2 class="pp-acc__head">
          <button type="button" id="pp-acc-btn-${index}" aria-expanded="false" aria-controls="pp-acc-panel-${index}">
            <span class="pp-title">${esc(item.title)}</span>
            <span class="pp-acc__icon" aria-hidden="true"></span>
          </button>
        </h2>
        <div class="pp-acc__panel" id="pp-acc-panel-${index}" role="region" aria-labelledby="pp-acc-btn-${index}">
          <div class="pp-acc__inner"><div class="pp-acc__body">${body}</div></div>
        </div>
      </section>`;
  }

  function reviewCard(review, index) {
    return `
      <li class="pp-review" data-review="${index}" tabindex="0" role="button"
          aria-label="Read the review by ${esc(review.name)}">
        <div class="pp-review__photo"><img src="${esc(review.photo)}" alt="${esc(review.alt)}" loading="lazy" /></div>
        <div class="pp-review__body">
          <p class="pp-review__name">${esc(review.name)}${review.verified ? '<span class="pp-badge">Verified</span>' : ''}</p>
          ${stars(review.rating)}
          <p class="pp-review__text">${esc(review.text)}</p>
          <p class="pp-review__date">${esc(review.date)}</p>
        </div>
      </li>`;
  }

  /** "Save ₹600" tag from the two prices on the home card ("" if they cannot be read). */
  function saving(price, was) {
    const toNumber = (text) => Number(String(text).replace(/[^0-9.]/g, ''));
    const save = toNumber(was) - toNumber(price);
    if (!(save > 0)) return '';
    return `<span class="pp__off">Save ₹${Math.round(save).toLocaleString('en-IN')}</span>`;
  }

  function render(card, name, data) {
    const price = $('.product-card__price', card).textContent.trim();
    const was = $('.product-card__was', card).textContent.trim();
    // "01", "02" ... : the perfume's place in the collection, as on the home page card
    const index = $$('.product').indexOf(card.closest('.product'));
    const number = String(Math.max(index, 0) + 1).padStart(2, '0');

    root.setAttribute('aria-label', name);
    root.style.setProperty('--pp-accent', data.accent);
    root.innerHTML = `
      <div class="pp__bar">Enjoy free shipping on all orders</div>

      <nav class="pp__nav" aria-label="Product page">
        <button type="button" class="pp__nav-btn pp__back" data-close aria-label="Back to the collection">${icons.back}</button>
        <button type="button" class="pp__nav-btn" data-nav="menu" aria-label="Menu">${icons.menu()}</button>
        <button type="button" class="pp__logo" data-close aria-label="ESSENCE, back to the collection">ESSENCE</button>
        <div class="pp__nav-icons">
          <button type="button" class="pp__nav-btn" data-nav="search" aria-label="Search">${icons.search()}</button>
          <button type="button" class="pp__nav-btn" data-nav="user" aria-label="Account">${icons.user()}</button>
          <button type="button" class="pp__nav-btn" data-nav="cart" aria-label="Bag">${icons.bag()}<b class="cart-badge" data-cart-count style="display:none">0</b></button>
        </div>
      </nav>

      <section class="pp__hero" style="--pp-hero:url('${esc(data.heroImage)}')">
        <div class="pp__scene" style="background-image:url('${esc(data.heroImage)}')" role="img" aria-label="${esc(name)} bottle beside fresh oranges"></div>
        <article class="pp__card">
          <h1 class="pp__name"><span class="pp__no" aria-hidden="true">No. ${number}</span>${esc(name)}</h1>
          <ul class="pp__details">${data.details.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>
          <div class="pp__pricing">
            <span class="pp__price">${esc(price)}</span>
            <s class="pp__was">${esc(was)}</s>
            ${saving(price, was)}
          </div>
          <div class="pp__qty" role="group" aria-label="Quantity in your bag">
            <button type="button" data-qty="-1" aria-label="Decrease quantity" disabled>-</button>
            <output aria-live="polite">0</output>
            <button type="button" data-qty="1" aria-label="Increase quantity">+</button>
          </div>
          <button type="button" class="pp__add">Add to cart</button>
          <p class="pp__bagnote">Not in your bag yet</p>
          <p class="sr-only" role="status" aria-live="polite"></p>
        </article>
      </section>

      <section class="pp__intro">
        <h2 class="pp__brand">ESSENCE</h2>
        <p class="pp__lead">${esc(data.intro)}</p>
      </section>

      <figure class="pp__figure pp__figure--notes">
        <img src="${esc(data.notesImage.src)}" alt="${esc(data.notesImage.alt)}" loading="lazy" />
      </figure>

      <div class="pp__accordion">${data.accordion.map(accordionItem).join('')}</div>

      <figure class="pp__figure pp__figure--display">
        <img src="${esc(data.displayImage.src)}" alt="${esc(data.displayImage.alt)}" loading="lazy" />
      </figure>

      <section class="pp__reviews" aria-labelledby="pp-reviews-title">
        <h2 class="pp-title" id="pp-reviews-title">Reviews</h2>
        <ul class="pp-review-grid">${data.reviews.map(reviewCard).join('')}</ul>
      </section>

      <div class="pp-lightbox" hidden></div>`;
  }

  /* ---------- Open / close ---------- */

  function open(card, trigger) {
    const name = $('.product-card__name', card).textContent.trim();
    const data = pages[name];
    if (!data) return false;

    current = { card, name, data, trigger, reviewIndex: 0 };
    returnFooter(); // render() rebuilds the page, so the footer must not be inside it
    render(card, name, data);
    const footer = takeFooter();
    if (footer) root.appendChild(footer);
    paintBuy();
    paintBadge();
    root.scrollTop = 0;
    root.classList.add('on');
    document.body.classList.add('pd-open');
    try {
      history.pushState({ productPage: name }, '');
    } catch (error) {
      /* some embedded viewers block the History API: the page still works, only the Back button differs */
    }
    $('.pp__logo', root).focus({ preventScroll: true });
    announce();
    return true;
  }

  /** Hides the page. `fromHistory` is true when the browser's Back button did it. */
  function close(fromHistory) {
    if (!root.classList.contains('on')) return;
    closeLightbox();
    root.classList.remove('on');
    document.body.classList.remove('pd-open');
    if (!fromHistory && history.state && history.state.productPage) history.back();
    if (current && current.trigger) current.trigger.focus({ preventScroll: true });
    current = null;
    footerTimer = setTimeout(returnFooter, 500); // after the fade-out
    announce();
  }

  window.addEventListener('popstate', () => close(true));

  /* ---------- Accordion ---------- */

  function toggleSection(section) {
    const button = $('.pp-acc__head button', section);
    const open = !section.classList.contains('is-open');
    section.classList.toggle('is-open', open);
    button.setAttribute('aria-expanded', String(open));
  }

  /* ---------- Quantity and Add to cart ----------
     Same rules as the product card on the home page:
       - the stepper shows how many of this perfume are in the bag (0 until one is added)
       - "+" and "-" change the bag directly
       - "Add to cart" adds one bottle, then the button reads "Go to cart" */

  let flashTimer = 0;

  /** Shows the bag's count for this perfume in the stepper, the button label and the little note. */
  function paintBuy() {
    if (!current) return;
    const inBag = Essence.bag.qty(current.name);
    const output = $('.pp__qty output', root);
    const changed = output.textContent !== String(inBag);

    output.textContent = inBag;
    $('.pp__qty [data-qty="-1"]', root).disabled = inBag <= 0;
    $('.pp__qty [data-qty="1"]', root).disabled = inBag >= MAX_QTY();
    $('.pp__bagnote', root).textContent = inBag > 0 ? `${inBag} in your bag` : 'Not in your bag yet';

    const button = $('.pp__add', root);
    if (!button.classList.contains('ok')) {
      button.textContent = inBag > 0 ? 'Go to cart' : 'Add to cart';
      button.classList.toggle('is-go', inBag > 0);
    }

    if (changed && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      output.animate(
        [
          { transform: 'translateY(8px)', opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 180, easing: 'ease-out' },
      );
    }
  }

  /** The cart count on the top bar's bag icon: copied from the home page's bag icon. */
  function paintBadge() {
    const home = $('.site-nav__icon--cart .cart-badge');
    const mine = $('.pp__nav [data-cart-count]', root);
    if (!home || !mine) return;
    const count = Number(home.textContent) || 0;
    mine.textContent = count;
    mine.style.display = count > 0 ? 'block' : 'none';
  }

  /** "+" / "-": change the bag; the bag then announces itself and paintBuy() redraws. */
  function stepBag(delta) {
    Essence.bag.set(current.name, Essence.bag.qty(current.name) + delta);
  }

  function addToCart() {
    const { card, name } = current;
    const alreadyInBag = Essence.bag.qty(name) > 0;
    // The product card does the work: it adds one, or opens the bag when the perfume is already there
    $('.product-card__add', card).click();
    if (alreadyInBag) return;

    const button = $('.pp__add', root);
    button.classList.add('ok');
    button.classList.remove('is-go');
    button.textContent = 'Added ✓';
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => {
      button.classList.remove('ok');
      paintBuy();
    }, FLASH_MS);
  }

  // Keep the stepper and button equal to the bag when it changes anywhere (drawer, bag page, undo)
  document.addEventListener('essence:bag', paintBuy);

  /* ---------- Reviews: larger view ---------- */

  function openLightbox(index) {
    const { reviews } = current.data;
    const review = reviews[(index + reviews.length) % reviews.length];
    current.reviewIndex = reviews.indexOf(review);
    const box = $('.pp-lightbox', root);
    box.hidden = false;
    box.innerHTML = `
      <div class="pp-lightbox__panel" role="dialog" aria-modal="true" aria-label="Review by ${esc(review.name)}">
        <button type="button" class="pp-lightbox__close" data-lightbox="close" aria-label="Close review">×</button>
        <div class="pp-lightbox__photo"><img src="${esc(review.photo)}" alt="${esc(review.alt)}" /></div>
        <div class="pp-lightbox__body">
          <p class="pp-review__name">${esc(review.name)}${review.verified ? '<span class="pp-badge">Verified</span>' : ''}</p>
          ${stars(review.rating)}
          <p class="pp-review__text">${esc(review.text)}</p>
          <p class="pp-review__date">${esc(review.date)}</p>
          <div class="pp-lightbox__nav">
            <button type="button" data-lightbox="prev" aria-label="Previous review">←</button>
            <span>${current.reviewIndex + 1} / ${reviews.length}</span>
            <button type="button" data-lightbox="next" aria-label="Next review">→</button>
          </div>
        </div>
      </div>`;
    document.body.classList.add('pp-lightbox-open'); // phone: hides the bottom bar
    requestAnimationFrame(() => box.classList.add('on'));
    $('.pp-lightbox__close', box).focus({ preventScroll: true });
  }

  function closeLightbox() {
    const box = $('.pp-lightbox', root);
    document.body.classList.remove('pp-lightbox-open');
    if (!box || box.hidden) return;
    box.classList.remove('on');
    box.hidden = true;
    box.innerHTML = '';
    if (current) {
      const card = $(`[data-review="${current.reviewIndex}"]`, root);
      if (card) card.focus({ preventScroll: true });
    }
  }

  /* ---------- Events ---------- */

  const navProxies = {
    menu: '.site-nav__menu',
    search: '.site-nav__icon--search',
    user: '.site-nav__icon--user',
    cart: '.site-nav__icon--cart',
  };

  root.addEventListener('click', (event) => {
    if (!current) return;
    const target = event.target;

    const lightbox = target.closest('[data-lightbox]');
    if (lightbox) {
      const action = lightbox.dataset.lightbox;
      if (action === 'close') closeLightbox();
      if (action === 'prev') openLightbox(current.reviewIndex - 1);
      if (action === 'next') openLightbox(current.reviewIndex + 1);
      return;
    }
    // Click on the dark backdrop closes the larger view
    if (target.classList.contains('pp-lightbox')) return closeLightbox();

    // Footer placeholder links (href="#") would otherwise change the URL and close the page
    const hashLink = target.closest('a[href="#"]');
    if (hashLink) event.preventDefault();

    if (target.closest('[data-close]')) return close();

    // Footer: a perfume name or "Track order" leaves this page; shop.js then does the scrolling/opening
    if (target.closest('.site-footer [data-a]')) {
      if (target.closest('[data-a="go"]')) close();
      return;
    }

    const nav = target.closest('[data-nav]');
    if (nav) {
      const trigger = document.querySelector(navProxies[nav.dataset.nav]);
      if (trigger) trigger.click();
      return;
    }

    const head = target.closest('.pp-acc__head button');
    if (head) return toggleSection(head.closest('[data-acc]'));

    const step = target.closest('[data-qty]');
    if (step) return stepBag(Number(step.dataset.qty));

    if (target.closest('.pp__add')) return addToCart();

    const review = target.closest('[data-review]');
    if (review) openLightbox(Number(review.dataset.review));
  });

  root.addEventListener('keydown', (event) => {
    if (!current) return;
    const review = event.target.closest && event.target.closest('[data-review]');
    if (review && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      openLightbox(Number(review.dataset.review));
    }
    const lightboxOpen = !$('.pp-lightbox', root).hidden;
    if (lightboxOpen && event.key === 'ArrowLeft') openLightbox(current.reviewIndex - 1);
    if (lightboxOpen && event.key === 'ArrowRight') openLightbox(current.reviewIndex + 1);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !current) return;
    if (!$('.pp-lightbox', root).hidden) closeLightbox();
    else close();
  });

  // The navigation bar sits lower at the top of the page and pins itself once you scroll
  root.addEventListener('scroll', () => root.classList.toggle('is-scrolled', root.scrollTop > 40), {
    passive: true,
  });

  // Phone: swipe right from the left edge to go back, like the system gesture on iOS
  let swipe = null;
  root.addEventListener(
    'touchstart',
    (event) => {
      const touch = event.touches[0];
      swipe =
        current && PHONE.matches && event.touches.length === 1 && touch.clientX <= 24
          ? { x: touch.clientX, y: touch.clientY }
          : null;
    },
    { passive: true },
  );
  root.addEventListener(
    'touchend',
    (event) => {
      if (!swipe || !current) return;
      const touch = event.changedTouches[0];
      const dx = touch.clientX - swipe.x;
      const dy = Math.abs(touch.clientY - swipe.y);
      swipe = null;
      if (dx > 80 && dy < 60 && $('.pp-lightbox', root).hidden) close();
    },
    { passive: true },
  );

  /* ---------- Public API (used by product-detail.js and bottom-nav.js) ---------- */

  Essence.productPage = {
    has: (name) => Boolean(pages[name]),
    open,
    close: () => close(),
    isOpen: () => root.classList.contains('on'),
  };
})();
