const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fmt = (t, x) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...x }).format(t), dm = t => fmt(t, { day: "numeric", month: "short" }), wd = t => fmt(t, { weekday: "short" }), pl = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;
const NOW = new Date(), TODAY = utc(NOW.getFullYear(), NOW.getMonth() + 1, NOW.getDate()), CALM = matchMedia("(prefers-reduced-motion:reduce)").matches;
const STEPS = [["season", "Season"], ["likes", "Likes"], ["dates", "Dates"], ["route", "Route"], ["days", "Days"], ["ready", "Pack"]];
let o = { ...DEFAULTS, season: "", likes: [], quiet: true }, step = 0, ALL = new Map(), cur = null, job = 0, month = "", whole = false, dayI = 0, style = "comfy", people = 2, before = new Set();

// Pictures ---------------------------------------------------------------
const img = (k, w, alt) => `<img src="${src(k, w)}" alt="${esc(alt === undefined ? PHOTOS[k][1] : alt)}" onload="this.classList.add('ok')" onerror="this.remove()">`;
// The photo follows the date, not only the season you picked, so a green week never shows red leaves.
function shot(p, t) {
  const has = s => PHOTOS[p.id + "-" + s] && p.id + "-" + s, w = weather(p, t);
  return (fade(p.leaf, t, 9) >= .4 && has("leaf")) || (fade(p.bloom, t, 4) >= .4 && has("bloom")) || (w.lo < 0 && fade(p.snow, t, 5) > 0 && has("snow")) || has("green");
}
const look = p => { const k = { leaves: "leaf", blossom: "bloom", snow: "snow" }[o.season]; return PHOTOS[p.id + "-" + k] ? p.id + "-" + k : p.id + "-green"; };
const credit = k => { const [, c, a, l] = PHOTOS[k]; return page(k) ? `<a class="cr" href="${page(k)}" target="_blank" rel="noopener">${esc(c)}. Photo: ${esc(a)}, ${l}</a>` : `<span class="cr">${esc(c)}</span>`; };

// Address bar ------------------------------------------------------------
const hash = () => "#" + new URLSearchParams({ s: o.season, l: o.likes.join(""), n: o.nights, i: o.inn, o: o.out, t: (o.quiet ? "q" : "") + (o.easy ? "e" : "") + (o.car ? "c" : "") + (o.veg ? "v" : ""), d: o.date, m: o.must.join("."), x: o.skip.join("."), p: STEPS[step][0] });
const save = () => { try { history.replaceState(null, "", hash()); } catch { } };
function read() {
  const h = new URLSearchParams(location.hash.slice(1)); if (!SEASONS[h.get("s")]) return false; o.season = h.get("s"); const ks = LIKES.map(l => l[0]); o.likes = [...new Set(h.get("l") || "")].filter(c => ks.includes(c));
  const n = Math.round(+h.get("n")); if (n >= 5 && n <= 21) o.nights = n; if (GATES[h.get("i")]) o.inn = h.get("i"); o.out = GATES[h.get("o")] ? h.get("o") : "same"; const t = h.get("t") || ""; o.quiet = t.includes("q"); o.easy = t.includes("e"); o.car = t.includes("c"); o.veg = t.includes("v");
  o.date = /^\d{4}-\d\d-\d\d$/.test(h.get("d") || "") && !isNaN(fromIso(h.get("d"))) ? h.get("d") : ""; o.must = (h.get("m") || "").split(".").filter(x => BY[x]); o.skip = (h.get("x") || "").split(".").filter(x => BY[x]); step = Math.max(0, STEPS.findIndex(s => s[0] === h.get("p"))); return true;
}

// Moving around ----------------------------------------------------------
const can = i => i === 0 || (o.season && (i < 3 || !!cur));
function go(i) {
  if (i >= 3 && !cur && ALL.size) pick(best().t, true); if (!can(i)) return; step = i; shut(); STEPS.forEach(([k], j) => { $("#s-" + k).hidden = j !== i; }); $("#s-" + STEPS[i][0]).scrollTop = 0; paint(); save(); if (i !== 0) { const h = $("#s-" + STEPS[i][0] + " h2"); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); h.style.outline = "none"; } }
}
function chrome() {
  $("#steps").innerHTML = STEPS.map(([, n], i) => `<button type="button" data-i="${i}"${i === step ? ' aria-current="step"' : ""}${can(i) || (i >= 3 && ALL.size) ? "" : " disabled"}>${n}</button>`).join("");
  $("#back").hidden = step === 0; $("#where").innerHTML = `<span class="w">${STEPS[step][1]}, step </span>${step + 1} of ${STEPS.length}`; const nx = $("#next"); nx.disabled = !o.season || (step === 1 && !o.likes.length); nx.hidden = step === 5; nx.textContent = ["Next: what you love", "Next: pick dates", cur ? "See the route" : "Pick for me", "See my days", "Packing list"][step] || "";
  const p = $("#pts"); p.hidden = !cur || step < 2; if (cur) p.innerHTML = `${cur.points} <small>points</small>`;
}
$("#steps").onclick = e => { const b = e.target.closest("[data-i]"); if (b) go(+b.dataset.i); }; $("#back").onclick = () => go(step - 1); $("#next").onclick = () => go(step + 1); $("#home").onclick = () => go(0); $("#pts").onclick = () => go(2);
function paint() { document.documentElement.dataset.season = o.season || "leaves"; chrome();[season, likes, dates, route, daysView, ready][step](); }

// 1. Season --------------------------------------------------------------
const COVER = { leaves: ["kyoto-leaf", "September to early December"], blossom: ["fuji-bloom", "Late January to early May"], snow: ["takayama-snow", "December to March"], summer: ["hirosaki-green", "July and August"], any: ["hiroshima-green", "Any time of year"] };
function season() {
  if (!$("#panels").children.length) $("#panels").innerHTML = Object.entries(COVER).map(([k, [p, w]]) => `<button type="button" class="panel ph" data-k="${k}">${img(p, 960, "")}<span>${SEASONS[k].n}<small>${w}</small></span></button>`).join("");
  $$(".panel").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === o.season));
}
$("#panels").onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return; if (o.season !== b.dataset.k) { o.season = b.dataset.k; o.date = ""; o.must = []; o.skip = []; cur = null; scanAll(); } go(1); };

