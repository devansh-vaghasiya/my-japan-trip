// Picks the places, the order and the dates. No page code in here, so it can be tested on its own.
if (typeof require !== "undefined") Object.assign(globalThis, require("./places.js"));
const DAY = 864e5, utc = (y, m, d) => Date.UTC(y, m - 1, d), iso = t => new Date(t).toISOString().slice(0, 10), fromIso = s => Date.parse(s + "T00:00:00Z");
const BY = Object.fromEntries(PLACES.map(p => [p.id, p]));
const SEASONS = {
  leaves:  { n: "Autumn leaves",  key: "leaf",  from: [9, 8],  to: [12, 4], soft: 9, word: "colour" },
  blossom: { n: "Cherry blossom", key: "bloom", from: [1, 15], to: [5, 4],  soft: 4, word: "blossom" },
  snow:    { n: "Snow",           key: "snow",  from: [12, 12], to: [3, 5], soft: 8, word: "snow" },
  summer:  { n: "Summer",         key: "cool",  from: [7, 5], to: [8, 25], soft: 0, word: "cool air" },
  any:     { n: "I have my dates", key: "any",  from: null, soft: 9, word: "the season" } };
const HOLS = [[4, 29, 5, 5, "Golden Week", "the year's busiest week. Trains and rooms sell out, so book as early as you can"], [8, 11, 8, 16, "Obon", "families travel home. Reserve long trains and expect full inns"], [12, 29, 1, 3, "New Year", "many shops, museums and small restaurants close, while shrines are packed"]];

// Days from a date to a window: 0 inside, minus if the date is before it, plus if after.
function gap(win, t, shift = 0) {
  t -= shift * DAY; const y = new Date(t).getUTCFullYear(); let best = 1e9;
  for (const k of [y - 1, y, y + 1]) { const a = utc(k, win[0], win[1]), wraps = win[2] < win[0], b = utc(wraps ? k + 1 : k, win[2], win[3]), g = t < a ? (t - a) / DAY : t > b ? (t - b) / DAY : 0; if (Math.abs(g) < Math.abs(best)) best = g; }
  return best;
}
const fade = (win, t, soft, shift) => win ? Math.max(0, 1 - Math.abs(gap(win, t, shift)) / (soft + 1)) : 0;
// Weather for a place on a day: monthly normals, smoothed between mid-months and adjusted 0.6 C for every 100 m of height.
function weather(p, t) {
  const [name, hi, lo, mm] = WX[p.wx[0]], d = new Date(t), m = d.getUTCMonth(), f = (d.getUTCDate() - 15) / 30, o = (m + (f < 0 ? 11 : 1)) % 12, w = Math.abs(f), mix = a => a[m] * (1 - w) + a[o] * w - p.wx[1] * .006;
  return { hi: Math.round(mix(hi)), lo: Math.round(mix(lo)), mm: Math.round(mm[m] * (1 - w) + mm[o] * w), from: name, up: p.wx[1] };
}
// How well a place shows the season on a day, 0 to 1.
function show(p, season, t, shift = 0) {
  const S = SEASONS[season];
  if (season === "any") return Math.max(fade(p.leaf, t, 9, shift), fade(p.bloom, t, 4, shift), .8 * fade(p.snow, t, 5));
  if (season === "summer") return Math.max(0, Math.min(1, (32 - weather(p, t).hi) / 7));
  return fade(p[S.key], t, S.soft, season === "snow" ? 0 : shift);
}

// Shortest door-to-door time between any two places or airports.
function hours(car) {
  const ids = [...PLACES.map(p => p.id), ...Object.keys(GATES)], H = {}, via = {}; for (const a of ids) { H[a] = {}; via[a] = {}; for (const b of ids) H[a][b] = a === b ? 0 : 99; }
  for (const [a, b, h, c, air] of LINKS) { const x = car && c ? c : h; if (x < H[a][b]) { H[a][b] = H[b][a] = x; via[a][b] = via[b][a] = air ? "Flight" : car && c ? "Drive" : ""; } }
  for (const k of ids) for (const a of ids) for (const b of ids) if (H[a][k] + H[k][b] + .3 < H[a][b] - 1e-9) { H[a][b] = H[a][k] + H[k][b] + .3; via[a][b] = [via[a][k], via[k][b]].includes("Flight") ? "Flight" : ""; }
  return { H, via };
}
const MAPS = { false: hours(false), true: hours(true) };

const DEFAULTS = { season: "leaves", likes: ["c", "s", "f", "w"], nights: 13, inn: "tyo", out: "same", quiet: true, easy: true, car: false, veg: false, date: "", must: [], skip: [] };
const fit = (p, o) => { const v = o.likes.length ? o.likes.map(k => p.like[LIKES.findIndex(l => l[0] === k)]) : p.like; return v.reduce((a, b) => a + b, 0) / v.length * .5 + Math.max(...v) * .5; };

