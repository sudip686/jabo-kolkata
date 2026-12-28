{
const V = new URL(document.currentScript.src).search; // ?v=5: data files are fetched under the same version as the code
const $ = i => document.getElementById(i), X = Router, NAME = { b: 'Bus', n: 'Minibus', m: 'Metro', r: 'Local train', a: 'Auto', f: 'Ferry', t: 'Tram' };
const LINE = { Blue: '#1f6fe0', Green: '#1c9a4b', Purple: '#8a3fc4', Orange: '#ef7d1a', Yellow: '#d9a800' };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let lang = 'en';
const T = (s, v) => ((lang === 'bn' && BN.ui[s]) || s).replace(/\{(\w+)\}/g, (m, k) => v && k in v ? v[k] : m), num = n => lang === 'bn' ? BN.digits(n) : String(n);
const nm = n => lang === 'bn' ? BN.ui[n === 'My location' ? n : ''] || BN.name(n) : n; // place name in the chosen language
const hm = t => { t = Math.round(t); const h = Math.floor(t / 60) % 24; if (lang === 'bn') return (h < 4 ? 'রাত' : h < 6 ? 'ভোর' : h < 12 ? 'সকাল' : h < 16 ? 'দুপুর' : h < 18 ? 'বিকেল' : h < 20 ? 'সন্ধে' : 'রাত') + ' ' + num((h % 12 || 12) + ':' + String(t % 60).padStart(2, '0')); return (h % 12 || 12) + ':' + String(t % 60).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
const span = (a, b) => lang === 'bn' ? (b < 60 ? num(Math.round(a) + '–' + b) + ' মিনিট' : (b % 60 ? dur(a).replace(' মিনিট', '') : dur(a)) + ' – ' + dur(b)) : b < 60 ? `${Math.round(a)}–${b} min` : `${b % 60 ? dur(a).replace(' min', '') : dur(a)} – ${dur(b)}`;
const dur = m => { m = Math.max(1, Math.round(m)); if (lang === 'bn') return num(m < 60 ? m + ' মিনিট' : Math.floor(m / 60) + ' ঘণ্টা' + (m % 60 ? ' ' + m % 60 + ' মিনিট' : '')); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60 ? m % 60 + ' min' : ''); };
const ist = () => { const d = new Date(Date.now() + 330 * 6e4); return { day: (d.getUTCDay() + 6) % 7, t: d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60 }; };
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('jabo.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('jabo.' + k, JSON.stringify(v)); } catch {} } };
const rm = matchMedia('(prefers-reduced-motion:reduce)');
const HOSTED = !/claude/.test(location.hostname), REPO = 'https://github.com/sudip686/jabo-kolkata';
let G, items = [], pick = { from: null, to: null }, modes = store.get('modes', 'bnmraft'), res = null, open = 0, focusRoute = null;
const color = l => l.m === 'm' ? (LINE[G.R[l.r].n.split(' ')[0]] || 'var(--m)') : `var(--${l.m})`;
const lab = r => T(r.m === 'm' ? r.n : r.m === 'r' ? 'Train' : r.m === 'a' ? 'Auto' : r.m === 'f' ? 'Ferry' : r.m === 't' ? 'Tram' : r.n);
const sname = i => nm(G.S[i].n);
// Place search that also takes Bengali script: listed names first, then a rough spelling match.
function look(q, lim) {
  if (!/[\u0980-\u09ff]/.test(q)) return X.find(items, q, lim);
  const c = s => s.normalize('NFC').replace(/[^\u0980-\u09ff]/g, ''), k = c(q), keys = Object.entries(BN.names).filter(([, b]) => c(b).startsWith(k)).sort((x, y) => x[1].length - y[1].length).map(x => x[0]);
  const o = keys.flatMap(e => items.filter(x => x.stops && x.k === e)); for (const x of X.find(items, BN.latin(q), lim)) if (!o.includes(x)) o.push(x); return o.slice(0, lim);
}

// ---------- place search
const kind = x => x.stops ? [...new Set([...x.m].map(c => T(NAME[c])))].join(', ') + (x.by ? ' · ' + T('near {x}', { x: nm(x.by) }) : '') + (x.ap > 1 ? ' · ' + T('approximate position') : '') : [x.t && T(x.t), x.hint && nm(x.hint)].filter(Boolean).join(' · ');
let sugFor = null, sugs = [], cur = -1;
function routesLike(q) { const k = q.toLowerCase().replace(/[^a-z0-9]/g, ''); if (!k) return []; const f = r => r.n.toLowerCase().replace(/[^a-z0-9]/g, ''); return G.R.map((r, i) => ({ route: i, r, k: f(r) })).filter(x => 'bnm'.includes(x.r.m) && x.k.startsWith(k)).sort((a, b) => a.k.length - b.k.length).slice(0, 5); }
function suggest(inp) {
  if (!G) return; sugFor = inp; const q = inp.value.trim();
  sugs = q ? [...(inp.id === 'q' ? routesLike(q) : []), ...look(q, inp.id === 'q' ? 12 : 7).filter(x => inp.id !== 'q' || x.stops)].slice(0, 8) : []; cur = -1;
  const u = $('sug'); inp.closest('.box').append(u); u.hidden = !sugs.length; inp.setAttribute('aria-expanded', !!sugs.length);
  u.innerHTML = sugs.map((x, i) => `<li role="option" id="s${i}" data-i="${i}">${x.r ? `<span><b>${esc(x.r.n)}</b></span><small>${esc(T(NAME[x.r.m]) + ' · ' + x.r.l)}</small>` : `<span>${esc(nm(x.n))}</span><small>${esc(kind(x))}</small>`}</li>`).join('');
}
function choose(x) {
  $('sug').hidden = true; const id = sugFor.id; sugFor.setAttribute('aria-expanded', false);
  if (id === 'q') { sugFor.value = x.r ? x.r.n : nm(x.n); x.r ? showRoute(x.route) : showStop(x); return; }
  if (id === 'place') { const k = sugFor.dataset.k; document.querySelector('#trip .box').append($('sug')); store.set(k, { n: x.n, p: x.p }); recents(); return goTo(k); }
  set(id, x); if (id === 'from' && !pick.to) $('to').focus(); else go();
}
function set(id, x) { pick[id] = x; $(id).value = nm(x.n); }
function combo(e) {
  const id = e.id;
  e.addEventListener('input', () => { if (id in pick) pick[id] = null; suggest(e); });
  e.addEventListener('focus', () => e.select());
  e.addEventListener('blur', () => setTimeout(() => { if (sugFor === e) $('sug').hidden = true; }, 180));
  e.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { if (!sugs.length) return; ev.preventDefault(); cur = (cur + (ev.key === 'ArrowDown' ? 1 : -1) + sugs.length) % sugs.length; [...$('sug').children].forEach((l, i) => l.setAttribute('aria-selected', i === cur)); e.setAttribute('aria-activedescendant', 's' + cur); }
    else if (ev.key === 'Escape') $('sug').hidden = true;
    else if (ev.key === 'Enter') { ev.preventDefault(); if (!G) return; const m = id === 'from' && e.value.match(/^(.+?)\s+(?:to|theke|থেকে|→|>)\s+(.+)$/i); if (m && cur < 0) { const a = look(m[1], 1)[0], b = look(m[2], 1)[0]; if (a && b) { set('from', a); set('to', b); $('sug').hidden = true; return go(); } } if (cur < 0) suggest(e); const x = sugs[Math.max(0, cur)]; if (x) choose(x); }
  });
}
for (const id of ['from', 'to', 'q']) combo($(id));
$('sug').addEventListener('pointerdown', ev => { const l = ev.target.closest('li'); if (l) { ev.preventDefault(); choose(sugs[l.dataset.i]); } });
$('swap').onclick = () => { const f = pick.from, t = pick.to; pick = { from: t, to: f }; const v = $('from').value; $('from').value = $('to').value; $('to').value = v; go(); };
for (const f of ['trip', 'findf']) $(f).addEventListener('submit', e => e.preventDefault());

$('modes').onclick = e => { const b = e.target.closest('button'); if (!b) return; const k = b.dataset.m, on = modes.includes(k); if (on && k !== 'g' && modes.replace('g', '').length === 1) return; modes = on ? modes.replace(k, '') : modes + k; b.setAttribute('aria-pressed', !on); store.set('modes', modes); go(); };
// Puts every fixed label into the chosen language, then redraws what is open.
function speak(l, quiet) {
  lang = l; document.documentElement.lang = l; $('lang').textContent = l === 'bn' ? 'English' : 'বাংলা'; $('lang').lang = l === 'bn' ? 'en' : 'bn';
  for (const e of document.querySelectorAll('[data-t]')) { e.dataset.en ??= e.innerHTML; const k = e.dataset.t || e.dataset.en; e.innerHTML = l === 'bn' ? BN.ui[k] || e.dataset.en : e.dataset.en; }
  for (const e of document.querySelectorAll('input[placeholder]')) { e.dataset.en ??= e.placeholder; e.placeholder = T(e.dataset.en); }
  $('modes').innerHTML = Object.entries(NAME).map(([k, v]) => `<button type="button" data-m="${k}" aria-pressed="${modes.includes(k)}">${ic(k)}${T(v)}</button>`).join('') + `<button type="button" data-m="g" aria-pressed="${modes.includes('g')}">${T('Government buses only')}</button>`;
  const d = $('day').value; $('day').innerHTML = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((d, i) => `<option value="${i}">${T(d)}</option>`).join(''); $('day').value = d || 0;
  if (quiet) return; store.set('lang', l); $('pop').hidden = true; ride = null; for (const id of ['from', 'to']) if (pick[id]) $(id).value = nm(pick[id].n);
  if (!$('gps').hidden) askGPS(true); if (guide) follow(); recents(); count(); dirty = true; if (res) draw(); else if (focusRoute !== null) showRoute(focusRoute); else if (near) me && showNear(); else if ($('findf').hidden === false) here && here.stops ? showStop(here) : $('tabF').onclick();
}
$('lang').onclick = () => speak(lang === 'bn' ? 'en' : 'bn');
$('when').onchange = () => { const w = $('when').value, at = w !== 'now', n = ist(); $('day').hidden = $('time').hidden = !at; if (at && !$('time').value) { const t = w === 'by' ? Math.ceil((n.t + 60) / 15) * 15 : n.t; $('day').value = (n.day + (t >= 1440)) % 7; $('time').value = String(Math.floor(t / 60) % 24).padStart(2, 0) + ':' + String(Math.floor(t % 60)).padStart(2, 0); } go(); };
$('day').onchange = $('time').onchange = () => go();
const clock = () => { if ($('when').value !== 'now' && $('time').value) { const [h, m] = $('time').value.split(':'); return { day: +$('day').value, t: h * 60 + +m }; } return ist(); };
function tab(f) { near = false; $('tabN').setAttribute('aria-selected', false); $('tabT').setAttribute('aria-selected', !f); $('tabF').setAttribute('aria-selected', f); $('trip').hidden = f; $('findf').hidden = !f; $('rec').hidden = f; }
let near = false;
$('tabN').onclick = () => { // stops within walking distance of where the phone is
  tab(true); near = true; $('tabF').setAttribute('aria-selected', false); $('tabN').setAttribute('aria-selected', true); $('findf').hidden = true; res = null; focusRoute = null; here = null;
  $('out').innerHTML = `<p class="note">${T('Finding you…')}</p>`; gpsOn(bad => { if (near) bad ? $('out').innerHTML = `<p class="note"><b>${T(bad)}</b></p>` : showNear(); });
};
function showNear() {
  const seen = new Map(); for (const [s, d] of G.near(me.p, 1.2)) { if (G.S[s].ap > 2 || G.wet(me.p, G.S[s].p)) continue; const x = items.find(x => x.stops && x.stops.includes(s)); if (x && !seen.has(x)) seen.set(x, d); }
  const c = ist(), l = [...seen].slice(0, 12);
  $('out').innerHTML = `<div class="sec"><h2>${T('Near you')}</h2><p>${T(l.length ? 'Closest stops first. Tap one for all its routes.' : 'No known stop within walking distance.')}</p></div>` + l.map(([x, d]) => {
    const rt = new Map(), next = []; for (const s of x.stops) for (const [pi, i] of G.S[s].at) { const p = G.P[pi]; if (i === p.q.length - 1) continue; if ('mrft'.includes(p.m)) { const b = X.board(p, i, c.t, c.day); if (b && b.dep < c.t + 60) next.push([b, p]); } else rt.set(p.r, G.R[p.r]); }
    next.sort((a, b) => a[0].dep - b[0].dep); const u = new Set(), N = next.filter(([, p]) => { const k = p.r + '>' + p.q.at(-1); return !u.has(k) && u.add(k); }).slice(0, 3), R = [...rt.values()];
    return `<button class="nr" data-s="${x.stops[0]}"><span class="top"><b>${esc(nm(x.n))}</b><span class="when">${T('walk {n} min', { n: num(Math.max(1, Math.round(X.walkMin(d)))) })}${x.ap > 1 ? ' · ' + T('approximate position') : ''}</span></span>${N.map(([b, p]) => `<span class="nx"><i class="plate" style="font-style:normal;--c:${color({ m: p.m, r: p.r })}">${esc(lab(G.R[p.r]))}</i> ${esc(sname(p.q.at(-1)))} <time>${b.h ? T('every {n} min', { n: num(Math.round(b.h)) }) : hm(b.dep)}</time></span>`).join('')}${R.length ? `<span>${R.slice(0, 9).map(r => `<i class="plate" style="font-style:normal;--c:var(--${r.m})">${esc(r.m === 'a' ? T('Auto') : r.n)}</i>`).join('')}${R.length > 9 ? `<i class="plate alt" style="font-style:normal">${T('+{n} more', { n: num(R.length - 9) })}</i>` : ''}</span>` : ''}</button>`; }).join('');
  view.gx = me.p[0]; view.gy = me.p[1]; view.gs = 300; ride = null; anim();
}
$('tabT').onclick = () => { tab(false); focusRoute = null; go(); }; $('tabF').onclick = () => { tab(true); $('out').innerHTML = `<p class="note">${T('Type a bus number to see its stops, or a stop to see what passes there.')}</p>${govList()}${fixPanel()}`; $('q').focus(); };
function govList() { const l = G.R.map((r, i) => [r, i]).filter(([r]) => r.gov).sort((a, b) => b[0].ok - a[0].ok || a[0].n.localeCompare(b[0].n, 'en', { numeric: true })); return `<details class="sec gov"><summary><h2>${T('Government buses')}</h2></summary><p>${T('{n} routes run by the state. The ones marked ✓ are on the official WBTC list.', { n: num(l.length) })}</p><ul class="sts">${l.map(([r, i]) => `<li><button data-r="${i}"><b>${esc(r.n)}</b>${r.ok ? ' ✓' : ''} <small>${esc(r.l)}</small></button></li>`).join('')}</ul></details>`; }