// 2. Likes ---------------------------------------------------------------
const TILE = { c: "takayama-green", s: "nara-green", f: "x-food", w: "kumano-leaf", o: "kakunodate-snow", t: "sendai-green", a: "x-city", i: "okinawa-green" };
const TOG = [["quiet", "Fewer crowds"], ["easy", "Short travel days"], ["car", "Happy to drive"], ["veg", "Vegetarian"]];
function likes() {
  if (!$("#tiles").children.length) $("#tiles").innerHTML = LIKES.map(([k, n]) => `<button type="button" class="tile ph" data-k="${k}">${img(TILE[k], 500, "")}<i></i><b>${n}</b></button>`).join("");
  $$(".tile").forEach(b => b.setAttribute("aria-pressed", o.likes.includes(b.dataset.k))); $("#likesN").textContent = o.likes.length ? `${o.likes.length} picked` : "Pick two to four";
  const sel = (id, v, same) => `<select id="${id}">${same ? `<option value="same">the same airport</option>` : ""}${Object.entries(GATES).map(([k, g]) => `<option value="${k}"${k === v ? " selected" : ""}>${g[0]}</option>`).join("")}</select>`;
  $("#opts").innerHTML = TOG.map(([k, n]) => `<button type="button" class="chip" data-t="${k}" aria-pressed="${o[k]}">${n}</button>`).join("") + `<label>Fly into ${sel("inn", o.inn)}</label><label>and home from ${sel("out", o.out, 1)}</label>`;
  $("#inn").onchange = e => { o.inn = e.target.value; redo(); }; $("#out").onchange = e => { o.out = e.target.value; redo(); };
}
const redo = () => { cur = null; scanAll(); chrome(); save(); };
$("#tiles").onclick = e => { const b = e.target.closest("[data-k]"); if (!b) return; const k = b.dataset.k; o.likes = o.likes.includes(k) ? o.likes.filter(x => x !== k) : [...o.likes, k]; likes(); redo(); };
$("#opts").onclick = e => { const b = e.target.closest("[data-t]"); if (!b) return; const k = b.dataset.t; o[k] = !o[k]; likes(); $(`#opts [data-t="${k}"]`).focus(); if (k === "veg") save(); else redo(); };