function plan(o, start, width = 40) {
  const { H } = MAPS[!!o.car], N = o.nights, gIn = o.inn, gOut = o.out === "same" ? o.inn : o.out, days = N + 1;
  const places = PLACES.filter(p => !o.skip.includes(p.id) && H[gIn][p.id] < 90), idx = o.likes.map(k => LIKES.findIndex(l => l[0] === k)), hard = o.easy ? 1.45 : .85;
  const night = places.map(p => { const f = fit(p, o); return Array.from({ length: N }, (_, d) => {
    const t = start + d * DAY, w = weather(p, t), s = show(p, o.season, t);
    let v = f * (o.season === "any" ? .75 + .5 * s : .42 + 1.0 * s) + (o.quiet ? (p.quiet - 5) * .4 : 0);
    v -= Math.max(0, w.hi - 30) * .35 + (o.season === "snow" ? 0 : Math.max(0, 5 - w.hi) * .25) + Math.max(0, w.mm - 130) * .007;
    if (p.car && !o.car) v -= .9; return v; }); });
  const beams = Array.from({ length: N + 1 }, () => []); beams[0] = [{ at: gIn, path: [], n: [], score: 0, cov: idx.map(() => 5), h: 0 }];
  for (let u = 0; u < N; u++) {
    const seen = new Map(); for (const s of beams[u].sort((a, b) => b.score - a.score)) { const k = [...s.path].sort().join() + s.at; if (!seen.has(k)) seen.set(k, s); if (seen.size >= width) break; }
    for (const s of seen.values()) for (let i = 0; i < places.length; i++) {
      const p = places[i]; if (s.path.includes(p.id)) continue; const h = H[s.at][p.id]; let v = 0, cov = 0;
      const c2 = s.cov.map((c, k) => { const b = Math.max(c, p.like[idx[k]]); cov += b - c; return b; });
      for (let n = 1; n <= p.max && u + n <= N; n++) {
        v += night[i][u + n - 1] * (1 - (n - 1) / (p.max + .8));
        let sc = s.score + v + cov * 1.1 - h * hard - 2 - Math.max(0, h - 4) * 2 - (n === 1 && p.max > 1 ? (u ? 2.2 : .6) : 0) + (o.must.includes(p.id) ? (n < Math.min(2, p.max) ? 24 : 40) : 0);
        if (u + n === N) sc -= H[p.id][gOut] * hard + Math.max(0, H[p.id][gOut] - 3) * 2.5;
        beams[u + n].push({ at: p.id, path: [...s.path, p.id], n: [...s.n, n], score: sc, cov: c2, h: s.h + h });
      } } }
  const top = beams[N].sort((a, b) => b.score - a.score)[0]; if (!top) return null;
  let d = 0, prev = gIn; const stops = top.path.map((id, i) => { const p = BY[id], n = top.n[i], a = start + d * DAY, S = Array.from({ length: n }, (_, k) => show(p, o.season, a + k * DAY)); d += n;
    const st = { id, p, n, from: a, to: a + n * DAY, h: +H[prev][id].toFixed(1), by: MAPS[!!o.car].via[prev][id] || (id === "naoshima" || id === "yakushima" ? "Train and ferry" : "Train or bus"), show: S.reduce((x, y) => x + y, 0) / n }; prev = id; return st; });
  let score = top.score; if (o.quiet) for (const [a, b, c, e] of HOLS) for (let k = 0; k < days; k++) if (gap([a, b, c, e], start + k * DAY) === 0) score -= .5;
  return { start, end: start + N * DAY, nights: N, stops, score, home: +H[prev][gOut].toFixed(1), hours: +(top.h + H[prev][gOut]).toFixed(1), gIn, gOut };
}

// Every landing date in the coming season, best first by the same score the routes use.
function range(o, today) {
  const S = SEASONS[o.season]; if (!S.from) return Array.from({ length: 330 }, (_, i) => today + (14 + i) * DAY);
  let y = new Date(today).getUTCFullYear(); const wrap = S.to[0] < S.from[0]; if (utc(wrap ? y + 1 : y, ...S.to) < today + 21 * DAY) y++; if (wrap && utc(y, ...S.to) > today + 45 * DAY) y--;
  const a = Math.max(utc(y, ...S.from), today + 14 * DAY), b = utc(wrap ? y + 1 : y, ...S.to), out = []; for (let t = a; t <= b; t += DAY) out.push(t); return out;
}
const scan = (o, dates) => dates.map(t => { const r = plan(o, t, 10); return { t, score: r ? r.score : 0 }; });

// What a week's slip in the season does to each stop, and somewhere close that would still be good.
function slip(route, o, shift) {
  return route.stops.map(s => { let v = 0; for (let k = 0; k < s.n; k++) v += show(s.p, o.season, s.from + k * DAY, shift) / s.n;
    let alt = null; if (v < .5) for (const p of PLACES) { const h = MAPS[!!o.car].H[s.id][p.id]; if (p.id === s.id || route.stops.some(x => x.id === p.id) || o.skip.includes(p.id) || h > 2.8) continue; let q = 0; for (let k = 0; k < s.n; k++) q += show(p, o.season, s.from + k * DAY, shift) / s.n; const val = q * 10 + fit(p, o) - h; if (q > .7 && (!alt || val > alt.val)) alt = { p, h, val }; }
    return { s, v, alt }; });
}