const ME = 'My location';
// ---------- trips
function go() {
  if (!G) return; focusRoute = null;
  for (const id of ['from', 'to']) if (!pick[id] && $(id).value.trim()) { const x = look($(id).value, 1)[0]; if (x) set(id, x); else { res = null; $('out').innerHTML = `<p class="note">${T('<b>No match for “{q}”.</b> Try a nearby landmark, or tap the place on the map.', { q: esc($(id).value) })}</p>`; return; } }
  if (!pick.from || !pick.to) return;
  const c = clock(), n0 = ist(), by = $('when').value === 'by' && $('time').value ? c.t : 0, soon = by && c.day === n0.day && by >= n0.t; let miss = false;
  if (by) { res = X.planBy(G, pick.from, pick.to, by, c.day, modes, soon ? n0.t - 1 : -1); if (soon && !res.list.length) { miss = true; c.t = n0.t; } }
  if (!by || miss) res = X.plan(G, pick.from, pick.to, c.t, c.day, modes);
  res.day = c.day; if (by) { if (miss) res.miss = by; else res.by = by; } if (!by) res.live = $('when').value === 'now'; res.made = Date.now();
  if (!res.list.length && !by) { const n = X.plan(G, pick.from, pick.to, 330, (c.day + 1) % 7, modes); if (n.list.length) res = Object.assign(n, { next: true, day: (c.day + 1) % 7 }); } res.from = pick.from; res.to = pick.to; res.t ??= c.t; open = 0;
  const key = x => ({ n: x.n, p: x.p }), r = { a: key(pick.from), b: key(pick.to) }, old = store.get('rec', []).filter(o => o.a.n !== r.a.n || o.b.n !== r.b.n); if (r.a.n !== ME && r.b.n !== ME) store.set('rec', [r, ...old].slice(0, 6)); recents(); draw(); fit();
}
const same = (o, r) => o.a.n === r.a.n && o.b.n === r.b.n;
function recents() { // Home, Work, starred trips, then recent ones; all kept on this phone only
  const saved = store.get('saved', []), now = res && { a: res.from, b: res.to }, l = store.get('rec', []).filter(r => !saved.some(s => same(s, r)) && !(now && same(r, now))), pl = (k, t) => { const p = store.get(k, null); return `<button class="${p ? 'pl' : 'pl off'}" data-p="${k}">${ic(k)}${T(p ? t : 'Set ' + t.toLowerCase())}</button>`; };
  $('rec').innerHTML = (installer ? `<button class="in" data-install="1">${T('Install app')}</button>` : '') + pl('home', 'Home') + pl('work', 'Work') + saved.map((o, i) => `<button class="st" data-s="${i}">★ ${esc(nm(o.a.n))} → ${esc(nm(o.b.n))}</button>`).join('') + l.slice(0, 5).map(o => `<button data-r="${esc(JSON.stringify([o.a, o.b]))}">${esc(nm(o.a.n))} → ${esc(nm(o.b.n))}</button>`).join('');
}
function goTo(k) { // "take me home": from where you are if the phone knows, otherwise from the other saved place
  const p = back(store.get(k, null)), other = store.get(k === 'home' ? 'work' : 'home', null); set('to', p); tab(false);
  const plain = () => { if (other && (!pick.from || pick.from.n === p.n || pick.from.n === ME)) set('from', back(other)); if (pick.from && pick.from.n !== p.n) go(); else { pick.from = null; $('from').value = ''; $('from').focus(); } };
  HOSTED ? locate(plain) : plain();
}
function askPlace(k) { // small form for choosing Home or Work
  const p = store.get(k, null), t = T(k === 'home' ? 'Where is home?' : 'Where is work?');
  $('out').innerHTML = `<div class="sec"><h2>${t}</h2><p>${T('Kept on this phone only.')}</p><div class="box ask"><div class="row"><input id="place" role="combobox" aria-expanded="false" aria-controls="sug" aria-label="${t}" placeholder="${T('Stop, area or landmark')}" value="${p ? esc(nm(p.n)) : ''}"></div></div><div class="act"><button class="alt" data-x="cancel">${T('Cancel')}</button>${p ? `<button class="alt" data-x="${k}">${T('Remove')}</button>` : ''}</div></div>`;
  const e = $('place'); e.dataset.k = k; combo(e); e.focus();
}
const star = () => { const f = cover(res.from), t = cover(res.to); if (!f || !t) return; const r = { a: { n: f.n, p: f.p }, b: { n: t.n, p: t.p } }, s = store.get('saved', []), on = s.some(o => same(o, r)); store.set('saved', on ? s.filter(o => !same(o, r)) : [...s, r].slice(-8)); recents(); draw(); };
const back = o => { const m = items.find(x => x.n === o.n && Math.hypot(x.p[0] - o.p[0], x.p[1] - o.p[1]) < .3); return m || { n: o.n, p: o.p }; };
$('rec').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.install) { const e = installer; installer = null; if (e) e.prompt(); return recents(); } if (b.dataset.p) return store.get(b.dataset.p, null) ? goTo(b.dataset.p) : askPlace(b.dataset.p); const [x, y] = b.dataset.r ? JSON.parse(b.dataset.r) : (o => [o.a, o.b])(store.get('saved', [])[b.dataset.s]); set('from', back(x)); set('to', back(y)); go(); };
$('out').addEventListener('click', e => { const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x; if (x === 'star') return star(); if (x === 'share') return share(b); if (x === 'start') return startTrip(); if (x === 'tour') return startTour(); if (x === 'again') return go(); if (x === 'cal') return calendar(); if (x === 'edit-home' || x === 'edit-work') return askPlace(x.slice(5)); if (x !== 'cancel') { store.set(x, null); recents(); } res ? draw() : go(); });
const ICON = { b: 'M3 6h17a1 1 0 0 1 1 1v10H3zM3 11h18M9 6v5M15 6v5', n: 'M4 8h11l5 4v5H4zM4 12h16M10 8v4', m: 'M5 20V10a7 6 0 0 1 14 0v10M5 14h14M9 17.500h.01M15 17.500h.01M5 20h14', r: 'M6 4h12v13H6zM6 10h12M12 4v6M9 13.500h.01M15 13.500h.01M8 17l-3 4M16 17l3 4', a: 'M4 17V9q0-3 3-3h6q3 0 5 5l2 1v5zM4 12h14M11 6v6', f: 'M3 14h18l-3 5H6zM7 14V9h9v5M11 9V5', t: 'M4 8h16v9H4zM4 12h16M9.500 8v4M14.500 8v4M12 8 9 4h6M6 20.500h12', w: 'M13 8l-2 6 3 2.500V21M10.500 15.500 8 21M8.500 12l1.500-3.500 3-.5 1.500 3 2.500 1M13.500 4h.01', home: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5', work: 'M4 8h16v11H4zM9 8V5h6v3M4 13h16' };
const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/>${{ b: [7.5, 16.5], n: [8, 16], a: [7.5, 16.5] }[k]?.map(x => `<circle cx="${x}" cy="17.500" r="2" fill="currentColor"/>`).join('') || ''}</svg>`;
const range = j => { const m = j.end - j.leave, z = slowest(j); return z > m ? span(m, z) : dur(m); };
const slowest = j => { const e = j.rides.reduce((a, l) => a + ('bna'.includes(l.m) ? l.arr - l.dep : 0), 0), m = j.end - j.leave; const z = e > 6 ? Math.ceil((m + e * (X.SLOW - 1)) / 5) * 5 : m; return res && res.by ? Math.max(m, Math.min(z, res.by - j.leave)) : z; }; // minutes if the roads are slow
const SORTS = { best: 'Best', fast: 'Fastest', few: 'Fewest changes', walk: 'Least walking', cheap: 'Cheapest' };
let sort = 'best', notices = [];
function ordered() { // the usual pick is a varied set; the others rank everything reasonable
  if (sort === 'best' || !res.all) return res.list; const late = j => res.by ? res.by - j.leave : j.end - res.t, f = { fast: late, few: j => j.rides.length * 1000 + late(j), walk: j => j.walk * 100 + late(j) / 10, cheap: j => (j.fare.sum + j.fare.auto * 15) * 100 + late(j) }[sort];
  return [...res.all].sort((a, b) => f(a) - f(b)).slice(0, 4);
}
const notice = r => notices.filter(n => n.line === r.n).map(n => `<p class="warn">${esc(n[lang] || n.en)}</p>`).join('');
function women(l, al) { // free travel on state-run buses for women who live in West Bengal, since June 2026
  if (!'bn'.includes(l.m)) return ''; const r = G.R[l.r]; if (r.gov) return `<p>${T('State-run bus: free for women residents of West Bengal. Carry photo ID.')}</p>`; const g = al.filter(x => x.gov).slice(0, 5); return g.length ? `<p>${T('Free for women on the state-run ones: {x}. Carry photo ID.', { x: esc(g.map(x => x.n).join(', ')) })}</p>` : ''; }
function draw() {
  const L = res.show = ordered(), o = [];
  if (res.list.length > 1) o.push(`<div class="srt" role="group" aria-label="${T('Sort')}">${Object.entries(SORTS).map(([k, v]) => `<button data-sort="${k}" aria-pressed="${k === sort}">${T(v)}</button>`).join('')}</div>`);
  const by = notices.filter(n => [res.from, res.to].some(x => (x.stops || []).some(s => G.S[s].at.some(([p]) => G.R[G.P[p].r].n === n.line)))); // a change on a line at either end matters even when another way is suggested
  told = new Set(by.map(n => n.line));
  for (const n of by) o.push(`<p class="note"><b>${T(n.line)}:</b> ${esc(n[lang] || n.en)}</p>`);
  if (res.foot) o.push(`<p class="note">${T('<b>Walk it: about {d}.</b>', { d: dur(res.foot) })}</p>`);
  if (res.next) o.push(`<p class="note">${T('<b>Nothing more tonight that we know of.</b> These are the first options tomorrow morning.')}</p>`);
  if (res.miss) o.push(`<p class="note">${T('<b>Too late to be there by {t}.</b> This is the soonest you can get there.', { t: hm(res.miss) })}</p>`);
  if (!L.length) o.push(`<p class="note">${T('<b>Nothing found for this time.</b> ')}${T(modes.includes('g') || modes.length < 7 ? 'Some transport types are switched off. Turn them on under Choose transport.' : 'Services may have stopped for the night. Try “Leave at” with a daytime time.')}</p>`);
  L.forEach((j, i) => {
    const f = j.fare, tot = j.end - j.leave;
    o.push(`<article class="opt${i === open ? ' on' : ''}"><button data-o="${i}" aria-expanded="${i === open}"><div class="top"><span class="dur">${range(j)}</span><span class="fare">${f.sum ? T('about ₹{n}', { n: num(f.sum) }) : ''}${f.auto ? T(f.sum ? ' + auto' : 'Auto fare') : ''}</span></div>
<div class="strip">${j.L.map(l => l.walk ? `<i class="w" style="flex:${l.walk / tot}" title="${T('Walk')}">${ic('w')}${l.walk >= 1.5 ? num(Math.round(l.walk)) : ''}</i>` : `<i style="--c:${color(l)};flex:${(l.arr - l.dep) / tot}">${ic(l.m)}<span>${esc(lab(G.R[l.r]).replace(/ (Line|লাইন)$/, ''))}</span></i>`).join('')}</div>
<div class="meta"><b>${T('{t} start', { t: hm(j.leave) })}</b><b>${T('there by {t}', { t: hm(j.leave + slowest(j)) })}</b><span>${T(j.rides.length === 1 ? 'no changes' : j.rides.length === 2 ? '1 change' : '{n} changes', { n: num(j.rides.length - 1) })}</span><span>${j.walk < 1 ? T('no walking') : T('walk {n} min', { n: num(Math.round(j.walk)) })}</span></div>
<div class="tag ${j.est ? 'est' : 'ok'}">${T(j.est ? (j.rides.some(l => 'mr'.includes(l.m)) ? 'Part timetable, part estimate' : 'Estimated, no published times') : 'From the timetable')}</div></button>${i === open ? steps(j) : ''}</article>`);
  });
  const sv = store.get('saved', []).some(s => same(s, { a: cover(res.from) || res.from, b: cover(res.to) || res.to })), ed = ['home', 'work'].filter(k => store.get(k, null));
  if (L.length) o.push(`<div class="act pad">${HOSTED ? `<button class="alt" data-x="share">${T('Share this trip')}</button>` : ''}${HOSTED && !res.live ? `<button class="alt" data-x="cal">${T('Add to calendar')}</button>` : ''}<button class="alt" data-x="star">${T(sv ? '★ Saved. Tap to remove' : '☆ Save this trip')}</button>${ed.map(k => `<button class="alt" data-x="edit-${k}">${T(k === 'home' ? 'Change home' : 'Change work')}</button>`).join('')}</div>`);
  $('out').innerHTML = o.join(''); tick();
}
let told = new Set(); // lines whose notice is already shown above the results
function steps(j) {
  const h = [];
  j.L.forEach((l, i) => {
    if (l.walk) { h.push(`<li class="w">${T('<b>Walk {d}</b> to {x}', { d: dur(l.walk), x: esc(l.to < 0 ? nm(res.to.n) : 'mr'.includes(G.S[l.to].m) ? T(G.S[l.to].m === 'm' ? '{x} metro' : '{x} station', { x: sname(l.to) }) : sname(l.to)) })}</li>`); return; }
    const r = G.R[l.r], q = G.P[l.pi].q, a = q[l.bi], b = q[l.ai], est = 'bna'.includes(l.m), al = X.also(G, l).filter(x => !modes.includes('g') || x.gov), n = l.ai - l.bi, ap = G.S[a].ap > 1;
    const plate = l.m === 'r' ? `<span class="plate" style="--c:${color(l)}">${ic('r')}${T('Train {n}', { n: esc(l.no) })}</span>` : `<button class="plate" data-r="${l.r}" style="--c:${color(l)}">${ic(l.m)}${esc(l.m === 'a' || l.m === 'f' || l.m === 't' ? T(NAME[l.m]) + ': ' + r.l : T(r.n))}</button>`;
    const freq = l.m === 'r' ? '' : l.m === 'm' || l.m === 'f' || l.m === 't' ? l.h ? T('Every {n} min or so. ', { n: num(Math.round(l.h)) }) : '' : T('No published times. ');
    h.push(`<li style="--c:${color(l)}"><time>${est ? '~' : ''}${hm(l.dep)}</time><b>${esc(sname(a))}</b><div>${plate}${al.slice(0, 7).map(x => `<button class="plate alt" data-r="${G.R.indexOf(x)}">${esc(x.n)}</button>`).join('')}${al.length > 7 ? `<span class="plate alt">${T('+{n} more', { n: num(al.length - 7) })}</span>` : ''}</div>
<p>${al.length ? T('Any of these will do. ') : ''}${freq}${T(n > 1 ? 'Towards {x}, {n} stops, {d}.' : 'Towards {x}, {n} stop, {d}.', { x: esc(sname(q[q.length - 1])), n: num(n), d: dur(l.arr - l.dep) })}</p>${more(l, i)}${lastNote(l)}${ap ? `<p class="warn">${T(G.S[a].near ? 'Stop position is approximate, shown near {x}. Ask locally for the exact spot.' : 'Stop position is approximate and can be half a kilometre out. Ask locally for the exact spot.', { x: esc(nm(G.S[a].near)) })}</p>${HOSTED ? `<p><button class="plate alt" data-at="${a}">${T('I am at this stop now')}</button></p>` : ''}` : ''}${via(l.pi, l.bi, l.ai)}${'bn'.includes(l.m) ? `<p>${T(r.ok ? 'Listed by WBTC.' : 'Route from a community list, not confirmed by WBTC.')}</p>` : ''}${women(l, al)}${told.has(r.n) ? '' : notice(r)}</li>`);
    const nx = j.L[i + 1]; if (nx && nx.walk) h.push(`<li style="--c:${color(l)}"><time>${est ? '~' : ''}${hm(l.arr)}</time>${T('<b>Get off at {x}</b>', { x: esc(sname(b)) })}</li>`);
  });
  h.push(`<li><time>~${hm(j.end)}</time><b>${esc(nm(res.to.n))}</b></li>`); return `${HOSTED && !res.next ? `<div class="act pad st"><button class="go" data-x="start">${T('Start trip')}<small id="cd" data-t="${j.leave}"></small></button><button class="alt see" data-x="tour">${T('Watch in 3D')}</button></div>` : ''}<ol class="steps">${h.join('')}</ol>${HOSTED ? `<p class="note"><a href="${esc(report(j))}" target="_blank" rel="noopener">${T('Report a mistake in this trip')}</a></p>` : ''}`;
}
// The trains after the one shown, to switch to with a tap.
function more(l, i) {
  if (!'mr'.includes(l.m) || l.h) return ''; const v = X.trains(G, l, res.day), k = v.findIndex(x => x.no === l.no && x.dep === l.dep), now = res.live ? ist().t : -1, near = v.slice(Math.max(0, k - 1), k + 4).filter(x => x.dep !== l.dep && x.dep > now); if (!near.length) return '';
  return `<p class="also">${T('Other trains:')} ${near.map(x => `<button class="plate alt" data-leg="${i}" data-dep="${x.dep}" aria-label="${T('Train at {t}', { t: hm(x.dep) })}">${hm(x.dep)}</button>`).join('')}</p>`;
}
function swapTrain(k, dep) { const L = res.show, j = L[open], l = X.trains(G, j.L[k], res.day).find(x => x.dep === dep), n = l && X.retime(G, j, k, l, res.day); if (!n || (res.live && n.leave < ist().t - 1)) return say('That train does not fit with the rest of this trip.'); for (const a of [res.list, res.all]) { const i = a ? a.indexOf(j) : -1; if (i >= 0) a[i] = n; } draw(); open = Math.max(0, res.show.indexOf(n)); draw(); dirty = true; }
// "Leave in 6 min", kept up to date while the trip is on screen
function tick() {
  const c = $('cd'); if (!c || !res || !res.live) return; const d = +c.dataset.t - ist().t;
  if (d < -3 || Date.now() - res.made > 12 * 36e5) { c.textContent = T('Too late for this one. Tap to update.'); c.parentNode.dataset.x = 'again'; c.parentNode.firstChild.textContent = T('Update times'); return; }
  c.textContent = d < 1 ? T('Time to leave now') : T('Leave in {d}', { d: dur(d) });
}
setInterval(tick, 10000);
// Back on this screen after a while: the old times are no use, so look again.
document.addEventListener('visibilitychange', () => { if (!document.hidden && res && res.live && !guide && !tour && !fix && focusRoute === null && $('trip').hidden === false && $('out').querySelector('.opt') && Date.now() - res.made > 180000) go(); });
// A calendar entry reminds you even when the app is closed. The app has no server, so it cannot send alerts itself.
function calendar() {
  const j = (res.show || res.list)[Math.max(0, open)], n = ist(), add = (res.day - n.day + 7) % 7 || (j.leave < n.t ? 7 : 0), mid = Math.floor((Date.now() + 330 * 6e4) / 864e5) * 864e5 - 330 * 6e4 + add * 864e5, z = m => new Date(mid + Math.round(m) * 6e4).toISOString().replace(/[-:]|\.\d+/g, '');
  const a = z(j.leave), b = z(j.leave + slowest(j)), A = cover(res.from) || { n: '' }, title = `${T('Leave for {x}', { x: nm(res.to.n) })}`, text = j.rides.map(l => `${hm(l.dep)} ${lab(G.R[l.r])}${l.no ? ' ' + l.no : ''}: ${sname(G.P[l.pi].q[l.bi])} → ${sname(G.P[l.pi].q[l.ai])}`).join('\n');
  if (/Android/.test(navigator.userAgent)) return open_('https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: title, dates: a + '/' + b, details: text, location: nm(A.n) }));
  const e = s => s.replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n'), f = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Jabo Kolkata//EN', 'BEGIN:VEVENT', 'UID:' + a + '-' + Math.random().toString(36).slice(2) + '@jabo-kolkata', 'DTSTAMP:' + z(n.t), 'DTSTART:' + a, 'DTEND:' + b, 'SUMMARY:' + e(title), 'DESCRIPTION:' + e(text), 'LOCATION:' + e(nm(A.n)), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + e(title), 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([f], { type: 'text/calendar' })); l.download = 'jabo-trip.ics'; l.click(); setTimeout(() => URL.revokeObjectURL(l.href), 9000);
}
const open_ = u => window.open(u, '_blank', 'noopener');
function lastNote(l) { if (!'mr'.includes(l.m)) return ''; const t = X.last(G, l, res.day); return t >= l.dep - 1 && t - l.dep < 75 ? `<p class="warn">${T('Last one from here today: {t}', { t: hm(t) })}</p>` : ''; }
// A link to a trip. A phone's own position is never shared: the nearest known stop stands in for it.
const cover = x => { if (x.n !== ME) return x; const n = G.near(x.p, 5).find(([s]) => G.S[s].ap < 2); return n ? { n: G.S[n[0]].n, p: G.S[n[0]].p } : null; };
const linkTo = (a, b) => { const f = x => { const [lo, la] = ll(x.p); return `${x.n}@${la.toFixed(5)},${lo.toFixed(5)}`; }; return location.origin + location.pathname + '#' + new URLSearchParams({ from: f(a), to: f(b) }); };
function fromLink() { const q = new URLSearchParams(location.hash.slice(1)), g = k => { const m = (q.get(k) || '').match(/^(.{1,80})@(-?[\d.]+),(-?[\d.]+)$/); if (!m) return null; const p = X.xy(+m[2], +m[3]); return p.every(Number.isFinite) && Math.hypot(...p) < 300 ? { n: m[1], p } : null; }, a = g('from'), b = g('to'); return a && b ? [a, b] : null; }
async function share(btn) {
  const a = cover(res.from), b = cover(res.to), j = (res.show || res.list)[Math.max(0, open)]; if (!a || !b) return;
  const text = `${nm(a.n)} → ${nm(b.n)}: ${range(j)}\n` + j.rides.map(l => `${lab(G.R[l.r])}${l.no ? ' ' + l.no : ''}: ${sname(G.P[l.pi].q[l.bi])} → ${sname(G.P[l.pi].q[l.ai])}`).join('\n'), url = linkTo(a, b);
  try { if (navigator.share) await navigator.share({ title: 'Jabo Kolkata', text, url }); else { await navigator.clipboard.writeText(text + '\n' + url); btn.textContent = T('Copied'); } } catch { /* closed without sharing */ }
}
let installer = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installer = e; if (G) recents(); }); addEventListener('appinstalled', () => { installer = null; recents(); });
function report(j) { // opens a prefilled GitHub issue; a phone's exact position is never included
  const t = `${res.from.n} to ${res.to.n}`, b = `Trip: ${t}\nSuggested: ${j.rides.map(l => `${NAME[l.m]} ${G.R[l.r].n} from ${G.S[G.P[l.pi].q[l.bi]].n} to ${G.S[G.P[l.pi].q[l.ai]].n}`).join(', then ')}\n\nWhat is wrong, and what should it be?\n`;
  return `${REPO}/issues/new?title=${encodeURIComponent('Wrong trip: ' + t)}&body=${encodeURIComponent(b)}`;
}
$('out').onclick = e => {
  const now = e.target.closest('[data-at]'); if (now) return atStop(+now.dataset.at, now);
  const tr = e.target.closest('[data-leg]'); if (tr) return swapTrain(+tr.dataset.leg, +tr.dataset.dep);
  const so = e.target.closest('[data-sort]'); if (so) { sort = so.dataset.sort; open = 0; draw(); fit(); return; }
  const r = e.target.closest('[data-r]'), o = e.target.closest('[data-o]'), s = e.target.closest('[data-s]'), a = e.target.closest('[data-end]');
  if (r) showRoute(+r.dataset.r); else if (o) { const i = +o.dataset.o; open = open === i ? -1 : i; draw(); if (open >= 0) fit(); }
  else if (s) { const i = +s.dataset.s; showStop(items.find(x => x.stops && x.stops.includes(i))); } else if (a) { set(a.dataset.end, here); tab(false); pick.from && pick.to ? go() : $(pick.from ? 'to' : 'from').focus(); }
};
let here = null; const ends = () => `<div class="act"><button data-end="from">${T('From here')}</button><button data-end="to">${T('To here')}</button></div>`;

function showRoute(i) {
  const r = G.R[i], ps = G.P.filter(p => p.r === i); focusRoute = i; res = null; tab(true); $('q').value = r.m === 'r' ? '' : r.n; const p = ps[0], q = p.q, end = q.length - 1;
  $('out').innerHTML = `<div class="sec"><h2>${esc(r.m === 'b' || r.m === 'n' ? T(NAME[r.m]) + ' ' + r.n : T(r.n))}</h2><p>${T('{a} to {b}', { a: esc(sname(q[0])), b: esc(sname(q[end])) })}${lang === 'bn' ? '।' : '.'} ${'bn'.includes(r.m) ? T(r.ok ? 'Listed by WBTC.' : 'Route from a community list, not confirmed by WBTC.') + ' ' + T('No published times. ') : ''}${r.gov ? ' ' + T('Government-run bus.') : ''}</p>${via(G.P.findIndex(p => p.r === i), 0, end)}<ul class="sts">${q.map(s => `<li><button data-s="${s}">${esc(sname(s))}${G.S[s].ap > 1 ? ` <small>${T('approximate position')}</small>` : ''}</button></li>`).join('')}</ul></div>`;
  fitPts(q.filter(s => G.S[s].ap < 3).map(s => G.S[s].p)); $('side').scrollTop = 0;
}
function showStop(x) {
  if (!x) return; here = x; focusRoute = null; res = null; tab(true); $('q').value = nm(x.n); const c = ist(), dep = [], rt = new Map();
  for (const s of x.stops) for (const [pi, i] of G.S[s].at) { const p = G.P[pi], r = G.R[p.r]; if (i === p.q.length - 1) continue; if ('mrft'.includes(p.m)) { const b = X.board(p, i, c.t, c.day); if (b && b.dep < c.t + 180) dep.push({ b, p, r }); } else rt.set(p.r, r); }
  const seen = new Set(), D = dep.sort((a, b) => a.b.dep - b.b.dep).filter(d => { const k = d.p.r + sname(d.p.q.at(-1)); return !seen.has(k) && seen.add(k); }).slice(0, 12);
  $('out').innerHTML = `<div class="sec"><h2>${esc(nm(x.n))}</h2><p>${esc(kind(x))}${x.near ? ', ' + T('shown near {x}', { x: esc(nm(x.near)) }) : ''}</p>${ends()}${HOSTED && x.m.includes('b') ? `<div class="act">${x.ap > 1 ? `<button class="alt" data-at="${x.stops.filter(s => G.S[s].m === 'b').sort((a, b) => G.S[b].ap - G.S[a].ap)[0]}">${T('I am at this stop now')}</button>` : ''}<button class="alt" data-fix="one" data-stop="${x.stops.filter(s => G.S[s].m === 'b').sort((a, b) => G.S[b].ap - G.S[a].ap)[0]}">${T(x.ap > 1 ? 'I know where this stop is' : 'This bus stop is in the wrong place')}</button></div>` : ''}${D.length ? `<b>${T('Next departures')}</b>` + D.map(({ b, p, r }) => `<div class="dep"><i class="plate" style="font-style:normal;--c:${color({ m: r.m, r: p.r })}">${esc(lab(r))}</i><span>${esc(sname(p.q.at(-1)))}</span><time>${b.h ? T('every {n} min', { n: num(Math.round(b.h)) }) : hm(b.dep)}</time></div>`).join('') : ''}${rt.size ? `<p style="margin-top:14px"><b>${T('{n} bus and auto routes pass here', { n: num(rt.size) })}</b></p><div>${[...rt].map(([i, r]) => `<button class="plate${r.m === 'a' ? ' alt' : ''}" style="--c:var(--${r.m})" data-r="${i}">${esc(r.m === 'a' ? r.l : r.n)}</button>`).join('')}</div>` : ''}</div>`;
  view.gx = x.p[0]; view.gy = x.p[1]; view.gs = Math.max(view.s, 70); anim(); $('side').scrollTop = 0;
}

// ---------- map: everything drawn here comes from the dataset, no tile server
const cv = $('map'), cx = cv.getContext('2d'); let W = 1, H = 1, tilt = 1, col = {}, areas = [], shapes = new Map(), lines = [], veh = [], ride = null, dirty = true;
const TILT = .9, view = { x: 0, y: 0, s: 34, a: TILT, b: 0, gx: 0, gy: 0, gs: 34, ga: TILT, gb: 0 }; // centre in km, pixels per km, tilt and turn in radians; g* is where the camera is gliding to
function css() { const p = document.createElement('i'); document.body.append(p); for (const k of ['land', 'water', 'ink', 'mute', 'bg', 'b', 'n', 'm', 'r', 'a', 'f', 't', 'line']) { p.style.color = `var(--${k})`; col[k] = getComputedStyle(p).color; } p.remove(); dirty = true; if (typeof themeGL === 'function') themeGL(); }
new MutationObserver(css).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] }); matchMedia('(prefers-color-scheme:dark)').addEventListener('change', css);
const A = () => view.a; // with D = 1.5 H below this is the same camera MapLibre uses, so both layers line up
let cb = NaN, C1 = 1, S1 = 0, ca = NaN, C2 = 1, S2 = 0; // sines and cosines of the current turn and tilt, worked out once per change
const aim = () => { if (view.b !== cb) { cb = view.b; C1 = Math.cos(cb); S1 = Math.sin(cb); } if (view.a !== ca) { ca = view.a; C2 = Math.cos(ca); S2 = Math.sin(ca); } };
const turn = (x, y) => { aim(); return [x * C1 - y * S1, x * S1 + y * C1]; }; // map directions to screen directions
function pj(p) { aim(); const i = p[0] - view.x, j = p[1] - view.y, y = (i * S1 + j * C1) * view.s, D = H * 1.5, den = D + y * S2; if (den < D * .28) return null; const f = D / den; return [W / 2 + (i * C1 - j * S1) * view.s * f, H / 2 - y * C2 * f, f]; }
function un(sx, sy) { const a = A(), D = H * 1.5, v = H / 2 - sy, y = v * D / (D * Math.cos(a) - v * Math.sin(a)), f = D / (D + y * Math.sin(a)), i = (sx - W / 2) / f / view.s, j = y / view.s, c = Math.cos(view.b), s = Math.sin(view.b); return [view.x + i * c + j * s, view.y - i * s + j * c]; }
const settle = () => { if (!run) { view.gx = view.x; view.gy = view.y; view.gs = view.s; view.ga = view.a; view.gb = view.b; } }; // keeps any glide already under way
const wrap = d => Math.atan2(Math.sin(d), Math.cos(d));
function path(pts) { let on = false; for (const p of pts) { const q = pj(p); if (!q) { on = false; continue; } on ? cx.lineTo(q[0], q[1]) : cx.moveTo(q[0], q[1]); on = true; } }
const vis = b => { const m = Math.max(W, H) / view.s * (tilt ? 2.4 : .8); return b[0] < view.x + m && b[2] > view.x - m && b[1] < view.y + m && b[3] > view.y - m; };
const bb = p => [Math.min(...p.map(a => a[0])), Math.min(...p.map(a => a[1])), Math.max(...p.map(a => a[0])), Math.max(...p.map(a => a[1]))];
const pairs = v => { const o = []; for (let i = 0; i < v.length; i += 2) o.push(X.xy(v[i], v[i + 1])); return o; };
const seg = (i, j) => { const k = Math.min(i, j) + '-' + Math.max(i, j), kk = i + '>' + j; let s = shapes.get(kk); if (!s) { let p = G.sh[k] ? pairs(G.sh[k]) : [G.S[i].p, G.S[j].p]; if (G.sh[k] && i > j) p = p.reverse(); const d = [0]; for (let n = 1; n < p.length; n++) d.push(d[n - 1] + G.D(p[n - 1], p[n])); s = { p, d }; shapes.set(kk, s); } return s; };
const along = (s, t) => { return at(s, s.d.at(-1) * t); };
const at = (s, L) => { let i = 1; while (i < s.d.length - 1 && s.d[i] < L) i++; const a = s.p[i - 1], b = s.p[i], u = (L - s.d[i - 1]) / (s.d[i] - s.d[i - 1] || 1); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0])]; };
const legPts = l => { const rd = roadPts(l.pi, l.bi, l.ai); if (rd) return rd; const q = G.P[l.pi].q, o = []; for (let i = l.bi; i < l.ai; i++) o.push(...seg(q[i], q[i + 1]).p); return o; };

// ---------- real roads for the bus or auto being looked at, from the free FOSSGIS routing server.
// Its rules: at most one request a second, no bulk use, credit on the map. So only what is on screen is asked for, and answers are kept.
const roads = new Map(Object.entries(store.get('roads2', {}))), asking = new Set(); let roadQ = Promise.resolve(), roadShown = false;
function decode(s) { const o = []; let i = 0, a = 0, b = 0; const n = () => { let r = 0, h = 0, c; do { c = s.charCodeAt(i++) - 63; r |= (c & 31) << h; h += 5; } while (c > 31); return r & 1 ? ~(r >> 1) : r >> 1; }; while (i < s.length) { a += n(); b += n(); o.push([a / 1e5, b / 1e5]); } return o; }
function thin(p, e) { if (p.length < 3) return p; const [a, b] = [p[0], p.at(-1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let m = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const d = L < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / L; if (d > m) { m = d; k = i; } } return m < e ? [a, b] : [...thin(p.slice(0, k + 1), e).slice(0, -1), ...thin(p.slice(k), e)]; }
function roadPts(pi, bi, ai) {
  const p = G.P[pi]; if (!HOSTED || !'bna'.includes(p.m)) return null;
  const q = p.q.slice(bi, ai + 1), v = q.filter((s, i) => G.S[s].ap < 2 && s !== q[i - 1]); if (v.length < 2) return null;
  const key = v.map(s => G.S[s].la + ',' + G.S[s].lo).join(';'), hit = roads.get(key);
  if (hit) { const o = hit.p.map(c => X.xy(...c)); if (q[0] !== v[0]) o.unshift(G.S[q[0]].p); if (q.at(-1) !== v.at(-1)) o.push(G.S[q.at(-1)].p); roadShown = true; return o; }
  if (!asking.has(key)) { asking.add(key); roadQ = roadQ.then(() => askRoad(key, v)).then(() => new Promise(r => setTimeout(r, 1200))); }
  return null;
}
// Names of the roads a bus ride follows, from the same answer as the road line. The bus company does not publish them, so they are "likely".
const roadKey = (pi, bi, ai) => { const q = G.P[pi].q.slice(bi, ai + 1), v = q.filter((s, i) => G.S[s].ap < 2 && s !== q[i - 1]); return HOSTED && 'bna'.includes(G.P[pi].m) && v.length > 1 ? v.map(s => G.S[s].la + ',' + G.S[s].lo).join(';') : ''; };
const viaText = (key, on) => { const r = roads.get(key); return r ? (on && r.w ? T('The stop is on {x}. ', { x: `<b>${esc(r.w)}</b>` }) : '') + (r.v.length ? T('Likely roads: {x}.', { x: esc(r.v.join(', ')) }) : '') : ''; };
const via = (pi, bi, ai) => { const k = roadKey(pi, bi, ai), on = k && G.S[G.P[pi].q[bi]].ap === 0 ? 1 : ''; return k ? `<p data-road="${k}" data-on="${on}">${viaText(k, on)}</p>` : ''; };
async function askRoad(key, v) {
  if (!wanted(key)) { asking.delete(key); return; } // the person has moved on
  try {
    const r = await fetch('https://routing.openstreetmap.de/routed-car/route/v1/driving/' + v.map(s => G.S[s].lo + ',' + G.S[s].la).join(';') + '?overview=full&geometries=polyline&steps=true&continue_straight=false', { signal: AbortSignal.timeout(12000) }), J = await r.json(), j = J.routes[0];
    const pts = decode(j.geometry), cut = [], o = []; let d = 0, k = 0, goal = 0, at = 0;
    for (const l of j.legs) { goal += l.distance / 1000; const s = k; while (k < pts.length - 1 && d < goal - .004) { d += G.D(X.xy(...pts[k]), X.xy(...pts[k + 1])); k++; } cut.push(pts.slice(s, k + 1)); }
    // A car sent the long way round a one-way street is not what the bus does: keep those hops straight.
    j.legs.forEach((l, i) => { const a = G.S[v[i]], b = G.S[v[i + 1]], s = G.D(a.p, b.p), km = l.distance / 1000; o.push(...(km > s * 2.6 && km > s + .7 ? [[a.la, a.lo], [b.la, b.lo]] : cut[i])); });
    const c = []; for (const p of o) { const n = c.length, e = (x, y) => x[0] === y[0] && x[1] === y[1]; if (n && e(c[n - 1], p)) continue; if (n > 1 && e(c[n - 2], p)) { c.pop(); continue; } c.push(p); } // drop out-and-back spurs
    const via = []; for (const l of j.legs) for (const s of l.steps) if (s.name) { const n = X.skel(s.name).slice(0, 6) + s.name.split(' ').pop(), /* one road, two spellings */ e = via.find(x => x[2] === n); e ? e[1] += s.distance : via.push([s.name, s.distance, n]); }
    const w = J.waypoints[0], long = [...via].sort((a, b) => b[1] - a[1]).filter(x => x[1] > 350).slice(0, 6);
    roads.set(key, { p: thin(c, .00007).map(p => [+p[0].toFixed(5), +p[1].toFixed(5)]), v: via.filter(x => long.includes(x)).map(x => x[0]), w: w && w.name && w.distance < 40 && G.S[v[0]].ap === 0 ? w.name : '' }); if (roads.size > 40) roads.delete(roads.keys().next().value); store.set('roads2', Object.fromEntries(roads)); dirty = true; document.querySelectorAll('[data-road]').forEach(e => { if (e.dataset.road === key) e.innerHTML = viaText(key, e.dataset.on); });
  } catch { /* no network or a busy server: straight lines stay */ }
}
function wanted(key) { const has = (pi, a, b) => { const q = G.P[pi].q.slice(a, b + 1); return key === q.filter((s, i) => G.S[s].ap < 2 && s !== q[i - 1]).map(s => G.S[s].la + ',' + G.S[s].lo).join(';'); }; if (focusRoute !== null) { const pi = G.P.findIndex(p => p.r === focusRoute); return has(pi, 0, G.P[pi].q.length - 1); } const j = res && (res.show || res.list)[open]; return !!j && j.rides.some(l => has(l.pi, l.bi, l.ai)); }

function where(p, c, base, t) { const e = t - base; if (e < 0 || e > c.at(-1)) return null; let i = 1; while (i < c.length - 1 && c[i] < e) i++; const u = Math.min(1, Math.max(0, (e - c[i - 1]) / ((c[i] - c[i - 1]) || 1))); const g = seg(p.q[i - 1], p.q[i]); return [along(g, u), i, g, g.d.at(-1) * u]; }
function vehicles() { // where each scheduled train, metro, ferry and tram should be right now
  const n = ist(), o = []; if (!G) return;
  G.P.forEach((p, pi) => {
    if ('bna'.includes(p.m)) return;
    if (p.t) for (const tr of p.t) { if (!(tr[1] >> n.day & 1)) continue; const w = where(p, p.c[tr[2]], tr[0], n.t); if (w) o.push({ id: tr[3] || pi + '-' + tr[0], pi, m: p.m, at: w[0], i: w[1], g: w[2], L: w[3], base: tr[0], c: p.c[tr[2]], no: tr[3] }); }
    else p.w.forEach((w, wi) => { if (!(w[0] >> n.day & 1)) return; const first = Math.max(0, Math.ceil((n.t - p.c.at(-1) - w[1]) / w[3])); for (let k = first; w[1] + k * w[3] <= Math.min(n.t, w[2]); k++) { const base = w[1] + k * w[3], a = where(p, p.c, base, n.t); if (a) o.push({ id: pi + '-' + wi + '-' + k, pi, m: p.m, at: a[0], i: a[1], g: a[2], L: a[3], base, c: p.c }); } });
  }); veh = o;
}
const vcol = v => v.m === 'm' ? LINE[G.R[G.P[v.pi].r].n.split(' ')[0]] : col[v.m];
const STOPS = 150; // bus stops show from this zoom on
const widths = new Map(); document.fonts && document.fonts.addEventListener && document.fonts.addEventListener('loadingdone', () => { widths.clear(); dirty = true; });
let taken = [], named = [];
let queue = []; const text = (...a) => queue.push(a);
function put(s, x, y, c, f, halo = true) { cx.font = f; const wk = f + s, w = widths.get(wk) || (widths.set(wk, cx.measureText(s).width), widths.get(wk)), b = [x - w / 2 - 3, y - 9, x + w / 2 + 3, y + 9]; if (named.some(n => n[0] === s && Math.hypot(n[1] - x, n[2] - y) < 110)) return false; if (taken.some(t => t[0] < b[2] && t[2] > b[0] && t[1] < b[3] && t[3] > b[1])) return false; taken.push(b); named.push([s, x, y]); cx.textAlign = 'center'; cx.textBaseline = 'middle'; if (halo) { cx.strokeStyle = col.land; cx.lineWidth = 4; cx.lineJoin = 'round'; cx.strokeText(s, x, y); } cx.fillStyle = c; cx.fillText(s, x, y); return true; }
const F = '"Anek Latin","Anek Bangla",sans-serif', on = q => q && q[0] > -40 && q[0] < W + 40 && q[1] > -20 && q[1] < H + 20;
let isDarkNow = false;
function render() { isDarkNow = isDark();
  if (!G || W < 2) return; roadShown = false; queue = []; named = []; taken = [[0, 0, 250, 66], [W - 74, 0, W, 240]]; const base = streets && glOn; $('gl').hidden = !base;
  if (base) { cx.clearRect(0, 0, W, H); syncGL(); } else { cx.fillStyle = col.land; cx.fillRect(0, 0, W, H); } cx.lineCap = cx.lineJoin = 'round';
  const flat = streets && glFail && !tilt; if (flat) view.b = view.gb = 0; if (flat) tiles();
  if (!base && !flat) { cx.strokeStyle = col.water; cx.lineWidth = Math.max(4, view.s * .55); cx.beginPath(); G.river.forEach(r => path(r)); cx.stroke();
  cx.lineWidth = Math.max(1, view.s * .035); cx.beginPath(); G.canal.forEach(r => path(r)); cx.stroke(); }
  const busy = (res && (res.show || res.list)[open]) || focusRoute !== null; cx.globalAlpha = busy ? .4 : 1;
  cx.strokeStyle = col.r; cx.lineWidth = base ? 2.2 : 1.6; cx.beginPath(); lines.forEach(l => { if (l.m === 'r' && vis(l.b)) path(l.p); }); cx.stroke();
  for (const l of lines) if (l.m === 'm' && vis(l.b)) { cx.strokeStyle = l.c; cx.lineWidth = Math.min(7, 2.5 + view.s / 28); cx.beginPath(); path(l.p); cx.stroke(); }
  if (view.s > STOPS && !tour) for (const s of G.S) if (s.at.length && s.ap < 3 && 'bat'.includes(s.m)) { const q = pj(s.p); if (!on(q)) continue; cx.beginPath(); cx.arc(q[0], q[1], 3.5 * Math.min(1.3, q[2]), 0, 7); s.ap > 1 ? (cx.strokeStyle = col.b, cx.lineWidth = 1.2, cx.stroke()) : (cx.fillStyle = col.b, cx.fill()); }
  cx.globalAlpha = 1;
  if (focusRoute !== null) { const p = G.P.find(p => p.r === focusRoute); cx.strokeStyle = p.m === 'm' ? LINE[G.R[p.r].n.split(' ')[0]] : col[p.m]; cx.lineWidth = 5; cx.beginPath(); { const rd = roadPts(G.P.indexOf(p), 0, p.q.length - 1); if (rd) path(rd); else for (let i = 1; i < p.q.length; i++) path(seg(p.q[i - 1], p.q[i]).p); } cx.stroke(); for (const s of p.q) dot(G.S[s].p, 4.5, cx.strokeStyle, G.S[s].ap > 1); }
  const j = res && (res.show || res.list)[open];
  if (j) {
    let last = res.from.p;
    for (const l of j.L) {
      if (l.walk) { const e = l.to < 0 ? res.to.p : G.S[l.to].p; cx.setLineDash([1, 9]); cx.strokeStyle = col.ink; cx.lineWidth = 4; cx.beginPath(); path([last, e]); cx.stroke(); cx.setLineDash([]); last = e; continue; }
      const c = l.m === 'm' ? LINE[G.R[l.r].n.split(' ')[0]] : col[l.m], pts = legPts(l), w = Math.min(9, 5.5 + view.s / 110); cx.save(); cx.translate(0, 3.5); cx.strokeStyle = '#0b1a2230'; cx.lineWidth = w + 7; cx.beginPath(); path(pts); cx.stroke(); cx.restore(); cx.strokeStyle = isDark() ? '#0d1114' : '#fff'; cx.lineWidth = w + 5; cx.beginPath(); path(pts); cx.stroke(); cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); path(pts); cx.stroke(); last = G.S[G.P[l.pi].q[l.ai]].p; dot(pts[0], 6, c); dot(last, 6, c);
    }
    for (const l of j.rides) for (const i of [l.bi, l.ai]) { const s = G.S[G.P[l.pi].q[i]], q = pj(s.p); if (on(q)) text(nm(s.n), q[0], q[1] + 17, col.ink, '600 14px ' + F); }
  } else if (here && $('tabF').getAttribute('aria-selected') === 'true' && focusRoute === null) pin(here, '');
  for (const s of G.S) if (s.m === 'm' && view.s > 26) { const q = pj(s.p); if (!on(q)) continue; if (!busy) dot(s.p, 3.6, col.ink); if (view.s > 48) text(nm(s.n), q[0], q[1] - 13, col.ink, '600 13px ' + F); }
  if (!flat) for (const a of areas) { if (a.r > view.s) break; if (base && view.s > 420) break; const q = pj(a.p); if (on(q) && q[2] > .55) text(nm(a.n), q[0], q[1], col.mute, (a.big ? '700 16px ' : '400 14px ') + F); }
  if (view.s > 60) for (const s of G.S) if (s.m === 'r') { const q = pj(s.p); if (on(q)) { dot(s.p, 3, col.r); text(nm(s.n), q[0], q[1] + 13, col.ink, '400 13px ' + F); } }
  if (fix && fix.q[fix.i] !== undefined) { // where the neighbours are, so the right spot is easier to see
    const s = fix.q[fix.i], seen = new Set(); cx.strokeStyle = col.b; for (const [pi, i] of G.S[s].at) for (const j of [G.P[pi].q[i - 1], G.P[pi].q[i + 1]]) if (j !== undefined && !seen.has(j) && G.S[j].ap < 2) { seen.add(j); dot(G.S[j].p, 6, col.b); const q = pj(G.S[j].p); if (on(q)) text(sname(j), q[0], q[1] + 17, col.ink, '600 14px ' + F); }
  }
  if (view.a > .25) { const g = cx.createLinearGradient(0, 0, 0, H * .3), k = Math.min(1, (view.a - .25) * 1.6); g.addColorStop(0, isDark() ? `rgba(26,31,36,${.85 * k})` : `rgba(227,236,236,${.85 * k})`); g.addColorStop(1, isDark() ? 'rgba(26,31,36,0)' : 'rgba(227,236,236,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H * .3); } // haze, so the distance falls away
  const deep = o => turn(o.at[0] - view.x, o.at[1] - view.y)[1], mine = tour && tour.car, paint = [...(view.a > .2 && view.s > 24 ? LM : []), ...(fix || tour ? [] : veh), ...(mine ? [mine] : [])].map(o => [deep(o), o]).sort((a, b) => b[0] - a[0]); // far things first
  for (const [, o] of paint) o.parts ? landmark(o) : body(o);
  if (j) { pin(res.from, 'A'); pin(res.to, 'B'); }
  drawMe();
  queue.forEach(a => put(...a)); if (!flat) drawSpots(!!j || focusRoute !== null); $('osm').hidden = !(base || flat || roadShown); $('osmr').hidden = !roadShown; $('osmv').hidden = !base;

}
// Base map: MapLibre with OpenFreeMap vector tiles (streets, water, parks, 3D buildings). It sits under this canvas and
// follows the same camera. Without network or WebGL the drawn map above is used, or plain OSM tiles when flat.
let gl = null, glOn = false, glFail = false, glDark = null;
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === 'dark' : matchMedia('(prefers-color-scheme:dark)').matches; };
// The map is laid out at twice the size and shrunk by half: the same number of pixels, but buildings arrive one zoom level earlier.
const GLK = 2, glCam = () => ({ center: ll([view.x, view.y]), zoom: Math.log2(102.7 * view.s * GLK * 360 / 512), pitch: A() * 180 / Math.PI, bearing: view.b * 180 / Math.PI });
function syncGL() { const c = glCam(); gl.jumpTo(c); }
// The engine is fetched while the route data loads, so the street map shows sooner.
const engine = () => window.maplibregl ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/maplibre-gl.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
let early = null; const warm = () => { if (HOSTED && navigator.onLine && !early) { early = engine(); early.catch(() => {}); } };
async function startGL() {
  if (!HOSTED) return; if (!navigator.onLine) { addEventListener('online', startGL, { once: true }); return; }
  try {
    warm(); await early; early = null; glDark = isDark();
    gl = new maplibregl.Map({ container: $('gl').firstElementChild, style: cityStyle(glDark), interactive: false, attributionControl: false, fadeDuration: 0, maxPitch: 70, pixelRatio: Math.min(2, devicePixelRatio || 1) / GLK, ...glCam() });
    let got = 0; const lost = () => { if (!got) { glOn = false; glFail = true; dirty = true; } }; // map server unreachable: use the drawn map
    const show = () => { if (glFail || glOn) return; glOn = true; dirty = true; $('mapbox').classList.add('gl'); gl.resize(); }; // as soon as a few pieces are in, without waiting for the farthest ones
    gl.on('data', e => { if (e.tile && e.tile.state === 'loaded' && ++got === 4) setTimeout(show, 150); if (e.tile && !fresh) { fresh = true; setTimeout(() => { if (glOn) tileSpots(); else fresh = false; }, 900); } });
    gl.on('idle', () => { if (glOn) tileSpots(); }); gl.on('error', lost);
    gl.on('load', show);
    gl.on('webglcontextlost', () => { glOn = false; glFail = true; dirty = true; });
  } catch { early = null; glFail = true; dirty = true; }
}
function themeGL() { if (gl && isDark() !== glDark) { glDark = isDark(); gl.setStyle(cityStyle(glDark)); } }

// ---------- names of places on the map (see labels.js)
const spots = [], spotAt = new Map(); let fresh = false, spotDirty = false, shown = [];
const isDarkLabel = c => isDarkNow ? shade(c, 1.5) : c;
function addSpot(n, p, k, min, bn) {
  if (!n || n.length < 3 || LABELS.junk.test(n)) return; const key = X.skel(n); if (key.length < 3) return; const l = spotAt.get(key) || []; if (l.some(o => G.D(o.p, p) < .35)) return; // the same place from another source
  const o = { n, p, k, min, bn }; l.push(o); spotAt.set(key, l); spots.push(o); spotDirty = true;
}
function ownSpots(places) {
  for (const [n, la, lo, k, z] of LABELS.famous) addSpot(n, X.xy(la, lo), k, z);
  for (const la of [22.548, 22.603, 22.67]) { const y = X.xy(la, 88.34)[1], p = G.river.flat().sort((a, b) => Math.abs(a[1] - y) - Math.abs(b[1] - y))[0]; if (p) addSpot('Hooghly River', p, 'water', 30, 'হুগলি নদী'); }
  dirty = true; let i = 0; (function some() { // a few at a time, so the screen never stutters
    for (const end = Math.min(places.length, i + 500); i < end; i++) { const x = places[i], k = LABELS.own[x[3]]; if (!k) continue; const w = x[4], b = LABELS.kinds[k][2] * (x[3] === 'Landmark' && x[4] < 6 ? 2.6 : 1), m = w >= 8 ? 60 : w === 7 ? b * .75 : w === 6 ? b * .9 : w >= 4 ? b * 1.15 : b * 1.6; addSpot(x[0], X.xy(x[1], x[2]), k, m); }
    dirty = true; if (i < places.length) setTimeout(some, 40);
  })();
}
function tileSpots() { // points in the street map pieces that are loaded now
  fresh = false; for (const f of gl.querySourceFeatures('openmaptiles', { sourceLayer: 'poi' })) { const a = f.properties, k = LABELS.osm(a.class, a.subclass), g = f.geometry.coordinates; if (k) addSpot(a['name:latin'] || a.name, X.xy(g[1], g[0]), k, LABELS.kinds[k][2] * (a.rank <= 5 ? 1 : a.rank <= 15 ? 1.2 : 1.5), a['name:bn']); }
  for (const f of gl.querySourceFeatures('openmaptiles', { sourceLayer: 'water_name' })) if (f.geometry.type === 'Point') addSpot(f.properties['name:latin'] || f.properties.name, X.xy(f.geometry.coordinates[1], f.geometry.coordinates[0]), 'water', LABELS.kinds.water[2], f.properties['name:bn']);
  dirty = true;
}
const icons = new Map(), icon = k => { let p = icons.get(k); if (!p) icons.set(k, p = new Path2D(LABELS.kinds[k][3])); return p; };
const lines2 = new Map(), twoLines = s => { let o = lines2.get(s); if (!o) { const w = (s.length > 38 ? s.slice(0, 36).trim() + '…' : s).split(' '); let a = w.shift(); while (w.length && (a + ' ' + w[0]).length <= 17) a += ' ' + w.shift(); o = w.length ? [a, w.join(' ')] : [a]; lines2.set(s, o); } return o; };
function drawSpots(busy) { // after our own stations, so those always win the space
  shown = []; if (spotDirty) { spotDirty = false; spots.sort((a, b) => a.min - b.min); }
  const s = view.s, z = fix ? s * 2.5 : busy && !tour ? s * .75 : s, far = (W + H * 1.7) / s, max = (W < 600 ? 22 : 44) * (busy ? .7 : 1), f = '600 12.500px ' + F; let n = 0;
  for (const o of spots) { if (o.min > z || n >= max) break; const dx = o.p[0] - view.x, dy = o.p[1] - view.y; if (dx > far || dx < -far || dy > far || dy < -far) continue; const q = pj(o.p); if (!q || q[2] < .5 || q[0] < 14 || q[0] > W - 14 || q[1] < 12 || q[1] > H - 34) continue;
    const [name, c0, , path] = LABELS.kinds[o.k], t = twoLines(lang === 'bn' && o.bn || nm(o.n)), r = path ? 8.5 : 0, [x, y] = q; cx.font = f; const w = Math.max(...t.map(l => { const k = f + l; let v = widths.get(k); if (!v) widths.set(k, v = cx.measureText(l).width); return v; })), b = [x - Math.max(w / 2, r) - 3, y - r - 2, x + Math.max(w / 2, r) + 3, y + r + 14 * t.length + (r ? 2 : -4)];
    if (taken.some(k => k[0] < b[2] && k[2] > b[0] && k[1] < b[3] && k[3] > b[1]) || named.some(k => k[0] === t.join(' ') && Math.hypot(k[1] - x, k[2] - y) < 60)) continue; taken.push(b); named.push([t.join(' '), x, y]); shown.push({ o, b, x, y }); n++;
    const c = o.k === 'gate' && isDarkNow ? '#ffc61a' : isDarkLabel(c0); cx.lineJoin = cx.lineCap = 'round';
    if (r) { cx.beginPath(); cx.arc(x, y, r + 1.5, 0, 7); cx.fillStyle = col.land; cx.fill(); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fillStyle = c; cx.fill(); cx.save(); cx.translate(x - 6, y - 6); cx.scale(.75, .75); cx.strokeStyle = isDarkNow ? '#14181c' : o.k === 'gate' ? '#ffc61a' : '#fff'; cx.lineWidth = 1.9; cx.stroke(icon(o.k)); cx.restore(); }
    cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.strokeStyle = col.land; cx.lineWidth = 3.5; t.forEach((l, i) => { const Y = y + (r ? r + 9 : 0) + i * 14; cx.strokeText(l, x, Y); cx.fillStyle = c; cx.fillText(l, x, Y); });
  }
}
function showSpot(o) {
  here = { n: o.n, p: o.p }; const nr = G.near(o.p, 3).find(([s]) => G.S[s].ap < 2 && G.S[s].at.length && !G.wet(o.p, G.S[s].p)), P = $('pop'); P.hidden = false; dirty = true;
  P.innerHTML = `<button class="x" aria-label="Close">×</button><h3>${esc(lang === 'bn' && o.bn || nm(o.n))}</h3><p>${T(LABELS.kinds[o.k][0])}${nr ? '. ' + T('Nearest stop: {x}, {d} on foot.', { x: esc(sname(nr[0])), d: dur(Math.max(1, X.walkMin(nr[1]))) }) : ''}</p>${ends()}`;
}
let streets = HOSTED && store.get('streets', true); const tc = new Map();
function tiles() {
  const [w, n] = ll(un(0, 0)), [e, s] = ll(un(W, H)), z = Math.max(8, Math.min(18, Math.round(Math.log2(view.s * 40030 * Math.cos(22.57 * Math.PI / 180) / 256)))), N = 2 ** z;
  const tx = lo => (lo + 180) / 360 * N, ty = la => (1 - Math.asinh(Math.tan(la * Math.PI / 180)) / Math.PI) / 2 * N, lo = x => x / N * 360 - 180, la = y => Math.atan(Math.sinh(Math.PI * (1 - 2 * y / N))) * 180 / Math.PI;
  for (let x = Math.floor(tx(w)); x <= tx(e); x++) for (let y = Math.floor(ty(n)); y <= ty(s); y++) {
    const k = z + '/' + x + '/' + y; let t = tc.get(k); if (!t) { t = new Image(); t.onload = () => { dirty = true; }; t.src = `https://tile.openstreetmap.org/${k}.png`; tc.set(k, t); if (tc.size > 300) tc.delete(tc.keys().next().value); }
    if (t.complete && t.naturalWidth) { const a = pj(X.xy(la(y), lo(x))), b = pj(X.xy(la(y + 1), lo(x + 1))); cx.drawImage(t, a[0], a[1], b[0] - a[0] + .6, b[1] - a[1] + .6); }
  }
}
const ll = p => [88.36 + p[0] / 102.7, 22.57 + p[1] / 111.2];
// A point with height, in the same camera as pj().
function pj3(x, y, z) { aim(); const i = x - view.x, j = y - view.y, Y = (i * S1 + j * C1) * view.s, Z = z * view.s, D = H * 1.5, den = D + Y * S2 - Z * C2; if (den < D * .2) return null; const f = D / den; return [W / 2 + (i * C1 - j * S1) * view.s * f, H / 2 - (Y * C2 + Z * S2) * f, den]; }
const LM = LANDMARKS.map(l => { const a = X.xy(...l.a), b = X.xy(...l.b), L = Math.hypot(b[0] - a[0], b[1] - a[1]); return { ...l, at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], u: [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }; });
function landmark(l) {
  const [x, y] = l.at, [ux, uy] = l.u, c = pj3(x, y, 0); if (!c || c[0] < -W || c[0] > 2 * W || c[1] < -H || c[1] > 2 * H) return;
  const big = Math.max(1, Math.min(2.2, 170 / view.s)), px = Math.min(1.6, view.s * big / 420), draw = []; // like a tourist map: larger than life from far away, true size near by
  const small = l.h * big / 1000 * view.s < 9; for (const p of l.parts) { if (small && !p.f && p.w < 2) continue; let far = 0, ok = true; const q = p.p.map(([a, b, z]) => { const r = pj3(x + (a * ux - b * uy) * big / 1000, y + (a * uy + b * ux) * big / 1000, z * big / 1000); if (!r) ok = false; else far += r[2]; return r; }); if (ok) draw.push([far / q.length, p, q]); }
  draw.sort((a, b) => b[0] - a[0]); cx.lineJoin = cx.lineCap = 'round';
  for (const [, p, q] of draw) { cx.beginPath(); q.forEach((r, i) => i ? cx.lineTo(r[0], r[1]) : cx.moveTo(r[0], r[1])); if (p.f) { cx.closePath(); cx.fillStyle = p.c; cx.fill(); cx.strokeStyle = p.c; cx.lineWidth = .6; cx.stroke(); } else { cx.strokeStyle = p.c; cx.lineWidth = Math.max(.6, p.w * px); cx.stroke(); } }
  if (view.s > 90) { const t = pj3(x, y, l.h * big / 1000); if (t) text(nm(l.n), t[0], t[1] - 14, col.ink, '700 14px ' + F); }
}
function dot(p, r, c, hollow) { const q = pj(p); if (!on(q)) return; cx.beginPath(); cx.arc(q[0], q[1], r, 0, 7); cx.fillStyle = col.bg; cx.fill(); cx.strokeStyle = c; cx.lineWidth = 2.5; if (hollow) cx.setLineDash([2, 3]); cx.stroke(); cx.setLineDash([]); cx.strokeStyle = c; }
function pin(x, s) { const q = pj(x.p); if (!q) return; const [a, b] = q; cx.fillStyle = '#ffc61a'; cx.strokeStyle = '#1b1503'; cx.lineWidth = 2.5; cx.beginPath(); cx.moveTo(a, b); cx.bezierCurveTo(a - 4, b - 12, a - 14, b - 16, a - 14, b - 27); cx.arc(a, b - 27, 14, Math.PI, 0); cx.bezierCurveTo(a + 14, b - 16, a + 4, b - 12, a, b); cx.fill(); cx.stroke(); cx.fillStyle = '#1b1503'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.font = '800 16px ' + F; s ? cx.fillText(s, a, b - 27) : (cx.beginPath(), cx.arc(a, b - 27, 4, 0, 7), cx.fill()); taken.push([a - 18, b - 44, a + 18, b]); }
// Trains, trams, boats and buses as small models. Sizes in metres: [coaches, coach length, width, height].
const shades = new Map(), shade = (c, k) => { const id = c + k; let o = shades.get(id); if (!o) { cx.save(); cx.fillStyle = c; const h = cx.fillStyle; cx.restore(); const n = h[0] === '#' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h.match(/[\d.]+/g).slice(0, 3).map(Number); o = `rgb(${n.map(x => Math.round(k < 1 ? x * k : x + (255 - x) * (k - 1))).join()})`; shades.set(id, o); } return o; };
const CAR = { r: [12, 20.8, 3.6, 4.2], m: [8, 19.5, 2.9, 3.8], t: [2, 8.5, 2.3, 3.4], f: [1, 26, 7, 5], b: [1, 11, 2.6, 3.2], n: [1, 8, 2.3, 2.9], a: [1, 3, 1.4, 1.8] };
function body(v) {
  if (v.foot) { const q = pj(v.at); if (!q) return; const x = q[0], y = q[1] - 20; cx.beginPath(); cx.ellipse(q[0], q[1], 9, 4, 0, 0, 7); cx.fillStyle = '#0b1a2240'; cx.fill(); cx.beginPath(); cx.arc(x, y, 18, 0, 7); cx.fillStyle = '#ffc61a'; cx.fill(); cx.strokeStyle = '#1b1503'; cx.lineWidth = 2.5; cx.stroke(); cx.save(); cx.translate(x - 13.5, y - 13.5); cx.scale(1.08, 1.08); cx.lineWidth = 2.4; cx.lineCap = 'round'; cx.stroke(new Path2D(ICON.w)); cx.restore(); return; } // on foot
  const [N, len, wide, tall] = CAR[v.m], c0 = pj(v.at); if (!c0 || !on(c0)) { v.sx = v.sy = undefined; return; }
  const s = view.s * c0[2], min = (ride === v.id ? 80 : 0) || { r: 30, m: 26, t: 15, f: 17, b: 58, n: 50, a: 30 }[v.m], total = Math.max(N * len / 1000, min / s), n = Math.max(v.m === 'r' ? 2 : 1, Math.min(N, Math.round(total * s / 15))) , k = N === 1 || view.s < 60 && !v.mine ? 1 : n, step = total / k; // never too small to see, true size close up
  const w = Math.max(wide / 2000, Math.min(step * .4, (v.mine || ride === v.id ? 8 : v.m === 'f' ? 4.2 : 3.6) / s)), h = Math.max(tall / 1000, w * (v.m === 'f' ? .9 : v.mine || ride === v.id ? 1.9 : 1.7)), z0 = h * .12, f = v.c0 || vcol(v), pick = ride === v.id || v.mine;
  v.sx = c0[0]; v.sy = c0[1] - h * s * Math.sin(A()) * .6; cx.lineJoin = 'round';
  const tiny = view.s < 170 && !pick, cars = []; for (let i = 0; i < k; i++) { const p = v.g ? at(v.g, v.L + (k / 2 - i - .5) * step) : v.at; cars.push([turn(p[0] - view.x, p[1] - view.y)[1], i, p]); }
  const poly = (q, c) => { cx.beginPath(); q.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.closePath(); cx.fillStyle = c; cx.fill(); };
  cars.sort((a, b) => b[0] - a[0]); const box = [];
  for (const [, i, [x, y, a]] of cars) {
    const c = Math.cos(a), sn = Math.sin(a), l = step * (k > 1 ? .47 : .5), nose = v.m === 'f' ? .45 : i === 0 ? .82 : 1, tail = v.m === 'f' ? .7 : i === k - 1 ? .82 : 1; // the ends taper
    const ring = z => (tiny ? [[l, w * .9], [-l, w * .9], [-l, -w * .9], [l, -w * .9]] : [[l, w * nose], [l * .8, w], [-l * .8, w], [-l, w * tail], [-l, -w * tail], [-l * .8, -w], [l * .8, -w], [l, -w * nose]]).map(([p, q]) => pj3(x + p * c - q * sn, y + p * sn + q * c, z)), lo = ring(z0), hi = ring(h); if ([...lo, ...hi].some(p => !p)) continue; box.push([lo, hi, i, l, x, y, c, sn]);
  }
  if (!tiny) for (const [lo] of box) poly(lo.map(p => [p[0] + 2.5, p[1] + 3]), '#0b1a2233');
  if (view.s < 420 || pick) { cx.strokeStyle = pick ? '#ffc61a' : isDarkNow ? '#0d1114' : '#fff'; cx.lineWidth = pick ? 6 : 3; cx.beginPath(); for (const [lo, hi] of box) for (const q of [lo, hi]) { q.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.closePath(); } cx.stroke(); }
  for (const [lo, hi, i, l, x, y, c, sn] of box) {
    const m = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], high = Math.abs(lo[0][1] - hi[0][1]);
    const E8 = lo.length; for (let e = 0; e < E8; e++) { const g = (e + 1) % E8, A1 = lo[e], B = lo[g], C = hi[g], E = hi[e]; if ((B[0] - A1[0]) * (E[1] - A1[1]) - (B[1] - A1[1]) * (E[0] - A1[0]) >= 0) continue; // faces turned away
      const long = tiny ? e % 2 === 0 : e === 1 || e === 5; poly([A1, B, C, E], shade(f, long ? .78 : .64));
      if (high > 6 && !tiny && v.m !== 'f') poly([m(A1, E, .48), m(B, C, .48), m(B, C, .82), m(A1, E, .82)], isDarkNow ? '#ffe9a8d9' : '#0f1c26b0'); }
    poly(hi, shade(f, 1.18));
    if (high > 7 && 'rm'.includes(v.m)) { const u = [[.5, .4], [-.5, .4], [-.5, -.4], [.5, -.4]].map(([p, q]) => pj3(x + p * l * c - q * w * sn, y + p * l * sn + q * w * c, h * 1.06)); if (u.every(Boolean)) poly(u, '#ffffff38'); }
    if (i === 0 && high > 3 && !tiny && !'f'.includes(v.m)) for (const q of [.5, -.5]) { const u = pj3(x + l * c - q * w * sn, y + l * sn + q * w * c, h * .3); if (u) { cx.beginPath(); cx.arc(u[0], u[1], Math.min(2.6, high * .16), 0, 7); cx.fillStyle = '#fff6c9'; cx.fill(); } }
  }
}
function fitPts(p) { if (!p.length) return; const b = bb(p), w = Math.max(.8, b[2] - b[0]), h = Math.max(.8, b[3] - b[1]); const slim = W < 600; view.gy = (b[1] + b[3]) / 2; view.gs = Math.min(230, Math.max(5, Math.min(W * (slim ? .58 : .72) / w, (H - (slim ? 150 : 110)) * (tilt ? (slim ? .9 : 1) : .8) / h))); view.gx = (b[0] + b[2]) / 2 + (slim ? 26 / view.gs : 0); if (slim) view.gy += 8 / view.gs; view.ga = tilt ? TILT : 0; view.gb = 0; ride = null; $('pop').hidden = true; anim(); }
function fit() { if (tour) return; const j = res && (res.show || res.list)[open]; if (res) fitPts([res.from.p, res.to.p, ...(j ? j.rides.flatMap(legPts) : [])]); }
let run = false; function anim() { if (rm.matches) { view.x = view.gx; view.y = view.gy; view.s = view.gs; view.a = view.ga; view.b = view.gb; dirty = true; return; } run = true; }
let slow = 16, lag = 0, lastF = 0, sharp = Math.min(2, devicePixelRatio || 1);
let lastV = 0, lastT = 0, rode = null; function frame(t) {
  const dt = Math.min(120, t - lastT); lastT = t;
  requestAnimationFrame(frame); if (!G) return;
  if (t - lastV > (ride ? 60 : 250)) { lastV = t; vehicles(); dirty = true; if (ride) { const v = veh.find(v => v.id === ride); if (v) { view.gx = v.at[0]; view.gy = v.at[1]; if (ride !== rode) { rode = ride; view.gs = Math.max(view.gs, 430); if (tilt) view.ga = 1.02; } if (tilt && !rm.matches) view.gb = view.b + wrap(Math.PI / 2 - v.at[2] - view.b); if (rm.matches) anim(); else run = true; if (t % 1000 < 80) popVeh(v); } else { ride = null; $('pop').hidden = true; } } }
  if (!ride) rode = null; if (tour) fly(dt);
  if (run) { const k = 1 - Math.exp(-dt / 110), k2 = 1 - Math.exp(-dt / (ride || tour ? 420 : 140)); view.a += (view.ga - view.a) * k2; view.b = wrap(view.b + wrap(view.gb - view.b) * k2); view.x += (view.gx - view.x) * k; view.y += (view.gy - view.y) * k; view.s += (view.gs - view.s) * k; if (Math.abs(view.gx - view.x) * view.s < .3 && Math.abs(view.gy - view.y) * view.s < .3 && Math.abs(view.gs / view.s - 1) < .002 && Math.abs(view.ga - view.a) < .002 && Math.abs(wrap(view.gb - view.b)) < .002) run = false; dirty = true; }
  if (glOn && streets && (run || pts.size) && t - lastF < 250) { slow = slow * .95 + (t - lastF) * .05; if (slow > 42 && ++lag > 30 && sharp > 1) { sharp = Math.max(1, sharp - .5); gl.setPixelRatio(sharp / GLK); lag = 0; slow = 16; } } lastF = t; // a slower phone gets a softer map rather than a jerky one
  if (dirty) { dirty = false; render(); $('north').hidden = Math.abs(view.b) < .03; $('north').firstElementChild.style.transform = `rotate(${-view.b}rad)`; }
}
function count() { const c = {}; veh.forEach(v => c[v.m] = (c[v.m] || 0) + 1); $('live').innerHTML = `<b>${T('{n} trains running', { n: num((c.r || 0) + (c.m || 0)) })}</b><br>${T('{r} local, {m} metro. By timetable, not GPS', { r: num(c.r || 0), m: num(c.m || 0) })}`; }
function popVeh(v) { const p = G.P[v.pi], r = G.R[p.r]; $('pop').hidden = false; $('pop').innerHTML = `<button class="x" aria-label="Close">×</button><h3>${esc(v.m === 'r' ? T('Local train') + ' ' + v.no : lab(r))} → ${esc(sname(p.q.at(-1)))}</h3><p>${T('Next: <b>{x}</b>, about {t}. Riding along; drag the map to stop.', { x: esc(sname(p.q[v.i])), t: hm(v.base + v.c[v.i]) })}</p>`; }
$('pop').onclick = e => { if (e.target.closest('.x')) { ride = null; $('pop').hidden = true; } const a = e.target.closest('[data-end]'); if (a) { set(a.dataset.end, here); $('pop').hidden = true; tab(false); if (pick.from && pick.to) go(); } };
function tap(x, y) {
  if (fix) return;
  const v = veh.map(v => [Math.hypot((v.sx ?? -999) - x, (v.sy ?? 0) - y), v]).sort((a, b) => a[0] - b[0])[0]; if (v && v[0] < 16) { ride = v[1].id; popVeh(v[1]); return; }
  const w = un(x, y); let b = null, bd = 16; for (const s of items) if (s.stops && s.ap < 3 && (view.s > STOPS || /[mr]/.test(s.m))) { const q = pj(s.p); if (!q) continue; const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; b = s; } }
  if (b) return showStop(b); const sp = shown.filter(k => x > k.b[0] - 4 && x < k.b[2] + 4 && y > k.b[1] - 4 && y < k.b[3] + 4)[0]; if (sp) return showSpot(sp.o); const n = G.near(w, 6).find(([s]) => G.S[s].ap < 3); here = { n: n ? T('Near {x}', { x: sname(n[0]) }) : T('Point on map'), p: w }; $('pop').hidden = false; $('pop').innerHTML = `<button class="x" aria-label="Close">×</button><h3>${esc(here.n)}</h3>${ends()}`;
}
const pts = new Map(); let moved = 0, two = null, fling = null, lastTap = 0;
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); if (tour) endTour(true); pts.set(e.pointerId, [e.offsetX, e.offsetY]); moved = pts.size > 1 ? 99 : 0; two = null; fling = null; run = false; cv.turning = e.button === 2 || e.ctrlKey; });
cv.addEventListener('contextmenu', e => e.preventDefault());
const loose = () => { ride = null; if (guide && !guide.free) { const g = guide; g.free = true; setTimeout(() => { g.free = false; }, 20000); } };
const lean = d => { view.a = Math.max(0, Math.min(1.1, view.a + d)); tilt = view.a > .12 ? 1 : 0; $('tilt').setAttribute('aria-pressed', !!tilt); };
cv.addEventListener('pointermove', e => {
  const o = pts.get(e.pointerId); if (!o) return; const n = [e.offsetX, e.offsetY];
  if (pts.size === 1) { moved += Math.hypot(n[0] - o[0], n[1] - o[1]); if (moved > 5) { loose(); if (cv.turning) { view.b = wrap(view.b + (n[0] - o[0]) * .008); lean((o[1] - n[1]) * .006); } else { const a = un(...o), b = un(...n), dt = Math.max(8, e.timeStamp - (fling ? fling.t : e.timeStamp - 16)), v = [(a[0] - b[0]) / dt, (a[1] - b[1]) / dt]; view.x += a[0] - b[0]; view.y += a[1] - b[1]; fling = { t: e.timeStamp, v: fling ? [0, 1].map(i => fling.v[i] * .6 + v[i] * .4) : v }; } } }
  if (pts.size === 2) { // pinch to zoom, twist to turn, slide both fingers up or down to tilt
    const id = [...pts.keys()], was = id.map(i => pts.get(i)), now = id.map(i => i === e.pointerId ? n : pts.get(i)), D = p => Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), R = p => Math.atan2(p[1][1] - p[0][1], p[1][0] - p[0][0]), M = p => [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2]; loose();
    if (!two) two = { p: was, r: 0, kind: '' }; const a0 = two.p, dy = [0, 1].map(i => now[i][1] - a0[i][1]), pd = Math.abs(D(now) / D(a0) - 1), tw = wrap(R(now) - R(a0));
    if (!two.kind) { if (dy[0] * dy[1] > 0 && Math.min(...dy.map(Math.abs)) > 9 && pd < .12 && Math.abs(a0[0][1] - a0[1][1]) < Math.abs(a0[0][0] - a0[1][0]) * 1.2) two.kind = 'tilt'; else if (pd > .06 || Math.abs(tw) > .12) two.kind = 'pinch'; }
    if (two.kind === 'tilt') lean((M(was)[1] - M(now)[1]) * .008);
    else { const m0 = M(was), m1 = M(now), g = un(...m0); view.s = Math.min(1600, Math.max(4, view.s * D(now) / (D(was) || 1))); if (two.turn || Math.abs(tw) > .2) { two.turn = true; view.b = wrap(view.b - wrap(R(now) - R(was))); } const q = un(...m1); view.x += g[0] - q[0]; view.y += g[1] - q[1]; }
  }
  pts.set(e.pointerId, n); dirty = true;
});
const up = e => { const o = pts.get(e.pointerId); pts.delete(e.pointerId); two = null; if (!o) return; if (e.type === 'pointerup' && moved <= 5 && G) { if (e.timeStamp - lastTap < 320 && !fix) { lastTap = 0; settle(); $('pop').hidden = true; ride = null; const p = un(...o); view.gs = Math.min(1600, view.s * 2); view.gx = (view.x + p[0]) / 2; view.gy = (view.y + p[1]) / 2; anim(); } else { lastTap = e.timeStamp; tap(...o); } }
  else if (!pts.size) { settle(); if (fling && e.timeStamp - fling.t < 60 && !rm.matches && Math.hypot(...fling.v) * view.s > .15) { view.gx = view.x + fling.v[0] * 260; view.gy = view.y + fling.v[1] * 260; anim(); } if (Math.abs(view.b) < .12 && two === null && !cv.turning) { settle(); view.gb = 0; anim(); } } fling = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
function zoom(k, x, y) { const a = un(x, y); view.s = Math.min(1600, Math.max(4, view.s * k)); const b = un(x, y); view.x += a[0] - b[0]; view.y += a[1] - b[1]; run = false; settle(); dirty = true; }
cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * .0016), e.offsetX, e.offsetY); }, { passive: false });
const step = k => { settle(); view.gs = Math.min(1600, Math.max(4, view.gs * k)); anim(); }; // keeps any glide already under way
$('zi').onclick = () => step(1.6); $('zo').onclick = () => step(1 / 1.6); const mode = (t, s) => { if (t !== tilt) { settle(); view.ga = t ? TILT : 0; tilt = t; anim(); } streets = s; $('tilt').setAttribute('aria-pressed', !!t); $('str').setAttribute('aria-pressed', s); dirty = true; };
$('tilt').onclick = () => mode(tilt ? 0 : 1, streets); $('str').onclick = () => { mode(tilt, !streets); store.set('streets', streets); };
$('str').setAttribute('aria-pressed', streets);
$('north').onclick = () => { settle(); view.gb = 0; ride = null; anim(); };
// Full-screen map. The phone's own Back button closes it too.
const big = on => { if (document.body.classList.contains('big') === on) return; document.body.classList.toggle('big', on); $('full').setAttribute('aria-pressed', on); $('full').setAttribute('aria-label', T(on ? 'Close full map' : 'Full map')); if (on) try { history.pushState({ big: 1 }, ''); } catch {} };
$('full').onclick = () => { if (!document.body.classList.contains('big')) return big(true); big(false); if (history.state && history.state.big) history.back(); };
addEventListener('popstate', () => { if (tour) endTour(); big(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('big')) $('full').onclick(); });

