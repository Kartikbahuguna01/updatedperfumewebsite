/**
 * Shop: bag, "added to bag" drawer, bag page, checkout, orders, profile,
 * wishlist, search and menu.
 *
 * State lives in localStorage (keys are prefixed `essence-`), so the bag and
 * account survive a reload. There is no backend: placing an order stores it
 * locally. Product names, prices and MRPs are read from the product cards in
 * index.html, which stay the single source of truth.
 *
 * Panels are plain <div role="dialog"> elements created once by `mk()` and
 * opened / closed through a stack, so Esc and the backdrop always close the
 * top-most one.
 */
(() => {
  'use strict';
  const { $, $$, formatINR, parsePrice, escapeHtml, storage } = Essence.utils;
  const { bottleImages, graphics, searchKeywords } = Essence.data;
  const { productCard } = Essence;

  const P = [],
    SEC = {};
  $$('.product').forEach((s) => {
    const c = $('.product-card', s),
      name = $('.product-card__name', c).textContent.trim();
    SEC[name] = s;
    P.push({
      name,
      price: parsePrice($('.product-card__price', c).textContent),
      was: parsePrice($('.product-card__was', c).textContent),
    });
  });
  const get = (n) => P.find((p) => p.name === n);
  const MAX_QTY = 10; // per perfume, per order
  /** Reads the saved bag, drops unknown perfumes and refreshes prices from the cards. */
  const loadBag = () =>
    storage
      .get('essence-bag', [])
      .filter((i) => i && get(i.name))
      .map((i) => ({
        name: i.name,
        qty: Math.max(1, Math.min(MAX_QTY, Number(i.qty) || 1)),
        price: get(i.name).price,
        was: get(i.name).was,
      }));
  let bag = loadBag(),
    user = storage.get('essence-user', null),
    orders = storage.get('essence-orders', []),
    wish = storage.get('essence-wish', []),
    addr = storage.get('essence-addr', null);
  const saveBag = () => storage.set('essence-bag', bag);
  const tot = () => ({
    q: bag.reduce((a, i) => a + i.qty, 0),
    s: bag.reduce((a, i) => a + i.price * i.qty, 0),
    m: bag.reduce((a, i) => a + i.was * i.qty, 0),
  });
  const cartBtn = $('.site-nav__icon--cart'),
    badge = document.createElement('span');
  badge.className = 'cart-badge';
  cartBtn.appendChild(badge);
  /* Every element marked [data-cart-count] (desktop nav, phone bottom bar) shows the bag count. */
  const cartCounters = () => [badge, ...$$('[data-cart-count]')];
  /* Tell the product cards (and detail page) how many of each perfume are in the bag. */
  const emitBag = () => document.dispatchEvent(new CustomEvent('essence:bag'));
  const sync = () => {
    emitBag();
    const n = tot().q;
    cartCounters().forEach((counter) => {
      counter.textContent = n;
      counter.style.display = n ? 'block' : 'none';
    });
  };
  /* Small message at the bottom of the screen, with an optional Undo. */
  const toastEl = document.createElement('div');
  toastEl.className = 'toast';
  toastEl.setAttribute('role', 'status');
  toastEl.setAttribute('aria-live', 'polite');
  document.body.appendChild(toastEl);
  let toastTimer;
  const toast = (message, undo) => {
    toastEl.textContent = '';
    const text = document.createElement('span');
    text.textContent = message;
    toastEl.appendChild(text);
    if (undo) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = 'Undo';
      button.addEventListener('click', () => {
        undo();
        toastEl.classList.remove('on');
      });
      toastEl.appendChild(button);
    }
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), undo ? 5000 : 2800);
  };

  const add = (name, q = 1) => {
    const p = get(name),
      e = bag.find((i) => i.name === name);
    if (e) e.qty = Math.min(MAX_QTY, e.qty + q);
    else bag.push({ name, price: p.price, was: p.was, qty: Math.min(MAX_QTY, q) });
    saveBag();
  };
  const qtyOf = (name) => (bag.find((i) => i.name === name) || {}).qty || 0;
  const refreshBagPage = () => {
    // Re-draw the bag page only when it is the one on screen (not the checkout form).
    if (bgP.classList.contains('on') && ($('#bv [data-a="co"]') || $('#bv .eb'))) cart();
  };
  /** Sets one perfume's quantity (0 removes it). Used by every stepper. Over the limit it stops at MAX_QTY. */
  const setQty = (name, q, silent) => {
    const p = get(name),
      before = qtyOf(name);
    if (!p) return;
    if (q > MAX_QTY) {
      q = MAX_QTY;
      if (!silent) toast('Maximum ' + MAX_QTY + ' per order');
    }
    q = Math.max(0, q);
    if (q === before) return;
    const line = bag.find((i) => i.name === name);
    if (!q) bag = bag.filter((i) => i.name !== name);
    else if (line)
      line.qty = q; // edit in place so the bag keeps its order
    else bag.push({ name, price: p.price, was: p.was, qty: q });
    saveBag();
    sync();
    if (!q && !silent)
      toast(name + ' removed from cart', () => {
        setQty(name, before, true);
        refreshBagPage();
      });
  };
  Essence.bag = { qty: qtyOf, set: setQty, max: MAX_QTY };

  /* ---------- panels ---------- */
  const X = '<button class="x" data-x aria-label="Close">✕</button>';
  const mk = (id, cls, label, html) => {
    const d = document.createElement('div');
    d.id = id;
    d.className = 'pn ' + cls;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', label);
    d.setAttribute('data-lenis-prevent', '');
    d.inert = true;
    d.innerHTML = html;
    document.body.appendChild(d);
    return d;
  };
  const bd = document.createElement('div');
  bd.className = 'bd';
  document.body.appendChild(bd);
  let stack = [];
  const open = (p, from) => {
    if (stack.includes(p)) return;
    stack.push(p);
    p.inert = false;
    p._from = from || document.activeElement;
    requestAnimationFrame(() => requestAnimationFrame(() => p.classList.add('on')));
    bd.classList.add('on');
    document.body.style.overflow = 'hidden';
    window.__lenis && window.__lenis.stop();
    setTimeout(() => {
      const f = $('[data-f]', p) || $('.x', p);
      f && f.focus({ preventScroll: true });
    }, 80);
  };
  const close = (p) => {
    p = p || stack[stack.length - 1];
    if (!p || !stack.includes(p)) return;
    stack = stack.filter((x) => x !== p);
    p.classList.remove('on');
    setTimeout(() => {
      if (!p.classList.contains('on')) p.inert = true;
    }, 650);
    if (!stack.length) {
      bd.classList.remove('on');
      document.body.style.overflow = '';
      window.__lenis && window.__lenis.start();
    }
    p._from && p._from.focus && p._from.focus({ preventScroll: true });
  };
  const closeAll = () => {
    while (stack.length) close();
  };
  const go = (t) => {
    closeAll();
    setTimeout(() => {
      const el = typeof t === 'string' ? SEC[t] : t;
      window.__lenis ? window.__lenis.scrollTo(el) : el.scrollIntoView({ behavior: 'smooth' });
    }, 150);
  };
  bd.addEventListener('click', () => {
    const t = stack[stack.length - 1];
    t && !t.classList.contains('f') && close(t);
  });
  document.addEventListener('keydown', (e) => {
    const t = stack[stack.length - 1];
    if (!t) return;
    if (e.key === 'Escape') {
      close(t);
      return;
    }
    if (e.key === 'Tab') {
      const f = $$('a[href],button:not([disabled]),input:not([disabled]),summary', t).filter(
        (x) => x.offsetParent !== null,
      );
      if (!f.length) return;
      const a = f[0],
        z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) {
        e.preventDefault();
        z.focus();
      } else if (!e.shiftKey && document.activeElement === z) {
        e.preventDefault();
        a.focus();
      }
    }
  });

  const dw = mk('dw', 'r', 'Added to bag', '');
  const bgP = mk('bg', 'f', 'Your bag', '' + X + '<div id="bv"></div>');
  const spP = mk(
    'sp',
    'f',
    'Search',
    X +
      '<div class="sx"><div class="sx-in">' +
      '<label class="sx-field"><svg class="sx-ic" viewBox="0 0 28 28" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M18.5 18.5 25 25"/></svg>' +
      '<input id="q" data-f type="search" placeholder="Search your essence" autocomplete="off" spellcheck="false" aria-label="Search your essence">' +
      '<button type="button" class="sx-clr" data-a="clr" aria-label="Clear search">Clear</button></label><span class="sx-line"></span>' +
      '<div id="sres"></div></div></div>',
  );
  const pfP = mk('pf', 'r', 'Your account', X + '<div class="pf" id="pb"></div>');
  const mnP = mk(
    'mn',
    'l',
    'Menu',
    X +
      '<div class="mn2"><p class="mlogo">ESSENCE</p><nav class="mnav" aria-label="Main menu">' +
      [
        ['Home', 'home'],
        ['Our story', 'foot'],
        ['Journal', 'foot'],
        ['Track order', 'track'],
        ['Contact', 'foot'],
      ]
        .map(
          (l, i) =>
            '<div class="stg" style="--i:' +
            i +
            '"><button class="mb" data-a="' +
            l[1] +
            '"><i>0' +
            (i + 1) +
            '</i><span>' +
            l[0] +
            '</span><em aria-hidden="true">→</em></button></div>',
        )
        .join('') +
      '</nav><p class="mfoot">Every scent tells a story</p></div>',
  );

  /* ---------- add to cart ---------- */
  /* "Added to bag" panel: shows the perfume that was just added with its own − / + and Remove. */
  let dwName = null, // perfume shown in the panel
    dwPrev = 0, // quantity before it was removed here (for Undo)
    dwFocus = null; // control to focus again after a repaint
  const dwStatus = document.createElement('p');
  dwStatus.className = 'sr-only';
  dwStatus.setAttribute('role', 'status');
  const plural = (n) => n + (n === 1 ? ' item' : ' items');

  function paintDrawer() {
    const p = get(dwName),
      qty = qtyOf(dwName),
      t = tot(),
      gone = qty === 0;
    const info = gone
      ? '<p class="mt" style="margin-top:4px">Removed from your bag</p><div class="dw__ctl"><button type="button" class="lk" data-a="dwundo" data-n="' +
        p.name +
        '">Undo</button></div>'
      : '<p class="mt" style="margin-top:4px">50 ml · Eau de parfum</p><p style="margin-top:14px;font-size:17px">' +
        formatINR(p.price) +
        '</p><div class="dw__ctl"><div class="qt" role="group" aria-label="Quantity"><button type="button" data-a="dwdec" data-n="' +
        p.name +
        '" aria-label="Decrease quantity">−</button><output aria-live="off">' +
        qty +
        '</output><button type="button" data-a="dwinc" data-n="' +
        p.name +
        '" aria-label="Increase quantity">+</button></div><button type="button" class="dw__del" data-a="dwrm" data-n="' +
        p.name +
        '" aria-label="Delete ' +
        p.name +
        ' from bag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.2a1.8 1.8 0 0 0 1.8 1.6h6.4a1.8 1.8 0 0 0 1.8-1.6L18 7M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/></svg></button></div>';
    dw.innerHTML =
      X +
      '<div class="dw"><h2>' +
      (gone ? 'Removed from bag' : 'Added to bag') +
      '</h2><div class="dr' +
      (gone ? ' dr--gone' : '') +
      '"><img src="' +
      bottleImages[p.name] +
      '" alt="' +
      p.name +
      '"><div><p class="nm">' +
      p.name +
      '</p>' +
      info +
      '</div></div><div class="tt"><span>Bag · ' +
      plural(t.q) +
      '</span><span>' +
      formatINR(t.s) +
      '</span></div>' +
      '<button class="btn" data-a="bag"' +
      (dwFocus ? '' : ' data-f') +
      '>View bag</button><button class="lk c" data-x>Continue shopping</button></div>';
    dw.appendChild(dwStatus);
    dwStatus.textContent = gone ? p.name + ' removed from bag' : p.name + ': ' + qty + ' in bag';
    if (dwFocus) {
      const next = $('[data-a="' + dwFocus + '"]', dw) || $('[data-a="bag"]', dw);
      next && next.focus({ preventScroll: true });
    }
  }
  function drawer(p) {
    dwName = p.name;
    dwPrev = 0;
    dwFocus = null;
    paintDrawer();
    open(dw);
  }
  /* Keep the panel in step with the bag (stepper, other tabs, undo). */
  document.addEventListener('essence:bag', () => {
    if (dwName && dw.classList.contains('on')) paintDrawer();
  });
  /** Pop the cart badge so the new count catches the eye. */
  const popBadge = () =>
    cartCounters().forEach((counter) =>
      counter.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.7)' }, { transform: 'scale(1)' }],
        { duration: 450, easing: 'cubic-bezier(.3,1.6,.5,1)' },
      ),
    );

  /**
   * The cart icon the bottle should fly to, whichever is actually on screen:
   * the product page's own bag icon while that page is open, the phone bottom bar,
   * or the top nav on larger screens.
   */
  const visibleCartIcon = () => {
    const candidates = [$('.pp.on .pp__nav-btn[data-nav="cart"]'), $('.bottom-nav__cart'), cartBtn];
    return candidates.find((icon) => icon && icon.offsetParent !== null) || cartBtn;
  };

  function fly(button, name) {
    // On the product page the card behind it receives the click, so the bottle takes off
    // from that page's own "Add to cart" button instead.
    const pageButton = $('.pp.on .pp__add');
    Essence.flyToCart({
      from: pageButton || button,
      image: bottleImages[name],
      target: visibleCartIcon(),
      onLand: () => {
        popBadge();
        drawer(get(name));
      },
    });
  }
  document.addEventListener('click', (e) => {
    const addButton = e.target.closest('.product-card__add');
    if (!addButton) return;

    const card = addButton.closest('.product-card');
    const name = $('.product-card__name', card).textContent.trim();

    // Already in the bag: the button turns into "Go to cart".
    if (qtyOf(name) >= 1) return openCart(addButton);

    add(name, 1);
    sync(); // badge and the card's stepper update immediately; the bottle animation follows
    productCard.markAdded(card, name);
    fly(addButton, name);
  });

  /* ---------- bag page ---------- */
  const rows = (t) =>
    '<div class="rw"><span>Subtotal</span><span>' +
    formatINR(t.m) +
    '</span></div><div class="rw"><span>Savings</span><span>−' +
    formatINR(t.m - t.s) +
    '</span></div><div class="rw"><span>Shipping</span><span>Free</span></div><div class="rw t"><span>Total</span><span>' +
    formatINR(t.s) +
    '</span></div>';
  const heart = (n) =>
    '<button class="ht" data-a="wish" data-n="' +
    n +
    '" aria-label="Save ' +
    n +
    ' to wishlist" aria-pressed="' +
    wish.includes(n) +
    '">' +
    (wish.includes(n) ? '♥' : '♡') +
    '</button>';
  const item = (i) =>
    '<article class="it"><img src="' +
    bottleImages[i.name] +
    '" alt="' +
    i.name +
    '"><div><p class="nm">' +
    i.name +
    '</p><p class="mt" style="margin-top:6px">50 ml · Eau de parfum</p>' +
    '<div class="ct"><div class="qt"><button data-a="dec" data-n="' +
    i.name +
    '" aria-label="Decrease quantity">−</button><output>' +
    i.qty +
    '</output><button data-a="inc" data-n="' +
    i.name +
    '" aria-label="Increase quantity">+</button></div><button class="del" data-a="rm" data-n="' +
    i.name +
    '" aria-label="Remove ' +
    i.name +
    ' from bag" title="Remove"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12.2a1.8 1.8 0 0 0 1.8 1.6h6.4a1.8 1.8 0 0 0 1.8-1.6L18 7M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7"/></svg></button></div></div>' +
    '<div class="pr">' +
    formatINR(i.price * i.qty) +
    '<s>' +
    formatINR(i.was * i.qty) +
    '</s></div></article>';
  const lc = (p) =>
    '<div class="lc">' +
    heart(p.name) +
    '<img src="' +
    bottleImages[p.name] +
    '" alt="' +
    p.name +
    '"><p class="nm">' +
    p.name +
    '</p><p class="mt">' +
    formatINR(p.price) +
    '</p><button class="btn o" style="margin-top:14px;height:44px" data-a="qa" data-n="' +
    p.name +
    '">Quick add</button></div>';
  function cart() {
    const t = tot(),
      bv = $('#bv');
    bgP.classList.toggle('is-empty', !bag.length);
    if (!bag.length) {
      const cc = (p) =>
        '<div class="cc">' +
        heart(p.name) +
        '<button class="cb" data-a="go" data-n="' +
        p.name +
        '" aria-label="View ' +
        p.name +
        '"><img src="' +
        bottleImages[p.name] +
        '" alt="' +
        p.name +
        '"><span class="nm">' +
        p.name +
        '</span></button><p class="mt">' +
        formatINR(p.price) +
        '</p><button class="btn o" data-a="qa" data-n="' +
        p.name +
        '">Add to bag</button></div>';
      bv.innerHTML =
        '<div class="em"><img src="' +
        graphics.cart +
        '" alt=""><div><div class="ec"><svg class="ei" viewBox="0 0 64 64" aria-hidden="true"><path d="M13 21h38l-3 33a2 2 0 0 1-2 1.8H18a2 2 0 0 1-2-1.8z"/><path d="M23 21v-5a9 9 0 0 1 18 0v5"/><path d="M25 45q7-6 14 0"/><circle cx="25" cy="33" r=".9"/><circle cx="39" cy="33" r=".9"/><path d="M25 36.5v3" stroke-width=".9"/></svg><h1>Your bag is empty</h1><p class="mt" style="font-size:14px;letter-spacing:.04em;margin-top:12px">Nothing here yet. Nine fragrances are waiting. Find the one that feels like you.</p>' +
        '<div class="eb"><button class="btn" data-a="shop">Discover the collection</button></div>' +
        '<div class="eh"><h2>Pick your essence</h2><span><button class="ar" data-a="cl" aria-label="Scroll left">‹</button> <button class="ar" data-a="cr" aria-label="Scroll right">›</button></span></div>' +
        '<div class="cr" tabindex="0" role="region" aria-label="All nine perfumes">' +
        P.map(cc).join('') +
        '</div></div></div></div>';
      return;
    }
    const like = P.filter((p) => !bag.some((i) => i.name === p.name)).slice(0, 3);
    bv.innerHTML =
      '<div class="bw"><header class="bh"><h1>Your bag</h1><span class="mt">' +
      t.q +
      (t.q > 1 ? ' items' : ' item') +
      '</span><button class="lk" data-a="shop">Continue shopping</button></header><div class="cols"><section>' +
      bag.map(item).join('') +
      '</section><aside class="sum"><h2>Order summary</h2>' +
      rows(t) +
      '<button class="btn" style="margin-top:28px" data-a="co">Checkout</button><div class="tr"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/></svg>Free shipping</span><span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9.5" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>Secure checkout</span><span><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="6.5" width="19" height="11" rx="1.5"/><circle cx="12" cy="12" r="2.6"/></svg>Cash on delivery</span></div></aside></div>' +
      (like.length
        ? '<div class="like"><h2>You may also like</h2><div class="lg">' +
          like.map(lc).join('') +
          '</div></div>'
        : '') +
      '</div>';
  }
  const fd = (n, l, ac, v, x) =>
    '<label class="fd"><input name="' +
    n +
    '" autocomplete="' +
    ac +
    '" placeholder=" " value="' +
    escapeHtml(v || '') +
    '" ' +
    (x || '') +
    '><span>' +
    l +
    '</span><small class="er" role="alert"></small></label>';
  const IC = {
    upi: '<svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 18.5h4M9.5 8l2.5 2.5L16 6.5"/></svg>',
    cod: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6.5" width="19" height="11" rx="1.5"/><circle cx="12" cy="12" r="2.6"/><path d="M6 10v4M18 10v4"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9.5" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  };
  const pm = (v, ic, t, s, c) =>
    '<label class="pm"><input type="radio" name="pay" value="' +
    v +
    '"' +
    (c ? ' checked' : '') +
    '><span class="pb">' +
    IC[ic] +
    '<b>' +
    t +
    '</b><small>' +
    s +
    '</small></span></label>';
  function checkout() {
    const t = tot(),
      u = user || {},
      a = addr || {};
    $('#bv').innerHTML =
      '<div class="bw co">' +
      '<header class="ch"><button class="bk" type="button" data-a="back"><span aria-hidden="true">←</span>Back to bag</button><h1 class="ct1">Checkout</h1><p class="sub">Almost yours. Tell us where to send your essence.</p></header><div class="cols"><form id="cf" novalidate><p class="fe" role="alert" hidden></p><button class="fill" type="button" data-a="fill">Use sample details</button>' +
      fd('name', 'Full name', 'name', u.name) +
      fd('email', 'Email', 'email', u.email, 'type="email"') +
      fd(
        'phone',
        'Phone (10 digits)',
        'tel-national',
        u.phone,
        'inputmode="numeric" maxlength="10"',
      ) +
      fd('address', 'Address', 'street-address', a.address) +
      fd('city', 'City', 'address-level2', a.city) +
      fd('pin', 'PIN code', 'postal-code', a.pin, 'inputmode="numeric" maxlength="6"') +
      fd('state', 'State', 'address-level1', a.state) +
      '<p class="pl">Payment</p><div class="pms">' +
      pm('UPI', 'upi', 'UPI', 'Pay with any UPI app', 1) +
      pm('Cash on delivery', 'cod', 'Cash on delivery', 'Pay when it arrives', 0) +
      '</div>' +
      '<div class="cta"><button class="btn go" type="submit">' +
      IC.lock +
      'Place order · ' +
      formatINR(t.s) +
      '</button></div></form>' +
      '<aside class="sum"><h2>Your order</h2><div class="orn"><i></i></div>' +
      bag
        .map(
          (i) =>
            '<div class="li"><div class="th"><img src="' +
            bottleImages[i.name] +
            '" alt=""><em>' +
            i.qty +
            '</em></div><div><p class="nm" style="font-size:13px">' +
            i.name +
            '</p><p class="mt">50 ml · Eau de parfum</p></div><span>' +
            formatINR(i.price * i.qty) +
            '</span></div>',
        )
        .join('') +
      '<hr class="gl">' +
      rows(t) +
      '<ul class="pk"><li>Free shipping on all orders</li><li>Eau de parfum · 50 ml</li></ul></aside></div></div>';
  }
  const V = {
    name: (v) =>
      v.trim().length < 2
        ? 'Please tell us your name.'
        : /\d/.test(v)
          ? 'Names don’t usually contain numbers. Could you check?'
          : '',
    email: (v) =>
      /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim())
        ? ''
        : 'That email doesn’t look quite right. Try name@example.com',
    phone: (v) => (/^\d{10}$/.test(v) ? '' : 'Please enter a 10-digit mobile number, digits only.'),
    address: (v) => (v.trim().length < 8 ? 'Please add your full delivery address.' : ''),
    city: (v) => (v.trim().length < 2 ? 'Please enter your city.' : ''),
    state: (v) => (v.trim().length < 2 ? 'Please enter your state.' : ''),
    pin: (v) => (/^[1-9]\d{5}$/.test(v) ? '' : 'A PIN code has 6 digits.'),
  };
  function chk(i) {
    if (!V[i.name]) return true;
    const m = V[i.name](i.value),
      f = i.closest('.fd');
    f.classList.toggle('bad', !!m);
    $('.er', f).textContent = m;
    i.setAttribute('aria-invalid', !!m);
    const fe = i.form && $('.fe', i.form);
    if (fe && !$('.fd.bad', i.form)) fe.hidden = true;
    return !m;
  }
  const valid = (form) => {
    const bad = $$('input', form).filter((i) => !chk(i)),
      fe = $('.fe', form);
    if (fe) {
      fe.hidden = !bad.length;
      fe.textContent =
        'Please complete: ' +
        bad
          .map((i) => $('span', i.closest('.fd')).textContent.replace(/\s*\(.*\)/, ''))
          .join(', ') +
        '.';
    }
    if (bad.length) {
      const b = $('.btn.go', form);
      if (b) {
        b.classList.remove('nope');
        void b.offsetWidth;
        b.classList.add('nope');
      }
      bad[0].focus();
      return false;
    }
    return true;
  };
  function place(form) {
    if (!valid(form) || !bag.length) return;
    const f = Object.fromEntries(new FormData(form)),
      t = tot();
    const o = {
      no: 'ESS-' + (100000 + Math.floor(Math.random() * 900000)),
      date: new Date().toISOString(),
      items: bag.map((i) => ({ ...i })),
      total: t.s,
      name: f.name.trim(),
      email: f.email.trim(),
      phone: f.phone,
      pay: f.pay,
      address: f.address.trim(),
      city: f.city.trim(),
      state: f.state.trim(),
      pin: f.pin,
    };
    orders.unshift(o);
    storage.set('essence-orders', orders);
    addr = { address: o.address, city: o.city, state: o.state, pin: o.pin };
    storage.set('essence-addr', addr);
    bag = [];
    saveBag();
    sync();
    const b = $('.btn.go', form);
    if (b) {
      b.disabled = true;
      b.classList.add('busy');
      b.innerHTML = '<i class="spn"></i>Placing your order';
    }
    setTimeout(() => {
      try {
        done(o);
      } catch (err) {
        console.error(err);
        $('#bv').innerHTML =
          '<div class="oc"><h1>Thank you, ' +
          escapeHtml(o.name.split(' ')[0]) +
          '</h1><p class="oc-sub">Your order ' +
          o.no +
          ' is confirmed.</p><div class="oc-act"><button class="btn" data-a="shop">Continue shopping</button></div></div>';
        bgP.scrollTop = 0;
      }
    }, 900);
  }
  function done(o) {
    const first = escapeHtml(o.name.split(' ')[0]),
      full = o.address + ', ' + o.city + ', ' + o.state + ' ' + o.pin,
      sms = 'ESSENCE: Your order ' + o.no + ' has been placed. Total ' + formatINR(o.total) + '.';
    const lines = o.items.map((i) => i.qty + ' × ' + i.name).join('\n');
    const mail =
      'mailto:' +
      encodeURIComponent(o.email) +
      '?subject=' +
      encodeURIComponent('Your ESSENCE order ' + o.no + ' has been placed') +
      '&body=' +
      encodeURIComponent(
        'Dear ' +
          o.name.split(' ')[0] +
          ',\n\nYour order has been placed.\nOrder number: ' +
          o.no +
          '\n\n' +
          lines +
          '\n\nTotal: ' +
          formatINR(o.total) +
          '\nShipping to: ' +
          full +
          '\nPayment: ' +
          o.pay +
          '\n\nWith care,\nESSENCE',
      );
    const dd = (n) =>
      new Date(Date.now() + n * 864e5).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
      });
    const sub = o.items.reduce((a, i) => a + (i.was || i.price) * i.qty, 0);
    const SI = {
      box: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="9.5" width="16" height="10.5"/><path d="M3 9.5h18M12 9.5V20M12 9.5C10.8 6.3 7 6.3 7 8.3c0 1.4 2.6 1.2 5 1.2zm0 0c1.2-3.2 5-3.2 5-1.2 0 1.4-2.6 1.2-5 1.2z"/></svg>',
      truck:
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6h11v9.5h-11zM13.5 9.5h4l3 3.2v2.8h-7"/><circle cx="7" cy="17.5" r="1.7"/><circle cx="17" cy="17.5" r="1.7"/></svg>',
      home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11 12 4l8.5 7M5.5 9.5V20h13V9.5M10 20v-6h4v6"/></svg>',
      tick: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="oc-tt" d="M6.5 12.5l3.6 3.6L17.5 8.5"/></svg>',
    };
    const step = (cls, t, ic, name, when) =>
      '<li class="' +
      cls +
      '" style="--t:' +
      t +
      's"><span class="oc-ti">' +
      ic +
      '</span><div><span class="oc-st">' +
      name +
      '</span><span class="mt">' +
      when +
      '</span></div></li>';
    const spark = [0, 45, 90, 135, 180, 225, 270, 315]
      .map(
        (a, n) =>
          '<i class="oc-sp" style="--a:' +
          a +
          'deg;--n:' +
          n +
          ';--s:' +
          (n % 2 ? '.7' : '1') +
          '"></i>',
      )
      .join('');
    $('#bv').innerHTML =
      '<div class="oc">' +
      '<div class="oc-seal" aria-hidden="true"><i class="oc-halo"></i><i class="oc-halo"></i>' +
      '<svg viewBox="0 0 120 120"><defs><radialGradient id="ocg" cx="50%" cy="32%" r="78%"><stop offset="0" stop-color="#FFFDF7"/><stop offset="1" stop-color="#F2E5C4"/></radialGradient></defs>' +
      '<circle class="oc-disc" cx="60" cy="60" r="50"/><circle class="oc-ring" cx="60" cy="60" r="54"/><path class="oc-tick" d="M39 62l15 15 28-32"/></svg>' +
      spark +
      '</div>' +
      '<h1>Thank you, ' +
      first +
      '</h1>' +
      '<p class="oc-sub" role="status">Your order is confirmed and is being prepared with care.</p>' +
      '<div class="oc-no"><span>Order number</span><b>' +
      o.no +
      '</b></div>' +
      '<div class="oc-grid">' +
      '<section class="oc-card" style="--d:1.6s"><h2>Your order</h2><div class="orn"><i></i></div>' +
      o.items
        .map(
          (i) =>
            '<div class="li"><div class="th"><img src="' +
            bottleImages[i.name] +
            '" alt=""><em>' +
            i.qty +
            '</em></div><div><p class="nm" style="font-size:13px">' +
            escapeHtml(i.name) +
            '</p><p class="mt">50 ml · Eau de parfum</p></div><span>' +
            formatINR(i.price * i.qty) +
            '</span></div>',
        )
        .join('') +
      '<hr class="gl"><div class="rw"><span>Subtotal</span><span>' +
      formatINR(sub) +
      '</span></div><div class="rw"><span>Savings</span><span>−' +
      formatINR(sub - o.total) +
      '</span></div><div class="rw"><span>Shipping</span><span>Free</span></div>' +
      '<div class="rw t"><span>Total</span><span class="cu" data-v="' +
      o.total +
      '">' +
      formatINR(o.total) +
      '</span></div></section>' +
      '<section class="oc-card" style="--d:1.8s"><h2>Delivery</h2><div class="orn"><i></i></div>' +
      '<div class="oc-eta"><span class="mt">Estimated arrival</span><p>' +
      dd(3) +
      ' – ' +
      dd(5) +
      '</p></div>' +
      '<ol class="oc-tl">' +
      step('done', 2.2, SI.tick, 'Order confirmed', 'Just now') +
      step('next', 2.4, SI.box, 'Prepared with care', 'By ' + dd(1)) +
      step('', 2.6, SI.truck, 'On its way', 'By ' + dd(2)) +
      step('', 2.8, SI.home, 'Delivered', dd(3) + ' – ' + dd(5)) +
      '</ol>' +
      '<dl class="oc-meta"><div><dt>Shipping to</dt><dd>' +
      escapeHtml(o.name) +
      '<br>' +
      escapeHtml(full) +
      '</dd></div>' +
      '<div><dt>Payment</dt><dd class="oc-pay">' +
      IC[o.pay === 'UPI' ? 'upi' : 'cod'] +
      '<span>' +
      escapeHtml(o.pay) +
      '</span></dd></div></dl></section></div>' +
      '<div class="oc-act"><button class="btn" data-a="shop">Continue shopping</button><button class="btn o" data-a="track">Track order</button></div>' +
      '<details class="oc-pv"><summary>Preview email and SMS</summary>' +
      '<div class="pv"><div class="ml"><div class="ib"><b style="font-weight:400">ESSENCE</b><span>Your order ' +
      o.no +
      ' has been placed</span><em>Just now</em></div>' +
      '<div class="mh"><b>From</b> ESSENCE &lt;orders@essence.example&gt;<br><b>To</b> ' +
      escapeHtml(o.email) +
      '<br><b>Subject</b> Your ESSENCE order ' +
      o.no +
      ' has been placed</div>' +
      '<div class="mbd"><p>Dear ' +
      first +
      ',</p><p>Your order has been placed. Order number ' +
      o.no +
      '.</p><ul>' +
      o.items.map((i) => '<li>' + i.qty + ' × ' + i.name + '</li>').join('') +
      '</ul><p>Total ' +
      formatINR(o.total) +
      '<br>Shipping to ' +
      escapeHtml(full) +
      '<br>Payment: ' +
      escapeHtml(o.pay) +
      '</p><p>With care,<br>ESSENCE</p></div></div>' +
      '<div class="ph"><p class="no">ESSENCE<br>+91 ' +
      o.phone +
      '</p><div class="sm">' +
      escapeHtml(sms) +
      '</div><p class="mt" style="text-align:right;margin-top:6px">Just now</p></div></div>' +
      '<p class="mt" style="margin-top:28px">Demo preview. No real email or SMS is sent.</p><a class="lk" style="display:inline-block;margin-top:12px" href="' +
      mail +
      '">Open this email in my mail app</a></details></div>';
    const cu = $('.cu');
    if (cu && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const v = +cu.dataset.v,
        t0 = performance.now() + 1900;
      cu.textContent = formatINR(0);
      const f = (n) => {
        const k = Math.max(0, Math.min(1, (n - t0) / 1200));
        cu.textContent = formatINR(Math.round(v * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(f);
      };
      requestAnimationFrame(f);
    }
    bgP.scrollTop = 0;
  }

  /* ---------- profile ---------- */
  function prof(track) {
    const pb = $('#pb'),
      op = $$('details', pb).map((d) => d.open);
    if (!user) {
      pb.innerHTML =
        '<h2 style="font-size:13px;margin-bottom:10px">Welcome</h2><p class="mt" style="font-size:13px;letter-spacing:.04em;margin-bottom:34px">Sign in to keep your orders and wishlist. No password needed.</p>' +
        '<form id="sf" novalidate>' +
        fd('name', 'Full name', 'name', '', 'data-f') +
        fd('email', 'Email', 'email', '', 'type="email"') +
        fd('phone', 'Phone (10 digits)', 'tel-national', '', 'inputmode="numeric" maxlength="10"') +
        '<button class="btn" type="submit">Continue</button></form><p class="mt" style="margin-top:14px;text-align:center">Demo sign-in. Details stay on this device.</p>';
      return;
    }
    const ad = addr
      ? escapeHtml(addr.address + ', ' + addr.city + ', ' + addr.state + ' ' + addr.pin)
      : '';
    pb.innerHTML =
      '<div class="av">' +
      escapeHtml(user.name.trim()[0].toUpperCase()) +
      '</div><h2 class="n">' +
      escapeHtml(user.name) +
      '</h2><p class="mt">' +
      escapeHtml(user.email) +
      ' · +91 ' +
      escapeHtml(user.phone) +
      '</p>' +
      '<div style="margin:30px 0"><details open><summary>My orders (' +
      orders.length +
      ')</summary>' +
      (orders.length
        ? orders
            .map(
              (o) =>
                '<div class="o1"><b style="font-weight:400;letter-spacing:.12em">' +
                o.no +
                '</b> · ' +
                new Date(o.date).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                }) +
                '<br><span class="mt">' +
                o.items.map((i) => i.qty + ' × ' + i.name).join(', ') +
                '</span><br>' +
                formatINR(o.total) +
                ' · Placed</div>',
            )
            .join('')
        : '<p class="mt" style="margin-top:12px">No orders yet.</p>') +
      '</details>' +
      '<details><summary>Wishlist (' +
      wish.length +
      ')</summary>' +
      (wish.length
        ? wish
            .map(
              (n) =>
                '<div class="wr"><img src="' +
                bottleImages[n] +
                '" alt="' +
                n +
                '"><div><p class="nm" style="font-size:13px">' +
                n +
                '</p><span class="mt">' +
                formatINR(get(n).price) +
                '</span><button class="lk" data-a="wish" data-n="' +
                n +
                '">Remove</button></div><button class="lk" data-a="wadd" data-n="' +
                n +
                '">Add to bag</button></div>',
            )
            .join('')
        : '<p class="mt" style="margin-top:12px">Tap ♡ on a perfume to save it here.</p>') +
      '</details>' +
      '<details><summary>Saved address</summary>' +
      (ad
        ? '<p style="margin-top:12px">' +
          ad +
          '</p><button class="lk" style="margin-top:10px" data-a="deladdr">Remove</button>'
        : '<p class="mt" style="margin-top:12px">Your address is saved when you place an order.</p>') +
      '</details></div>' +
      '<button class="btn o" data-a="out">Sign out</button>';
    const ds = $$('details', pb);
    if (op.length) ds.forEach((d, i) => (d.open = op[i]));
    if (track) ds.forEach((d, i) => (d.open = i === 0));
  }

  /* ---------- search ---------- */
  function res() {
    const raw = $('#q').value.trim(),
      q = raw.toLowerCase(),
      r = $('#sres');
    const nt = (p) => searchKeywords[p.name].split(' ').slice(0, 3).join(' · ');
    const sq = (p) =>
      '<span class="sq"><img src="' + bottleImages[p.name] + '" alt="' + p.name + '"></span>';
    const ch =
      '<div class="chips">' +
      P.map((p) => '<button data-a="go" data-n="' + p.name + '">' + p.name + '</button>').join('') +
      '</div>';
    if (!q) {
      r.innerHTML =
        '<p class="sx-lb">Popular searches</p>' +
        ch +
        '<p class="sx-lb n">Trending now</p><div class="sx-tr">' +
        P.slice(0, 4)
          .map(
            (p) =>
              '<button class="sx-cd" data-a="go" data-n="' +
              p.name +
              '">' +
              sq(p) +
              '<b class="nm" style="font-weight:300">' +
              p.name +
              '</b><small class="mt">' +
              nt(p) +
              '</small><span class="sx-pr">' +
              formatINR(p.price) +
              '</span></button>',
          )
          .join('') +
        '</div>';
      return;
    }
    const m = P.filter((p) => (p.name + ' ' + searchKeywords[p.name]).toLowerCase().includes(q));
    r.innerHTML = m.length
      ? '<p class="sx-cnt">' +
        m.length +
        (m.length > 1 ? ' fragrances' : ' fragrance') +
        '</p>' +
        m
          .map(
            (p) =>
              '<div class="rs"><button class="rb" data-a="go" data-n="' +
              p.name +
              '">' +
              sq(p) +
              '<span><b class="nm" style="font-weight:300">' +
              p.name +
              '</b><small class="mt" style="display:block">' +
              nt(p) +
              '</small></span><span class="pr2">' +
              formatINR(p.price) +
              '</span></button>' +
              heart(p.name) +
              '</div>',
          )
          .join('')
      : '<div class="sx-none"><h3>We couldn’t find “' +
        escapeHtml(raw) +
        '” just yet.</h3><p class="mt" style="margin-bottom:26px">Or explore one of our fragrances</p>' +
        ch +
        '</div>';
  }

  /* ---------- events ---------- */
  document.addEventListener('click', (e) => {
    const dl = e.target.closest && e.target.closest('.site-footer a[href="#"]');
    if (dl) e.preventDefault();
  });
  document.addEventListener('click', (e) => {
    const x = e.target.closest('[data-x]');
    if (x) {
      close(x.closest('.pn'));
      return;
    }
    const a = e.target.closest('[data-a]');
    if (!a) return;
    const k = a.dataset.a,
      n = a.dataset.n,
      it = bag.find((i) => i.name === n);
    if (k === 'fill') {
      const S = {
          name: 'Aman Singh',
          email: 'aman@example.com',
          phone: '9876543210',
          address: '12 Model Town Road',
          city: 'Amritsar',
          pin: '143001',
          state: 'Punjab',
        },
        fm = a.closest('form');
      $$('input', fm).forEach((i) => {
        if (S[i.name] && (!i.value.trim() || V[i.name](i.value))) i.value = S[i.name];
        if (i.name in S) chk(i);
      });
      const fe = $('.fe', fm);
      if (fe) fe.hidden = true;
      return;
    }
    if (k === 'bag') {
      cart();
      open(bgP, a);
      close(dw);
    } else if (k === 'home') {
      // Home: close the menu (and an open product page), then glide to the top
      closeAll();
      const toTop = () =>
        window.__lenis ? window.__lenis.scrollTo(0) : window.scrollTo({ top: 0, behavior: 'smooth' });
      const page = Essence.productPage;
      if (page && page.isOpen()) {
        page.close();
        setTimeout(toTop, 160);
      } else setTimeout(toTop, 150);
    } else if (k === 'shop') go($('#collection'));
    else if (k === 'go') go(n);
    else if (k === 'foot') go($('.site-footer'));
    else if (k === 'track') {
      prof(true);
      open(pfP, a);
      close(mnP);
    } else if (k === 'dwinc' || k === 'dwdec' || k === 'dwrm' || k === 'dwundo') {
      dwFocus = k;
      const now = qtyOf(n);
      if (k === 'dwinc') setQty(n, now + 1);
      else if (k === 'dwdec' && now > 1) setQty(n, now - 1);
      else if (k === 'dwdec' || k === 'dwrm') {
        dwPrev = now;
        dwFocus = 'dwundo';
        setQty(n, 0, true);
      } else setQty(n, dwPrev || 1, true);
    } else if (k === 'inc' && it) {
      setQty(n, it.qty + 1);
      cart();
    } else if (k === 'dec' && it) {
      setQty(n, it.qty - 1);
      cart();
    } else if (k === 'rm') {
      setQty(n, 0);
      cart();
    } else if (k === 'qa') {
      setQty(n, qtyOf(n) + 1);
      cart();
    } else if (k === 'co' && bag.length) {
      checkout();
      bgP.scrollTop = 0;
    } else if (k === 'back') {
      cart();
      bgP.scrollTop = 0;
    } else if (k === 'cl' || k === 'cr')
      $('.cr').scrollBy({ left: (k === 'cl' ? -1 : 1) * 360, behavior: 'smooth' });
    else if (k === 'wish') {
      wish = wish.includes(n) ? wish.filter((w) => w !== n) : [...wish, n];
      storage.set('essence-wish', wish);
      $$('[data-a="wish"][data-n="' + n + '"].ht').forEach((b) => {
        const on = wish.includes(n);
        b.textContent = on ? '♥' : '♡';
        b.setAttribute('aria-pressed', on);
      });
      if (pfP.classList.contains('on')) prof();
    } else if (k === 'wadd') {
      setQty(n, qtyOf(n) + 1);
      a.textContent = 'Added ✓';
    } else if (k === 'clr') {
      $('#q').value = '';
      res();
      $('#q').focus();
    } else if (k === 'chip') {
      $('#q').value = a.dataset.q;
      res();
      $('#q').focus();
    } else if (k === 'out') {
      user = null;
      storage.set('essence-user', null);
      prof();
    } else if (k === 'deladdr') {
      addr = null;
      storage.set('essence-addr', null);
      prof();
    }
  });
  /* Forms are handled by click / Enter, not by the browser's submit event: sandboxed previews block form submission. */
  const sendForm = (fm) => {
    if (!fm) return;
    if (fm.id === 'cf') place(fm);
    if (fm.id === 'sf' && valid(fm)) {
      const f = Object.fromEntries(new FormData(fm));
      user = { name: f.name.trim(), email: f.email.trim(), phone: f.phone };
      storage.set('essence-user', user);
      prof();
    }
  };
  document.addEventListener('submit', (e) => {
    e.preventDefault();
    sendForm(e.target);
  });
  document.addEventListener('click', (e) => {
    const sb =
      e.target.closest && e.target.closest('#cf button[type=submit],#sf button[type=submit]');
    if (sb) {
      e.preventDefault();
      if (!sb.disabled) sendForm(sb.form);
    }
  });
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    if (
      e.key === 'Enter' &&
      t.tagName === 'INPUT' &&
      t.form &&
      (t.form.id === 'cf' || t.form.id === 'sf')
    ) {
      e.preventDefault();
      sendForm(t.form);
    }
  });
  document.addEventListener('focusout', (e) => {
    if (
      e.target.closest &&
      e.target.closest('#cf,#sf') &&
      e.target.tagName === 'INPUT' &&
      (e.target.value.trim() || e.target.closest('.fd.bad'))
    )
      chk(e.target);
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'phone' || t.name === 'pin') t.value = t.value.replace(/\D/g, '');
    if (t.id === 'q') res();
    if (t.closest && t.closest('.fd.bad')) chk(t);
  });
  $('.site-nav__menu').addEventListener('click', (e) => open(mnP, e.currentTarget));
  /* phone: drag the menu to the right to dismiss it */
  (() => {
    let sx = 0,
      sy = 0,
      dx = 0,
      drag = false,
      locked = false;
    mnP.addEventListener(
      'touchstart',
      (e) => {
        if (innerWidth > 700) return;
        const p = e.touches[0];
        sx = p.clientX;
        sy = p.clientY;
        dx = 0;
        drag = true;
        locked = false;
      },
      { passive: true },
    );
    mnP.addEventListener(
      'touchmove',
      (e) => {
        if (!drag) return;
        const p = e.touches[0],
          mx = p.clientX - sx,
          my = p.clientY - sy;
        if (!locked) {
          if (Math.abs(my) > 8 && Math.abs(my) > Math.abs(mx)) {
            drag = false;
            return;
          }
          if (Math.abs(mx) > 8) locked = true;
          else return;
        }
        dx = Math.max(0, mx);
        mnP.style.transition = 'none';
        mnP.style.transform = 'translateX(' + dx + 'px)';
      },
      { passive: true },
    );
    const end = () => {
      if (!drag) return;
      drag = false;
      mnP.style.transition = '';
      if (dx > 80) {
        mnP.style.transform = 'translateX(100%)';
        close(mnP);
        setTimeout(() => {
          mnP.style.transform = '';
        }, 700);
      } else mnP.style.transform = '';
      dx = 0;
    };
    mnP.addEventListener('touchend', end);
    mnP.addEventListener('touchcancel', end);
  })();
  /* Panel openers: shared by the top nav (desktop) and the bottom bar (phone). */
  const openSearch = (trigger) => {
    $('#q').value = '';
    res();
    open(spP, trigger);
  };
  const openAccount = (trigger) => {
    prof();
    open(pfP, trigger);
  };
  const openCart = (trigger) => {
    cart();
    open(bgP, trigger);
  };
  $('.site-nav__icon--search').addEventListener('click', (e) => openSearch(e.currentTarget));
  $('.site-nav__icon--user').addEventListener('click', (e) => openAccount(e.currentTarget));
  cartBtn.addEventListener('click', (e) => openCart(e.currentTarget));

  Essence.shop = { openSearch, openAccount, openCart };

  /* The bag was changed in another tab: follow it. */
  window.addEventListener('storage', (e) => {
    if (e.key !== 'essence-bag') return;
    bag = loadBag();
    sync();
    refreshBagPage();
  });
  saveBag(); // write back the cleaned bag (current prices, limits)
  sync();
})();