// Fill each day with half-days that suit the traveller, the season and the month.
function days(route, o) {
  const out = [];
  route.stops.forEach((s, i) => {
    const used = new Set(), fits = (a, t) => { const c = a[3]; if (!c) return true; const m = new Date(t).getUTCMonth() + 1, code = m < 10 ? String(m) : m === 10 ? "X" : m === 11 ? "V" : "D";
      if (/^[3-9XV]+$/.test(c)) return c.includes(code); return (c.includes("L") && fade(s.p.leaf, t, 9) > .4) || (c.includes("B") && fade(s.p.bloom, t, 4) > .3) || (c.includes("S") && [12, 1, 2, 3].includes(m)) || (c.includes("G") && [6, 7, 8, 9].includes(m)); };
    const EARLY = /before|first|opening|dawn|at seven|empty last/i, LATE = /night|dusk|after dark|by lantern|evening/i, worth = a => [...a[2]].reduce((x, k) => x + (o.likes.includes(k) ? 1 : .15), 0) / Math.sqrt(a[2].length) + (a[3] && /[LBSG]/.test(a[3]) ? 1.2 : 0) + (a[1] === 2 ? .25 : 0) - s.p.do.indexOf(a) * .09;
    for (let k = 0; k < s.n; k++) {
      const t = s.from + k * DAY; let room = k ? 2 : i ? (s.h <= 4 ? 1 : 0) : 0; const list = [];
      while (room > 0) { const a = s.p.do.filter(a => !used.has(a) && a[1] <= room && fits(a, t) && (k || !EARLY.test(a[0])) && (!/empty last/.test(a[0]) || k === s.n - 1)).sort((x, y) => worth(y) + (!k && LATE.test(y[0]) ? .6 : 0) - worth(x) - (!k && LATE.test(x[0]) ? .6 : 0) || s.p.do.indexOf(x) - s.p.do.indexOf(y))[0]; if (!a) break; used.add(a); list.push(a[0]); room -= a[1]; }
      list.sort((x, y) => (EARLY.test(y) - LATE.test(y)) - (EARLY.test(x) - LATE.test(x)));
      out.push({ t, s, i, first: !k, list, slow: k > 0 && room > 0 });
    } });
  out.push({ t: route.end, home: true, h: route.home }); return out;
}

// Yen per person per day for rooms, food, and tickets with local transport; and per hour of travel between places.
const STYLES = { simple: ["Simple", 6000, 3000, 1800], comfy: ["Comfortable", 11000, 4500, 2500], treat: ["A treat", 22000, 9000, 4000] }, PER_HOUR = 3000, CAR_DAY = 20000;
function cost(route, o, style, people) { const [, r, f, x] = STYLES[style], cars = o.car ? route.stops.filter(s => s.p.car || s.p.like[0] >= 8).reduce((a, s) => a + s.n, 0) : 0; return Math.round((r * route.nights + (f + x) * (route.nights + 1) + PER_HOUR * route.hours + cars * CAR_DAY / Math.min(people, 5)) / 5000) * 5000; }

function pack(route) {
  let hi = -99, lo = 99, wet = 0, snow = 0; for (const s of route.stops) for (let k = 0; k < s.n; k++) { const w = weather(s.p, s.from + k * DAY); hi = Math.max(hi, w.hi); lo = Math.min(lo, w.lo); wet = Math.max(wet, w.mm); if (w.lo < 0 && fade(s.p.snow, s.from, 5) > 0) snow = 1; }
  const L = []; if (hi >= 26) L.push("Light, breathable clothes and a hat"); else if (hi >= 18) L.push("T-shirts with a light layer for the warmest days"); if (lo < 16 && lo >= 8) L.push("A light jacket for evenings"); if (lo < 8) L.push("A warm jacket and a fleece or jumper"); if (lo < 1) L.push("Gloves, a hat and thermals for the cold mornings"); if (snow) L.push("Boots with grip, or slip-on ice cleats");
  L.push(wet > 150 ? "A proper rain jacket, not just an umbrella" : "A small umbrella"); L.push("Shoes that slip off easily: temples and inns ask you to"); if (route.stops.some(s => s.p.like[3] >= 9)) L.push("Walking shoes with some tread"); if (route.stops.some(s => s.p.like[4] >= 9)) L.push("A small towel for the hot springs");
  return { hi, lo, list: L };
}
if (typeof module !== "undefined") module.exports = { plan, scan, range, slip, days, cost, pack, weather, show, gap, fade, SEASONS, DEFAULTS, MAPS, BY, HOLS, DAY, iso, fromIso, utc, STYLES, fit };