// ---------- flying along a trip before taking it: the camera follows the suggested ride from start to end
let tour = null;
function startTour() {
  const j = (res.show || res.list)[Math.max(0, open)], legs = []; let last = res.from.p, all = 0;
  const line = p => { const o = p.filter((x, i) => !i || G.D(x, p[i - 1]) > .002), d = [0]; for (let i = 1; i < o.length; i++) d.push(d[i - 1] + G.D(o[i - 1], o[i])); return o.length > 1 ? { p: o, d } : null; };
  for (const l of j.L) { let g, stops = [];
    if (l.walk) { const e = l.to < 0 ? res.to.p : G.S[l.to].p; g = line([last, e]); last = e; }
    else { const q = G.P[l.pi].q.slice(l.bi, l.ai + 1); g = line(legPts(l)); last = G.S[q.at(-1)].p; if (g) { let k = 0; stops = q.map(s => { let b = k, m = Infinity; for (let i = k; i < g.p.length; i++) { const d = G.D(g.p[i], G.S[s].p); if (d < m - 1e-6) { m = d; b = i; } if (d > m + 2.5) break; } k = b; return [g.d[b], s]; }); } }
    if (g) { legs.push({ l, g, stops, km: g.d.at(-1) }); all += g.d.at(-1); } }
  if (!legs.length) return; const T0 = Math.max(12, Math.min(42, all * 2.6)), sum = legs.reduce((a, x) => a + (x.l.walk ? Math.max(.25, x.km * 1.6) : Math.max(.6, x.km)), 0); legs.forEach(x => { x.ms = 1000 * T0 * (x.l.walk ? Math.max(.25, x.km * 1.6) : Math.max(.6, x.km)) / sum; });
  ride = null; tour = { legs, k: 0, t: 0, said: '', back: W < 760 && !document.body.classList.contains('big') }; if (tour.back) big(true); settle(); if (!tilt) mode(1, streets); if (matchMedia('(max-width:760px)').matches === false) $('mapbox').scrollIntoView({ block: 'nearest' }); run = true;
}
function endTour(stay) { if (!tour) return; const b = tour.back; tour = null; $('pop').hidden = true; if (stay) { settle(); return; } if (b && document.body.classList.contains('big')) $('full').onclick(); fit(); }
function fly(dt) {
  const u = tour; if (u.t > u.legs[u.k].ms) { u.t = 0; if (++u.k >= u.legs.length) { u.k--; u.hold = (u.hold || 0) + 1; return endTour(); } }
  const x = u.legs[u.k], e = Math.min(1, u.t / x.ms), z = x.km * (e < .5 ? 2 * e * e : 1 - 2 * (1 - e) ** 2) * .35 + x.km * e * .65, w = !!x.l.walk, m = w ? 'w' : x.l.m; u.t += dt;
  const p = at(x.g, z), q = at(x.g, Math.min(x.km, z + (w ? .08 : .35))), o = at(x.g, Math.max(0, z - (w ? .04 : .15))), head = Math.atan2(q[1] - o[1], q[0] - o[0]);
  tour.car = w ? { at: p, g: x.g, L: z, m: 'a', foot: true, mine: true } : { at: p, g: x.g, L: z, m, c0: color(x.l).startsWith('var') ? col[m] : color(x.l), mine: true };
  const calm = rm.matches, nx = x.stops.find(s => s[0] > z + .01) || x.stops.at(-1), key = u.k + '-' + (nx ? nx[1] : 'w');
  if (!calm || key !== u.said) { view.gx = p[0] + Math.cos(head) * .1; view.gy = p[1] + Math.sin(head) * .1; view.gs = w ? 760 : 'bna'.includes(m) ? 560 : 430; view.ga = calm ? .9 : 1.04; if (!calm) view.gb = Math.PI / 2 - head; calm ? anim() : run = true; }
  if (key !== u.said) { u.said = key; const t = x.l.walk ? T('Walk to {x}', { x: esc(x.l.to < 0 ? nm(res.to.n) : sname(x.l.to)) }) : esc(lab(G.R[x.l.r])) + ' → ' + esc(sname(G.P[x.l.pi].q[x.l.ai])), off = nx && nx[1] === G.P[x.l.pi].q[x.l.ai];
    $('pop').hidden = false; $('pop').innerHTML = `<button class="x" aria-label="Close" data-tour="end">×</button><h3>${w ? ic('w') : `<i class="plate" style="font-style:normal;--c:${color(x.l)}">${ic(m)}</i>`} ${t}</h3><p>${w ? '' : off ? T('Get off next: {x}', { x: esc(sname(nx[1])) }) : T('Next: {x}', { x: esc(sname(nx[1])) })}</p><i class="bar" style="--n:${Math.min(1, (u.k + e) / u.legs.length)}"></i>`; }
  dirty = true;
}
$('pop').addEventListener('click', e => { if (e.target.closest('[data-tour]')) endTour(); });
$('str').hidden = $('loc').hidden = $('tabN').hidden = !HOSTED;
// ---------- GPS: the position stays on this phone. Watched only while the app is on screen.
let me = null, watch = 0, gpsWait = [], guide = null, wake = null;
const FAR = 90; // km from the centre: outside this the trip data does not apply
const gpsState = async () => { try { return (await navigator.permissions.query({ name: 'geolocation' })).state; } catch { return 'prompt'; } };
function gpsOn(done) { // asks the phone for permission the first time; done(problem) once there is a first answer
  if (!navigator.geolocation) return done && done('This browser cannot share a location.');
  if (done) { if (me && Date.now() - me.t < 30000) return done(null); gpsWait.push(done); }
  if (watch) return;
  watch = navigator.geolocation.watchPosition(g => { me = { p: X.xy(g.coords.latitude, g.coords.longitude), acc: g.coords.accuracy, t: Date.now() }; dirty = true; askGPS(false); gpsWait.splice(0).forEach(f => f(null)); if (guide) follow(); },
    e => { const lost = e.code !== 1; if (!lost) { gpsOff(); me = null; dirty = true; } gpsWait.splice(0).forEach(f => f(lost ? 'Could not find your location. Type a place instead.' : 'Location is blocked. Allow it in your browser settings, or type a place.')); if (guide) follow(); },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 });
}
function gpsOff() { if (watch) navigator.geolocation.clearWatch(watch); watch = 0; }
document.addEventListener('visibilitychange', async () => { if (!HOSTED) return; if (document.hidden) { if (!guide) gpsOff(); } else { if (guide) { keepAwake(); gpsOff(); gpsOn(); } else if (await gpsState() === 'granted') gpsOn(); } });
function askGPS(show) {
  const b = $('gps'); b.hidden = !show; if (!show) return;
  b.innerHTML = `<b>${T('Use your location?')}</b><p>${T('It shows where you are, plans trips from there and tells you when to get off. It stays on this phone.')}</p><div class="act"><button data-g="yes">${T('Allow location')}</button><button class="alt" data-g="no">${T('Not now')}</button></div>`;
}
$('gps').onclick = e => { const b = e.target.closest('[data-g]'); if (!b) return; askGPS(false); if (b.dataset.g === 'no') return store.set('nogps', 1); store.set('nogps', 0); locate(); };
async function startGPS() { if (!HOSTED || !navigator.geolocation) return; const s = await gpsState(); if (s === 'granted') gpsOn(); else if (s === 'prompt' && !store.get('nogps', 0)) askGPS(true); }
$('loc').onclick = () => { if (me && pick.from && pick.from.n === ME) { view.gx = me.p[0]; view.gy = me.p[1]; view.gs = Math.max(view.s, 260); ride = null; anim(); } locate(); };
function locate(orElse) {
  const no = t => { if (orElse) { $('pop').hidden = true; orElse(); } else say(t); };
  if (!me) say('Finding you…');
  gpsOn(bad => { if (bad) return no(bad); if (Math.hypot(...me.p) > FAR) return no('You seem to be outside greater Kolkata, so nothing was filled in.');
    $('pop').hidden = true; set('from', { n: ME, p: me.p }); tab(false); if (pick.to) go(); else { view.gx = me.p[0]; view.gy = me.p[1]; view.gs = 70; anim(); $('to').focus(); } });
}
function drawMe() {
  if (!me) return; const q = pj(me.p); if (!q) return;
  const r = Math.min(me.acc, 1500) / 1000; if (r * view.s > 12) { cx.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * 2 * Math.PI, c = pj([me.p[0] + r * Math.cos(a), me.p[1] + r * Math.sin(a)]); if (c) i ? cx.lineTo(c[0], c[1]) : cx.moveTo(c[0], c[1]); } cx.fillStyle = '#1a73e826'; cx.fill(); }
  cx.beginPath(); cx.arc(q[0], q[1], 11, 0, 7); cx.fillStyle = '#fff'; cx.fill(); cx.beginPath(); cx.arc(q[0], q[1], 7.5, 0, 7); cx.fillStyle = Date.now() - me.t > 45000 ? '#8a94a3' : '#1a73e8'; cx.fill();
}

