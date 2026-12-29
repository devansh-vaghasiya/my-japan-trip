// What a trip costs, in yen. Everything here is a typical price, not a quote. Sources are in the README.
if (typeof require !== "undefined") Object.assign(globalThis, require("./engine.js"));

// One night before the place and the date change it: a room for two, a whole Airbnb for two, or a person for hostels and inns.
const BEDS = {
  h: { n: "Hostel bed", s: "Hostel", yen: 4000, deep: 8 },
  2: { n: "2-star hotel", s: "2-star", yen: 11000, deep: 18 },
  a: { n: "Airbnb", s: "Airbnb", yen: 16000, deep: 30 },
  3: { n: "3-star hotel", s: "3-star", yen: 17000, deep: 44 },
  i: { n: "Japanese inn", s: "Inn", yen: 20000, deep: 58 },
  4: { n: "4-star hotel", s: "4-star", yen: 32000, deep: 86 },
  5: { n: "5-star hotel", s: "5-star", yen: 85000, deep: 100 } };
const KINDS = { c: ["Noodle bars", 1100], s: ["Sit-down places", 2400], r: ["Nice restaurants", 6000] }, MOVES = { b: ["Buses where I can", .6], t: ["Trains", 1], g: ["First-class trains", 1.35] };
const YEN = { hour: 3000, local: 900, car: 15000, shopMeal: 700, cooked: 500, bigMeal: 15000, snack: 450, sight: 900, fun: 9000 };
const SETS = {
  s: { n: "Saver", out: 1, kind: "c", big: 0, snack: 1, move: "b", see: 1, fun: 0 },
  c: { n: "Comfortable", out: 2, kind: "s", big: 1, snack: 2, move: "t", see: 2, fun: 1 },
  t: { n: "Treat", out: 2.5, kind: "r", big: 3, snack: 3, move: "g", see: 3, fun: 3 } };
const BUDGET = { set: "c", people: 2, room: 2, ...SETS.c, cars: null, shop: 0, fly: 0, cap: 0, bed: {} }; delete BUDGET.n;

const CITY = { tokyo: 1.25, kyoto: 1.15, hakone: 1.3, okinawa: 1.1, sapporo: 1.1, fuji: 1.15, nikko: 1.1, naoshima: 1.2, osaka: .9, fukuoka: .9, hiroshima: .95, kagoshima: .85, matsue: .85, sendai: .9, hirosaki: .8, aizu: .85, kurashiki: .9 };
const FIVE = new Set(["tokyo", "kyoto", "osaka", "fukuoka", "sapporo", "okinawa", "nara", "hakone", "nikko"]), SMALL = new Set(["kiso", "iya", "kurobe", "koyasan", "kumano", "kakunodate", "yoshino", "aizu", "yudanaka", "daisetsuzan", "yakushima"]);
const top5 = id => FIVE.has(id) ? 5 : SMALL.has(id) ? 3 : 4, inny = p => p.like[4] >= 8 || ["kiso", "iya", "koyasan", "kumano"].includes(p.id);