// 3. Dates: the game -----------------------------------------------------
let DATES = [];
const best = () => { let b = null; for (const x of ALL.values()) if (better(x, b)) b = x; return b; };
function scanAll(then) {
  const me = ++job; ALL = new Map(); DATES = range(o, TODAY); if (!DATES.length) return; let q = [...DATES]; if (o.date) { const t = fromIso(o.date); if (DATES.includes(t)) q = [t, ...q.filter(x => x !== t)]; }
  if (!month || !DATES.some(t => iso(t).startsWith(month))) month = ""; let i = 0;
  (function run() { if (me !== job) return; const end = performance.now() + 26; while (i < q.length && performance.now() < end) { const x = play(o, q[i++]); if (x) ALL.set(x.t, x); } if (o.date && !cur && ALL.has(fromIso(o.date))) { cur = ALL.get(fromIso(o.date)); before = new Set(cur.items.filter(x => x.ok).map(x => x.id)); if (step >= 2) paint(); } if (step === 2) grids(); if (i < q.length) return setTimeout(run); if (step === 2) dates(); chrome(); then && then(); })();
}
const ready2 = () => ALL.size === DATES.length;
function dates() {
  $("#nights").textContent = pl(o.nights, "night"); const S = SEASONS[o.season], b = ready2() && best();
  $("#calHint").textContent = !ready2() ? "Working out every date\u2026" : `Each number is your ${o.season === "summer" ? "days of cooler air" : o.season === "any" ? "days in season" : o.season === "leaves" ? "days of autumn colour" : o.season === "blossom" ? "days of blossom" : "days of snow"}, out of ${o.nights}. The star is the best all-round date.`;
  const M = [...new Set(DATES.map(t => iso(t).slice(0, 7)))]; if (!month) month = iso(cur ? cur.t : b ? b.t : DATES[0]).slice(0, 7); if (!M.includes(month)) month = M[0];
  $("#months").innerHTML = M.map(m => { const v = Math.max(0, ...DATES.filter(t => iso(t).startsWith(m) && ALL.has(t)).map(t => ALL.get(t).days)); return `<button type="button" data-m="${m}" aria-pressed="${m === month}" aria-label="${fmt(fromIso(m + "-01"), { month: "long" })}, up to ${v} of ${o.nights} days">${fmt(fromIso(m + "-01"), { month: "short" })}<i style="--v:${v / o.nights * 100}%"></i></button>`; }).join("");
  grids(); list();
}
function grids() {
  if (!month && DATES.length) month = iso(DATES[0]).slice(0, 7); const M = [...new Set(DATES.map(t => iso(t).slice(0, 7)))], i = Math.min(M.indexOf(month), Math.max(0, M.length - 2)), wide = innerWidth > 1180, show2 = wide ? M.slice(Math.max(0, i), Math.max(0, i) + 2) : [month], b = ready2() ? best() : null, set = new Set(DATES);
  $("#grids").innerHTML = show2.map(m => { const a = fromIso(m + "-01"), d = new Date(a), lead = (d.getUTCDay() + 6) % 7, n = new Date(utc(d.getUTCFullYear(), d.getUTCMonth() + 2, 1) - DAY).getUTCDate(); let c = "MTWTFSS".split("").map(x => `<span>${x}</span>`).join("") + "<span></span>".repeat(lead);
    for (let k = 0; k < n; k++) { const t = a + k * DAY, x = ALL.get(t), v = x ? x.days / o.nights : 0, on = cur && t === cur.t, inn = cur && t >= cur.t && t <= cur.t + cur.r.nights * DAY; c += `<button type="button" class="c${v ** 3 > .5 ? " d" : ""}${inn ? " in" : ""}${b && b.t === t ? " star" : ""}" data-d="${t}"${set.has(t) ? "" : " disabled"}${on ? ' aria-pressed="true"' : ""} style="--m:${Math.round(v ** 3 * 100)}%" aria-label="${fmt(t, { weekday: "long", day: "numeric", month: "long" })}${x ? `, ${x.days} of ${o.nights} days` : ""}${b && b.t === t ? ", best date" : ""}">${k + 1}${set.has(t) ? `<b>${x ? x.days : "\u00b7"}</b>` : ""}</button>`; }
    return `<div class="grid"><h3>${fmt(a, { month: "long", year: "numeric" })}</h3><div class="g">${c}</div></div>`; }).join("");
}
$("#months").onclick = e => { const b = e.target.closest("[data-m]"); if (b) { month = b.dataset.m; $("#pop").hidden = true; dates(); } };
$("#grids").onclick = e => { const b = e.target.closest("[data-d]"); if (b && ALL.has(+b.dataset.d)) pick(+b.dataset.d); };
$("#grids").onkeydown = e => { const k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 }[e.key], b = e.target.closest("[data-d]"); if (!k || !b) return; const n = $(`[data-d="${+b.dataset.d + k * DAY}"]:not(:disabled)`); if (n) { e.preventDefault(); n.focus(); } };
$(".nights").onclick = e => { const b = e.target.closest("[data-n]"); if (!b) return; const n = o.nights + +b.dataset.n; if (n < 5 || n > 21) return; o.nights = n; const had = cur && cur.t; cur = null; $("#pop").hidden = true; $("#nights").textContent = pl(n, "night"); clearTimeout(scanAll.w); scanAll.w = setTimeout(() => scanAll(() => { if (had && ALL.has(had)) pick(had, true); }), 160); };
function pick(t, quiet) {
  const old = cur, x = ALL.get(t); if (!x) return; cur = x; o.date = iso(t); dayI = 0; if (!iso(t).startsWith(month) && !$(`[data-d="${t}"]:not(:disabled)`)) month = iso(t).slice(0, 7);
  const now = new Set(x.items.filter(i => i.ok).map(i => i.id)), won = [...now].filter(i => !before.has(i)); if (step === 2) { dates(); if (!quiet) { pop(old); $$(".it").forEach(e => e.classList.toggle("new", won.includes(e.dataset.k))); if (old && x.done === x.items.length && old.done < old.items.length) burst(90); else if (old && x.points > old.points) burst(16); else if (!old && x.done === x.items.length) burst(90); } const c = $(`[data-d="${t}"]`); if (c && !quiet) c.focus({ preventScroll: true }); }
  before = now; chrome(); save();
}
function pop(old) {
  const p = $("#pop"), r = cur.r, all = cur.done === cur.items.length, diff = old ? cur.days - old.days : 0, word = { leaves: "days in autumn colour", blossom: "days in blossom", snow: "days in the snow", summer: "days of cooler air", any: "days in season" }[o.season];
  const miss = r.stops.filter(s => s.show < LIT).map(s => [s, state(s)]).filter(q => /early|late/.test(q[1]))[0];
  p.innerHTML = `<button class="x" type="button" aria-label="Close">\u00d7</button><h3>${dm(r.start)} to ${dm(r.end)}</h3><p>${cur.days} of ${cur.of} ${word}${all ? ". Every box ticked." : `. ${cur.done} of ${cur.items.length} boxes ticked.`}${!all && miss ? ` ${miss[1]} for ${miss[0].p.n}.` : ""}</p>${diff ? `<span class="up">${diff > 0 ? "+" : "\u2212"}${pl(Math.abs(diff), "day")}</span>` : ""}<div class="th">${r.stops.slice(0, 6).map(s => `<div class="ph${s.show >= LIT ? " on" : ""}">${img(s.show >= LIT ? shot(s.p, s.from) : look(s.p), 330, "")}<span>${s.p.n}</span></div>`).join("")}</div><button class="btn sm" type="button" data-go style="color:var(--ink)">${all ? "See the route" : cur.t === best().t ? "Go with this" : "See the route"}</button>`;
  p.hidden = false; const c = $(`[data-d="${cur.t}"]`), box = $(".cal"); if (!c) return; const a = c.getBoundingClientRect(), b = box.getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight; const right = a.left - b.left + a.width / 2 > b.width / 2, x = right ? a.left - b.left - w - 22 : a.right - b.left + 22, y = Math.max(box.scrollTop + 8, Math.min(box.scrollTop + b.height - h - 10, a.top - b.top + box.scrollTop + a.height / 2 - h / 2)); p.dataset.side = right ? "r" : "l"; p.style.setProperty("--ay", (a.top - b.top + box.scrollTop + a.height / 2 - y) + "px"); const other = $$('.grid').find(g => !g.contains(c)), ox = other && innerWidth > 1180 ? other.getBoundingClientRect().left - b.left + (right ? other.offsetWidth - w : 0) : x; p.classList.toggle('far', Math.abs(ox - x) > 14); p.style.left = Math.max(10, Math.min(b.width - w - 10, ox)) + "px"; p.style.top = y + "px";
}
const shut = () => { $("#pop").hidden = true; };
$("#pop").onclick = e => { if (e.target.closest(".x")) { shut(); const c = cur && $(`[data-d="${cur.t}"]`); if (c) c.focus(); } else if (e.target.closest("[data-go]")) go(3); }; $("#pop").onkeydown = e => { if (e.key === "Escape") shut(); };
const win = s => o.season === "leaves" ? s.p.leaf : o.season === "blossom" ? s.p.bloom : o.season === "snow" ? s.p.snow : null;
function state(s) {
  if (s.show >= LIT) return { leaves: "Peak colour", blossom: "In blossom", snow: "Snowy", summer: "Cool", any: fade(s.p.bloom, s.from, 4) >= LIT ? "In blossom" : fade(s.p.leaf, s.from, 9) >= LIT ? "Peak colour" : "Snowy" }[o.season];
  if (o.season === "summer") return "Hot"; const w = win(s); if (!w) return "Green season"; const a = gap(w, s.from), b = gap(w, s.to - DAY), g = a > 0 ? a : -b; return a === 0 || b === 0 || (a < 0 && b > 0) ? "Partly in season" : g > 14 ? "Out of season" : a > 0 ? `${pl(g, "day")} too late` : `${pl(g, "day")} too early`;
}
const ring = (v, w = 104) => `<svg class="ring" viewBox="0 0 104 104" role="img" aria-label="${v} points out of 100"><circle class="t" cx="52" cy="52" r="45"/><circle class="v" cx="52" cy="52" r="45" stroke-dasharray="282.7" stroke-dashoffset="${(282.7 * (1 - v / 100)).toFixed(1)}" transform="rotate(-90 52 52)"/><text x="52" y="64">${v}</text></svg>`;
function list() {
  const el = $("#list"); if (!cur) { const S = o.season; el.innerHTML = `<div class="sc">${ring(0)}<div><h2>Your trip checklist</h2><p>Tap a date to start ticking.</p></div></div>${(ALL.size ? [...ALL.values()][0].items : []).map(i => `<div class="it"><i></i><b>${i.label}</b><span class="no"></span></div>`).join("")}<button class="btn p" type="button" id="auto" style="margin-top:18px"${ready2() ? "" : " disabled"}>Show me the best date</button>`; return; }
  const x = cur, A = [...ALL.values()];
  el.innerHTML = `<div class="sc">${ring(x.points)}<div><h2>${x.done === x.items.length ? "Every box ticked" : `${x.done} of ${x.items.length} ticked`}</h2><p>${dm(x.r.start)} to ${dm(x.r.end)} ${fmt(x.r.end, { year: "numeric" })}</p></div></div>` + x.items.map(i => { let dots = ""; if (i.id === "season") { for (const s of x.r.stops) for (let k = 0; k < s.n; k++) dots += `<u class="${lit(s, o, k) ? "f" : ""}" title="${dm(s.from + k * DAY)}, ${s.p.n}"></u>`; } else if (i.id !== "calm") for (let k = 0; k < i.of; k++) dots += `<u class="${k < i.got ? "f" : ""}"></u>`;
    const f = !i.ok && ready2() ? fixFor(i.id, A, x) : null; return `<div class="it${i.ok ? " ok" : ""}" data-k="${i.id}"><i></i><b>${i.label}</b><span class="no">${i.got}/${i.of}</span>${dots ? `<div class="dots">${dots}</div>` : ""}${f ? `<button class="fx" type="button" data-d="${f.t}">Try ${dm(f.t)}</button>` : !i.ok && i.id === "likes" ? `<button class="fx" type="button" data-like>Add a stop for it</button>` : ""}</div>`; }).join("") + (ready2() && best().t !== x.t ? `<button class="btn" type="button" id="auto" style="margin-top:18px">Show me the best date</button>` : "");
}
$("#list").onclick = e => {
  if (e.target.closest("#auto")) return pick(best().t); const b = e.target.closest("[data-d]"); if (b) return pick(+b.dataset.d);
  if (e.target.closest("[data-like]")) { const k = o.likes.find(k => !cur.r.stops.some(s => s.p.like[LIKES.findIndex(l => l[0] === k)] >= 8)), i = LIKES.findIndex(l => l[0] === k), H = MAPS[!!o.car].H, p = PLACES.filter(p => p.like[i] >= 8 && !o.skip.includes(p.id)).map(p => ({ p, v: p.like[i] + 6 * show(p, o.season, cur.t + cur.r.nights / 2 * DAY) - Math.min(...cur.r.stops.map(s => H[s.id][p.id])) })).sort((a, b) => b.v - a.v)[0].p; o.must = [...o.must, p.id]; tell(`${p.n} added`); again(); }
};
// Re-plan after a change to the places, keeping the date.
function again() { const t = cur.t; cur = null; scanAll(); const x = play(o, t); if (x) { ALL.set(t, x); cur = x; o.date = iso(t); before = new Set(x.items.filter(i => i.ok).map(i => i.id)); } dayI = 0; paint(); save(); }