// ---------- following a trip: which leg you are on, how many stops are left, when to get off
async function keepAwake() { try { wake = await navigator.wakeLock.request('screen'); } catch { wake = null; } }
function startTrip() { const j = (res.show || res.list)[Math.max(0, open)]; guide = { j, from: res.from, to: res.to, k: 0, i: j.L[0].walk ? 0 : j.L[0].bi, on: false, warned: -1 }; keepAwake(); gpsOn(); follow(); scrollTo(0, 0); $('side').scrollTop = 0; }
function endTrip() { const got = guide && guide.learned; guide = null; if (got) setTimeout(() => thanks(got), 50); if (wake) wake.release().catch(() => {}); wake = null; $('guide').hidden = true; document.body.classList.remove('going'); dirty = true; }
let voice = store.get('voice', 0), spoken = '';
function speakUp(t) { // spoken only when switched on, and only when the message changes
  if (!voice || t === spoken || !window.speechSynthesis) return; spoken = t; const u = new SpeechSynthesisUtterance(t), want = lang === 'bn' ? 'bn' : 'en', v = speechSynthesis.getVoices().filter(v => v.lang.startsWith(want)); u.lang = lang === 'bn' ? 'bn-IN' : 'en-IN'; u.voice = v.find(x => /IN/.test(x.lang)) || v[0] || null; speechSynthesis.cancel(); speechSynthesis.speak(u);
}
const buzz = p => { try { navigator.vibrate?.(p); } catch {} };
// Pure step: given the position, move the state forward. Kept apart so it can be tested.
function advance(g, p, acc) {
  const slack = s => (G.S[s].ap > 1 ? .45 : 'mr'.includes(G.S[s].m) ? .25 : .12) + Math.min(acc, 300) / 2000; // how close counts as "there", in km
  for (let n = 0; n < 12 && g.k < g.j.L.length; n++) {
    const l = g.j.L[g.k];
    if (l.walk) { const end = l.to < 0 ? g.to.p : G.S[l.to].p; if (G.D(p, end) > (l.to < 0 ? .05 + Math.min(acc, 100) / 2000 : slack(l.to))) break; g.k++; const x = g.j.L[g.k]; if (x) { g.i = x.bi; g.on = false; } continue; }
    const q = G.P[l.pi].q; let hit = -1, bd = Infinity;
    for (let i = g.i; i <= l.ai; i++) { const d = G.D(p, G.S[q[i]].p); if (d < slack(q[i]) && d < bd) { bd = d; hit = i; } }
    // GPS often skips a stop: also accept being clearly on a later stretch between two stops.
    const off = i => { const a = G.S[q[i]].p, b = G.S[q[i + 1]].p, L = G.D(a, b) ** 2 || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L)); return G.D(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); };
    let seg = -1, sd = Infinity; for (let i = g.i; i < l.ai; i++) { const d = off(i); if (d < sd - .02) { sd = d; seg = i; } }
    if (seg > g.i && seg > hit && sd < .45 && sd < off(g.i) - .2) hit = seg;
    if (hit > g.i) { g.i = hit; g.on = true; }
    else if (!g.on && g.i === l.bi) { const a = G.S[q[l.bi]].p, b = G.S[q[l.bi + 1]].p; if (G.D(p, a) > slack(q[l.bi]) * 1.6 && G.D(p, b) < G.D(a, b)) g.on = true; }
    if (g.i < l.ai) break;
    g.k++; const x = g.j.L[g.k]; if (x && !x.walk) { g.i = x.bi; g.on = false; }
  }
  return g;
}
function offTrack(g, p) { // far from every stop still ahead, and from the straight lines between them
  const pts = [g.k ? null : g.from.p]; for (const l of g.j.L.slice(g.k)) { if (l.walk) pts.push(l.from >= 0 ? G.S[l.from].p : null, l.to >= 0 ? G.S[l.to].p : g.to.p); else for (let i = Math.max(l.bi, l === g.j.L[g.k] ? g.i - 1 : l.bi); i <= l.ai; i++) pts.push(G.S[G.P[l.pi].q[i]].p); }
  const q = pts.filter(Boolean); let d = Infinity; q.forEach((a, i) => { d = Math.min(d, G.D(a, p)); const b = q[i + 1]; if (!b) return; const L = G.D(a, b) ** 2 || 1, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / L)); d = Math.min(d, G.D(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])); }); return d > 1.3 + Math.min(me ? me.acc : 0, 500) / 1000;
}
// ---------- learning real bus times: only route, stops and minutes are kept, never the track
function timeLeg(g, was) { // called after each position; was = state before it
  const l = g.j.L[was.k]; if (!l || l.walk || !'bna'.includes(l.m)) return; const now = Date.now();
  if (g.k === was.k) { if (g.on && !g.rec) g.rec = { i: g.i, t: now }; return; }
  const s = g.rec; g.rec = null; if (!s || l.ai - s.i < 2) return; const c = G.P[l.pi].c, est = c[l.ai] - c[s.i], real = (now - s.t) / 60000; if (real < 3 || real > 240 || real > est * 4 || real < est / 4) return;
  const q = G.P[l.pi].q, t = ist(), r = { r: G.R[l.r].n, a: G.S[q[s.i]].n, b: G.S[q[l.ai]].n, n: Math.round(real), e: Math.round(est), d: t.day, h: Math.floor(t.t / 60) };
  const all = store.get('rides', []); all.push(r); store.set('rides', all.slice(-200)); pace(); (g.learned ??= []).push(r);
}
function pace() { // this phone's own rides correct its estimates, route by route
  const sum = new Map(); let N = 0, E = 0; for (const r of store.get('rides', [])) { N += r.n; E += r.e; const s = sum.get(r.r) || [0, 0]; s[0] += r.n; s[1] += r.e; sum.set(r.r, s); }
  G.P.forEach(p => { if (!'bna'.includes(p.m)) return; if (!E && !p.c0) return; const s = sum.get(G.R[p.r].n) || [0, 0], all = (N + 60) / (E + 60), k = Math.min(2.2, Math.max(.5, (s[0] + 20 * all) / (s[1] + 20))); p.c0 ??= p.c; // one slow ride says a little about every bus here, and more about that route
    p.c = p.c0.map(x => +(x * k).toFixed(1)); });
}
const rideText = l => l.map(r => `${r.r} | ${r.a} > ${r.b} | ${r.n} min (app said ${r.e}) | ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][r.d]} ${r.h}:00`).join('\n');
function thanks(l) { // after a trip: show what was learned and let the person decide whether to send it
  $('pop').hidden = false; $('pop').innerHTML = `<button class="x" aria-label="Close">×</button><h3>${T('Your ride helped')}</h3>${l.map(r => `<p>${T('{r} took {n} min. The app had guessed {e}.', { r: esc(r.r), n: num(r.n), e: num(r.e) })}</p>`).join('')}<p>${T('Your phone will use this from now on. Send it to help everyone? Only the route, stops, minutes, day and hour are sent, on a public GitHub report.')}</p><div class="act"><a class="btn" target="_blank" rel="noopener" href="${esc(`${REPO}/issues/new?title=${encodeURIComponent('Ride time: ' + l.map(r => r.r).join(', '))}&body=${encodeURIComponent(rideText(l))}`)}">${T('Send')}</a></div>`;
}
function follow() {
  if (!guide) return; const g = guide, b = $('guide'), fresh = me && Date.now() - me.t < 45000; if (fresh && me.t !== g.last) { g.last = me.t; const was = { k: g.k }; advance(g, me.p, me.acc); timeLeg(g, was); }
  document.body.classList.add('going'); b.hidden = false; const l = g.j.L[g.k]; let h, s = '', hot = false;
  const m = p => { const d = me ? G.D(me.p, p) * X.WIND * 1000 : 0; return d < 1000 ? num(Math.round(d / 10) * 10) + (lang === 'bn' ? ' মিটার' : ' m') : num((d / 1000).toFixed(1)) + (lang === 'bn' ? ' কিমি' : ' km'); };
  if (!l) { h = T('You have arrived'); s = esc(nm(g.to.n)); if (g.warned !== 'end') { g.warned = 'end'; buzz([200, 100, 200]); } }
  else if (l.walk) { const e = l.to < 0 ? g.to : G.S[l.to]; h = T('Walk to {x}', { x: esc(nm(e.n)) }); if (fresh) s = T('{d} to go', { d: m(e.p) }); }
  else { const q = G.P[l.pi].q, r = G.R[l.r], left = l.ai - g.i, end = esc(sname(q[l.ai])), v = esc(l.m === 'r' ? T('Train {n}', { n: l.no }) : lab(r));
    if (!g.on) { h = T('Take {v} from {x}', { v, x: esc(sname(q[l.bi])) }); s = T('Towards {x}. Get off at {y}, {n} stops.', { x: esc(sname(q.at(-1))), y: end, n: num(left) }); }
    else if (left <= 1) { hot = true; h = T('Get off next: {x}', { x: end }); s = fresh ? T('{d} to go', { d: m(G.S[q[l.ai]].p) }) : ''; if (g.warned !== g.k) { g.warned = g.k; buzz([400, 150, 400, 150, 400]); } }
    else { h = T('{n} stops to {x}', { n: num(left), x: end }); s = T('Next: {x}', { x: esc(sname(q[g.i + 1])) }); } }
  if (!fresh && l) s = T(l.m === 'm' ? 'No GPS signal, which is normal underground. Watch for the station name.' : 'Waiting for GPS…');
  const lost = fresh && l && offTrack(g, me.p); if (lost) { hot = false; h = T('You seem to be off this route'); s = T('Plan again from where you are now?'); }
  b.classList.toggle('hot', hot); if (lost || !l || hot || (l && (l.walk || !g.on))) speakUp(h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&')); b.innerHTML = `<div><b>${h}</b><p>${s}</p></div><button data-go="voice" aria-pressed="${!!voice}">${T(voice ? 'Voice on' : 'Voice off')}</button>${lost ? `<button data-go="again">${T('Plan again')}</button>` : ''}<button data-go="end">${T(l ? 'Stop' : 'Done')}</button>`;
  if (fresh && !document.body.classList.contains('fix')) { view.gx = me.p[0]; view.gy = me.p[1]; view.gs = l && !l.walk && 'mr'.includes(l.m) ? 160 : 320; if (l && !g.free) { const e = l.walk ? (l.to < 0 ? g.to.p : G.S[l.to].p) : G.S[G.P[l.pi].q[Math.min(l.ai, g.i + 1)]].p; if (tilt && G.D(me.p, e) > .08) view.gb = Math.PI / 2 - Math.atan2(e[1] - me.p[1], e[0] - me.p[0]); view.ga = tilt ? TILT : 0; } if (!g.free) anim(); }
}
$('guide').onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; if (b.dataset.go === 'voice') { voice = voice ? 0 : 1; store.set('voice', voice); spoken = ''; if (!voice) window.speechSynthesis?.cancel(); follow(); if (voice) speakUp($('guide').querySelector('b').textContent); return; } const to = guide && guide.to; endTrip(); if (b.dataset.go === 'again') { set('from', { n: ME, p: me.p }); set('to', to); go(); startTrip(); } };
setInterval(() => { if (guide) follow(); }, 15000);
function say(t) { $('pop').hidden = false; $('pop').innerHTML = `<button class="x" aria-label="Close">×</button><h3>${esc(T(t))}</h3>`; }
if (HOSTED && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
const ro = new ResizeObserver(() => { const r = $('mapbox').getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * d; cv.height = H * d; if (gl) gl.resize(); cx.setTransform(d, 0, 0, d, 0, 0); dirty = true; if (res) fit(); }); ro.observe($('mapbox'));

// ---------- placing stops: people who know the city put approximate stops where they belong
let fix = null, fixes = store.get('fixes', {}), sent = store.get('sent', {});
const unsent = () => Object.keys(fixes).filter(n => !sent[n]);
function fixQueue() { const u = new Map(); G.P.forEach(p => { if ('bn'.includes(p.m)) new Set(p.q).forEach(s => u.set(s, (u.get(s) || 0) + 1)); }); return [...u].filter(([s]) => G.S[s].ap > 1 && !fixes[G.S[s].n]).sort((a, b) => b[1] - a[1]).map(x => x[0]); }
function between(s) { let best = null; for (const [pi, i] of G.S[s].at) { const p = G.P[pi]; if (!'bn'.includes(p.m)) continue; const a = p.q[i - 1], b = p.q[i + 1], v = (a !== undefined && G.S[a].ap < 2) + (b !== undefined && G.S[b].ap < 2); if (!best || v > best.v) best = { v, a, b, r: G.R[p.r].n }; } return best; }
function startFix(s) { const q = fixQueue(); if (s !== undefined) { if (q.includes(s)) q.splice(q.indexOf(s), 1); q.unshift(s); } fix = { q, i: 0 }; res = null; focusRoute = null; ride = null; document.body.classList.add('fix'); mode(0, true); showFix(); }
function endFix() { fix = null; document.body.classList.remove('fix'); $('pop').hidden = true; mode(1, store.get('streets', true)); view.gx = view.gy = 0; view.gs = 34; anim(); $('tabF').onclick(); }
function showFix() {
  const s = fix.q[fix.i], P = $('pop'), n = unsent().length; P.hidden = false;
  if (s === undefined) { P.innerHTML = `<h3>${T('That was the last one. Thank you.')}</h3><div class="act"><button data-f="end">${T('Finish')}</button></div>`; return; }
  const S = G.S[s], b = between(s), nn = i => i === undefined ? '' : esc(sname(i));
  P.innerHTML = `<h3>${esc(sname(s))}</h3><p>${b.a !== undefined && b.b !== undefined ? T('Between {a} and {b} on {r}.', { a: nn(b.a), b: nn(b.b), r: esc(b.r) }) : T('Next to {a} on {r}.', { a: nn(b.a ?? b.b), r: esc(b.r) })} ${T('Move the map until the pin is on the stop.')}</p><div class="act"><button data-f="save">${T('Stop is here')}</button><button data-f="here" class="alt">${T('I am standing at it')}</button><button data-f="skip" class="alt">${T('Skip')}</button><button data-f="end" class="alt">${n ? T('Finish ({n} placed)', { n: num(n) }) : T('Finish')}</button></div>`;
  view.gx = S.p[0]; view.gy = S.p[1]; view.gs = S.ap === 2 ? 420 : 110; anim();
}
// One tap at the kerb: the phone's position becomes the stop's position, on this phone at once and for everyone when sent.
function atStop(s, b) {
  if (!navigator.geolocation) return; const was = b.textContent, S = G.S[s], no = t => { b.textContent = T(t); setTimeout(() => { b.textContent = was; }, 5000); }; b.textContent = T('Finding you…');
  const use = (p, acc) => {
    if (acc > 60) return no('Your position is not exact enough yet. Step into the open and try again.'); if (G.D(p, S.p) > (S.ap > 2 ? 10 : 4)) return no('You seem to be far from this stop.');
    placeStop(s, p); if (res) draw(); const n = unsent().slice(0, 60); view.gx = p[0]; view.gy = p[1]; view.gs = 700; anim(); $('mapbox').scrollIntoView({ block: 'nearest' }); $('pop').hidden = false;
    $('pop').innerHTML = `<button class="x" aria-label="Close">×</button><h3>${T('Thank you. {x} is placed.', { x: esc(sname(s)) })}</h3><p>${T('It is right on this phone now. Send it to put it right for everyone. That opens a public GitHub report with the stop name and position.')}</p><div class="act"><a class="btn" data-fix="send" target="_blank" rel="noopener" href="${esc(fixLink(n))}">${T('Send')}</a></div>`;
  };
  // Waits a few seconds for the GPS to settle, then takes the first exact enough position.
  const known = () => me && Date.now() - me.t < 60000; (known() ? f => f(null) : gpsOn)(bad => { if (bad) return no(bad); const t0 = Date.now(), look = () => { const live = known(); if (live && me.acc <= 60) return use(me.p, me.acc); if (Date.now() - t0 > 12000) return live ? use(me.p, me.acc) : no('No location found'); setTimeout(look, 600); }; look(); });
}
const fixLink = l => `${REPO}/issues/new?title=${encodeURIComponent('Stop positions: ' + l.length)}&body=${encodeURIComponent(fixText(l))}`;
$('pop').addEventListener('click', e => { if (e.target.closest('[data-fix=send]')) { for (const n of unsent().slice(0, 60)) sent[n] = 1; store.set('sent', sent); setTimeout(() => { $('pop').hidden = true; }, 400); } });
function saveFix(p) { placeStop(fix.q[fix.i], p); fix.i++; showFix(); }
function placeStop(s, p) { const S = G.S[s], [lo, la] = ll(p); fixes[S.n] = [+la.toFixed(5), +lo.toFixed(5)]; delete sent[S.n]; store.set('fixes', fixes); store.set('sent', sent); S.p = p; S.ap = 0; const it = items.find(x => x.stops && x.stops.includes(s)); if (it && (it.ap > 1 || it.stops.length === 1)) { it.p = p; it.ap = 0; } }
$('pop').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b || !fix) return; const f = b.dataset.f; if (f === 'save') saveFix(un(W / 2, H / 2)); else if (f === 'skip') { fix.i++; showFix(); } else if (f === 'end') endFix(); else if (navigator.geolocation) navigator.geolocation.getCurrentPosition(g => { const p = X.xy(g.coords.latitude, g.coords.longitude); view.gx = p[0]; view.gy = p[1]; view.gs = 1000; anim(); }, () => { b.textContent = T('No location found'); }, { enableHighAccuracy: true, timeout: 12000 }); });
const fixText = l => l.map(n => `${n} | ${fixes[n][0]} | ${fixes[n][1]}`).join('\n');
function fixPanel() { // shown under the "Bus number or stop" tab
  if (!HOSTED) return ''; const n = unsent(), batch = n.slice(0, 60);
  return `<div class="sec"><h2>${T('Help place bus stops')}</h2><p>${T('{n} stops are only roughly placed. If you know the city, you can put them right. It takes a few seconds each.', { n: num(fixQueue().length) })}</p><div class="act"><button data-fix="go">${T('Place stops')}</button></div>${n.length ? `<p>${T('{n} placed by you and not sent yet. Sending opens a public GitHub report with the stop names and positions.', { n: num(n.length) })}</p><div class="act"><a class="btn" data-fix="send" target="_blank" rel="noopener" href="${esc(fixLink(batch))}">${T('Send')}</a><button class="alt" data-fix="copy">${T('Copy as text')}</button></div>` : ''}</div>`;
}
$('out').addEventListener('click', e => { const b = e.target.closest('[data-fix]'); if (!b) return; const f = b.dataset.fix; if (f === 'go') startFix(); else if (f === 'one') startFix(+b.dataset.stop); else if (f === 'copy') navigator.clipboard.writeText(fixText(unsent())).then(() => { b.textContent = T('Copied'); }, () => {}); else if (f === 'send') { for (const n of unsent().slice(0, 60)) sent[n] = 1; store.set('sent', sent); setTimeout(() => { $('tabF').onclick(); }, 400); } });

