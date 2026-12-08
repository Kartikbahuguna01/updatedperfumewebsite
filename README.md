# ESSENCE — The Fragrance Collection

Static website (no build step). Open `index.html` in a browser.
An internet connection is needed for the Inter font and the GSAP / Lenis libraries (CDN).

## Structure
```
index.html          Page markup only
css/
  base/             tokens (colours, sizes), reset, motion, refinements
  layout/           nav, footer, bottom bar
  sections/         hero, products, about, coming-soon, product-page
  components/       quantity stepper, toast, icons, fly-to-cart, hero-depth, page-lock
  shop/             bag, checkout, orders, account, search, menu, form fields
js/
  boot.js           runs before first paint
  core/utils.js     shared helpers (Essence namespace)
  data/             product list and product-page content
  features/         nav, product-card, motion, shop, fly-to-cart, footer-scene, ...
assets/images/      all pictures (previously embedded in the HTML)
```
CSS and JS files load in the order listed in `index.html` — later files build on earlier ones.
