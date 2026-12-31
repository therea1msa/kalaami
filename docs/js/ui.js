// Small helpers shared by the screens.
import { esc } from './logic.js';
import { ui } from './lang.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const screen = $('#screen'), layer = $('#layer');
export const attrs = lang => `lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"`;

/** Run the function named in data-do when something inside root is tapped. */
export function actions(root, table) {
  root.onclick = e => {
    const el = e.target.closest('[data-do]');
    if (el && root.contains(el) && !el.disabled) table[el.dataset.do]?.(el, e);
  };
}

let closing;
export function openLayer(html, table) {
  clearTimeout(closing);
  layer.classList.remove('closing');
  layer.innerHTML = html;
  actions(layer, table);
}
export function closeLayer(now = false) {
  layer.onclick = layer.onkeydown = null;
  clearTimeout(closing);
  const clear = () => { layer.innerHTML = ''; layer.classList.remove('closing'); };
  if (now === true || !layer.firstElementChild) return clear();
  layer.classList.add('closing');
  closing = setTimeout(clear, 270);
}

/** Drag a panel or sheet toward the edge it came from to close it. */
export function dragClose(el, axis, close) {
  let from = null, d = 0, at = 0, active = false;
  const other = axis === 'x' ? 'y' : 'x', pos = (e, a) => (a === 'x' ? e.clientX : e.clientY);
  // The side panel sits on the right, or on the left in Arabic.
  const sign = axis === 'x' && ui === 'ar' ? -1 : 1;
  let start;
  el.addEventListener('pointerdown', e => { if (e.isPrimary && !e.target.closest('input')) { from = pos(e, axis); start = pos(e, other); at = e.timeStamp; d = 0; active = false; } });
  el.addEventListener('pointermove', e => {
    if (from === null) return;
    d = Math.max(0, (pos(e, axis) - from) * sign);
    if (!active && (d < 10 || Math.abs(pos(e, other) - start) > d)) return;
    if (!active) { active = true; el.style.animation = 'none'; el.style.transition = 'none'; try { el.setPointerCapture(e.pointerId); } catch {} }
    el.style.transform = `translate${axis.toUpperCase()}(${d * sign}px)`;
  });
  const end = e => {
    if (from === null) return;
    from = null;
    if (!active) return;
    el.addEventListener('click', c => c.stopPropagation(), { capture: true, once: true });
    el.style.transition = 'transform .28s cubic-bezier(.32,.72,0,1)';
    if (e.type === 'pointerup' && (d > 110 || d / (e.timeStamp - at) > .5)) { el.style.transform = `translate${axis.toUpperCase()}(${sign * 100}%)`; close(); }
    else el.style.transform = '';
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

/** The row of choices with a gold pill that slides to the chosen one. */
export const pick = (label, key, options, now) => `<div class="pick" role="group" aria-label="${label}" style="--n:${options.length};--i:${options.findIndex(o => o[0] === now)}">${options
  .map(([v, text]) => `<button data-do="${key}" data-v="${v}" aria-pressed="${v === now}">${text}</button>`).join('')}</div>`;
export function picked(el) {
  const all = [...el.parentElement.children];
  all.forEach(b => b.setAttribute('aria-pressed', b === el));
  el.parentElement.style.setProperty('--i', all.indexOf(el));
}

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

/**
 * Shrink text until it fits: one line if that stays readable, otherwise wrapped between words.
 * A single word always stays on one line, however small that makes it. k scales every size.
 */
export function fit(el, { max, one, oneMin, width, height, min = 11 }, k = 1) {
  const parts = $$('.nb', el);
  el.style.width = '';
  el.classList.add('one');
  for (let s = max; s >= (parts.length > 1 ? oneMin : min); s--) {
    el.style.fontSize = s * k + 'px';
    if (el.offsetWidth <= one * k) return;
  }
  if (parts.length < 2) return;
  el.classList.remove('one');
  el.style.width = width * k + 'px';
  for (let s = max; s >= min; s--) {
    el.style.fontSize = s * k + 'px';
    if (el.scrollHeight <= height * k && parts.every(p => p.offsetWidth < width * k)) return;
  }
}
export const fitCard = el => fit(el, el.lang === 'ar'
  ? { max: 60, one: 200, oneMin: 40, width: 170, height: 178 }
  : { max: 48, one: 200, oneMin: 34, width: 180, height: 178 }, el.closest('.card-box').offsetWidth / 350);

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
let ghost, tidy;
export function show(html, { tabs = false } = {}) {
  closeLayer(true);
  document.activeElement?.blur?.();
  const had = app.classList.contains('with-tabs'), first = !screen.firstElementChild;
  const move = first ? '' : had && !tabs ? 'up' : !had && tabs ? 'down' : 'fade';
  clearTimeout(tidy);
  ghost?.remove();
  ghost = null;
  screen.classList.remove('go-up', 'go-fade');
  if (move === 'up' || move === 'down') {
    // Keep a picture of the old screen: under the new one as it slides up, or on top as it slides away.
    ghost = document.createElement('div');
    ghost.className = `ghost${had ? ' with-tabs' : ''}${move === 'down' ? ' go-down' : ''}`;
    ghost.setAttribute('aria-hidden', 'true');
    ghost.append(screen.cloneNode(true), ...(had ? [$('#tabs').cloneNode(true)] : []));
    $$('[id]', ghost).forEach(e => e.removeAttribute('id'));
    app.append(ghost);
    const y = $$('.scroll', screen).map(e => e.scrollTop);
    $$('.scroll', ghost).forEach((e, i) => { e.scrollTop = y[i]; });
  }
  screen.onclick = screen.onkeydown = screen.oninput = null;
  app.classList.toggle('with-tabs', tabs);
  document.documentElement.classList.toggle('plain', !tabs);
  screen.innerHTML = html;
  if (move && move !== 'down') { void screen.offsetWidth; screen.classList.add('go-' + move); }
  tidy = setTimeout(() => { ghost?.remove(); ghost = null; screen.classList.remove('go-up', 'go-fade'); }, 480);
}