// 4. Route ---------------------------------------------------------------
const K = Math.cos(37 * Math.PI / 180), XY = (lon, lat) => [(lon - 129.2) * K * 46 + 8, (45.7 - lat) * 46], INS = (lon, lat) => [(lon - 127.0) * K * 62 + 24, (27.2 - lat) * 62 + 52], at = p => p.inset ? INS(p.lon, p.lat) : XY(p.lon, p.lat);
const ring2 = (f, r) => "M" + r.map(c => f(...c).map(v => v.toFixed(1)).join(" ")).join("L") + "Z", LAND = COAST.filter(r => r[0][1] > 30 && r[0][0] > 128.9).map(r => ring2(XY, r)).join("") + COAST.filter(r => r[0][1] < 27.3 && r[0][1] > 25.9 && r[0][0] > 127 && r[0][0] < 129).map(r => ring2(INS, r)).join("");
function map() {
  const R = cur.r, m = $("#map"), box = m.parentElement.getBoundingClientRect(), asp = box.width / Math.max(1, box.height), mid = R.start + R.nights / 2 * DAY, ids = R.stops.map(s => s.id), P = R.stops.map(s => at(s.p)), ins = R.stops.some(s => s.p.inset), full = whole || ins;
  let V; { const xs = full ? [0, 640] : P.map(q => q[0]), ys = full ? [0, 720] : P.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = full ? 1.03 : 1.55; let w = Math.max((x1 - x0) * pad, 210), h = Math.max((y1 - y0) * (full ? 1.03 : 1.4), 210); if (w / h < asp) w = h * asp; else h = w / asp; V = [(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - h / 2, w, h]; }
  const k = V[2] / box.width, f = v => v.toFixed(1); let d = "", heads = "";
  for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; if (L < 50 * k) continue; const bend = Math.max(14 * k, Math.min(70 * k, L * .28)) * (i % 2 ? 1 : -1), c = [(a[0] + b[0]) / 2 - dy / L * bend, (a[1] + b[1]) / 2 + dx / L * bend], u = Math.hypot(b[0] - c[0], b[1] - c[1]) || 1, ex = (b[0] - c[0]) / u, ey = (b[1] - c[1]) / u, tip = [b[0] - ex * 24 * k, b[1] - ey * 24 * k], g = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, s = [a[0] + (c[0] - a[0]) / g * 22 * k, a[1] + (c[1] - a[1]) / g * 22 * k];
    d += `M${f(s[0])} ${f(s[1])}Q${f(c[0])} ${f(c[1])} ${f(tip[0])} ${f(tip[1])}`; const wing = q => `${f(tip[0] - ex * 12 * k - ey * q * 8 * k)} ${f(tip[1] - ey * 12 * k + ex * q * 8 * k)}`; heads += `M${wing(1)}L${f(tip[0])} ${f(tip[1])}L${wing(-1)}`; }
  const dots = PLACES.map(p => { const [x, y] = at(p), i = ids.indexOf(p.id), on = (i < 0 ? show(p, o.season, mid) : R.stops[i].show) >= LIT, c = r => `cx="${f(x)}" cy="${f(y)}" r="${f(r * k)}"`; return [i, `<g class="pt${i >= 0 ? " go" : ""}${on ? " on" : ""}" data-p="${p.id}" tabindex="0" role="button" aria-label="${p.n}${i >= 0 ? `, stop ${i + 1}` : ""}"><title>${p.n}</title><circle class="hit" ${c(22)}/><circle class="d" ${c(i >= 0 ? 18 : 7)}/>${i >= 0 ? `<text class="no" x="${f(x)}" y="${f(y + 6 * k)}" font-size="${f(17 * k)}">${i + 1}</text>` : ""}</g>`]; }).sort((a, b) => a[0] - b[0]).map(x => x[1]).join("");
  const pts = []; for (const q of d.matchAll(/M([-\d.]+) ([-\d.]+)Q([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)/g)) { const [a, b, c, e, g, h] = q.slice(1).map(Number); for (let t = 0; t <= 1; t += .08) pts.push([(1 - t) ** 2 * a + 2 * t * (1 - t) * c + t * t * g, (1 - t) ** 2 * b + 2 * t * (1 - t) * e + t * t * h]); }
  const boxes = P.map(([x, y]) => [x - 19 * k, y - 19 * k, x + 19 * k, y + 19 * k]); let names = "";
  R.stops.forEach((s, i) => { const [x, y] = P[i], w = s.p.n.length * 10.6 * k; let use = null; for (const dy of [6, 30, -18, 44, -30]) for (const sd of [1, -1]) { const x0 = Math.abs(dy) > 29 && dy !== 30 ? x - w / 2 : sd > 0 ? x + 25 * k : x - 25 * k - w, q = [x0, y + (dy - 16) * k, x0 + w, y + (dy + 5) * k]; let bad = Math.abs(dy - 6) * .05; for (const t of boxes) if (q[0] < t[2] && q[2] > t[0] && q[1] < t[3] && q[3] > t[1]) bad += 10; for (const t of pts) if (t[0] > q[0] && t[0] < q[2] && t[1] > q[1] && t[1] < q[3]) bad += 1.5; if (q[0] < V[0] || q[2] > V[0] + V[2]) bad += 20; if (!use || bad < use.bad) use = { bad, q, dy }; } boxes.push(use.q); names += `<text x="${f(use.q[0])}" y="${f(y + use.dy * k)}" font-size="${f(18 * k)}" stroke-width="${f(6 * k)}">${s.p.n}</text>`; });
  m.setAttribute("viewBox", V.map(f).join(" ")); m.innerHTML = `<path class="land" d="${LAND}"/><path class="path" stroke-width="${f(5 * k)}" stroke-dasharray="${f(.1 * k)} ${f(10.5 * k)}" d="${d}"/><path class="tip" stroke-width="${f(5 * k)}" d="${heads}"/>${dots}<g class="pt" style="pointer-events:none">${names}</g>`; $("#zoom").textContent = whole ? "Zoom to my route" : "Show all of Japan"; $("#zoom").hidden = ins;
}
const hrs = h => h < 1 ? "under an hour" : `about ${Math.round(h * 2) / 2} hours`.replace("about 1 hours", "about an hour").replace(".5", "\u00bd");
function route() {
  map(); $("#stops").innerHTML = cur.r.stops.map((s, i) => `<div class="leg">${i ? `${s.by}, ${hrs(s.h)}` : `Land in ${GATES[cur.r.gIn][0]}, then ${hrs(s.h)}`}</div><div class="st"><button class="open" type="button" data-p="${s.id}" aria-label="More about ${s.p.n}"><div class="ph">${img(shot(s.p, s.from), 500, "")}</div></button><button class="open" type="button" data-p="${s.id}"><h3>${i + 1}. ${s.p.n}</h3><p>${dm(s.from)}, ${pl(s.n, "night")}</p><span class="tag${s.show >= LIT ? " on" : ""}">${state(s)}</span></button><button class="btn sm" type="button" data-swap="${s.id}">Swap</button></div>`).join("") + `<div class="leg" style="padding-bottom:10px">Home from ${GATES[cur.r.gOut][0]}, ${hrs(cur.r.home)} away</div>${o.must.length || o.skip.length ? `<button class="lnk" type="button" data-clear>Undo my changes</button>` : ""}`;
}
$("#zoom").onclick = () => { whole = !whole; map(); }; addEventListener("resize", () => { if (step === 3 && cur) map(); if (step === 2) grids(); });
$("#map").onclick = e => { const g = e.target.closest("[data-p]"); if (g) place(g.dataset.p); }; $("#map").onkeydown = e => { const g = e.target.closest("[data-p]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); place(g.dataset.p); } };
$("#stops").onclick = e => { const s = e.target.closest("[data-swap]"), p = e.target.closest("[data-p]"); if (s) return swap(s.dataset.swap); if (p) return place(p.dataset.p); if (e.target.closest("[data-clear]")) { o.must = []; o.skip = []; again(); } };

const D = $("#sheet"), open = h => { D.innerHTML = `<button class="x" type="button" data-x aria-label="Close">\u00d7</button>` + h; if (!D.open) D.showModal(); D.scrollTop = 0; };
D.onclick = e => { if (e.target === D || e.target.closest("[data-x]")) return D.close(); const b = e.target.closest("[data-act]"); if (!b) return; const id = b.dataset.id, was = cur.points; if (b.dataset.act === "swap") { o = { ...o, ...swapSet[+b.dataset.n].o }; } else if (b.dataset.act === "add") { o.must = [...new Set([...o.must, id])]; o.skip = o.skip.filter(x => x !== id); } else { o.skip = [...new Set([...o.skip, id])]; o.must = o.must.filter(x => x !== id); } D.close(); again(); const d = cur.points - was; tell(`${b.dataset.act === "out" ? BY[id].n + " removed" : BY[id].n + " added"}. ${d ? `${d > 0 ? "+" : "\u2212"}${pl(Math.abs(d), "point")}` : "Same score"}`); if (d > 0) burst(16); };
function place(id) {
  const p = BY[id], s = cur.r.stops.find(x => x.id === id), t = s ? s.from : cur.r.start + cur.r.nights / 2 * DAY, k = shot(p, t), w = weather(p, t), lf = fade(p.leaf, t, 9) > .4, bl = fade(p.bloom, t, 4) > .3, tip = lf ? p.col : bl ? p.blo : p.plain || "", W = lf || o.season === "leaves" ? p.leaf : bl || o.season === "blossom" ? p.bloom : null;
  open(`<div class="ph">${img(k, 960)}${credit(k)}</div><div class="bd"><h2>${p.n}</h2><p>${p.sub[0].toUpperCase() + p.sub.slice(1)}</p><div class="fc"><span><b>Weather then</b>${w.hi}\u00b0 day, ${w.lo}\u00b0 night</span>${W ? `<span><b>Usually at its best</b>${dm(utc(2027, W[0], W[1]))} to ${dm(utc(2027, W[2], W[3]))}${W[4] ? " (our estimate)" : ""}</span>` : ""}<span><b>Eat</b>${p.eat}</span>${o.veg ? `<span><b>Vegetarian</b>${p.veg}</span>` : `<span><b>Don't miss</b>${p.do[0][0]}</span>`}</div>${tip ? `<p>${tip}</p>` : ""}<div class="opts" style="margin-top:18px">${s ? `<button class="btn" type="button" data-act="out" data-id="${id}">Take it out</button>` : `<button class="btn p" type="button" data-act="add" data-id="${id}">Add to my trip</button>`}</div></div>`);
}
let swapSet = [];
function swap(id) {
  open(`<div class="bd"><h2>Swap ${BY[id].n} for</h2><p>Finding good matches\u2026</p></div>`);
  setTimeout(() => { swapSet = swaps(o, cur.t, id); const sg = (n, w) => n ? `<span class="${n > 0 ? "pl" : "mi"}">${n > 0 ? "+" : "\u2212"}${pl(Math.abs(n), w)}</span>` : ""; const mid = cur.r.stops.find(s => s.id === id).from;
    open(`<div class="bd"><h2>Swap ${BY[id].n} for</h2>${swapSet.length ? `<div class="sw">${swapSet.map((q, n) => `<button type="button" data-act="swap" data-n="${n}" data-id="${q.p.id}"><div class="ph">${img(shot(q.p, mid), 330, "")}</div><b>${q.p.n}</b>${sg(q.dp, "point") || "<span>Same score</span>"}</button>`).join("")}</div>` : "<p style='margin-top:10px'>Nothing fits better on these dates. Try another day.</p>"}</div>`); }, 30);
}

// 5. Days ----------------------------------------------------------------
function daysView() {
  const L = days(cur.r, o); dayI = Math.min(dayI, L.length - 1); const d = L[dayI], s = d.s, R = cur.r; const lastS = R.stops[R.stops.length - 1], p = s ? s.p : lastS.p, t = d.t, k0 = shot(p, t), nth = s ? Math.round((t - s.from) / DAY) : 0, alt = ALWAYS.has(p.id) && PHOTOS[p.id + "-green"] && k0 !== p.id + "-green" ? p.id + "-green" : k0, k = p.id === "kyoto" && k0 === "kyoto-leaf" && nth === 2 ? "kyoto-leaf2" : nth % 3 === 2 || (nth === 1 && s.show < LIT) ? alt : k0, w = weather(p, t);
  const tr = d.home ? `To ${GATES[R.gOut][0]} airport, ${hrs(R.home)}` : d.first ? (d.i ? `${s.by} from ${R.stops[d.i - 1].p.n}, ${hrs(s.h)}` : `Land in ${GATES[R.gIn][0]}, then ${hrs(s.h)}`) : "", acts = d.home ? [R.home > 3 ? "Sleep near the airport if you fly early" : "One last walk"] : d.list.length ? d.list : [d.first ? "Settle in and eat well" : "A free day to wander"];
  $("#day").innerHTML = `<div class="ph">${img(k, 1280)}${credit(k)}</div><div class="tx"><p>Day ${dayI + 1}, ${fmt(t, { weekday: "long", day: "numeric", month: "long" })}</p><h2>${d.home ? "Home" : p.n}</h2>${tr ? `<p>${tr}</p>` : ""}<ul>${acts.map(a => `<li>${a}</li>`).join("")}</ul><div class="mini"><span><b>${w.hi}\u00b0</b> day, <b>${w.lo}\u00b0</b> night</span>${d.home ? "" : `<span><b>Eat</b> ${o.veg ? p.veg : p.eat}</span>`}</div></div><div class="ar"><button type="button" data-go="-1" aria-label="Previous day"${dayI ? "" : " disabled"}>\u2039</button><button type="button" data-go="1" aria-label="Next day"${dayI < L.length - 1 ? "" : " disabled"}>\u203a</button></div>`;
  $("#strip").innerHTML = L.map((x, i) => `<button type="button" data-i="${i}" class="${x.s && lit(x.s, o, Math.round((x.t - x.s.from) / DAY)) ? "on" : ""}" aria-pressed="${i === dayI}" aria-label="Day ${i + 1}, ${x.home ? "home" : x.s.p.n}">${wd(x.t)}<b>${new Date(x.t).getUTCDate()}</b></button>`).join(""); const c = $(`#strip [data-i="${dayI}"]`); if (c) $("#strip").scrollLeft = c.offsetLeft - $("#strip").clientWidth / 2 + 33;
}
$("#strip").onclick = e => { const b = e.target.closest("[data-i]"); if (b) { dayI = +b.dataset.i; daysView(); $(`#strip [data-i="${dayI}"]`).focus({ preventScroll: true }); } }; $("#day").onclick = e => { const b = e.target.closest("[data-go]"); if (b) { dayI += +b.dataset.go; daysView(); const n = $(`#day [data-go="${b.dataset.go}"]`); if (n) n.focus(); } };
let sx = 0; $("#day").ontouchstart = e => { sx = e.touches[0].clientX; }; $("#day").ontouchend = e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) { const n = dayI + (d < 0 ? 1 : -1); if (n >= 0 && n <= cur.r.nights) { dayI = n; daysView(); } } };
addEventListener("keydown", e => { if (step === 4 && !D.open && cur && (e.key === "ArrowRight" || e.key === "ArrowLeft")) { const n = dayI + (e.key === "ArrowRight" ? 1 : -1); if (n >= 0 && n <= cur.r.nights) { dayI = n; daysView(); } } });

// 6. Pack ----------------------------------------------------------------
let DONE = new Set(); try { DONE = new Set(JSON.parse(localStorage.getItem("japan-done") || "[]")); } catch { }
function ready() {
  const R = cur.r, B = [], has = i => R.stops.some(s => s.id === i); B.push("Flights"); if (["leaves", "blossom"].includes(o.season) && has("kyoto")) B.push("Kyoto rooms, first to sell out"); else B.push(`Rooms in ${R.stops[0].p.n}`); for (const h of HOLS) for (let k = 0; k <= R.nights; k++) if (gap(h.slice(0, 4), R.start + k * DAY) === 0) { B.push(`Every train and room: ${h[4]} falls in your trip`); break; }
  for (const s of R.stops) for (const f of s.p.fest || []) for (let t = s.from; t < s.to; t += DAY) if (gap(f.slice(0, 4), t) === 0) { B.push(`${s.p.n} early: the ${f[4]} is on`); break; }
  if (has("takayama")) B.push("Bus seats from Takayama to Shirakawa-go"); if (has("kurobe")) B.push("Kurobe Gorge train seats, and how far it's running"); if (["koyasan", "kumano", "yoshino"].some(has)) B.push("Temple lodgings and trail guesthouses"); if (has("naoshima")) B.push("Timed tickets for Naoshima's museums"); if (o.car) B.push("International Driving Permit and a car"); if (o.veg) B.push("A note to each inn: vegetarian, no fish stock"); if (["leaves", "blossom"].includes(o.season)) B.push(`Check the ${o.season === "leaves" ? "leaf forecast from September" : "blossom forecast from January"}`); B.push("Visit Japan Web entry form");
  const Pk = pack(R), all = [...B, ...Pk.list], tick = x => `<label class="tk"><input type="checkbox" data-c="${esc(x)}"${DONE.has(x) ? " checked" : ""}><span>${x}</span></label>`, count = () => { const n = all.filter(x => DONE.has(x)).length; $("#readyN").textContent = `${n} of ${all.length} done`; return n === all.length; }, c = cost(R, o, style, people);
  $("#ready").innerHTML = `<div><h3>Book</h3>${B.map(tick).join("")}</div><div><h3>Pack for ${Pk.lo}\u00b0 to ${Pk.hi}\u00b0</h3>${Pk.list.map(tick).join("")}</div><div><h3>Rough cost</h3><p class="big">\u00a5${c.toLocaleString("en-US")}</p><p>Each, without flights or shopping</p><div class="opts">${Object.entries(STYLES).map(([k, v]) => `<button class="chip" type="button" data-s="${k}" aria-pressed="${k === style}">${v[0]}</button>`).join("")}<label><select id="ppl" aria-label="Travellers">${[1, 2, 3, 4, 5, 6].map(n => `<option value="${n}"${n === people ? " selected" : ""}>${pl(n, "traveller")}</option>`).join("")}</select></label></div><button class="btn p" type="button" data-b="copy">Copy my plan's link</button><button class="btn" type="button" data-b="cal">Add to my calendar</button><button class="btn" type="button" data-b="print">Print</button><button class="lnk" type="button" data-b="cred" style="margin-top:12px">Where the photos and dates come from</button></div>`; count();
  $("#ready").onchange = e => { if (e.target.dataset.c) { e.target.checked ? DONE.add(e.target.dataset.c) : DONE.delete(e.target.dataset.c); try { localStorage.setItem("japan-done", JSON.stringify([...DONE])); } catch { } if (count() && e.target.checked) burst(90); } else if (e.target.id === "ppl") { people = +e.target.value; ready(); $("#ppl").focus(); } };
}
$("#ready").onclick = async e => {
  const s = e.target.closest("[data-s]"), b = e.target.closest("[data-b]"); if (s) { style = s.dataset.s; ready(); return $(`[data-s="${style}"]`).focus(); } if (!b) return; const k = b.dataset.b;
  if (k === "copy") { const u = location.href.split("#")[0] + hash(); try { await navigator.clipboard.writeText(u); tell("Link copied"); } catch { open(`<div class="bd"><h2>Your link</h2><p style="word-break:break-all;margin-top:10px">${esc(u)}</p></div>`); } }
  if (k === "print") { paper(); print(); } if (k === "cal") ics(); if (k === "cred") creds();
};
function ics() { const s8 = t => iso(t).replace(/-/g, ""), q = s => s.replace(/[\\;,]/g, "\\$&"), L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Japan in season//EN"]; days(cur.r, o).forEach((d, i) => L.push("BEGIN:VEVENT", `UID:${s8(d.t)}-${i}@japan-in-season`, `DTSTAMP:${s8(TODAY)}T000000Z`, `DTSTART;VALUE=DATE:${s8(d.t)}`, `DTEND;VALUE=DATE:${s8(d.t + DAY)}`, `SUMMARY:${q(d.home ? "Fly home" : d.s.p.n)}`, `DESCRIPTION:${q(d.home ? `To ${GATES[cur.r.gOut][0]} airport` : d.list.join("; ") || "Travel day")}`, "END:VEVENT")); L.push("END:VCALENDAR"); const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([L.join("\r\n")], { type: "text/calendar" })); a.download = "japan-trip.ics"; document.body.append(a); a.click(); a.remove(); tell("Saved. Open the file to add it"); }
function paper() { let p = $("#paper"); if (!p) { p = document.createElement("div"); p.id = "paper"; document.body.append(p); } p.innerHTML = `<h1>Japan, ${dm(cur.r.start)} to ${dm(cur.r.end)} ${fmt(cur.r.end, { year: "numeric" })}</h1><table>${days(cur.r, o).map(d => `<tr><td>${wd(d.t)} ${dm(d.t)}</td><td><b>${d.home ? "Home" : d.s.p.n}</b></td><td>${d.home ? `To ${GATES[cur.r.gOut][0]} airport, ${hrs(cur.r.home)}` : [d.first ? hrs(d.s.h) + " of travel" : "", ...d.list].filter(Boolean).join(". ")}</td></tr>`).join("")}</table>`; }
addEventListener("beforeprint", () => { if (cur) paper(); });
const creds = () => open(`<div class="bd"><h2>Photos and dates</h2><p style="margin:10px 0">Leaf and blossom dates are the typical ones from <a href="https://www.japan-guide.com/e/e2011_when.html" target="_blank" rel="noopener">japan-guide.com</a>, plus the 2026 forecast for a few places. Some are our estimates, and a real season can move a week. Weather is the 1991 to 2020 average from the <a href="https://www.data.jma.go.jp/stats/data/en/normal/normal.html" target="_blank" rel="noopener">Japan Meteorological Agency</a>. Travel times and costs are rounded, so check before you book.</p><p>Photos are from Wikimedia Commons under the licences shown, resized to fit.</p><div class="creds">${Object.keys(PHOTOS).filter(k => page(k)).map(k => `<a href="${page(k)}" target="_blank" rel="noopener">${esc(PHOTOS[k][1])}: ${esc(PHOTOS[k][2])}, ${PHOTOS[k][3]}</a>`).join("")}</div></div>`);

// Petals, leaves or snow when you do well --------------------------------
const cv = $("#fall"), cx = cv.getContext("2d"); let bits = [], run = 0;
function burst(n) {
  if (CALM) return; cv.width = innerWidth; cv.height = innerHeight; const C = { leaves: ["#c4261d", "#e2671f", "#f2b01e"], blossom: ["#f7a8c4", "#fbd0de", "#e9779f"], snow: ["#fff", "#d6e6f4", "#b8d3ea"], summer: ["#3f9b62", "#8cc96b", "#d7e36a"], any: ["#7d72d6", "#f7a8c4", "#f2b01e"] }[o.season];
  for (let i = 0; i < n; i++) bits.push({ x: Math.random() * cv.width, y: -20 - Math.random() * cv.height * (n > 40 ? .6 : .2), r: 6 + Math.random() * 8, v: 2.2 + Math.random() * 2.6, s: Math.random() * 6.3, w: .02 + Math.random() * .05, c: C[i % C.length] }); if (!run) run = requestAnimationFrame(fall);
}
function fall() { cx.clearRect(0, 0, cv.width, cv.height); bits = bits.filter(b => b.y < cv.height + 20); for (const b of bits) { b.y += b.v; b.s += b.w; b.x += Math.sin(b.s) * 1.3; cx.save(); cx.translate(b.x, b.y); cx.rotate(b.s); cx.fillStyle = b.c; cx.beginPath(); if (o.season === "snow") { cx.arc(0, 0, b.r * .5, 0, 7); cx.strokeStyle = "#9dbbd6"; cx.lineWidth = 1; cx.stroke(); } else cx.ellipse(0, 0, b.r, b.r * .55 * Math.abs(Math.cos(b.s * .7)) + 1, 0, 0, 7); cx.fill(); cx.restore(); } run = bits.length ? requestAnimationFrame(fall) : 0; }
function tell(m) { const s = $("#say"); s.textContent = m; s.classList.add("on"); clearTimeout(tell.t); tell.t = setTimeout(() => s.classList.remove("on"), 2600); }

function boot() { const ok = read(); if (!ok) step = 0; if (o.season) scanAll(); const want = step; if (want > 2 && o.date) { cur = play(o, fromIso(o.date)); if (cur) before = new Set(cur.items.filter(i => i.ok).map(i => i.id)); else step = 2; } else if (want > 2) step = 2; STEPS.forEach(([k], j) => { $("#s-" + k).hidden = j !== step; }); paint(); }
addEventListener("hashchange", () => { cur = null; boot(); }); boot();
