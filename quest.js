/* 光之旅：單人關卡的規則（畫面無關，網頁和試玩程式共用）
   每次嵌一片，連成三片同色就碎。mask 是每格的狀態：
   st 石塊（佔格，旁邊有玻璃碎就裂一層）、du 灰塵（在格子底下，玻璃在上面碎就擦掉一層）、
   ic 冰封（凍住的玻璃，第一次只碎冰）、sh 影子（佔格，會蔓延，旁邊碎就散） */
const Quest = (() => {
  const { ADJ, ALL, groups } = Glass, N = 19, NEED = 12, bits = s => { const a = Array(N).fill(0); for (const c of s || '') a[c.charCodeAt(0) - 97]++; return a; };
  const next = g => { g.r = (g.r + 0x6D2B79F5) | 0; let t = Math.imul(g.r ^ (g.r >>> 15), 1 | g.r); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const any = (g, l) => l[Math.floor(next(g) * l.length)];
  function take(g) { if (!g.bag.length) { const b = []; for (let c = 0; c < g.k; c++) b.push(c, c, c, c); if (g.k < 4) b.push(0); b.push(4); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(next(g) * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } g.bag = b; } return g.bag.pop(); }
  const open = (g, i) => g.b[i] < 0 && !g.st[i] && !g.sh[i];
  function create(L, seed, f, extra) {
    const g = { r: seed | 0, f, k: L.k || 4, left: L.s + (extra || 0), used: 0, b: Array(N).fill(-1), st: bits(L.st), du: bits(L.du), ic: bits(L.ic), sh: bits(L.sh), bag: [], hand: [], ch: 0, over: false, won: false, best: 0, need: { c: (L.c || [0, 0, 0, 0]).slice(), big: L.big || 0 } };
    for (let i = 0; i < 3; i++) g.hand.push(take(g));
    const put = i => { const c = [...Array(g.k).keys()].filter(c => ADJ[i].every(x => g.b[x] !== c)); g.b[i] = c.length ? any(g, c) : Math.floor(next(g) * g.k); };
    for (const i of ALL) if (g.ic[i]) put(i);
    let n = L.g === undefined ? 5 : L.g; for (let t = 0; n > 0 && t < 200; t++) { const i = Math.floor(next(g) * N); if (open(g, i)) { put(i); if (groups(g.b, ALL).length) g.b[i] = -1; else n--; } }
    return g;
  }
  const clone = g => ({ ...g, b: g.b.slice(), st: g.st.slice(), du: g.du.slice(), ic: g.ic.slice(), sh: g.sh.slice(), bag: g.bag.slice(), hand: g.hand.slice(), need: { c: g.need.c.slice(), big: g.need.big } });
  const sum = a => a.reduce((x, y) => x + y, 0);
  /* 還沒完成的目標：[種類, 剩幾個] */
  const goals = g => [...g.need.c.map((n, c) => ['c' + c, n]), ['big', g.need.big], ['du', sum(g.du)], ['ic', sum(g.ic)], ['st', sum(g.st)], ['sh', sum(g.sh)]];
  const done = g => goals(g).every(x => x[1] <= 0);
  const mask = g => ({ st: g.st.slice(), du: g.du.slice(), ic: g.ic.slice(), sh: g.sh.slice() });
  const snap = g => ({ b: g.b.slice(), m: mask(g), goals: goals(g) });
  /* 讓一批玻璃碎掉：處理冰、灰塵、旁邊的石塊和影子 */
  function smash(g, cells, col, ev) {
    const gone = [], ice = [], stone = [], shade = [], dust = [], near = new Set();
    for (const i of cells) { for (const j of ADJ[i]) near.add(j); if (g.ic[i]) { g.ic[i] = 0; ice.push(i); continue; } if (g.b[i] < 0) continue; const c = col === undefined ? g.b[i] : col; if (c < 4 && g.need.c[c] > 0) g.need.c[c]--; g.b[i] = -1; gone.push(i); if (g.du[i]) { g.du[i]--; dust.push(i); } }
    for (const j of near) { if (g.st[j]) { g.st[j]--; stone.push(j); } if (g.sh[j]) { g.sh[j] = 0; shade.push(j); g.shy = true; } }
    g.ch = Math.min(NEED, g.ch + gone.length); ev({ t: 'smash', c: col === undefined ? 3 : col, cells: cells.slice(), gone, ice, stone, shade, dust, ...snap(g) });
  }
  function settle(g, at, ev) {
    for (let n = 0; n < 12; n++) {
      const sp = groups(g.b, ALL); if (!sp.length) return n; ev({ t: 'burst', n, sp });
      const hit = new Set(); let big = 0; for (const x of sp) { g.best = Math.max(g.best, x.cells.length); if (x.cells.length > 4) big = 1; const c = x.cells.filter(i => !hit.has(i)); c.forEach(i => hit.add(i)); smash(g, c, x.c, ev); }
      // 一次碎五片以上：原地留下一片稜鏡
      if (big) { if (g.need.big > 0) g.need.big--; const i = at !== undefined && open(g, at) ? at : [...hit].find(i => open(g, i)); if (i !== undefined) { g.b[i] = 4; ev({ t: 'prism', i, ...snap(g) }); } at = undefined; }
    }
    return 12;
  }
  function finish(g, ev) {
    if (done(g)) { g.over = g.won = true; ev({ t: 'over' }); return; }
    // 影子每三手蔓延一格；這一手有驅散過就不動
    if (!g.shy && g.used % 3 === 0 && g.used !== g.spr && sum(g.sh) && sum(g.sh) < 7) { g.spr = g.used; const to = ALL.filter(i => !g.st[i] && !g.sh[i] && !g.ic[i] && ADJ[i].some(j => g.sh[j])); if (to.length) { const i = any(g, to); g.b[i] = -1; g.sh[i] = 1; ev({ t: 'creep', i, ...snap(g) }); } }
    if (!ALL.some(i => open(g, i))) { const l = ALL.filter(i => g.b[i] >= 0 && !g.ic[i]); g.left = Math.max(0, g.left - 2); if (l.length) { const n = { ...g.need, c: g.need.c.slice() }; for (const i of l) g.b[i] = -1; g.need = n; ev({ t: 'full', cells: l, ...snap(g) }); } else g.left = 0; }
    if (g.left <= 0) { g.over = true; ev({ t: 'over' }); }
  }
  const canUlt = g => !g.over && g.ch >= NEED;
  function apply(g, a, out) {
    if (g.over) return false; const ev = e => out && out.push(e); g.shy = false;
    if (a === 'u') {
      if (!canUlt(g)) return false; g.ch = 0; ev({ t: 'ult', f: g.f });
      if (g.f === 0) { // 隕火：砸開四個障礙，不夠就砸玻璃
        const l = ALL.filter(i => g.st[i] || g.sh[i] || g.ic[i] || g.du[i]), cells = []; while (cells.length < 4 && l.length) cells.push(l.splice(Math.floor(next(g) * l.length), 1)[0]);
        const more = ALL.filter(i => g.b[i] >= 0 && !cells.includes(i)); while (cells.length < 4 && more.length) cells.push(more.splice(Math.floor(next(g) * more.length), 1)[0]);
        const gone = []; for (const i of cells) { if (g.sh[i]) { g.sh[i] = 0; g.shy = true; } else if (g.st[i]) g.st[i]--; else if (g.ic[i]) g.ic[i] = 0; else { if (g.b[i] >= 0) { const c = g.b[i]; if (c < 4 && g.need.c[c] > 0) g.need.c[c]--; g.b[i] = -1; gone.push(i); } if (g.du[i]) g.du[i]--; } }
        ev({ t: 'smash', c: 0, cells, gone, ice: [], stone: [], shade: [], dust: [], ...snap(g) });
      }
      if (g.f === 1) { g.left += 3; ev({ t: 'more', n: 3 }); }
      if (g.f === 2) { const n = [0, 0, 0, 0]; g.b.forEach(c => { if (c >= 0 && c < 4) n[c]++; }); const w = n.map((v, c) => v ? v + (g.need.c[c] > 0 ? 3 : 0) : 0), c = w.indexOf(Math.max(...w)), l = ALL.filter(i => g.b[i] === c); if (l.length) smash(g, l, c, ev); }
      if (g.f === 3) { g.hand = [4, 4, take(g)]; ev({ t: 'draw' }); }
      settle(g, undefined, ev); if (done(g)) { g.over = g.won = true; ev({ t: 'over' }); } return true;
    }
    const s = +a[0], i = a.charCodeAt(1) - 97; if (a.length !== 2 || !(s >= 0 && s < 3) || !(i >= 0 && i < N) || !open(g, i)) return false;
    g.b[i] = g.hand[s]; g.left--; g.used++; ev({ t: 'place', s, i, c: g.b[i] }); g.hand[s] = take(g); settle(g, i, ev); finish(g, ev); return true;
  }
  /* 這一片放在這裡會碎幾片（畫面提示用） */
  function peek(g, c, i) { const b = g.b.slice(); b[i] = c; const s = new Set(); for (const x of groups(b, [i])) x.cells.forEach(y => s.add(y)); return s.size; }
  const stars = (L, g) => !g.won ? 0 : g.left >= L.t[1] ? 3 : g.left >= L.t[0] ? 2 : 1;
  /* 試玩：看一手，另外估計「湊到兩片」的價值。用來抓每關的步數 */
  function think(g, rand) {
    const val = h => { const G = goals(h); let v = 0; for (const [k, n] of G) v -= n * (k === 'big' ? 9 : k === 'sh' ? 4 : k[0] === 'c' ? 2 : 4); const seen = new Set(); for (const i of ALL) if (h.b[i] >= 0 && h.b[i] < 4 && !seen.has(i)) { const s = [i], c = h.b[i], z = [i]; seen.add(i); while (s.length) for (const j of ADJ[s.pop()]) if (!seen.has(j) && h.b[j] === c) { seen.add(j); s.push(j); z.push(j); } if (z.length === 2) { v += 1.6; if (h.need.c[c] > 0) v += 1; for (const k of z) { if (h.du[k] || h.ic[k]) v += .8; for (const j of ADJ[k]) if (h.st[j] || h.sh[j]) v += .3; } } } return v - ALL.filter(i => h.b[i] >= 0).length * .12; };
    if (canUlt(g)) return 'u'; let b = null, w = -1e9; for (const s of [0, 1, 2]) if (g.hand.indexOf(g.hand[s]) === s) for (const i of ALL) if (open(g, i)) { const h = clone(g), a = s + String.fromCharCode(97 + i); apply(h, a); const v = val(h) + (rand || Math.random)() * 1.5 - (g.hand[s] === 4 ? 1.5 : 0) + (h.won ? 1e6 : 0); if (v > w) { w = v; b = a; } } return b;
  }
  return { N, NEED, create, clone, apply, goals, done, canUlt, open, peek, stars, think, mask };
})();
if (typeof module !== 'undefined') module.exports = Quest;
