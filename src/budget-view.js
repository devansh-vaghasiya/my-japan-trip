// The budget window: paint your nights, drag the sliders, watch the total move.
let B = { ...BUDGET, bed: {} }, brush = "a", shown = 0, coin = "JPY", rateDay = "15 December 2026";
// Yen for one unit of each currency: Official Journal of the EU, 15 December 2026. Refreshed from the European Central Bank's daily rates when the window opens.
const COINS = { JPY: ["\u00a5", 1, "Yen", "en-US"], INR: ["\u20b9", 1.7614, "Rupees", "en-IN"], USD: ["$", 162.04, "US dollars", "en-US"], EUR: ["\u20ac", 173.92, "Euros", "en-IE"], GBP: ["\u00a3", 207.83, "Pounds", "en-GB"] }, STEP = { JPY: 5000, INR: 2500, USD: 25, EUR: 25, GBP: 25 };
try { const c = localStorage.getItem("japan-coin"), tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; coin = COINS[c] ? c : /Kolkata|Calcutta/.test(tz) ? "INR" : /^America/.test(tz) ? "USD" : /London/.test(tz) ? "GBP" : /^Europe/.test(tz) ? "EUR" : "JPY"; } catch { }
const money = y => { const [s, r, , l] = COINS[coin], v = y / r, by = v >= 1e4 ? 100 : v >= 1000 ? 10 : 1; return s + (Math.round(v / by) * by).toLocaleString(l); };
const short = y => { const [s, r] = COINS[coin], v = y / r; return s + (coin === "INR" && v >= 99500 ? (v / 1e5).toFixed(2).replace(/0$/, "") + "L" : v >= 99500 ? Math.round(v / 1000) + "k" : v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, "") + "k" : Math.round(v)); };
let asked = false;
async function rates() { if (asked) return; asked = true; try { const j = await (await fetch("https://api.frankfurter.dev/v1/latest?base=EUR&symbols=JPY,INR,USD,GBP")).json(), q = j.rates; if (!(q.JPY > 50 && q.INR > 20 && q.USD > .3 && q.GBP > .3)) return; COINS.EUR[1] = q.JPY; for (const k of ["INR", "USD", "GBP"]) COINS[k][1] = q.JPY / q[k]; rateDay = fmt(fromIso(j.date), { day: "numeric", month: "long", year: "numeric" }); if (STEPS[step][0] === "cost" && cur) budgetView(); else chrome(); } catch { } }

const PARTS = [["rooms", "Where you sleep"], ["food", "Food and drink"], ["move", "Getting around"], ["see", "Things to do"], ["fly", "Flights"], ["shop", "Shopping"]];
const stepper = (k, label, v, lo, hi) => `<div class="rw"><span>${label}</span><div class="nights sm"><button type="button" data-k="${k}" data-by="-1" aria-label="Fewer: ${label}"${v <= lo ? ' class="no"' : ""}>&minus;</button><b id="v-${k}">${v}</b><button type="button" data-k="${k}" data-by="1" aria-label="More: ${label}"${v >= hi ? ' class="no"' : ""}>+</button></div></div>`;
const LIM = { people: [1, 8], room: [1, 3], big: [0, 12], snack: [0, 6], cars: [0, 21], fun: [0, 12] };
const slide = (k, label, max, st, v) => `<label class="sl"><span>${label}</span><b id="v-${k}"></b><input type="range" data-r="${k}" min="0" max="${max}" step="${st}" value="${v}"></label>`;
const cashMax = yen => Math.ceil(yen / COINS[coin][1] / STEP[coin] / 4) * STEP[coin] * 4, inCoin = k => Math.round(B[k] / COINS[coin][1] / STEP[coin]) * STEP[coin];
const chips = (k, T) => `<div class="opts" role="group">${Object.entries(T).map(([v, x]) => `<button class="chip" type="button" data-pick="${k}" data-v="${v}" aria-pressed="${B[k] === v}">${x.n || x[0]}</button>`).join("")}</div>`;
const shade = t => `--d:${BEDS[t].deep}%${BEDS[t].deep > 70 ? ";color:#fff" : ""}`;

