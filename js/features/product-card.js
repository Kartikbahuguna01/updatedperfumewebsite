/**
 * Product card: quantity stepper + "Add to cart" button state.
 *
 * Rules
 *  - The stepper always shows how many of this perfume are in the bag (0–99).
 *  - "+" and "-" change the bag directly; "Add to cart" always works and adds one bottle.
 *  - The button reads "Add to cart" while the perfume is not in the bag and "Go to cart" once it is.
 *  - After the first add the button flashes "Added ✓" before it turns into "Go to cart".
 *
 * Putting items in the bag is done by js/features/shop.js, which calls the
 * public API exposed here as `Essence.productCard`.
 */
(() => {
  'use strict';

  const { $, $$ } = Essence.utils;

  const MIN_QTY = 0;
  const MAX_QTY = 10; // matches the bag limit in js/features/shop.js
  const ADDED_FLASH_MS = 2200;

  const parts = (card) => ({
    value: $('.quantity__value', card),
    minus: $('[data-step="-1"]', card),
    addButton: $('.product-card__add', card),
    status: $('[role="status"]', card),
  });

  const getQuantity = (card) => Number(parts(card).value.textContent) || 0;

  /** Writes the quantity and keeps the "-" and "Add to cart" buttons in sync. */
  function setQuantity(card, quantity) {
    const { value, minus } = parts(card);
    const clamped = Math.min(MAX_QTY, Math.max(MIN_QTY, quantity));

    value.textContent = clamped;
    minus.disabled = clamped <= 0;
  }

  const buttonLabel = (card) => (getQuantity(card) > 0 ? 'Go to cart' : 'Add to cart');

  /** Confirms the add: screen-reader message and an "Added ✓" label. */
  function markAdded(card, name) {
    const { addButton, status } = parts(card);

    status.textContent = `${name} added to cart`;
    addButton.textContent = 'Added ✓';
    addButton.classList.add('ok');

    clearTimeout(addButton.restoreTimer);
    addButton.restoreTimer = setTimeout(() => {
      addButton.classList.remove('ok');
      addButton.textContent = buttonLabel(card);
    }, ADDED_FLASH_MS);
  }

  Essence.productCard = { getQuantity, setQuantity, markAdded };

  // One listener handles the stepper on every card.
  document.addEventListener('click', (event) => {
    const stepButton = event.target.closest('[data-step]');
    const card = stepButton?.closest('.product-card');
    if (!card) return;

    const name = $('.product-card__name', card).textContent.trim();
    Essence.bag.set(name, getQuantity(card) + Number(stepButton.dataset.step));
  });

  /** Keeps every card's stepper equal to what is in the bag (also when the bag changes elsewhere). */
  function syncFromBag() {
    $$('.product-card').forEach((card) => {
      const name = $('.product-card__name', card).textContent.trim();
      const { addButton, status } = parts(card);
      const before = getQuantity(card);
      const now = Essence.bag.qty(name);

      setQuantity(card, now);
      if (addButton.classList.contains('ok')) return; // "Added ✓" is showing; it sets the label when it ends
      addButton.textContent = buttonLabel(card);
      if (before !== now) {
        status.textContent = now ? `${name}: ${now} in cart` : `${name} removed from cart`;
      }
    });
  }
  document.addEventListener('essence:bag', syncFromBag);

  /** "Save ₹600" tag next to the price on every card (same tag as on the product page). */
  $$('.product-card').forEach((card) => {
    const pricing = $('.product-card__pricing', card);
    if (!pricing || $('.product-card__off', pricing)) return;
    const toNumber = (el) => Number(String(el ? el.textContent : '').replace(/[^0-9.]/g, ''));
    const save = toNumber($('.product-card__was', card)) - toNumber($('.product-card__price', card));
    if (!(save > 0)) return;
    const tag = document.createElement('span');
    tag.className = 'product-card__off';
    tag.textContent = `Save ₹${Math.round(save).toLocaleString('en-IN')}`;
    pricing.appendChild(tag);
  });

  $$('.product-card').forEach((card) => setQuantity(card, 0));
})();