// How much dearer rooms are on this night than on a plain weeknight.
function busy(p, t) {
  const m = new Date(t).getUTCMonth(), hol = HOLS.some(h => gap(h.slice(0, 4), t) === 0), north = ["sapporo", "hakodate", "daisetsuzan", "okinawa"].includes(p.id) && (m === 6 || m === 7);
  let x = 1 + Math.max(fade(p.leaf, t, 6) * (p.id === "kyoto" ? .7 : .2), fade(p.bloom, t, 4) * (p.id === "kyoto" ? .6 : p.id === "tokyo" ? .35 : .25)); if (hol) x = Math.max(x, 1.4); if (north) x = Math.max(x, 1.25);
  if (x < 1.05) x = fade(p.snow, t, 5) > .5 ? 1.05 : m === 0 || m === 1 || m === 5 ? .88 : 1; return x * (new Date(t).getUTCDay() === 6 ? 1.25 : 1);
}
const ROOM = [0, .8, 1, 1.4, 1.8];
// The price of one night for the whole group, tax included.
function night(type, p, t, b) {
  const n = b.people, c = CITY[p.id] || 1, x = busy(p, t), y = BEDS[type].yen; let v;
  if (type === "h") v = y * n * c * x; else if (type === "a") { const flats = Math.ceil(n / 6); v = (y * (n === 1 ? .8 : flats) + 5000 * Math.max(0, n - 2 * flats)) * c * x; } else if (type === "i") v = y * n * (n === 1 ? 1.25 : 1) * (1 + (x - 1) * .6) * (1 + (c - 1) * .5);
  else v = y * c * x * (Math.floor(n / b.room) * ROOM[b.room] + ROOM[n % b.room]);
  const each = v / n - (type === "i" ? 8000 : 0), tax = p.id === "kyoto" ? (each < 6000 ? 200 : each < 20000 ? 400 : each < 50000 ? 1000 : each < 1e5 ? 4000 : 10000) : p.id === "tokyo" ? (t >= utc(2027, 4, 1) ? (each >= 13000 ? each * .03 : 0) : each >= 15000 ? 200 : each >= 10000 ? 100 : 0) : 150;
  return v + tax * n;
}
// What kind of bed each night starts as, until you paint over it.
function bedFor(R, i, k, b) {
  const s = R.stops[i], own = b.bed[s.id + k]; if (own) return own; const big = R.stops.reduce((a, q) => q.n > a.n ? q : a);
  if (b.set === "s") return FIVE.has(s.id) && !["hakone", "nikko"].includes(s.id) ? "h" : "2"; if (b.set === "t") return inny(s.p) ? "i" : i === R.stops.length - 1 && k === s.n - 1 && top5(s.id) === 5 ? "5" : top5(s.id) < 4 ? "i" : "4";
  return inny(s.p) && k === s.n - 1 ? "i" : s === big ? "a" : "3";
}
const beds = (R, b) => R.stops.flatMap((s, i) => Array.from({ length: s.n }, (_, k) => { const type = bedFor(R, i, k, b), t = s.from + k * DAY; return { s, i, k, t, type, yen: night(type, s.p, t, b) }; }));
const carDays = (R, b, car) => b.cars === null ? (car ? R.stops.filter(s => s.p.car || s.by === "Drive").reduce((a, s) => a + s.n, 0) : 0) : Math.min(b.cars, R.nights);

// Everything, per person.
function budget(R, b, o = {}) {
  const N = R.nights, n = b.people, L = beds(R, b), rooms = L.reduce((a, x) => a + x.yen, 0) / n; let out = 0, shop = 0, cook = 0, inn = 0;
  for (const x of L) { const free = x.type === "i" ? 1 : 3, e = Math.min(b.out, free); out += e; inn += 3 - free; if (x.type === "a") cook += free - e; else shop += free - e; }
  const big = Math.min(b.big, Math.floor(out)), food = (out - big) * KINDS[b.kind][1] + big * YEN.bigMeal + shop * YEN.shopMeal + cook * YEN.cooked + b.snack * YEN.snack * N;
  const cars = carDays(R, b, o.car), ride = R.stops.reduce((a, s) => a + (s.by === "Drive" ? 0 : s.h), 0) + R.home, move = ride * YEN.hour * MOVES[b.move][1] + YEN.local * N + cars * YEN.car * Math.ceil(n / 5) / n;
  const parts = { rooms, food, move, see: b.see * YEN.sight * N + b.fun * YEN.fun, fly: b.fly, shop: b.shop }; return { each: Object.values(parts).reduce((a, x) => a + x, 0), parts, beds: L, meals: { out: Math.round(out), shop: Math.round(shop), cook: Math.round(cook), inn, big }, cars };
}

