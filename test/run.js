const S = require("../src/score.js"), P = require("../src/places.js"), F = require("../src/photos.js"), fs = require("fs"); let n = 0; const ok = (c, m) => { n++; if (!c) { console.error("FAIL", m); process.exitCode = 1; } };
const today = S.fromIso("2026-12-29");
for (const p of P.PLACES) { ok(p.like.length === 8 && P.WX[p.wx[0]], p.id); ok(F.PHOTOS[p.id + "-green"], p.id + " has a photo"); for (const w of [p.leaf, p.bloom]) if (w) ok(S.gap(w, S.utc(2027, w[0], w[1])) === 0 && S.gap(w, S.utc(2027, w[2], w[3]) + S.DAY) === 1, p.id + " window"); }
for (const [k, v] of Object.entries(F.PHOTOS)) { ok(v.length === 4 && v[1] && v[2], k + " credit"); if (v[0].startsWith("own/")) ok(fs.existsSync(__dirname + "/../photos/" + v[0].slice(4)), k + " file"); else ok(/^(CC|Public)/.test(v[3]) && require("crypto").createHash("md5").update(v[0].slice(3)).digest("hex").startsWith(v[0].slice(0, 2)), k + " address"); }
for (const season of ["leaves", "blossom", "snow", "summer", "any"]) for (const inn of ["tyo", "kix"]) for (const nights of [5, 13, 21]) {
  const o = { ...S.DEFAULTS, season, inn, nights }, D = S.range(o, today).filter((_, i) => i % 6 === 0), all = D.map(t => S.play(o, t)); let b = null;
  for (const x of all) { ok(x && x.r.stops.reduce((a, s) => a + s.n, 0) === nights, "nights add up"); ok(x.points >= 0 && x.points <= 100, "points in range"); ok(x.items.every(i => i.got >= 0 && i.got <= i.of && i.goal <= i.of), "counts make sense"); ok((x.done === x.items.length) === (x.points === 100), `full marks only when all ticked ${season} ${inn} ${nights} ${x.points}`); if (S.better(x, b)) b = x; }
  ok(all.every(x => x.points <= b.points), "best is best"); if (season === "leaves" || season === "blossom") ok(b.days >= nights * .6, `${season} ${nights} covers ${b.days}`);
  const bad = all.find(x => x.done < x.items.length), i = bad && bad.items.find(i => !i.ok), f = i && S.fixFor(i.id, all, bad); if (f) { const g = f.items.find(y => y.id === i.id); ok(g.ok || g.got / g.of > i.got / i.of, "a fix helps"); }
}
const o = { ...S.DEFAULTS }, t = S.fromIso("2027-11-08"), x = S.play(o, t), w = S.swaps(o, t, x.r.stops[1].id); ok(w.length && w.every(q => q.x.r.stops.some(s => s.id === q.p.id) && !q.x.r.stops.some(s => s.id === x.r.stops[1].id)), "swaps swap");
console.log(n + " checks" + (process.exitCode ? "" : ", all passed"));
