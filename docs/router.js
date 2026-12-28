// Trip search for Kolkata. Works in the browser and in Node, no server needed.
(function (root) {
  const DAYWALK = 4.6, WIND = 1.3, ROAD = 1.45; // walking km/h; walking and bus-road distance over straight distance
  const norm = s => s.toLowerCase().replace(/jai hind bimanbandar/, 'airport').replace(/salt ?lake,? (?=sec)|(?<=sector v) \(?salt ?lake\)?/g, '').replace(/sector 5/, 'sector v').replace(/\(.*?\)/g, '').replace(/\b(more|mor|crossing|bus stop|bus stand|busstand|bus terminus|terminus|rail station|railway station|junction|metro|station)\b/g, '').replace(/[^a-z0-9]/g, '');
  // Bengali place names are spelt many ways in English; this folds the common variants together.
  const FOLD = [['sh', 's'], ['ch', 'c'], ['th', 't'], ['dh', 'd'], ['bh', 'b'], ['kh', 'k'], ['gh', 'g'], ['ph', 'f'], ['ee', 'i'], ['oo', 'u'], ['ou', 'u'], ['w', 'b'], ['v', 'b'], ['z', 'j'], ['y', 'i'], ['q', 'k'], ['o', 'a']];
  const skel = s => { s = norm(s); for (const [a, b] of FOLD) s = s.split(a).join(b); return s.replace(/(.)\1+/g, '$1'); };
  const xy = (la, lo) => [(lo - 88.36) * 102.7, (la - 22.57) * 111.2];
  const walkMin = km => km * WIND / DAYWALK * 60;

  function load(net) {
    const S = net.stops.map(s => ({ n: s[0], la: s[1], lo: s[2], m: s[3], ap: s[4], near: s[5], p: xy(s[1], s[2]), k: norm(s[0]), at: [] }));
    const R = net.routes.map(r => ({ n: r[0], l: r[1], m: r[2], ok: r[3], ac: r[4], gov: r[5] }));
    const P = net.pats.map((p, i) => { p[1].forEach((s, j) => S[s].at.push([i, j])); return { r: p[0], q: p[1], c: p[2], w: p[3], t: p[4], m: R[p[0]].m }; });
    const river = [];
    net.river.forEach(v => { for (let i = 0; i + 3 < v.length; i += 2) river.push([xy(v[i], v[i + 1]), xy(v[i + 2], v[i + 3])]); });
    const side = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const wet = (a, b) => river.some(([c, d]) => side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0);
    const D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const cell = new Map(), key = p => Math.floor(p[0]) + ',' + Math.floor(p[1]);
    S.forEach((s, i) => { if (s.at.length) { const k = key(s.p); cell.has(k) ? cell.get(k).push(i) : cell.set(k, [i]); } });
    const near = (p, r) => { const o = [], x = Math.floor(p[0]), y = Math.floor(p[1]), n = Math.ceil(r); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) for (const s of cell.get((x + i) + ',' + (y + j)) || []) { const d = D(p, S[s].p); if (d <= r) o.push([s, d]); } return o.sort((a, b) => a[1] - b[1]); };
    S.forEach((s, i) => {
      s.f = [];
      if (s.at.length) for (const [j, d] of near(s.p, 2)) {
        if (j === i) continue; const t = S[j], same = s.k && s.k === t.k;
        if (same) s.f.push([j, s.ap || t.ap ? Math.min(8, Math.max(2, walkMin(d))) : Math.max(1, walkMin(d))]);
        else if (d < .5 && s.ap < 2 && t.ap < 2 && !wet(s.p, t.p)) s.f.push([j, walkMin(d) + .5]);
      }
    });
    net.tr.forEach(([a, b, c]) => S[a].f.push([b, c]));
    return { S, R, P, near, wet, D, sh: net.sh, net };
  }

  // Stops you can walk to from a point. `own` are the stops the person picked by name.
  function access(G, pt, max) {
    const o = new Map(), own = pt.stops || [];
    own.forEach(s => o.set(s, 0));
    let c = G.near(pt.p, max).filter(([s]) => G.S[s].ap < 3 && !G.wet(pt.p, G.S[s].p));
    if (c.length + own.length < 3) c = G.near(pt.p, 5).filter(([s]) => G.S[s].ap < 3 && !G.wet(pt.p, G.S[s].p)).slice(0, 6);
    for (const [s, d] of c) if (!o.has(s)) o.set(s, walkMin(d) + (G.S[s].ap ? 4 : 0));
    return o;
  }

  function board(p, i, t, day) { // earliest departure from stop index i at or after t
    let best = null;
    if (p.t) { for (const tr of p.t) { const d = tr[0] + p.c[tr[2]][i]; if (d >= t && (tr[1] >> day & 1) && (!best || d < best.dep)) best = { dep: d, base: tr[0], c: p.c[tr[2]], no: tr[3] }; } return best; }
    for (const [m, a, b, h] of p.w) { if (!(m >> day & 1)) continue; const s = a + p.c[i], e = b + ('bna'.includes(p.m) ? Math.min(60, p.c[i]) : p.c[i]); if (t > e) continue; const d = t <= s ? s : t + h / 2; if (!best || d < best.dep) best = { dep: d, base: d - p.c[i], c: p.c, h }; }
    return best;
  }

  function search(G, from, to, t0, day, o) {
    const { S, P } = G, K = o.rides || 4, A = access(G, from, o.walk || 1), Z = access(G, to, o.walk || 1), out = [];
    let tau = new Map(), best = new Map(), marked = new Set(); const par = [new Map()];
    for (const [s, w] of A) { tau.set(s, t0 + w); best.set(s, t0 + w); marked.add(s); par[0].set(s, { start: 1, w }); }
    let goal = Infinity;
    for (let k = 1; k <= K; k++) {
      const pq = new Map(), nt = new Map(), pr = new Map(); par.push(pr);
      for (const s of marked) for (const [pi, j] of S[s].at) if (o.modes.includes(P[pi].m) && !(o.gov && 'bn'.includes(P[pi].m) && !G.R[P[pi].r].gov)) { const v = pq.get(pi); if (v === undefined || j < v) pq.set(pi, j); }
      for (const [pi, j0] of pq) {
        const p = P[pi]; let cur = null, bi = 0;
        for (let i = j0; i < p.q.length; i++) {
          const s = p.q[i];
          if (cur) { const a = cur.base + cur.c[i]; if (a < Math.min(best.get(s) ?? Infinity, goal)) { best.set(s, a); nt.set(s, a); pr.set(s, { pi, bi, ai: i, dep: cur.dep, arr: a, no: cur.no, h: cur.h }); } }
          const r = marked.has(s) ? tau.get(s) : undefined;
          if (r !== undefined && i < p.q.length - 1) { const b = board(p, i, r + (k > 1 ? 1.5 : 0), day); if (b && (!cur || b.dep < cur.base + cur.c[i] - .01)) { cur = b; bi = i; } }
        }
      }
      for (const [s, a] of [...nt]) if (pr.get(s).pi !== undefined) for (const [j, w] of S[s].f) if (a + w < (best.get(j) ?? Infinity)) { best.set(j, a + w); nt.set(j, a + w); pr.set(j, { foot: s, w, ride: pr.get(s) }); }
      let e = null;
      for (const [s, w] of Z) { const a = nt.get(s); if (a !== undefined && a + w < goal) { goal = a + w; e = [s, w]; } }
      if (e) out.push(trace(G, par, k, e, t0, goal));
      tau = nt; marked = new Set(nt.keys()); if (!marked.size) break;
    }
    return out;
  }

  function trace(G, par, k, [s, w], t0, end) {
    const L = []; if (w > .5) L.push({ walk: w, from: s, to: -1 });
    for (; k > 0; k--) {
      let r = par[k].get(s); if (r.foot !== undefined) { L.push({ walk: r.w, from: r.foot, to: s }); s = r.foot; r = r.ride; }
      const p = G.P[r.pi]; L.push({ pi: r.pi, r: p.r, m: p.m, bi: r.bi, ai: r.ai, dep: r.dep, arr: r.arr, no: r.no, h: r.h }); s = p.q[r.bi];
    }
    const st = par[0].get(s); if (st.w > .5) L.push({ walk: st.w, from: -1, to: s });
    L.reverse(); for (let i = L.length - 1; i > 0; i--) if (L[i].walk && L[i - 1].walk) { L[i - 1].walk += L[i].walk; L[i - 1].to = L[i].to; L.splice(i, 1); }
    const rides = L.filter(l => !l.walk), first = rides[0];
    const leave = Math.max(t0, first.dep - (first.h ? first.h / 2 : 2) - (L[0].walk || 0));
    const wk = L.reduce((a, l) => a + (l.walk || 0), 0);
    return { L, rides, leave, end, walk: wk, est: rides.some(l => 'bna'.includes(l.m)) };
  }

  const cost = (j, t0) => j.end - t0 + 7 * (j.rides.length - 1) + j.walk * .7 + j.rides.reduce((a, l) => a + ('bna'.includes(l.m) ? 4 : 0) + (l.arr - l.dep < 5 ? 4 : 0), 0);
  const legKm = (G, l) => { let d = 0; const q = G.P[l.pi].q; for (let i = l.bi; i < l.ai; i++) d += G.D(G.S[q[i]].p, G.S[q[i + 1]].p); return d; };

  function fare(G, j) { // rupees, from published slabs; autos have no published fare
    let sum = 0, auto = 0, mk = 0, blue = true;
    const slab = (km, t) => (t.find(x => km <= x[0]) || t[t.length - 1])[1];
    for (const l of j.rides) {
      const km = legKm(G, l), r = G.R[l.r];
      if (l.m === 'm') { mk += km * 1.1; if (!r.n.startsWith('Blue')) blue = false; }
      else if (l.m === 'a') auto++;
      else if (l.m === 'r') sum += slab(km * 1.1, [[15, 5], [40, 10], [60, 15], [90, 20], [999, 25]]);
      else if (l.m === 'f') sum += 7; else if (l.m === 't') sum += 7;
      else sum += r.ac ? 20 + 5 * Math.floor(km * ROAD / 5) : slab(km * ROAD, [[16, 10], [20, 11], [24, 12], [40, 16], [999, 25]]);
    }
    if (mk) sum += slab(mk, blue ? [[2, 5], [5, 10], [10, 15], [20, 20], [999, 25]] : [[2, 5], [5, 10], [10, 20], [999, 30]]);
    return { sum, auto };
  }

  // Temporary timetable changes (docs/service.json): shorter hours are clipped onto the normal ones.
  function changes(G, notices, today) {
    const on = notices.filter(n => n.start <= today && (!n.end || today <= n.end)), mn = t => +t.slice(0, 2) * 60 + +t.slice(3);
    for (const n of on) if (n.hours) for (const p of G.P) { const h = G.R[p.r].n === n.line && n.hours[G.S[p.q[0]].n]; if (!h) continue; if (p.t) { p.t = p.t.filter(t => t[0] >= mn(h[0]) && t[0] <= mn(h[1])); continue; } p.w = p.w.map(w => [w[0], Math.max(w[1], mn(h[0])), Math.min(w[2], mn(h[1])), w[3], w[4]]).filter(w => w[1] <= w[2]); }
    return on;
  }

  // Last departure of the day for the same ride, over every timetabled pattern that covers it.
  function last(G, l, day) {
    const { S, P } = G, p = P[l.pi], a = p.q[l.bi], b = p.q[l.ai]; let t = -1;
    for (const [pi, i] of S[a].at) { const q = P[pi]; if (q.m !== l.m || q.q.indexOf(b, i + 1) < 0) continue; if (q.t) { for (const tr of q.t) if (tr[1] >> day & 1) t = Math.max(t, tr[0] + q.c[tr[2]][i]); } else for (const w of q.w) if (w[0] >> day & 1) t = Math.max(t, w[2] + q.c[i]); }
    return t;
  }

  // Every bus or minibus number that also covers this stretch.
  function also(G, l) {
    if (!'bn'.includes(l.m)) return []; const { S, P, R } = G, p = P[l.pi], a = p.q[l.bi], b = p.q[l.ai];
    const grp = s => new Set([s, ...S[s].f.filter(([j]) => S[j].k === S[s].k).map(x => x[0])]), A = grp(a), B = grp(b), ride = l.arr - l.dep, o = new Map();
    for (const s of A) for (const [pi, i] of S[s].at) { const q = P[pi]; if (!'bn'.includes(q.m)) continue; for (let e = i + 1; e < q.q.length; e++) if (B.has(q.q[e])) { if (q.c[e] - q.c[i] <= ride * 1.35 + 3) o.set(R[q.r].n, R[q.r]); break; } }
    o.delete(R[l.r].n); return [...o.values()];
  }

  const SLOW = 1.35; // a bus or auto can take this much longer than the estimate
  const road = l => 'bna'.includes(l.m);

  // The same ride on other departures: every pattern of that kind that goes from one stop to the other.
  function same(G, l) {
    const p = G.P[l.pi], a = p.q[l.bi], b = p.q[l.ai]; if (road(l)) return [[l.pi, l.bi, l.ai]];
    const o = []; for (const [pi, i] of G.S[a].at) { const q = G.P[pi], e = q.m === l.m ? q.q.indexOf(b, i + 1) : -1; if (e > 0) o.push([pi, i, e]); } return o;
  }
  const ride = (G, l, pi, bi, ai, dep, arr, x) => ({ ...l, pi, bi, ai, r: G.P[pi].r, dep, arr, no: x.no, h: x.h });
  function trains(G, l, day) { // all timetabled departures of this ride that day, in order
    const o = []; for (const [pi, i, e] of same(G, l)) if (G.P[pi].t) for (const tr of G.P[pi].t) if (tr[1] >> day & 1) { const c = G.P[pi].c[tr[2]]; o.push(ride(G, l, pi, i, e, tr[0] + c[i], tr[0] + c[e], { no: tr[3] })); }
    return o.sort((a, b) => a.dep - b.dep).filter((x, i, v) => !i || x.dep !== v[i - 1].dep || x.no !== v[i - 1].no);
  }
  function onward(G, l, t, day) { // soonest arrival when at the stop from t
    let o = null; for (const [pi, i, e] of same(G, l)) { const b = board(G.P[pi], i, t, day); if (b && (!o || b.base + b.c[e] < o.arr)) o = ride(G, l, pi, i, e, b.dep, b.base + b.c[e], b); } return o;
  }
  function before(G, l, by, day) { // latest departure that is there by the given time, slow traffic allowed for
    let o = null; for (const [pi, i, e] of same(G, l)) { const p = G.P[pi];
      if (p.t) { for (const tr of p.t) { const c = p.c[tr[2]], d = tr[0] + c[i], a = tr[0] + c[e]; if (tr[1] >> day & 1 && a <= by && (!o || d > o.dep)) o = ride(G, l, pi, i, e, d, a, { no: tr[3] }); } continue; }
      const run = p.c[e] - p.c[i]; for (const [m, f, z, h] of p.w) { if (!(m >> day & 1)) continue; const d = Math.min(by - run * (road(l) ? SLOW : 1), z + (road(l) ? Math.min(60, p.c[i]) : p.c[i])); if (d >= f + p.c[i] && (!o || d > o.dep)) o = ride(G, l, pi, i, e, d, d + run, { h }); } }
    return o;
  }
  function backward(G, L, by, day) { let t = by; const o = []; for (let i = L.length - 1; i >= 0; i--) { if (L[i].walk) { o.unshift({ ...L[i] }); t -= L[i].walk; continue; } const x = before(G, L[i], t, day); if (!x) return null; o.unshift(x); t = x.dep - (x.h ? x.h / 2 : 0) - 1.5; } return o; }
  function forward(G, L, t, day) { const o = []; for (const l of L) { if (l.walk) { o.push({ ...l }); t += l.walk; continue; } const x = onward(G, l, t + 1.5, day); if (!x) return null; o.push(x); t = x.arr; } return o; }
  function finish(L, j) { // journey times from its timed legs
    const rides = L.filter(l => !l.walk), f = rides[0], z = rides[rides.length - 1], tail = L[L.length - 1].walk || 0;
    return { ...j, L, rides, leave: f.dep - (f.h ? f.h / 2 : 2) - (L[0].walk || 0), end: z.arr + tail };
  }
  // The same trip with leg k on another train; the rest is fitted around it.
  function retime(G, j, k, l, day) { const a = backward(G, j.L.slice(0, k), l.dep - 1.5, day), b = forward(G, j.L.slice(k + 1), l.arr, day); return a && b ? finish([...a, l, ...b], j) : null; }

  function choose(G, from, to, all, fair) {
    all.sort((a, b) => a.cost - b.cost); const res = [], sig = j => j.rides.map(l => l.m === 'n' ? 'b' : l.m).join('');
    for (const pass of [1, 0]) for (const j of all) if (res.length < 4 && !res.includes(j) && j.cost < all[0].cost * 1.7 + 15 && (!pass || !res.some(x => sig(x) === sig(j)))) res.push(j);
    res.sort((a, b) => a.cost - b.cost);
    const d = G.D(from.p, to.p), foot = d < 2.5 && !G.wet(from.p, to.p) ? walkMin(d) : 0;
    all.forEach(j => { j.fare = fare(G, j); }); return { list: res, all: all.filter(j => j.cost < all[0].cost * 2 + 20), foot };
  }
  const shape = (G, j) => j.rides.map(l => l.m === 'b' || l.m === 'n' ? 'b' + G.P[l.pi].q[l.bi] + '-' + G.P[l.pi].q[l.ai] : l.r).join('|');
  function sweep(G, from, to, t0, day, modes, each) {
    const has = m => [...m].filter(x => modes.includes(x)).join(''), V = [[modes], [has('mrft')], [has('bn')], [has('mbn')], [has('mr')], [has('m')], [has('rbn')], [has('mra')], [modes, .45]];
    for (const [m, walk] of V) if (m) for (const j of search(G, from, to, t0, day, { modes: m, walk, gov: modes.includes('g') })) each(j);
  }
  function plan(G, from, to, t0, day, modes) {
    const seen = new Map(); sweep(G, from, to, t0, day, modes, j => { const k = shape(G, j); j.cost = cost(j, t0); if (!seen.has(k) || seen.get(k).cost > j.cost) seen.set(k, j); });
    return choose(G, from, to, [...seen.values()]);
  }
  // Be there by a given time: find the ways to go, then fit each one backwards from the deadline.
  function planBy(G, from, to, by, day, modes, now = -1) {
    const seen = new Map();
    for (const lead of [130, 55]) sweep(G, from, to, Math.max(240, by - lead), day, modes, j => { const L = backward(G, j.L, by, day); if (!L) return; const x = finish(L, j), k = shape(G, x); if (x.leave < now) { if (x.rides[0].dep - (x.L[0].walk || 0) < now) return; x.leave = now; } /* no spare minutes, but still in time */ x.cost = cost({ ...x, end: by }, x.leave); if (!seen.has(k) || seen.get(k).cost > x.cost) seen.set(k, x); });
    return choose(G, from, to, [...seen.values()]);
  }

  // Name search over stops and landmarks.
  function index(G, places) {
    const items = [], by = new Map();
    G.S.forEach((s, i) => { if (!s.at.length) return; const l = by.get(s.k) || by.set(s.k, []).get(s.k), g = s.k && l.find(g => G.D(g.p, s.p) < 2); if (g) { g.stops.push(i); g.w += s.at.length; if (!g.m.includes(s.m)) g.m += s.m; if (s.ap < g.ap) { g.ap = s.ap; g.p = s.p; g.near = s.near; } if ('mr'.includes(s.m)) { g.n = s.n; g.p = s.p; } } else { const g = { n: s.n, p: s.p, stops: [i], m: s.m, ap: s.ap, near: s.near, w: s.at.length }; l.push(g); items.push(g); } });
    const seen = new Map(), towns = places.filter(p => p[3] === 'Area' || p[3] === 'Town').map(p => [xy(p[1], p[2]), p[0]]); // two places, one name: say which is which
    items.forEach(x => seen.has(x.n) ? seen.get(x.n).push(x) : seen.set(x.n, [x]));
    for (const l of seen.values()) if (l.length > 1) for (const x of l) { let b = null, bd = 99; for (const [p, n] of towns) { const d = G.D(p, x.p); if (d < bd && norm(n) !== x.n && norm(n) !== norm(x.n)) { bd = d; b = n; } } x.by = b; }
    for (const p of places) items.push({ n: p[0], p: xy(p[1], p[2]), t: p[3], rank: p[4], hint: p[5], alt: p[6] });
    for (const x of items) { x.k = norm(x.n); x.s = skel(x.n); x.toks = x.n.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); x.as = x.alt ? x.alt.split('|').map(skel) : []; }
    return items;
  }
  function lev(a, b, m) { if (Math.abs(a.length - b.length) > m) return 9; let r = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(r[j] + 1, n[j - 1] + 1, r[j - 1] + (a[i - 1] !== b[j - 1])); r = n; } return r[b.length]; }
  function find(items, q, lim = 8) {
    const k = norm(q) || q.toLowerCase().replace(/[^a-z0-9]/g, ''), s = skel(q) || k, T = q.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean); if (!k) return [];
    const o = [];
    for (const x of items) {
      let v = 0;
      if (x.k === k) v = 100; else if (x.s === s) v = 92; else if (x.as.includes(s)) v = 88; else if (x.k.startsWith(k)) v = 74; else if (x.s.startsWith(s)) v = 68;
      else if (T.every(t => x.toks.some(u => u.startsWith(t)))) v = 60; else if (k.length > 3 && x.k.includes(k)) v = 45; else if (x.as.some(a => a.startsWith(s))) v = 42;
      else if (s.length > 4) { const m = s.length > 7 ? 2 : 1, d = lev(s, x.s, m); if (d <= m) v = 55 - d * 8; }
      if (v) o.push([v + (x.stops ? 8 + Math.min(12, Math.log2(1 + x.w) * 1.6) + (/[mr]/.test(x.m) ? 6 : 0) - (x.ap > 2 ? 4 : 0) : (x.rank || 0) * .8) - x.n.length * .05, x]);
    }
    return o.sort((a, b) => b[0] - a[0]).slice(0, lim).map(x => x[1]);
  }
  root.Router = { load, plan, planBy, trains, retime, SLOW, index, find, also, last, changes, board, norm, skel, xy, legKm, walkMin, WIND };
})(typeof window === 'undefined' ? globalThis : window);
