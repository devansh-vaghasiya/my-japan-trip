// Anonymous visit counts, through Umami. Empty the website ID to switch it off.
// What is sent: the name of the step someone opens and a few button presses. The trip itself lives in the address bar and is never sent.
const COUNT = { id: "f1bf01be-7d0f-4650-be06-9608243c1c2f", host: "devansh-vaghasiya.github.io", script: "https://cloud.umami.is/script.js" };
const counted = new Set(); let waiting = [], mine = false;
// Opening the app once with ?me at the end of the address stops counting this browser. ?me=off starts again.
try { const m = new URLSearchParams(location.search).get("me"); if (m !== null) m === "off" ? localStorage.removeItem("japan-me") : localStorage.setItem("japan-me", "1"); mine = !!localStorage.getItem("japan-me"); } catch { }
const counting = () => !!COUNT.id && location.hostname === COUNT.host && !mine;
function send(f) { if (!counting()) return; if (window.umami) { try { f(window.umami); } catch { } } else if (waiting && waiting.length < 40) waiting.push(f); }
// Each step counts once a visit, as its own page, so you can see how far people get.
function countStep(name) { if (counted.has(name)) return; const first = !counted.size; counted.add(name); send(u => u.track(p => ({ ...p, url: "/" + name, title: name, referrer: first ? p.referrer : "" }))); }
// Each kind of action counts once a visit too.
function countAct(name, data) { if (counted.has("act " + name)) return; counted.add("act " + name); send(u => data ? u.track(name, data) : u.track(name)); }
if (counting()) { const s = document.createElement("script"); s.defer = true; s.src = COUNT.script; s.dataset.websiteId = COUNT.id; s.dataset.autoTrack = "false"; s.dataset.doNotTrack = "true"; s.dataset.excludeHash = "true"; s.dataset.excludeSearch = "true"; s.onload = () => { const w = waiting; waiting = []; w.forEach(send); }; s.onerror = () => { waiting = null; }; document.head.append(s); }