async function start() {
  css(); speak(store.get('lang', /^bn/.test(navigator.language) ? 'bn' : 'en'), true); warm(); let net, places;
  try { [net, places] = await Promise.all(['network.json', 'places.json'].map(f => fetch(f + V).then(r => { if (!r.ok) throw r.status; return r.json(); }))); }
  catch { $('load').textContent = 'The route data did not load. Check your connection and reload.'; return; }
  { for (const n in fixes) { const d = s => Math.hypot(s[1] - fixes[n][0], s[2] - fixes[n][1]), s = net.stops.filter(s => s[3] === 'b' && s[0] === n).sort((a, b) => d(a) - d(b))[0]; if (s) { [s[1], s[2]] = fixes[n]; s[4] = 0; } } } // this phone's own fixes count at once
  G = X.load(net); pace();
  try { const s = await fetch('service.json' + V, { cache: 'no-cache' }).then(r => r.json()); notices = X.changes(G, s.notices, new Date(Date.now() + 330 * 6e4).toISOString().slice(0, 10)); } catch { /* the normal timetable stands */ } G.river = net.river.map(pairs); G.canal = net.canal.map(pairs); items = X.index(G, places);
  const seen = new Set(); G.P.forEach(p => { if ('mr'.includes(p.m)) for (let i = 1; i < p.q.length; i++) { const a = p.q[i - 1], b = p.q[i], k = p.m + Math.min(a, b) + '-' + Math.max(a, b); if (seen.has(k) || !G.sh[k.slice(1)]) continue; seen.add(k); const s = seg(a, b).p; lines.push({ m: p.m, p: s, b: bb(s), c: p.m === 'm' ? LINE[G.R[p.r].n.split(' ')[0]] : '' }); } });
  const BIG = new Set(['Kolkata', 'Howrah', 'Salt Lake', 'New Town', 'Barrackpore', 'Barasat', 'Baruipur', 'Serampore', 'Uluberia', 'Kalyani', 'Budge Budge']), MID = new Set(['Behala', 'Jadavpur', 'Gariahat', 'Ballygunge', 'Alipore', 'Tollygunge', 'Shyambazar', 'Dum Dum', 'Garia', 'Kasba', 'Tangra', 'Rajarhat', 'Bally', 'Santragachi', 'Shibpur', 'Sonarpur', 'Joka', 'Baranagar', 'Lake Town']), got = new Set();
  for (const p of places) { const n = p[0]; if (got.has(n) || !['Area', 'Town'].includes(p[3])) continue; const r = BIG.has(n) ? 6 : MID.has(n) ? 20 : p[1] > 22.4 && p[1] < 22.75 && p[2] > 88.25 && p[2] < 88.52 ? 85 : 999; if (r < 999) { got.add(n); areas.push({ n, p: X.xy(p[1], p[2]), r, big: r === 6 }); } } areas.sort((a, b) => a.r - b.r);
  setTimeout(ownSpots, 1200, places); vehicles(); count(); setInterval(count, 3000); requestAnimationFrame(frame); startGL(); startGPS();
  const s = window.claude?.hot?.data, last = store.get('rec', [])[0], a = s?.from || last?.a, b = s?.to || last?.b;
  const lk = fromLink(); if (lk) { set('from', back(lk[0])); set('to', back(lk[1])); history.replaceState(null, '', location.pathname); return go(); }
  if ($('from').value || $('to').value) return go();
  if (a && b) { set('from', back(a)); set('to', back(b)); } else { set('from', X.find(items, 'Garia', 1)[0]); set('to', X.find(items, 'Sector V', 1)[0]); } go();
}
window.claude?.hot?.snapshot?.(() => ({ from: pick.from && { n: pick.from.n, p: pick.from.p }, to: pick.to && { n: pick.to.n, p: pick.to.p } }));
start();
}
