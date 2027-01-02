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

/** The app icon without its square, simplified for small sizes: كلام above the diagonal, half the speech bubble below it. */
export const logo = size => `<svg width="${size}" height="${size}" viewBox="134 130 812 832" aria-hidden="true"><path d="M160 944L362 774L406 774L524 892L642 774L810 774L810 606L928 488L810 370L810 202L810 202L201 811zM227 741C214 734 192 699 183 670C175 645 172 627 172 601C172 563 180 537 201 501C214 479 219 473 246 448C253 441 253 441 262 425C278 398 283 391 296 381C311 370 323 365 333 365C337 365 338 364 338 362C338 359 338 359 324 348C317 343 309 337 308 336C293 323 287 317 275 301C266 290 266 289 260 287C251 283 252 285 252 244C254 186 251 189 283 207C293 213 306 220 310 223C326 232 328 236 318 240C311 243 311 246 315 252C327 267 339 278 362 295C372 302 378 307 388 317C397 326 399 327 401 326C403 324 403 322 401 309C400 302 399 293 398 290C398 283 395 268 393 257C386 216 385 209 386 193C386 177 393 153 398 148C404 142 410 143 418 151C436 168 440 179 444 230C446 251 447 258 449 269C449 273 450 279 450 282C451 284 452 291 452 296C455 316 456 321 457 334C459 349 460 359 461 379C463 404 463 406 467 412C481 439 486 442 511 442C526 442 525 442 526 444C527 445 527 445 526 447C526 449 481 494 478 496C470 500 455 491 447 477C440 464 440 465 419 504C398 545 362 580 326 596C312 602 278 609 274 607C266 603 270 595 284 587C315 570 332 560 345 550C384 520 411 490 416 472C422 454 422 453 411 437C397 416 392 409 370 388C361 379 358 377 356 377C353 377 353 379 356 387C364 408 362 417 338 460C320 491 317 494 308 499C293 506 269 505 252 497C243 492 242 493 235 512C215 568 230 650 268 693C274 700 275 699 253 721C232 742 231 743 227 741zM294 450C320 448 323 446 316 432C311 422 308 419 301 420C294 420 289 423 288 429C286 434 285 436 281 440C272 450 274 452 294 450zM563 406C562 406 559 403 555 400C552 396 544 390 539 385C520 368 488 334 485 327C484 324 484 325 484 282C485 252 485 251 487 249C490 246 491 247 499 250C503 251 506 250 508 245C518 225 542 204 584 180C619 159 660 145 691 143C712 142 736 154 743 169C749 180 748 187 736 214C726 237 722 243 710 259C700 271 696 273 692 269C687 264 689 259 703 241C718 221 720 216 712 210C685 193 631 203 571 238C526 264 525 265 540 274C547 278 549 280 549 283C549 286 548 287 541 290C532 292 533 295 544 305C548 308 554 313 557 316C560 320 565 324 568 326C588 342 597 352 602 362C605 369 605 370 585 389C568 407 566 408 563 406z" fill="#DBA84F"/><path d="M235 832L348 736L421 735L524 838L627 735L772 736L771 591L874 488L771 385L772 260L250 782z" fill="#96220F"/><path d="M484 549L499 574L512 602L524 631L536 602L549 574L564 549L580 527L597 506L616 488L597 470L580 449L573 439L475 537zM697 390L705 410L714 429L724 446L734 461L746 475L759 488L746 501L734 515L724 530L714 547L705 566L697 586L689 566L680 547L670 530L660 515L648 501L635 488L648 475L660 461L670 446L680 429L689 410z" fill="#DBA84F"/></svg>`;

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
