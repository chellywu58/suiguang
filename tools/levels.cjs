/* 產生 levels.js：手排六十關的盤面和目標，用試玩結果決定每關給幾片玻璃。用法：node tools/levels.cjs [只跑 從 到 輸出檔] */
global.Glass = require('../engine.js'); const Q = require('../quest.js'), fs = require('fs');
const A = 'abcdefghijklmnopqrs', w = (...n) => n.map(i => A[i]).join(''), IN = w(1, 2, 3, 4, 5, 6), OUT = A.slice(7), C = 'a', T1 = w(1, 3, 5), T2 = w(2, 4, 6), O1 = w(7, 9, 11, 13, 15, 17), O2 = w(8, 10, 12, 14, 16, 18), Q4 = w(7, 10, 13, 16), Q3 = w(7, 11, 15), TOP = w(18, 7, 8, 9), BOT = w(12, 13, 14, 15), P6 = w(7, 8, 11, 12, 15, 16), U = w(1, 2, 6), V = w(3, 4, 5);
// 每關：k 幾種顏色、c 收集 [火霜森星]、big 一次碎五片幾次、du/ic/st/sh 障礙。h 是難度（試玩過關率），越小越難
const L = [
  // 一、燼之迴廊：收集、五連、灰塵
  { k: 3, c: [6, 0, 0, 0] }, { k: 3, c: [6, 6, 0, 0] }, { k: 3, c: [3, 3, 6, 0] }, { k: 3, du: IN }, { k: 3, big: 1 }, { k: 4, c: [6, 0, 0, 6] }, { k: 3, du: C + O1 }, { k: 4, c: [6, 6, 6, 0] }, { k: 3, big: 2, c: [9, 0, 0, 0] }, { k: 4, du: IN + C, c: [9, 0, 0, 0] },
  { k: 4, c: [0, 9, 0, 9] }, { k: 3, du: T1 + T1 + O2 }, { k: 4, big: 2 }, { k: 4, c: [6, 6, 6, 6] }, { k: 3, du: IN + OUT, h: .5 },
  // 二、霜之塔：冰封
  { k: 3, ic: T1 + C, c: [0, 6, 0, 0] }, { k: 3, ic: Q4 }, { k: 4, ic: T1, c: [0, 9, 0, 0] }, { k: 3, ic: IN, du: IN }, { k: 3, ic: Q3, du: Q3 + C }, { k: 4, ic: Q4, big: 1 }, { k: 4, ic: O1 }, { k: 4, ic: C + Q3, c: [9, 9, 0, 0] }, { k: 3, ic: T2 + Q4, du: C }, { k: 4, ic: IN, h: .55 },
  { k: 4, ic: T1, du: IN }, { k: 3, ic: P6, big: 2 }, { k: 4, ic: TOP, c: [0, 9, 3, 0] }, { k: 4, ic: Q4, du: OUT }, { k: 4, ic: IN + Q3, h: .45 },
  // 三、鹿角森林：石塊
  { k: 3, st: T1, c: [0, 0, 6, 0] }, { k: 3, st: Q4 + Q4 }, { k: 4, st: C, c: [0, 0, 9, 0] }, { k: 3, st: C + C + T2 + T2 }, { k: 4, st: Q3, du: IN + C }, { k: 4, st: T1, ic: Q3 }, { k: 4, st: O1, c: [0, 0, 0, 6] }, { k: 3, st: Q4 + Q4, big: 1 }, { k: 4, st: U, ic: BOT }, { k: 4, st: T1 + T1, c: [0, 0, 9, 0], h: .5 },
  { k: 4, st: P6 + T1 }, { k: 4, st: Q4, du: IN + T1 }, { k: 3, st: IN + IN, big: 1 }, { k: 4, st: C + C + T1, ic: Q3 }, { k: 4, st: T1 + O1 + T1, h: .45 },
  // 四、星之書庫：影子，最後全部混在一起
  { k: 3, sh: C, c: [0, 0, 0, 0], du: T1 }, { k: 3, sh: w(7, 13), c: [4, 4, 0, 0] }, { k: 4, sh: w(3), c: [0, 0, 0, 7] }, { k: 4, sh: w(7, 13), du: IN + C }, { k: 4, sh: C, ic: T1 + Q4 }, { k: 3, sh: Q3, st: T2 + T2 }, { k: 4, sh: C, big: 2 }, { k: 4, sh: w(10, 16), ic: w(7, 13), st: C }, { k: 4, sh: w(7, 13), c: [6, 6, 6, 6] }, { k: 4, sh: Q3, du: C + T1 + T2, st: w(9, 13, 17), h: .5 },
  { k: 4, sh: w(1, 4), st: w(10, 16, 10, 16), du: w(7, 8, 13, 14, 0) }, { k: 4, sh: C, ic: Q4, st: T2 }, { k: 4, sh: Q4, c: [0, 0, 0, 8] }, { k: 4, ic: T1, st: Q3, du: C + T2, sh: w(9) }, { k: 4, sh: C, st: Q4, ic: T1, big: 1, du: T2, h: .4 },
];
let sd = 5; const rnd = () => { sd = (sd * 48271) % 2147483647; return sd / 2147483647; };
const [, , a = 0, b = L.length, out] = process.argv, res = [];
for (let n = +a; n < Math.min(+b, L.length); n++) {
  const l = L[n], use = [], M = 400;
  for (let k = 0; k < M; k++) { const g = Q.create({ ...l, s: 90 }, 7919 * n + k * 104729 + 1, k % 4); while (!g.over) { const m = Q.think(g, rnd); if (!m) break; Q.apply(g, m); } use.push(g.won ? 90 - g.left : 999); }
  use.sort((x, y) => x - y); const q = p => use[Math.min(M - 1, p * M | 0)], h = l.h || Math.max(.62, .95 - n * .006), s = Math.max(q(h), 8), { h: _, ...o } = l;
  res.push({ n: n + 1, s, t: [Math.max(1, Math.round(s - q(h * .62))), Math.max(2, Math.round(s - q(h * .27)))], ...o, ...(l.h ? { hard: 1 } : {}) });
  const r = res[res.length - 1]; if (r.t[1] <= r.t[0]) r.t[1] = r.t[0] + 1; console.error(n + 1, 's', s, 't', r.t.join(), 'q10', q(.1), 'q50', q(.5), 'q90', q(.9));
}
if (out) fs.writeFileSync(out, JSON.stringify(res));
