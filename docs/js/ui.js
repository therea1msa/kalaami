// Small helpers shared by the screens.
import { esc } from './logic.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const screen = $('#screen'), layer = $('#layer');
export const plural = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;
export const attrs = lang => `lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`;

/** Run the function named in data-do when something inside root is tapped. */
export function actions(root, table) {
  root.onclick = e => {
    const el = e.target.closest('[data-do]');
    if (el && root.contains(el) && !el.disabled) table[el.dataset.do]?.(el, e);
  };
}

export function openLayer(html, table) {
  layer.innerHTML = html;
  actions(layer, table);
}
export const closeLayer = () => { layer.innerHTML = ''; layer.onclick = null; };

let timer;
export function toast(text, action, run, ms = 6000) {
  const el = $('#toast');
  clearTimeout(timer);
  el.innerHTML = `<span>${esc(text)}</span>${action ? `<button>${esc(action)}</button>` : ''}`;
  if (action) el.lastElementChild.onclick = () => { hideToast(); run(); };
  el.classList.add('on');
  timer = setTimeout(hideToast, ms);
}
export const hideToast = () => { clearTimeout(timer); $('#toast').classList.remove('on'); };

/** Shrink text until it fits: one line if that stays readable, otherwise wrapped. Sizes are before scaling. */
export function fit(el, { max, one, oneMin, width, height, min = 11 }) {
  el.classList.add('one');
  for (let s = max; s >= oneMin; s--) {
    el.style.fontSize = s + 'px';
    if (el.offsetWidth <= one) return;
  }
  el.classList.remove('one');
  el.style.width = width + 'px';
  for (let s = max; s >= min; s--) {
    el.style.fontSize = s + 'px';
    // scrollWidth also grows when a single long word is wider than the box
    const wordFits = (() => { el.style.overflowWrap = 'normal'; const ok = el.scrollWidth <= width + 1; el.style.overflowWrap = ''; return ok; })();
    if (wordFits && el.scrollHeight <= height) return;
  }
}
export const fitCard = el => fit(el, el.lang === 'ar'
  ? { max: 66, one: 200, oneMin: 40, width: 170, height: 178 }
  : { max: 54, one: 200, oneMin: 36, width: 180, height: 178 });

/** Tap, or drag sideways and let go. The element follows the finger. */
export function swipe(el, { tap, left, right, canSwipe = () => true }) {
  let x0 = null, y0, dx = 0;
  const settle = x => { el.style.transition = 'transform .2s'; el.style.transform = x ? `translateX(${x}px) rotate(${x / 40}deg)` : ''; };
  el.onpointerdown = e => { if (!e.isPrimary) return; x0 = e.clientX; y0 = e.clientY; dx = 0; el.style.transition = 'none'; try { el.setPointerCapture(e.pointerId); } catch {} };
  el.onpointermove = e => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    if (canSwipe() && Math.abs(dx) > 8) el.style.transform = `translateX(${dx}px) rotate(${dx / 40}deg)`;
  };
  el.onpointerup = e => {
    if (x0 === null) return;
    const still = Math.hypot(dx, e.clientY - y0) < 9;
    x0 = null;
    if (still) { settle(0); tap(); }
    else if (canSwipe() && Math.abs(dx) > 80) {
      settle(Math.sign(dx) * 500);
      setTimeout(() => { el.style.transition = 'none'; el.style.transform = ''; (dx < 0 ? left : right)(); }, 160);
    } else settle(0);
  };
  el.onpointercancel = () => { x0 = null; settle(0); };
}

/** Screens register here so they can open each other without importing each other. */
export const nav = {};
export const app = $('#app');
export function show(html, { tabs = false } = {}) {
  closeLayer();
  document.activeElement?.blur?.();
  screen.onclick = screen.onkeydown = screen.oninput = null;
  app.classList.toggle('with-tabs', tabs);
  screen.innerHTML = html;
}
