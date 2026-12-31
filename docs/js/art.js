// The approved drawings: star, diamond, cards and line icons. Sizes follow the design handoff.
const f = n => +n.toFixed(1);
export const starPath = (cx, cy, R) => 'M' + Array.from({ length: 16 }, (_, i) => {
  const r = i % 2 ? R * 0.765 : R, a = i * Math.PI / 8;
  return f(cx + r * Math.sin(a)) + ' ' + f(cy - r * Math.cos(a));
}).join('L') + 'z';
export const gemPath = (x, y, w, h) => {
  const a = f(w * .36), b = f(h * .36);
  return `M${x} ${f(y - h)}Q${f(x + a)} ${f(y - b)} ${f(x + w)} ${y}Q${f(x + a)} ${f(y + b)} ${x} ${f(y + h)}Q${f(x - a)} ${f(y + b)} ${f(x - w)} ${y}Q${f(x - a)} ${f(y - b)} ${x} ${f(y - h)}z`;
};

export const star = (size, fill = '#DBA84F') => `<svg width="${size}" height="${size}" viewBox="0 0 24 24"><path d="${starPath(12, 12, 11.5)}" fill="${fill}"/></svg>`;
export const tricky = (fill = '#F0694C') => `<svg class="tri" width="22" height="14" viewBox="0 0 22 14"><path d="${gemPath(11, 7, 4.2, 6.5)}${gemPath(3, 7, 2.2, 3.6)}${gemPath(19, 7, 2.2, 3.6)}" fill="${fill}"/></svg>`;
const CROWN = 'M3 18.5L1.8 7.2L7.2 11.3L12 3.2L16.8 11.3L22.2 7.2L21 18.5z';
/** Mastered. */
export const crown = size => `<svg width="${size}" height="${size * .875}" viewBox="0 0 24 21"><path d="${CROWN}" fill="#DBA84F" stroke="#DBA84F" stroke-width="1.2" stroke-linejoin="round" class="gold-line"/><path class="jewel" d="${gemPath(12, 13.5, 2.3, 3.6)}" fill="#D24A28"/></svg>`;
/** Mastered and still marked: the star is only an outline now, with the crown inside. */
export const readyStar = size => `<svg width="${size}" height="${size}" viewBox="0 0 32 32"><path d="${starPath(16, 16, 14.8)}" fill="#1B1310" stroke="#DBA84F" stroke-width="1.7" stroke-dasharray="3.4 2.2"/><path d="${CROWN}" transform="translate(7.2 7.6) scale(.73)" fill="#DBA84F" stroke="#DBA84F" stroke-linejoin="round"/></svg>`;
export const gem = (w, h, fill = '#C8432A') => `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${gemPath(w / 2, h / 2, w / 2, h / 2)}" fill="${fill}"/></svg>`;

