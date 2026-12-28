// node --test
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
require('../docs/router.js');
const read = f => JSON.parse(fs.readFileSync(path.join(__dirname, '../docs', f)));
const G = Router.load(read('network.json')), I = Router.index(G, read('places.json')), ALL = 'bnmraft';
const plan = (a, b, t = 570, day = 0) => Router.plan(G, Router.find(I, a)[0], Router.find(I, b)[0], t, day, ALL).list;
const uses = (l, re) => l.some(j => re.test(j.rides.map(r => G.R[r.r].m + ':' + G.R[r.r].n).join(' ')));

test('every stop on a route has a position', () => G.S.forEach(s => assert(Number.isFinite(s.la) && Number.isFinite(s.lo))));
test('spelling variants find the right place', () => { for (const [q, n] of [['shyam bazar', /Shyambazar/], ['rash behari', /Rashbehari/], ['sector 5', /Sector V/], ['airport', /Airport/]]) assert.match(Router.find(I, q)[0].n, n); });
test('formerly missing stops can be a start', () => { for (const s of ['Moulali', 'Chandni Market', 'Khanna Cinema', 'Tollygunge Phari']) assert(plan(s, 'Howrah').length, s); });
test('Garia to Sector V offers train plus Green Line', () => assert(uses(plan('Garia', 'Sector V'), /r:.* m:Green Line/)));
test('Howrah to Airport offers the metro all the way', () => assert(uses(plan('Howrah', 'Airport'), /m:Green Line m:Blue Line m:Yellow Line/)));
test('Dum Dum to Park Street is one metro ride', () => assert.equal(plan('Dum Dum', 'Park Street')[0].rides.length, 1));
test('no bus is boarded near midnight', () => plan('Behala', 'Esplanade', 1430).forEach(j => assert(!j.est)));
test('steps run forward in time', () => { for (const [a, b] of [['Barasat', 'Howrah'], ['Joka', 'Park Street'], ['New Town', 'Kalighat']]) for (const j of plan(a, b)) { let t = 570; for (const r of j.rides) { assert(r.dep >= t - .01 && r.arr > r.dep); t = r.arr; } } });