function budgetView() {
  const R = cur.r, x = budget(R, B, o);
  $("#ctls").innerHTML = `<div class="grp"><h3>Start from</h3>${`<div class="opts" role="group">${Object.entries(SETS).map(([k, v]) => `<button class="chip" type="button" data-set="${k}" aria-pressed="${B.set === k}">${v.n}</button>`).join("")}</div>`}${stepper("people", "Travellers", B.people, 1, 8)}${B.people > 1 ? stepper("room", "People in each hotel room", B.room, 1, 3) : ""}</div>
  <div class="grp"><h3>Where you sleep</h3><p class="say" id="mix"></p><p>Pick a kind of bed, then tap the nights you want it for.</p><div class="pal" role="group" aria-label="Kinds of bed">${Object.keys(BEDS).sort((a, b) => BEDS[a].deep - BEDS[b].deep).map(t => `<button type="button" data-brush="${t}" aria-pressed="${t === brush}"><i style="${shade(t)}"></i>${BEDS[t].n}</button>`).join("")}</div>
  ${R.stops.map((s, i) => `<div class="nt"><button type="button" class="all" data-all="${i}" aria-label="Every night in ${s.p.n}"><b>${s.p.n}</b><span>${s.n > 1 ? `All ${s.n} nights` : "The one night"}</span></button><div class="tl">${x.beds.filter(q => q.i === i).map(q => `<button type="button" data-night="${s.id}${q.k}" data-i="${i}"><small>${wd(q.t)} ${new Date(q.t).getUTCDate()}</small><b></b><span></span></button>`).join("")}</div></div>`).join("")}<p class="say" id="peak"></p></div>
  <div class="grp"><h3>What you eat</h3><p class="say" id="ate"></p>${slide("out", "Meals out a day", 3, .5, B.out)}${chips("kind", KINDS)}${stepper("big", "Big dinners in the whole trip", B.big, 0, 12)}${stepper("snack", "Coffees, snacks and beers a day", B.snack, 0, 6)}</div>
  <div class="grp"><h3>Getting around</h3>${chips("move", MOVES)}${stepper("cars", "Days with a hire car", x.cars, 0, 21)}</div>
  <div class="grp"><h3>Things to do</h3>${slide("see", "Paid sights a day", 5, .5, B.see)}${stepper("fun", "Special outings, like a cooking class", B.fun, 0, 12)}</div>
  <div class="grp"><h3>Extras for each person</h3>${slide("fly", "Flights", cashMax(3e5), STEP[coin], inCoin("fly"))}${slide("shop", "Shopping", cashMax(3e5), STEP[coin], inCoin("shop"))}<p class="fine">Typical 2026 prices, with rooms raised for peak weeks, holidays and Saturdays. Real ones move, so check before you book. Exchange rates from ${rateDay}.</p></div>`;
  $("#tt").innerHTML = `<div class="bar"><h2 id="h-cost">Your budget</h2><select id="coin" aria-label="Currency">${Object.entries(COINS).map(([k, c]) => `<option value="${k}"${k === coin ? " selected" : ""}>${c[0]} ${c[2]}</option>`).join("")}</select></div><p class="sum"><b id="sum"></b> each <u id="by" hidden></u></p><p id="sub"></p><div class="cap"><div id="cap" class="gauge"><i></i><s></s></div><p id="capt"></p></div>`;
  $("#br").innerHTML = `${slide("cap", "Set your limit", cashMax(8e5), STEP[coin], inCoin("cap"))}<div id="parts">${PARTS.map(([k, n]) => `<div class="pt2" data-part="${k}"><span>${n}</span><b></b><i></i></div>`).join("")}</div><div id="ideas"></div>`;
  shown = 0; tally(); rates();
}
let tick2 = 0;
function count(to) { cancelAnimationFrame(tick2); const el = $("#sum"), from = shown || to, t0 = performance.now(); shown = to; if (CALM || from === to) { el.textContent = money(to); return; } (function run(t) { const k = Math.min(1, (t - t0) / 320); el.textContent = money(from + (to - from) * (1 - (1 - k) ** 3)); if (k < 1) tick2 = requestAnimationFrame(run); })(t0); }
// Update every number without rebuilding the controls, so a slider can be dragged smoothly.
function tally() {
  if (shown) countAct("play with budget");
  const R = cur.r, x = budget(R, B, o), was = shown, N = R.nights, set = (k, v) => { const e = $("#v-" + k); if (e) { e.textContent = v; const i = $(`[data-r="${k}"]`); if (i) { i.setAttribute("aria-valuetext", v); i.style.setProperty("--p", i.value / i.max * 100 + "%"); } } }, half = v => v % 1 ? `${Math.floor(v) || ""}\u00bd` : `${v}`;
  count(x.each); const by = $("#by"), d = x.each - was; if (was && Math.abs(d) > 50) { by.hidden = false; by.className = d > 0 ? "mi" : "pl"; by.textContent = `${d > 0 ? "+" : "\u2212"}${money(Math.abs(d))}`; by.style.animation = "none"; by.offsetWidth; by.style.animation = ""; }
  $("#sub").textContent = `${B.people > 1 ? `${money(x.each * B.people)} for ${B.people === 2 ? "both" : `all ${B.people}`} of you. ` : ""}${pl(N, "night")}, ${money((x.each - B.fly - B.shop) / N)} a day${B.fly ? "" : ". Flights not added yet"}`;
  const g = $("#cap"), over = x.each - B.cap, top = Math.max(B.cap, x.each) * 1.04; g.hidden = !B.cap; g.classList.toggle("over", over > 0); g.children[0].style.width = x.each / top * 100 + "%"; g.children[1].style.left = B.cap / top * 100 + "%"; $("#capt").textContent = B.cap ? over > 0 ? `${money(over)} over your limit` : `${money(-over)} left to play with` : ""; $("#capt").className = over > 0 ? "mi" : "pl";
  if (tally.over && B.cap && over <= 0) burst(60); tally.over = B.cap && over > 0;
  const big = Math.max(...PARTS.map(([k]) => x.parts[k])); for (const [k] of PARTS) { const e = $(`[data-part="${k}"]`), v = x.parts[k]; e.hidden = !v; e.children[1].textContent = money(v); e.children[2].style.width = v / big * 100 + "%"; }
  const C = {}; for (const q of x.beds) { const e = $(`[data-night="${q.s.id}${q.k}"]`); C[q.type] = (C[q.type] || 0) + 1; if (!e) continue; e.style.cssText = shade(q.type); e.children[1].textContent = BEDS[q.type].s; e.children[2].textContent = short(q.yen / B.people); e.setAttribute("aria-label", `${dm(q.t)}, ${q.s.p.n}: ${BEDS[q.type].n}, ${money(q.yen / B.people)} each`); }
  $("#mix").textContent = Object.keys(C).sort((a, b) => C[b] - C[a]).map(t => `${BEDS[t].s} \u00d7${C[t]}`).join(", "); const hot = R.stops.map(s => ({ s, v: Math.max(...Array.from({ length: s.n }, (_, k) => busy(s.p, s.from + k * DAY) / (new Date(s.from + k * DAY).getUTCDay() === 6 ? 1.25 : 1))) })).sort((a, b) => b.v - a.v)[0]; $("#peak").textContent = hot.v >= 1.3 ? `Rooms in ${hot.s.p.n} cost about ${Math.round((hot.v - 1) * 10) * 10}% more on these dates.` : ""; $("#peak").hidden = hot.v < 1.3;
  const m = x.meals; $("#ate").textContent = [`${m.out} meals out`, m.shop && `${m.shop} from convenience stores`, m.cook && `${m.cook} cooked at your Airbnb`, m.inn && `${m.inn} included at inns`].filter(Boolean).join(", ");
  set("out", half(B.out)); set("see", half(B.see)); for (const k of ["fly", "shop"]) set(k, B[k] ? money(B[k]) : "None"); set("cap", B.cap ? money(B.cap) : "No limit");
  const I = ideas(R, B, o), S = I.save.slice(0, over > 0 && B.cap ? 5 : 3), T = over > 0 && B.cap ? [] : I.treat.filter(t => !B.cap || t.d <= -over).slice(0, 3); tally.list = [...S, ...T]; const row = (q, i) => `<button type="button" data-idea="${i}"><span>${q.n}</span><b class="${q.d < 0 ? "pl" : "mi"}">${q.d < 0 ? "\u2212" : "+"}${money(Math.abs(q.d))}</b></button>`;
  $("#ideas").innerHTML = `${S.length ? `<h3>Spend less</h3>${S.map(row).join("")}` : ""}${T.length ? `<h3>Treat yourself</h3>${T.map((q, i) => row(q, i + S.length)).join("")}` : ""}`; chrome(); save(); $("#s-cost").style.setProperty("--tt", $("#tt").offsetHeight + "px");
}
// Paint one night, or say why that bed is hard to find there.
function paintNight(i, keys) { const s = cur.r.stops[i], t = brush; if (+t && +t > top5(s.id)) return tell(`Hardly any ${BEDS[t].s} hotels in ${s.p.n}. Try an inn`); B.bed = { ...B.bed }; for (const k of keys) B.bed[k] = t; tally(); }
function budgetEvents() {
  const E = $("#s-cost"); let from = null;
  E.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset;
    if (d.set) { B = { ...B, ...SETS[d.set], set: d.set, cars: null, bed: {} }; delete B.n; const was = shown; budgetView(); shown = was; tally(); $(`[data-set="${d.set}"]`).focus(); }
    else if (d.brush) { brush = d.brush; $$("[data-brush]").forEach(q => q.setAttribute("aria-pressed", q === b)); }
    else if (d.night) paintNight(+d.i, [d.night]);
    else if (d.all) { const s = cur.r.stops[+d.all]; paintNight(+d.all, Array.from({ length: s.n }, (_, k) => s.id + k)); }
    else if (d.pick) { B[d.pick] = d.v; $$(`[data-pick="${d.pick}"]`).forEach(q => q.setAttribute("aria-pressed", q === b)); tally(); }
    else if (d.by) { const k = d.k, [lo, hi] = LIM[k], v = (k === "cars" ? carDays(cur.r, B, o.car) : B[k]) + +d.by, top = k === "cars" ? cur.r.nights : hi; if (v < lo || v > top) return; B[k] = v; $("#v-" + k).textContent = v; const [m, p] = b.parentElement.querySelectorAll("button"); m.classList.toggle("no", v <= lo); p.classList.toggle("no", v >= top); if (k === "people" && (v === 1 || v - +d.by === 1)) { const was = shown; budgetView(); shown = was; tally(); $(`[data-k="people"][data-by="${d.by}"]`).focus(); } else tally(); }
    else if (d.idea) { const q = tally.list[+d.idea]; if (!q) return; const was = shown; B = q.b; budgetView(); shown = was; tally(); tell(`${q.n}. ${q.d < 0 ? "Saves" : "Adds"} ${money(Math.abs(q.d))} each`); const f = $("#ideas button"); if (f) f.focus({ preventScroll: true }); }
  });
  E.addEventListener("input", e => { const k = e.target.dataset.r; if (!k) return; const v = +e.target.value; B[k] = ["fly", "shop", "cap"].includes(k) ? v * COINS[coin][1] : v; tally(); });
  E.addEventListener("change", e => { if (e.target.id !== "coin") return; coin = e.target.value; try { localStorage.setItem("japan-coin", coin); } catch { } budgetView(); $("#coin").focus(); });
  // With a mouse, hold and sweep across nights to paint several.
  E.addEventListener("pointerdown", e => { from = e.pointerType === "mouse" ? e.target.closest("[data-night]") : null; });
  E.addEventListener("pointerover", e => { const b = e.target.closest("[data-night]"); if (b && from && b !== from && e.buttons === 1) for (const q of [from, b]) paintNight(+q.dataset.i, [q.dataset.night]); });
}
