/**
 * Opens the full product page (js/features/product-page.js) when a perfume that has one is
 * clicked, by its name or by its picture. Perfumes without an entry in
 * Essence.data.productPages are not clickable: they have no detail page.
 */
(() => {
  'use strict';
  const { $ } = Essence.utils;

  document.querySelectorAll('.product').forEach((section) => {
    const card = $('.product-card', section);
    const nameEl = $('.product-card__name', section);
    if (!card || !nameEl || !Essence.productPage.has(nameEl.textContent.trim())) return;

    const open = () => Essence.productPage.open(card, nameEl);
    section.classList.add('has-page'); // turns on the pointer cursor and the hover zoom
    nameEl.addEventListener('click', open);
    section.addEventListener('click', (event) => {
      if (!event.target.closest('.product-card')) open();
    });
  });
})();