const ICONS = {
  check: 'M4 12l6 6L20 6', search: 'M11 4a7 7 0 100 14 7 7 0 000-14zM16.5 16.5L21 21', x: 'M6 6l12 12M18 6L6 18',
  bulk: 'M4 6h11M4 12h11M4 18h7M18 13v8M14 17h8', down: 'M12 4v11M7 10l5 5 5-5M5 20h14',
  home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', list: 'M4 6h16M4 12h16M4 18h16', up: 'M12 19V6M6 12l6-6 6 6', swap: 'M7 4L3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7',
};
export const icon = (name, size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${size > 22 ? 1.8 : 2}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;

/** The star speech bubble from the app icon, simplified for small sizes. */
export const logo = size => `<svg width="${size}" height="${size}" viewBox="112 76 824 876" aria-hidden="true"><path d="M524 84L405.7 202.5 238.3 202.3 238.5 369.7 120 488 238.5 606.3 238.4 690 160.4 944.5 362.4 773.6 405.7 773.5 524 892 642.3 773.5 809.7 773.7 809.5 606.3 928 488 809.5 369.7 809.7 202.3 642.3 202.500z" fill="#DBA84F"/><path d="${gemPath(353, 488, 60, 95)}${gemPath(524, 488, 92, 143)}${gemPath(695, 488, 60, 95)}" fill="#96220F"/></svg>`;

const LOOK = {
  en: { bg: '#33231B', star: '#402D23', gem: '#D24A28', ink: '#FBEFDD' },
  ar: { bg: '#96220F', star: '#7C1A0A', gem: '#DBA84F', ink: '#FFF6E8' },
};
let uid = 0;

/** The 350 x 500 card. `corner` is the number or letter, `middle` goes on top, `cy` and `R` place the star. */
export function card(lang, corner, middle, { cy = 250, R = 132, gems = true } = {}) {
  const c = LOOK[lang], id = 'c' + ++uid, G = '#DBA84F';
  const row = y => `<path d="${gemPath(175, y, 9, 14)}" fill="${c.gem}"/><path d="${gemPath(154, y, 3.6, 6)}${gemPath(196, y, 3.6, 6)}" fill="${G}"/>`;
  const quiet = (x, y) => `<path d="${starPath(x, y, 92)}" fill="${c.star}" opacity=".6"/><path d="${starPath(x, y, 80)}" fill="none" stroke="${G}" opacity=".28"/>`;
  const mark = corner === '' ? '' : `<b>${corner}</b>`;
  const side = `${mark}${gem(28, 38, c.gem)}`;
  return `<div class="card" style="background:${c.bg};color:${c.ink}"><svg class="fill" viewBox="0 0 350 500"><clipPath id="${id}"><rect x="12" y="12" width="326" height="476" rx="15"/></clipPath><g clip-path="url(#${id})">${quiet(338, 12)}${quiet(12, 488)}</g><rect x="12" y="12" width="326" height="476" rx="15" fill="none" stroke="${G}" stroke-width="1.5"/><path d="${starPath(175, cy, R)}" fill="${c.star}" stroke="${G}" stroke-width="1.8"/><path d="${starPath(175, cy, R * .917)}" fill="none" stroke="${G}" stroke-width=".9" opacity=".7"/>${gems ? row(80) + row(420) : ''}</svg><div class="corner">${side}</div><div class="corner low">${side}</div>${middle}</div>`;
}

const PICTURES = {
  match: `<svg viewBox="0 0 66 44"><rect x="1.5" y="5" width="28" height="36" rx="6" fill="#1B1310" stroke="#DBA84F" stroke-width="2"/><rect x="36" y="5" width="28" height="36" rx="6" fill="#96220F" stroke="#DBA84F" stroke-width="2"/><path d="${gemPath(15.5, 23, 5, 8)}${gemPath(50, 23, 5, 8)}" fill="#DBA84F"/></svg>`,
  type: `<svg viewBox="0 0 74 44"><rect x="1.5" y="7" width="70" height="32" rx="9" fill="#1B1310" stroke="#DBA84F" stroke-width="2"/><path d="M13 15v16" stroke="#DBA84F" stroke-width="2.5" stroke-linecap="round"/><path d="${gemPath(28, 23, 4, 6)}${gemPath(42, 23, 4, 6)}${gemPath(56, 23, 4, 6)}" fill="#DBA84F" opacity=".75"/></svg>`,
  level: `<svg viewBox="0 0 74 60"><path d="M8 50h16V38h16V26h16V14h12" fill="none" stroke="#DBA84F" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/><path d="${gemPath(16, 24, 5, 8)}${gemPath(48, 10, 5, 8)}" fill="#D24A28"/></svg>`,
  calligraphy: `<svg viewBox="0 0 74 60"><path d="M62 6C44 10 34 22 29 37l6 5C49 36 59 24 62 6z" fill="#96220F" stroke="#DBA84F" stroke-width="2.4" stroke-linejoin="round"/><path d="M31 40L50 19" stroke="#DBA84F" stroke-width="1.8" stroke-linecap="round"/><path d="M29 38c-7 1-8 8-17 9 8 6 20 4 22-4" fill="#DBA84F"/><path d="M20 55c12 2 26 1 40-5" fill="none" stroke="#DBA84F" stroke-width="3" stroke-linecap="round"/><path d="${gemPath(15, 16, 5, 8)}" fill="#D24A28"/></svg>`,
  patterns: `<svg viewBox="0 0 74 60"><g fill="none" stroke="#DBA84F" stroke-width="2.6" stroke-linecap="round"><path d="M37 45V12M37 40C30 34 22 35 14 31M37 40C44 34 52 35 60 31M37 29C31 23 26 22 20 15M37 29C43 23 48 22 54 15"/></g>${[[37, 8], [18, 13], [56, 13], [11, 30], [63, 30]].map(([x, y], i) => `<path d="${gemPath(x, y, 5, 8)}" fill="${i % 2 ? '#D24A28' : '#DBA84F'}"/>`).join('')}<path d="${starPath(37, 49, 10)}" fill="#96220F" stroke="#DBA84F" stroke-width="1.8"/></svg>`,
};
const ARCS = '<path d="M2.5 9.5a14 14 0 0119 0M6 13.5a9 9 0 0112 0M9.5 17a4 4 0 015 0"/><circle cx="12" cy="20.3" r=".8" fill="currentColor"/>';
/** The sign that says whether something needs the internet. */
export const netSign = (online, text) => {
  const id = 'w' + uid++;
  return `<span class="net${online ? ' online' : ''}"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true">${online ? ARCS
    : `<mask id="${id}"><rect width="24" height="24" fill="#fff" stroke="none"/><path d="M5 2l16 18" stroke="#000" stroke-width="7"/></mask><g mask="url(#${id})">${ARCS}</g><path d="M4 3l16 18"/>`}</svg>${text}</span>`;
};
export const gameCard = (lang, name, picture, sign, letter = name[0]) => card(lang, letter, `<div class="picture">${PICTURES[picture]}</div><svg class="fill" viewBox="0 0 350 500"><path d="M30 290H320M30 384H320" stroke="#DBA84F" stroke-width="3.5"/></svg><div class="game-name${name.length > 10 ? ' long' : ''}">${name}</div>${sign}`, { cy: 160, R: 112, gems: false });

/** Star with a thin line inside, for Round finished and Backup. */
export const badge = (size, inner = '') => `<svg width="${size}" height="${size}" viewBox="0 0 230 230"><path d="${starPath(115, 115, 112)}" fill="#7C1A0A" stroke="#DBA84F" stroke-width="3"/><path d="${starPath(115, 115, 101)}" fill="none" stroke="#DBA84F" stroke-width="1.2" opacity=".8"/>${inner}</svg>`;

export function matchCard(lang) {
  const c = LOOK[lang];
  return `<svg class="fill" viewBox="0 0 124 150"><path class="m-star" d="${starPath(62, 75, 54)}" fill="${c.star}" stroke="#DBA84F" stroke-width="1.2"/><path class="m-gem" d="${gemPath(16, 18, 4, 6.5)}${gemPath(108, 132, 4, 6.5)}" fill="${c.gem}"/></svg>`;
}
export function promptCard(lang, isLong) {
  const c = LOOK[lang];
  return `<svg class="fill" viewBox="0 0 400 164" style="background:${c.bg}"><rect x="9" y="9" width="382" height="146" rx="17" fill="none" stroke="#DBA84F" stroke-width="1.5"/>${isLong ? '' : `<path d="${starPath(200, 82, 68)}" fill="${c.star}" stroke="#DBA84F" stroke-width="1.6"/><path d="${starPath(200, 82, 62)}" fill="none" stroke="#DBA84F" stroke-width=".8" opacity=".7"/><path d="${gemPath(72, 82, 8, 12)}${gemPath(328, 82, 8, 12)}" fill="${c.gem}"/>`}<path d="${gemPath(34, 38, 8, 12)}${gemPath(366, 126, 8, 12)}" fill="${c.gem}"/></svg>`;
}