const BN = require('../docs/bn.js');
test('Bengali: every translated label keeps its placeholders', () => { for (const [e, b] of Object.entries(BN.ui)) for (const m of e.match(/\{\w+\}/g) || []) assert(b.includes(m), e); });
test('Bengali: every text the app asks for is translated', () => { const src = fs.readFileSync(path.join(__dirname, '../docs/app.js'), 'utf8'); for (const m of src.matchAll(/\bT\('((?:[^'\\]|\\.)*)'/g)) if (m[1]) assert(BN.ui[m[1]], m[1]); });
test('Bengali: typed names reach the right stop', () => { for (const [q, n] of [['মধ্যমগ্রাম', /Madhyamgram/], ['বাগুইআটি', /Bagui/], ['পাটুলি', /Patuli/], ['সোনারপুর', /Sonarpur/]]) assert(Router.find(I, BN.latin(q)).slice(0, 3).some(x => n.test(x.n)), q + ' ' + BN.latin(q)); });
test('Bengali: metro stations all have names', () => { const miss = G.S.filter(s => s.m === 'm' && !BN.names[s.k]).map(s => s.n); assert.deepEqual(miss, []); });

test('the page and the offline copy carry the same version', () => { const d = f => fs.readFileSync(path.join(__dirname, '../docs', f), 'utf8'), v = d('sw.js').match(/jabo-v(\d+)/)[1], h = [...d('index.html').matchAll(/\.js\?v=(\d+)/g)].map(m => m[1]); assert.equal(h.length, 6); assert(h.every(x => x === v), h.join()); });

test('no bus hop jumps between two places that share a name', () => { const far = []; for (const p of G.P) if ('bn'.includes(p.m)) for (let i = 1; i < p.q.length; i++) if (/Ramnagar/.test(G.S[p.q[i]].n + G.S[p.q[i - 1]].n) && G.D(G.S[p.q[i]].p, G.S[p.q[i - 1]].p) > 60) far.push(G.R[p.r].n); assert.deepEqual(far, []); });

test('300 random trips: always an answer, never faster than a train could go', () => { let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, c = I.filter(x => x.stops && x.w >= 16 && x.ap < 3 && Math.hypot(...x.p) < 16); let n = 0; while (n < 300) { const a = c[rnd() * c.length | 0], b = c[rnd() * c.length | 0], d = G.D(a.p, b.p); if (d < 2) continue; n++; const l = Router.plan(G, a, b, 600, 1, ALL).list; assert(l.length, a.n + ' > ' + b.n); for (const j of l) assert(d / (j.end - 600) * 60 < 45, a.n + ' > ' + b.n); } });
test('no bus is dragged far off course by one stop', () => { const bad = []; for (const p of G.P) if ('bn'.includes(p.m)) for (let i = 1; i + 1 < p.q.length; i++) { const [a, b, c] = [i - 1, i, i + 1].map(k => G.S[p.q[k]].p); if (G.D(a, c) < 8 && G.D(a, b) + G.D(b, c) - G.D(a, c) > 15) bad.push(G.R[p.r].n + ': ' + G.S[p.q[i]].n); } assert.deepEqual(bad, []); });
test('last train is after the first', () => { const j = plan('Howrah', 'Airport')[0], l = j.rides[0]; assert(Router.last(G, l, 0) > l.dep + 600); });

test('service changes: well formed, and the Orange Line is not offered before it opens', () => {
  const s = read('service.json'), H = Router.load(read('network.json')); for (const n of s.notices) { assert(n.line && n.en && n.bn && /^\d{4}-\d\d-\d\d$/.test(n.start)); assert(H.R.some(r => r.n === n.line), n.line); for (const k in n.hours || {}) assert(H.P.some(p => H.R[p.r].n === n.line && H.S[p.q[0]].n === k), k); }
  const first = g => Math.min(...g.P.filter(p => g.R[p.r].n === 'Orange Line').flatMap(p => p.w.map(w => w[1]))); assert.equal(first(H), 460); Router.changes(H, s.notices, '2026-12-28'); assert.equal(first(H), 520); });

test('arrive by: on time, legs connect, and leaving when told really gets you there', () => {
  let seed = 5; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, c = I.filter(x => x.stops && x.w >= 16 && x.ap < 3 && Math.hypot(...x.p) < 14); let n = 0, got = 0;
  while (n < 80) { const a = c[rnd() * c.length | 0], b = c[rnd() * c.length | 0]; if (G.D(a.p, b.p) < 2) continue; n++; const by = 540 + (rnd() * 600 | 0), day = rnd() * 6 | 0, { list } = Router.planBy(G, a, b, by, day, ALL); if (list.length) got++;
    for (const j of list) { assert(j.end <= by + .01, 'late'); let t = j.leave; for (const l of j.L) { if (l.walk) t += l.walk; else { assert(l.dep >= t - .01, `${a.n} > ${b.n}: a leg leaves before you are there`); assert(l.arr > l.dep); t = l.arr; } } assert(Math.abs(t - j.end) < .01); } }
  assert(got >= 78, got + ' of 80');
});
test('arrive by is about as good as trying every start time', () => { const p = q => Router.find(I, q)[0]; for (const [a, b] of [['Garia', 'Sealdah'], ['Barasat', 'Dum Dum'], ['Howrah', 'Sector V']]) { const by = 600, best = Math.max(...Router.planBy(G, p(a), p(b), by, 0, ALL).all.map(j => j.leave)); let scan = 0; for (let t = 430; t < 600; t += 3) for (const j of Router.plan(G, p(a), p(b), t, 0, 'mr').all) if (j.end <= by) scan = Math.max(scan, j.leave); assert(best >= scan - 3, `${a} > ${b}: ${best} vs ${scan}`); } });
test('another train: the rest of the trip is fitted around it', () => { const j = plan('Garia', 'Sector V').find(j => j.rides.length > 1 && j.rides[0].m === 'r'), k = j.L.indexOf(j.rides[0]), v = Router.trains(G, j.L[k], 0), l = v.find(x => x.dep > j.L[k].dep + 5), n = Router.retime(G, j, k, l, 0); assert(n && n.leave > j.leave && n.end > j.end - 1); let t = 0; for (const x of n.rides) { assert(x.dep >= t); t = x.arr; } });
test('arrive by: slow buses are allowed for at every change, not only at the end', () => { const p = q => Router.find(I, q)[0]; for (const [a, b] of [['Sonarpur', 'Sector V'], ['Behala', 'Howrah'], ['Barasat', 'Kalighat']]) for (const j of Router.planBy(G, p(a), p(b), 600, 2, ALL).all) { let t = j.leave; for (const l of j.L) { if (l.walk) { t += l.walk; continue; } assert(l.dep >= t - .01, a + ' > ' + b); t = l.dep + (l.arr - l.dep) * ('bna'.includes(l.m) ? Router.SLOW : 1); } assert(t <= 600.01, a + ' > ' + b + ' ' + t); } });
test('metro: real departures, right counts, whole run in order', () => {
  const want = { 'Blue Line': [256, 146], 'Green Line': [231, 110], 'Yellow Line': [120, 78], 'Purple Line': [84, 0] };
  for (const n in want) { const ps = G.P.filter(p => G.R[p.r].n === n); assert.equal(ps.length, 2, n); const c = d => ps.reduce((a, p) => a + p.t.filter(t => t[1] >> d & 1).length, 0); assert.deepEqual([c(0), c(6)], want[n], n); for (const p of ps) for (const v of p.c) { assert.equal(v.length, p.q.length); assert(v.every((x, i) => !i || x > v[i - 1])); } }
  const j = plan('Dum Dum', 'Park Street')[0].rides[0]; assert(!j.h && j.dep >= 570); });
test('government buses only: no private bus is offered', () => { const p = q => Router.find(I, q)[0]; let n = 0; for (const [a, b] of [['Behala', 'Howrah'], ['Garia', 'Sector V'], ['Barasat', 'Esplanade']]) for (const j of Router.plan(G, p(a), p(b), 600, 1, 'bng').all) for (const l of j.rides) { n++; assert(G.R[l.r].gov, G.R[l.r].n); } assert(n >= 3); });
test('arrive by: if leaving now gets you there in time, it is offered', () => { const p = q => Router.find(I, q)[0]; let n = 0; for (const [a, b] of [['Garia', 'Sector V'], ['Sonarpur', 'Esplanade'], ['Dum Dum', 'Kalighat'], ['Barasat', 'Howrah']]) for (let now = 480; now < 560; now += 7) { const f = Router.plan(G, p(a), p(b), now, 1, 'mrft').all.filter(j => j.end <= 600); if (!f.length) continue; n++; const l = Router.planBy(G, p(a), p(b), 600, 1, 'mrft', now).list; assert(l.length, `${a} > ${b} at ${now}`); for (const j of l) assert(j.leave >= now && j.end <= 600.01); } assert(n > 15); });

test('map labels: every kind has a name, colour, zoom and Bengali word, and every source points to a real kind', () => {
  const L = new Function(fs.readFileSync(path.join(__dirname, '../docs/labels.js'), 'utf8') + ';return LABELS')(), bn = fs.readFileSync(path.join(__dirname, '../docs/bn.js'), 'utf8');
  for (const [k, v] of Object.entries(L.kinds)) { assert.equal(v.length, 4, k); assert.match(v[1], /^#[0-9a-f]{6}$/); assert(v[2] > 0); assert(bn.includes('"' + v[0] + '":') || bn.includes("'" + v[0] + "':"), 'Bengali for ' + v[0]); }
  for (const k of Object.values(L.own)) assert(L.kinds[k], k); for (const f of L.famous) { assert(L.kinds[f[3]], f[0]); assert(f[1] > 22.4 && f[1] < 22.7 && f[2] > 88.2 && f[2] < 88.6, f[0]); }
  assert.equal(L.osm('hospital', 'hospital'), 'hospital'); assert.equal(L.osm('atm', 'atm'), undefined); });
