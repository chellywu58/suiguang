/* 碎光：規則、電腦對手（畫面無關，網頁和測試共用）
   窗上 19 格：0 是中心，1–6 內圈，7–18 外圈。顏色 0 火 1 霜 2 森 3 星 4 稜鏡，-1 空。
   闖關（s.m 有值）才有的東西：8 石塊、9 影子（佔格，旁邊有玻璃碎就會散）；
     m.st / m.sh 開場的石塊與影子、m.tr 敵人能力、m.up 玩家的祝福、m.round 從第幾輪開始。沒有 s.m 時規則和原本完全一樣。
   行動：'0'–'2' 手牌位置 + 'a'–'s' 格子；'u' 大魔法。每回合嵌兩片，嵌完才結算；星光魔法再多嵌一片。 */
const Glass = (() => {
  const N = 19, NEED = 6, BELL = 7, HP = [22, 22], POW = [0, 0, 0, 3, 6, 9, 13];
  const ADJ = Array.from({ length: N }, () => []);
  const link = (a, b) => { ADJ[a].push(b); ADJ[b].push(a); };
  for (let k = 0; k < 6; k++) { link(0, 1 + k); link(1 + k, 1 + (k + 1) % 6); link(1 + k, 7 + 2 * k); link(1 + k, 8 + 2 * k); }
  for (let k = 0; k < 12; k++) link(7 + k, 7 + (k + 1) % 12);
  const next = g => { g.r = (g.r + 0x6D2B79F5) | 0; let t = Math.imul(g.r ^ (g.r >>> 15), 1 | g.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  function take(g, p) {
    if (!g.bag[p].length) { const b = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(next(g) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } g.bag[p] = b; }
    return g.bag[p].pop();
  }
  function create(s) {
    const hp = s.hp || [0, 2], g = { r: s.seed | 0, fl: s.fl, hp: [HP[0] + hp[0], HP[1] + hp[1]], hand: [[], []], ice: [[0, 0, 0], [0, 0, 0]], ch: [0, 0], bag: [[], []], b: Array(N).fill(-1), turn: 0, turns: 0, round: 1, used: false, left: 1, fresh: true, over: false, winner: -1, best: [0, 0], cast: [0, 0], path: [] };
    g.max = g.hp.slice(); const m = g.m = s.m || null;
    if (m) { g.q = { doom: DOOM, dealt: 0, ward: 1, n: 0 }; if (m.round) g.round = m.round; if (up(g, 'charge')) g.ch[0] = 3; for (const c of m.st || '') g.b[c.charCodeAt(0) - 97] = 8; for (const c of m.sh || '') g.b[c.charCodeAt(0) - 97] = 9; }
    const b0 = g.b.slice(), n0 = Math.min(8, 13 - b0.filter(x => x > 4).length);
    for (const p of [0, 1]) for (let i = 0; i < 3; i++) g.hand[p].push(take(g, p));
    if (up(g, 'prism')) g.hand[0][2] = 4;
    // 開場先嵌八片，相鄰的不同色
    for (let k = 0; k < n0;) { const i = Math.floor(next(g) * N), c = k % 4; if (g.b[i] < 0 && ADJ[i].every(x => g.b[x] !== c)) { g.b[i] = c; k++; } else if (next(g) < .02) { g.b = b0.slice(); k = 0; } }
    return g;
  }
  const clone = g => ({ ...g, hp: g.hp.slice(), hand: [g.hand[0].slice(), g.hand[1].slice()], ice: [g.ice[0].slice(), g.ice[1].slice()], ch: g.ch.slice(), bag: [g.bag[0].slice(), g.bag[1].slice()], b: g.b.slice(), best: g.best.slice(), cast: g.cast.slice(), path: g.path.slice(), q: g.q && { ...g.q } });
  function flood(b, i, c) { const s = [i], seen = new Set(s); while (s.length) for (const n of ADJ[s.pop()]) if (!seen.has(n) && (b[n] === c || b[n] === 4)) { seen.add(n); s.push(n); } return [...seen]; }
  /* 現在窗上（從 at 這幾格算起）連成三片以上的組 */
  function groups(b, at) {
    const out = [];
    for (let k = 0; k < 4; k++) { const seen = new Set(); for (const i of at) if (!seen.has(i) && (b[i] === k || b[i] === 4)) { const c = flood(b, i, k); c.forEach(x => seen.add(x)); if (c.length > 2 && c.some(x => b[x] === k)) out.push({ c: k, cells: c }); } }
    return out;
  }
  const ALL = [...Array(N).keys()];
  const tr = (g, k) => !!g.m && !!g.m.tr && g.m.tr.includes(k), up = (g, k) => !!g.m && !!g.m.up && g.m.up.includes(k), DOOM = 4, BREAK = 6;
  const extra = (g, p, s) => !g.m ? 0 : p ? (tr(g, 'rage') && g.hp[1] * 2 <= g.max[1] ? 2 : 0) : (up(g, 'might') && g.fl[0] === s.c ? 1 : 0) + (up(g, 'crit') && s.cells.length > 4 ? 2 : 0);
  const power = (g, p, s) => POW[Math.min(6, s.cells.length)] + (g.fl[p] === s.c ? 1 : 0) + (g.round >= BELL ? 2 : 0) + extra(g, p, s);
  /* 一道魔法的效果：[傷害, 回血, 結冰片數, 再一次] */
  function effect(g, p, s) { const e = effect0(g, p, s); if (!p && tr(g, 'armor')) e[0] = Math.max(1, e[0] - 1); return e; }
  function effect0(g, p, s) { const w = power(g, p, s), h = Math.ceil(w / 2); return s.c === 0 ? [w + 1, 0, 0, 0] : s.c === 1 ? [h + 1, 0, s.cells.length > 4 ? 2 : 1, 0] : s.c === 2 ? [h, h + 1, 0, 0] : [h, 0, 0, 1]; }
  const canUlt = g => !g.over && !g.used && g.fresh && g.ch[g.turn] >= NEED;
  const canPlace = (g, s, i) => !g.over && s >= 0 && s < 3 && i >= 0 && i < N && g.b[i] < 0 && g.hand[g.turn][s] >= 0 && !g.ice[g.turn][s];
  function freeze(g, q, n) { if (!q && up(g, 'warm')) return []; const f = [0, 1, 2].filter(i => !g.ice[q][i]), out = []; while (n-- && f.length > 1) { const i = f.splice(Math.floor(next(g) * f.length), 1)[0]; g.ice[q][i] = 1; out.push(i); } return out; }
  function hit(g, p, d, h) { const q = 1 - p; if (g.m && d) { if (p && g.q.ward && up(g, 'ward')) { g.q.ward = 0; d = Math.max(0, d - 4); } if (!p) g.q.dealt += d; } g.hp[q] = Math.max(0, g.hp[q] - d); g.hp[p] = Math.min(g.max[p], g.hp[p] + h); if (!g.hp[q] && !g.over) { g.over = true; g.winner = p; } }
  /* 闖關：一方出完手之後，敵人的能力發動 */
  function after(g, p, ev) {
    const q = g.q, say = (k, o) => ev({ t: 'trait', k, ...o, b: g.b.slice(), hp: g.hp.slice() }), free = () => ALL.filter(i => g.b[i] < 0), any = l => l[Math.floor(next(g) * l.length)];
    if (!p) { if (tr(g, 'doom') && q.dealt >= BREAK) { q.doom = DOOM + 1; say('broke', {}); } q.dealt = 0; return; }
    q.n++;
    if (tr(g, 'regen') && g.hp[1] < g.max[1]) { g.hp[1]++; say('regen', { h: 1 }); }
    if (tr(g, 'mason') && q.n % 2 === 0 && free().length > 7) { const i = any(free()); g.b[i] = 8; say('mason', { i }); }
    if (tr(g, 'dark')) { const sh = ALL.filter(i => g.b[i] === 9); if (sh.length) { hit(g, 1, Math.min(2, sh.length), 0); say('dark', { d: Math.min(2, sh.length), cells: sh }); if (g.over) return; } if (q.n % 2 && sh.length < 5 && free().length > 6) { const i = any(free()); g.b[i] = 9; say('shade', { i }); } }
    if (tr(g, 'chill') && q.n % 2 === 0 ) { const s = freeze(g, 0, 1); if (s.length) say('chill', { s: s[0] }); }
    if (tr(g, 'doom') && --q.doom <= 0) { q.doom = DOOM; hit(g, 1, 6, 0); say('doom', { d: 6 }); }
  }
  function apply(g, a, out) {
    if (g.over) return false; const p = g.turn, q = 1 - p, ev = e => out && out.push(e);
    if (a === 'u') {
      if (!canUlt(g)) return false; g.used = true; g.ch[p] = 0; const f = g.fl[p]; let ice = [];
      if (f === 0) hit(g, p, 5, 0); if (f === 1) { hit(g, p, 2, 0); ice = freeze(g, q, 2); } if (f === 2) hit(g, p, 3, 6);
      if (f === 3) { g.hand[p] = [take(g, p), take(g, p), 4]; g.ice[p] = [0, 0, 0]; }
      ev({ t: 'ult', p, f, ice, hp: g.hp.slice() }); if (g.over) ev({ t: 'over', p }); return true;
    }
    const s = +a[0], i = a.charCodeAt(1) - 97; if (a.length !== 2 || !canPlace(g, s, i)) return false;
    const c = g.hand[p][s]; g.b[i] = c; g.fresh = false; ev({ t: 'place', p, s, i, c });
    g.hand[p][s] = -1; if (--g.left > 0 && [0, 1, 2].some(k => g.hand[p][k] >= 0 && !g.ice[p][k])) return true; // 手牌都結冰就提早結算
    const sp = groups(g.b, ALL), gone = new Set(); let more = false, sum = 0;
    if (sp.length) ev({ t: 'burst', p, n: sp.length });
    for (const x of sp) {
      const [d, h, n, m] = effect(g, p, x); sum += d + h; if (m) more = true; for (const y of x.cells) gone.add(y);
      hit(g, p, d, h); const ice = n ? freeze(g, q, n) : []; g.cast[p]++; g.path.push([p, x.c, x.cells.length]); ev({ t: 'cast', p, c: x.c, cells: x.cells, d, h, ice, m, hp: g.hp.slice() });
      if (!p && tr(g, 'thorn') && !g.over) { hit(g, 1, 1, 0); ev({ t: 'trait', k: 'thorn', d: 1, hp: g.hp.slice() }); }
    }
    if (g.m && sp.length) { const near = [...new Set([...gone].flatMap(y => ADJ[y]))].filter(y => g.b[y] > 4); for (const y of near) g.b[y] = -1; if (near.length) ev({ t: 'crumble', cells: near }); if (!p && sp.length > 1 && up(g, 'leech') && !g.over) { g.hp[0] = Math.min(g.max[0], g.hp[0] + 2); ev({ t: 'trait', k: 'leech', h: 2, hp: g.hp.slice() }); } }
    if (sp.length) { for (const y of gone) g.b[y] = -1; g.ch[p] = Math.min(NEED, g.ch[p] + gone.size); g.best[p] = Math.max(g.best[p], sum); ev({ t: 'clear', cells: [...gone] }); }
    if (g.over) { ev({ t: 'over', p }); return true; }
    for (let k = 0; k < 3; k++) if (g.hand[p][k] < 0) { g.hand[p][k] = take(g, p); ev({ t: 'draw', p, s: k, c: g.hand[p][k] }); }
    if (g.b.filter(x => x < 0).length < 3) { g.b.fill(-1); ev({ t: 'full' }); }
    if (more) { g.left = 1; ev({ t: 'again', p }); return true; }
    if (g.m) { after(g, p, ev); if (g.over) { ev({ t: 'over', p: g.winner }); return true; } }
    g.ice[p] = [0, 0, 0]; g.turn = q; g.turns++; g.used = false; g.left = 2; g.fresh = true; if (g.turns % 2 === 0) { g.round++; if (g.round === BELL) ev({ t: 'bell' }); }
    ev({ t: 'turn', p: q }); return true;
  }
  const dec = l => l.match(/u|[0-2][a-s]/g) || [];
  function replay(s, l) { if (!/^(u|[0-2][a-s])*$/.test(l)) return null; const g = create(s); for (const a of dec(l)) if (!apply(g, a)) return null; return g; }
  /* 用公開資訊估分：某人嵌完 n 片能拿幾分。回傳最好的幾種嵌法 */
  function worth(g, p, sp) { let v = 0, d0 = 0; for (const x of sp) { const [d, h, n, m] = effect(g, p, x); d0 += d; v += d + Math.min(h, g.max[p] - g.hp[p]) * .8 + n * 1.3 + (m ? 3 : 0) + x.cells.length * .3; } return v + (d0 >= g.hp[1 - p] ? 1000 : 0); }
  function plans(g, p, n) {
    const b = g.b, H = g.hand[p], ok = [0, 1, 2].filter(s => !g.ice[p][s] && H[s] >= 0), E = ALL.filter(i => b[i] < 0), out = [];
    if (n < 2 || ok.length < 2) { for (const s of ok) for (const i of E) { b[i] = H[s]; out.push({ m: [[s, i]], v: worth(g, p, groups(b, [i])) }); b[i] = -1; } return out; }
    for (let x = 0; x < ok.length; x++) for (let y = x + 1; y < ok.length; y++) { const same = H[ok[x]] === H[ok[y]];
      for (const i of E) { b[i] = H[ok[x]]; for (const j of E) if (b[j] < 0 && (!same || j > i)) { b[j] = H[ok[y]]; out.push({ m: [[ok[x], i], [ok[y], j]], v: worth(g, p, groups(b, [i, j])) }); b[j] = -1; } b[i] = -1; } }
    return out;
  }
  const code = m => m[0] + String.fromCharCode(97 + m[1]);
  function think(g, lv, rand) {
    rand = rand || Math.random; const p = g.turn, q = 1 - p, H = g.hand[p];
    if (canUlt(g) && (lv > 1 || rand() < .5) && (g.fl[p] !== 2 || g.max[p] - g.hp[p] >= 4)) return 'u';
    const c = plans(g, p, g.left).map(x => { let w = x.v + rand() * [0, 6, 1, .2][lv]; if (x.m.some(m => H[m[0]] === 4) && x.v < 8) w -= 4; return { ...x, w }; }).sort((a, b) => b.w - a.w);
    // 會看對手能怎麼利用剩下的玻璃；穩健的電腦看得少，老練的看得多
    if (lv > 1 && c[0].v < 900) {
      const few = c.slice(0, lv > 2 ? 9 : 3); for (let k = 0; k < (lv > 2 ? 5 : 0) && c.length > 14; k++) few.push(c[9 + Math.floor(rand() * (c.length - 9))]);
      for (const x of few) { const h = clone(g); for (const m of x.m) apply(h, code(m)); if (h.over) continue; let t = 0; for (const y of plans(h, q, 2)) if (y.v > t) t = y.v; x.w -= t * (lv > 2 ? .85 : .5); if (h.turn === p) x.w += 2; }
      few.sort((a, b) => b.w - a.w); return code(few[0].m[0]);
    }
    return code(c[0].m[0]);
  }
  return { N, NEED, BELL, ADJ, create, clone, apply, dec, replay, groups, effect, power, tr, up, DOOM, BREAK, canUlt, canPlace, think, ALL };
})();
if (typeof module !== 'undefined') module.exports = Glass;