// Changes worth offering: what each one would save, or what a treat would add.
function ideas(R, b, o) {
  const now = budget(R, b, o), L = now.beds, S = [], T = [], add = (A, n, c) => { const q = { ...b, ...c }, d = budget(R, q, o).each - now.each; if (A === S ? d < -900 : d > 900) A.push({ n, d, b: q }); }, paint = (f, type) => { const bed = { ...b.bed }; for (const x of L) if (f(x)) bed[x.s.id + x.k] = type; return { bed }; }, count = f => L.filter(f).length;
  for (const [hi, lo] of [["5", "4"], ["4", "3"], ["3", "2"]]) { const c = count(x => x.type === hi); if (c) { add(S, `${c === 1 ? "One night" : `${c} nights`} from ${BEDS[hi].s} to ${BEDS[lo].s}`, paint(x => x.type === hi, lo)); break; } }
  const dear = R.stops.map((s, i) => ({ s, v: L.filter(x => x.i === i && x.type !== "i" && x.type !== "a").reduce((a, x) => a + x.yen, 0) })).sort((a, c) => c.v - a.v)[0]; if (dear.v) add(S, `Airbnb in ${dear.s.p.n}`, paint(x => x.s === dear.s && x.type !== "i", "a"));
  if (b.out > 1) add(S, "One less meal out a day", { out: b.out - 1 }); if (b.kind !== "c") add(S, `${KINDS[b.kind === "r" ? "s" : "c"][0]} for most meals`, { kind: b.kind === "r" ? "s" : "c" }); if (b.move !== "b") add(S, b.move === "g" ? "Ordinary train seats" : "Buses where you can", { move: b.move === "g" ? "t" : "b" });
  const inns = count(x => x.type === "i"); if (inns > 1) { const last = L.filter(x => x.type === "i").pop(); add(S, "Keep just one inn night", paint(x => x.type === "i" && x !== last, "3")); } if (b.people > 1 && b.room === 1) add(S, "Share rooms", { room: 2 }); if (b.big) add(S, b.big === 1 ? "Skip the big dinner" : "Skip the big dinners", { big: 0 }); if (b.fun) add(S, b.fun === 1 ? "Skip the special outing" : "Skip the special outings", { fun: 0 });
  const spa = [...R.stops].filter(s => inny(s.p) && L.some(x => x.s === s && x.type !== "i")).sort((a, c) => c.p.like[4] - a.p.like[4])[0]; if (spa) { const x = L.filter(q => q.s === spa && q.type !== "i").pop(); add(T, `An inn night in ${spa.p.n}`, paint(q => q === x, "i")); }
  const end = L[L.length - 1]; if (top5(end.s.id) === 5 && end.type !== "5") add(T, `Last night in a 5-star, ${end.s.p.n}`, paint(x => x === end, "5")); if (b.big < 6) add(T, "One more big dinner", { big: b.big + 1 }); if (b.fun < 8) add(T, "One more special outing", { fun: b.fun + 1 }); if (b.move === "t") add(T, "First-class train seats", { move: "g" });
  return { save: S.sort((a, c) => a.d - c.d), treat: T };
}

// In the link: the settings, then any night you painted yourself.
const packB = b => [b.set, b.people, b.room, b.out * 2, b.kind, b.big, b.snack, b.move, b.cars === null ? "x" : b.cars, b.see * 2, b.fun, ...["shop", "fly", "cap"].map(k => Math.round(b[k] / 100))].join("-"), packBeds = b => Object.entries(b.bed).map(([k, v]) => k + "-" + v).join(".");
function readB(s, e) {
  const b = { ...BUDGET, bed: {} }, q = (s || "").split("-"), num = (i, lo, hi, d, by = 1) => { const v = +q[i]; return q[i] !== "" && q[i] !== undefined && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) / by : d; }, own = (T, k) => Object.prototype.hasOwnProperty.call(T, k);
  if (q.length === 14 && own(SETS, q[0])) { b.set = q[0]; b.people = num(1, 1, 8, 2); b.room = num(2, 1, 3, 2); b.out = num(3, 0, 6, 2, 2); if (own(KINDS, q[4])) b.kind = q[4]; b.big = num(5, 0, 12, 1); b.snack = num(6, 0, 6, 2); if (own(MOVES, q[7])) b.move = q[7]; b.cars = q[8] === "x" ? null : num(8, 0, 21, 0); b.see = num(9, 0, 10, 2, 2); b.fun = num(10, 0, 12, 1); b.shop = num(11, 0, 1e5, 0) * 100; b.fly = num(12, 0, 1e5, 0) * 100; b.cap = num(13, 0, 1e5, 0) * 100; }
  for (const x of (e || "").split(".")) { const m = x.match(/^([a-z]+)(\d)-([ha2345i])$/); if (m && own(BY, m[1])) b.bed[m[1] + m[2]] = m[3]; } return b;
}
if (typeof module !== "undefined") module.exports = { ...require("./engine.js"), BEDS, KINDS, MOVES, SETS, BUDGET, YEN, budget, ideas, night, busy, beds, packB, packBeds, readB, top5, inny, bedFor };
