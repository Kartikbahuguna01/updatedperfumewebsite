/**
 * Full product pages (js/features/product-page.js), keyed by product name.
 * A perfume listed here opens the full page when its name or picture is clicked; any other
 * perfume has no detail page and is not clickable.
 *
 * To add a page: copy the "Citrus Rush" entry, change the copy and point the
 * images at new files in assets/images/ (named page-<perfume>-*.webp).
 *
 *   details            the three lines on the hero card
 *   accordion[].rows   [label, value] pairs, shown as "LABEL: VALUE"
 *   accordion[].text   a single paragraph (used by "Scent story")
 */
Essence.data.productPages = {
  'Citrus Rush': {
    accent: '#eb8117',
    details: ['Inspired by fresh citrus', 'For him + her', '50 ml - Eau de parfum'],
    heroImage: 'assets/images/page-citrus-hero.webp',
    intro:
      'A burst of juicy orange, delicate neroli, and warm vanilla. Fresh, radiant, and ' +
      'effortlessly elegant — a little touch of sunshine in every moment.',
    notesImage: {
      src: 'assets/images/page-citrus-notes.webp',
      alt: 'Citrus Rush bottle beside bands of sweet orange, neroli blossom and vanilla pods',
    },
    displayImage: {
      src: 'assets/images/page-citrus-display.webp',
      alt: 'Citrus Rush bottle and its box on a stone podium with fresh oranges',
    },
    accordion: [
      {
        id: 'scent-story',
        title: 'Scent story',
        text:
          'A refreshing burst of sweet orange opens the fragrance with juicy citrus brightness and ' +
          'sparkling freshness. At its heart, delicate neroli blossoms unfold with soft floral ' +
          'elegance, adding a sophisticated touch. As the fragrance develops, creamy vanilla melts ' +
          'into the composition, creating a warm, smooth sweetness that lingers beautifully on the ' +
          'skin. A harmonious blend of vibrant citrus, delicate florals, and comforting warmth.',
      },
      {
        id: 'good-to-know',
        title: 'Good to know',
        rows: [
          ['Longevity', '6–8 hours'],
          ['Projection', 'Moderate'],
          ['Occasion', 'Day & night. Perfect for everyday wear'],
          ['Best season', 'Spring & summer'],
          ['Concentration', 'Eau de parfum (EDP)'],
          ['Fragrance family', 'Citrus • Floral • Gourmand'],
          ['Mood', 'Fresh, elegant & comforting'],
        ],
      },
      {
        id: 'key-notes',
        title: 'Key notes',
        rows: [
          ['Top', 'Sweet orange, fresh citrus'],
          ['Heart', 'Neroli, orange blossom'],
          ['Base', 'Vanilla, creamy sweet accords'],
        ],
      },
      {
        id: 'legal-details',
        title: 'Legal details',
        rows: [
          ['Net quantity', '50 ml'],
          ['Skin application', 'For external use only'],
          ['Storage', 'Store in a cool, dry place away from direct sunlight'],
          [
            'Precautions',
            'Avoid contact with eyes. Keep away from heat and flames. Keep out of reach of children.',
          ],
        ],
      },
    ],
    reviews: [
      {
        name: 'Ananya S.',
        verified: false,
        rating: 5,
        text: 'Absolutely love this fragrance! Fresh orange scent with a premium feel.',
        date: 'December 3, 2026',
        photo: 'assets/images/page-citrus-review-1.webp',
        alt: 'Citrus Rush bottle next to its box on a marble counter',
      },
      {
        name: 'Riya Mehta',
        verified: true,
        rating: 5,
        text: 'Long-lasting and elegant. The orange notes are so refreshing!',
        date: 'November 24, 2026',
        photo: 'assets/images/page-citrus-review-2.webp',
        alt: 'A hand holding the Citrus Rush bottle in front of its box',
      },
      {
        name: 'Simran K.',
        verified: false,
        rating: 5,
        text: 'A perfect everyday perfume. Smells luxurious and lasts long.',
        date: 'November 9, 2026',
        photo: 'assets/images/page-citrus-review-3.webp',
        alt: 'Citrus Rush bottle and box on a floral cloth',
      },
      {
        name: 'Neha P.',
        verified: true,
        rating: 5,
        text: 'Elegant, fresh and premium. Totally worth it!',
        date: 'September 18, 2026',
        photo: 'assets/images/page-citrus-review-4.webp',
        alt: 'A hand holding the Citrus Rush bottle',
      },
    ],
  },
};
