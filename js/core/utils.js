/**
 * Shared helpers. Every script reads from the `Essence` namespace instead of
 * leaking globals:
 *
 *   const { $, $$, formatINR } = Essence.utils;
 */
window.Essence = window.Essence || {};

Essence.utils = (() => {
  'use strict';

  /** First element matching `selector` inside `root`. */
  const $ = (selector, root = document) => root.querySelector(selector);

  /** All elements matching `selector` inside `root`, as a real array. */
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  /** 129900 -> "₹1,29,900" (Indian digit grouping). */
  const formatINR = (amount) => '₹' + amount.toLocaleString('en-IN');

  /** "₹1,299.00" -> 1299 */
  const parsePrice = (text) => Number(String(text).replace(/[^0-9.]/g, ''));

  const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  /** Escapes user input before it is placed inside an HTML string. */
  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPES[char]);

  /** localStorage wrapper that never throws (private mode, blocked storage, bad JSON). */
  const storage = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch {
        return fallback;
      }
    },
    set(key, value) {
      try {
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        /* storage unavailable: the app keeps working in memory */
      }
    },
  };

  /** Plays the shake animation (css/21-quantity-and-cta.css) on `element`. */
  const shake = (element) => {
    element.classList.remove('is-shaking');
    void element.offsetWidth; // force reflow so the animation can restart
    element.classList.add('is-shaking');
  };

  return { $, $$, formatINR, parsePrice, escapeHtml, storage, shake };
})();
