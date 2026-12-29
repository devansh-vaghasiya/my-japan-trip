// Turns a plan into a checklist people can play with. Each line has a count, a goal and points for getting there.
if (typeof require !== "undefined") Object.assign(globalThis, require("./engine.js"));
const NAME = { leaves: "Days in autumn colour", blossom: "Days in blossom", snow: "Days in the snow", summer: "Days of cooler air", any: "Days in season" };
const LIT = .75;
const lit = (s, o, k, shift) => show(s.p, o.season, s.from + k * DAY, shift) >= LIT;
const covered = (r, o, shift = 0) => r.stops.reduce((a, s) => { for (let k = 0; k < s.n; k++) a += lit(s, o, k, shift); return a; }, 0);
function checklist(r, o) {
  const N = r.nights, L = [], add = (id, label, got, of, goal, pts, unit) => L.push({ id, label, got, of, goal, pts, ok: got >= goal, unit });
  add("season", NAME[o.season], covered(r, o), N, Math.ceil(N * (o.season === "any" ? .4 : .8)), 35);
  if (o.season === "leaves" || o.season === "blossom") add("safe", "Still good if the season moves a week", Math.min(covered(r, o, 7), covered(r, o, -7)), N, Math.ceil(N * .4), 12);
  if (o.likes.length) add("likes", "Things you love, covered", o.likes.filter(k => r.stops.some(s => s.p.like[LIKES.findIndex(l => l[0] === k)] >= 8)).length, o.likes.length, o.likes.length, 15);
  let mild = 0, hol = 0; for (const s of r.stops) for (let k = 0; k < s.n; k++) { const w = weather(s.p, s.from + k * DAY); mild += o.season === "snow" ? w.hi >= -6 && w.lo > -14 : w.hi >= 10 && w.hi <= (o.season === "summer" ? 30 : 27) && w.mm < 230; }
  for (let k = 0; k <= N; k++) for (const h of HOLS) if (gap(h.slice(0, 4), r.start + k * DAY) === 0) hol++;
  add("calm", "Days clear of holiday rush", N + 1 - Math.min(hol, N + 1), N + 1, N + 1, 12);
  add("mild", "Days of comfortable weather", mild, N, Math.ceil(N * .8), 10);
  const legs = [...r.stops.map(s => s.h), r.home]; add("short", "Journeys under four hours", legs.filter(h => h <= 4).length, legs.length, legs.length - 1, 10);
  add("sight", "Days left for sightseeing, after travel", sightseeing(r), N, Math.ceil(N * .8), 14);
  const roomy = r.stops.filter(s => s.n >= STAY[s.id][1]).length; add("pace", "Places with enough nights", roomy, r.stops.length, Math.max(1, r.stops.length - 1), 12);
  const max = L.reduce((a, x) => a + x.pts, 0), points = Math.round(L.reduce((a, x) => a + x.pts * Math.min(1, x.got / (x.goal || 1)), 0) / max * 100);
  return { items: L, points, days: L[0].got, of: N, done: L.filter(x => x.ok).length };
}
// Everything the date game needs for one landing date.
function play(o, t) { const r = plan(o, t, 14); if (!r) return null; return { t, r, ...checklist(r, o) }; }
const better = (a, b) => !b || a.points > b.points || (a.points === b.points && (a.days > b.days || (a.days === b.days && a.r.score > b.r.score)));
// The best date that puts a tick on one line, if there is one.
function fixFor(id, all, now) { let b = null; for (const x of all) { const i = x.items.find(i => i.id === id), c = now.items.find(i => i.id === id); if (i && (i.ok || i.got / i.of > c.got / c.of) && (!b || (i.ok && !b.i.ok) || (i.ok === b.i.ok && better(x, b.x)))) b = { x, i }; } return b && b.x.t !== now.t && b.x.points >= now.points - 12 ? b.x : null; }
// Places that could replace a stop, with what each would do to the score.
function swaps(o, t, id, n = 3) {
  const now = play(o, t), here = now.r.stops.map(s => s.id), H = MAPS[!!o.car].H, s = now.r.stops.find(x => x.id === id);
  const near = PLACES.filter(p => !here.includes(p.id) && !o.skip.includes(p.id)).map(p => ({ p, v: fit(p, o) + 5 * show(p, o.season, s.from) - .8 * Math.min(...here.filter(x => x !== id).map(x => H[x][p.id])) })).sort((a, b) => b.v - a.v).slice(0, 10);
  const stay = Object.fromEntries(Object.entries(o.stay).filter(([k]) => k !== id));
  const go = keep => near.map(({ p }) => { const q = { ...o, stay: keep ? stay : {}, must: [...new Set([...o.must.filter(x => x !== id), ...(keep ? here.filter(x => x !== id) : []), p.id])], skip: [...new Set([...o.skip, id])] }, x = play(q, t); if (!x) return null; return { p, x, dp: x.points - now.points, dd: x.days - now.days, o: q, moves: !here.every(h => h === id || x.r.stops.some(s => s.id === h)) }; }).filter(x => x && x.x.r.stops.some(s => s.id === x.p.id)).sort((a, b) => b.x.points - a.x.points || b.x.days - a.x.days).slice(0, n);
  const a = go(true); // if nothing slots in with every other stop kept, let the others shift
  return a.length ? a : go(false);
}
if (typeof module !== "undefined") module.exports = { ...(typeof require !== "undefined" ? require("./engine.js") : {}), checklist, play, covered, fixFor, swaps, better };
