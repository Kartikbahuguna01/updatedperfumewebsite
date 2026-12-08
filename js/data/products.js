/**
 * Static product data, keyed by product name (must match the .product-card__name text in index.html).
 */
window.Essence = window.Essence || {};

Essence.data = Essence.data || {};

/** Transparent bottle shots used in the bag, drawer and product detail overlay. */
Essence.data.bottleImages = {
  Lavender: 'assets/images/bottle-lavender.webp',
  'Citrus Rush': 'assets/images/bottle-citrus-rush.webp',
  'Sun Glow': 'assets/images/bottle-sun-glow.webp',
  Desert: 'assets/images/bottle-desert.webp',
  Arctic: 'assets/images/bottle-arctic.webp',
  'Lime Bloom': 'assets/images/bottle-lime-bloom.webp',
  Rosa: 'assets/images/bottle-rosa.webp',
  Vanilla: 'assets/images/bottle-vanilla.webp',
  'Ocean Drift': 'assets/images/bottle-ocean-drift.webp',
};

/** Illustrations used by empty states. */
Essence.data.graphics = {
  cart: 'assets/images/graphic-cart.webp',
  dunes: 'assets/images/graphic-dunes.webp',
};

/** Extra words that make a perfume findable in the search panel. */
Essence.data.searchKeywords = {
  'Citrus Rush': 'citrus orange zest fresh',
  'Ocean Drift': 'ocean aquatic sea salt breeze',
  Lavender: 'lavender floral calm',
  Rosa: 'rose floral garden',
  Arctic: 'mint cool fresh wood ice',
  Vanilla: 'vanilla warm sweet',
  Desert: 'amber woody dry spice',
  'Lime Bloom': 'lime citrus green botanical blossom',
  'Sun Glow': 'amber golden floral sun',
};
