// One thing a day from a set of 7 a week. It follows the date on the phone, so it needs no internet.
// Any game can use it: give it runs, such as [{ from: '2026-12-27', ids: [...] }]. `from` is a Sunday.
// A run goes through all of its ids before one comes back. To add new ones, start a new run on a later Sunday.
export const WEEK = 7;

/** A day as a plain number, so summer time never makes a day longer or shorter. */
const dayNumber = d => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const parse = key => { const [y, m, d] = key.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 864e5); };

/** The 7 for the week `ahead` weeks from now, Sunday first, and which day today is (0 to 6). */
export function week(runs, now = new Date(), ahead = 0) {
  const today = dayNumber(now), sunday = today - now.getDay() + ahead * WEEK;
  const run = [...runs].sort((a, b) => parse(a.from) - parse(b.from)).findLast(r => parse(r.from) <= sunday) || runs[0];
  const n = run.ids.length, start = sunday - parse(run.from);
  return { ids: Array.from({ length: Math.min(WEEK, n) }, (_, i) => run.ids[(((start + i) % n) + n) % n]), today: now.getDay() };
}
