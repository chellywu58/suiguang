/* 畫面：石牆、玫瑰窗、彩色玻璃、光束、碎片。全部用 canvas 畫，沒有圖檔 */
const GFX = (() => {
  const T = Math.PI * 2, rad = d => d * Math.PI / 180;
  // 深、中、亮、光
  const TONE = [['#6d0713', '#dd2130', '#ff9d62', '255,72,52'], ['#0a2378', '#2468dc', '#a6e6ff', '70,140,255'], ['#053d2c', '#14935a', '#c9f58e', '50,215,120'], ['#8a4300', '#f2a512', '#fff2b0', '255,186,54'], ['#7b5a9e', '#ffd9ef', '#ffffff', '255,225,250']];
  const EMB = ['M0-1C.12-.55.62-.3.62.25.62.7.32 1 0 1-.35 1-.62.7-.62.28-.62-.02-.42-.2-.36-.5-.2-.38-.14-.24-.12-.1.02-.4.06-.7 0-1Z', '', 'M0-1C.62-.6.78.1 0 .72-.78.1-.62-.6 0-1ZM0-.55V1M0 .1L.34-.2M0 .1L-.34-.2M0 .42L.3.16M0 .42L-.3.16', 'M0-1L.2-.2 1 0 .2.2 0 1-.2.2-1 0-.2-.2Z', 'M0-1L.72 0 0 1-.72 0ZM-.72 0H.72M0-1L-.24 0 0 1 .24 0Z'];
  for (let k = 0; k < 6; k++) { const a = k * T / 6, c = Math.cos(a), s = Math.sin(a), p = (r, d) => (Math.cos(a + d) * r).toFixed(2) + ' ' + (Math.sin(a + d) * r).toFixed(2); EMB[1] += `M0 0L${c.toFixed(2)} ${s.toFixed(2)}M${p(.86, .36)}L${p(.56, 0)}L${p(.86, -.36)}`; }
  const EP = EMB.map(d => new Path2D(d));
  /* ---- 格子形狀（單位圓，中心 0,0） ---- */
  const CELL = [];
  { const c = []; for (let k = 0; k < 48; k++) { const a = k / 48 * T, r = .172 + .02 * Math.cos(6 * a); c.push([Math.sin(a) * r, -Math.cos(a) * r]); } CELL.push({ pts: c, x: 0, y: 0, a: 0, r: .15 }); }
  const lobe = (deg, half, r0, r1, r2, gap, er, em) => {
    const p = [], w = r => rad(half) - Math.asin(gap / r), at = (r, a) => p.push([Math.sin(rad(deg) + a) * r, -Math.cos(rad(deg) + a) * r]);
    for (let k = 0; k <= 8; k++) at(r0, w(r0) * (1 - k / 4)); at((r0 + r1) / 2, -w((r0 + r1) / 2));
    for (let k = 0; k <= 26; k++) { const t = -1 + k / 13; at(r1 + (r2 - r1) * Math.pow(1 - Math.abs(t) ** 2.3, .62), w(r1) * t); } at((r0 + r1) / 2, w((r0 + r1) / 2));
    CELL.push({ pts: p, x: Math.sin(rad(deg)) * er, y: -Math.cos(rad(deg)) * er, a: rad(deg), r: em });
  };
  for (let k = 0; k < 6; k++) lobe(60 * k, 30, .235, .43, .585, .02, .42, .145);
  for (let k = 0; k < 12; k++) lobe(30 * k - 15, 15, .628, .83, .955, .018, .795, .13);
  const GEM = []; for (let k = 0; k < 6; k++) GEM.push([Math.sin(rad(60 * k + 30)) * .555, -Math.cos(rad(60 * k + 30)) * .555, .036]); for (let k = 0; k < 12; k++) GEM.push([Math.sin(rad(30 * k)) * .955, -Math.cos(rad(30 * k)) * .955, .03]);
  const path = (pts, k, x, y) => { const p = new Path2D(); pts.forEach((q, i) => i ? p.lineTo(q[0] * k + (x || 0), q[1] * k + (y || 0)) : p.moveTo(q[0] * k + (x || 0), q[1] * k + (y || 0))); p.closePath(); return p; };
  const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
  /* ---- 材質 ---- */
  function noise(n, sx, sy, oct) {
    const f = new Float32Array(n * n); let amp = 1, sum = 0;
    for (let o = 0; o < oct; o++) { const gx = sx << o, gy = sy << o, g = Array.from({ length: gx * gy }, rnd); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n * gx, v = y / n * gy, i = u | 0, j = v | 0, a = u - i, b = v - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), G = (p, q) => g[(q % gy) * gx + p % gx]; f[y * n + x] += amp * ((G(i, j) * (1 - s) + G(i + 1, j) * s) * (1 - t) + (G(i, j + 1) * (1 - s) + G(i + 1, j + 1) * s) * t); } sum += amp; amp *= .55; }
    return f.map(v => v / sum);
  }
  const tex = (f, n, fn) => { const c = cv(n, n), x = c.getContext('2d'), d = x.createImageData(n, n); for (let i = 0; i < n * n; i++) { const [r, g, b, a] = fn(f[i], i); d.data[i * 4] = r; d.data[i * 4 + 1] = g; d.data[i * 4 + 2] = b; d.data[i * 4 + 3] = a; } x.putImageData(d, 0, 0); return c; };
  let GL = null, ST = null;
  function textures() {
    if (GL) return; const n = 256, a = noise(n, 3, 9, 4);
    GL = tex(a, n, v => { const w = .5 + .5 * Math.sin(v * 34), k = (v - .5) * 1.7 + (w - .5) * .22; return k > 0 ? [255, 255, 255, Math.min(150, k * 420)] : [0, 0, 20, Math.min(140, -k * 380)]; });
    const g = GL.getContext('2d'); for (let i = 0; i < 46; i++) { const x = rnd() * n, y = rnd() * n, r = .6 + rnd() * 1.8; g.fillStyle = 'rgba(255,255,255,.5)'; g.beginPath(); g.ellipse(x, y, r, r * 1.5, .4, 0, T); g.fill(); g.strokeStyle = 'rgba(0,0,30,.3)'; g.lineWidth = .6; g.stroke(); }
    const b = noise(n, 6, 6, 5); ST = tex(b, n, (v, i) => { const e = (v - (b[(i + n * 2 + 2) % (n * n)] || v)) * 5, k = 70 + (v - .5) * 90 + e * 120 + rnd() * 9; return [k * 1.03, k * .97, k * .98, 255]; });
  }
  /* 在任意形狀裡畫一片彩色玻璃 */
  function pane(x, P, ex, ey, er, c, seed, R, ang) {
    const t = TONE[c]; x.save(); x.clip(P);
    if (c === 4) { const g = x.createConicGradient ? x.createConicGradient(seed, ex, ey) : x.createRadialGradient(ex, ey, 0, ex, ey, R); ['#ff9db0', '#ffe08a', '#a8f5b8', '#8fdcff', '#c9a8ff', '#ff9db0'].forEach((q, i) => g.addColorStop(i / 5, q)); x.fillStyle = g; x.fillRect(ex - R * 2, ey - R * 2, R * 4, R * 4); const h = x.createRadialGradient(ex, ey, 0, ex, ey, R); h.addColorStop(0, 'rgba(255,255,255,.9)'); h.addColorStop(.6, 'rgba(255,255,255,.2)'); h.addColorStop(1, 'rgba(90,60,140,.4)'); x.fillStyle = h; x.fillRect(ex - R * 2, ey - R * 2, R * 4, R * 4); }
    else { const g = x.createRadialGradient(ex, ey - er * .3, 0, ex, ey, R); g.addColorStop(0, t[2]); g.addColorStop(.34, t[1]); g.addColorStop(.8, t[1]); g.addColorStop(1, t[0]); x.fillStyle = g; x.fillRect(ex - R * 2, ey - R * 2, R * 4, R * 4); }
    // 鉛條把一片切成幾小塊，每塊深淺不同
    const n = 7, off = ang === undefined ? 0 : ang; sd = 11 + seed * 97 | 0;
    for (let k = 0; k < n; k++) { const a = off + k / n * T, b = off + (k + 1) / n * T; x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex + Math.cos(a) * R * 3, ey + Math.sin(a) * R * 3); x.lineTo(ex + Math.cos(b) * R * 3, ey + Math.sin(b) * R * 3); x.fillStyle = rnd() > .5 ? `rgba(255,255,255,${rnd() * .2})` : `rgba(0,0,30,${rnd() * .3})`; x.fill(); }
    x.globalCompositeOperation = 'overlay'; const s = R / 90; x.save(); x.translate(ex + seed * 37 % 256, ey + seed * 91 % 256); x.rotate((ang || 0) + seed); x.scale(s, s); x.fillStyle = x.createPattern(GL, 'repeat'); x.fillRect(-900, -900, 1800, 1800); x.restore(); x.globalCompositeOperation = 'source-over';
    x.strokeStyle = '#0c0a10'; x.lineCap = 'round'; x.lineWidth = er * .14; for (let k = 0; k < n; k++) { const a = off + k / n * T; x.beginPath(); x.moveTo(ex + Math.cos(a) * er * 1.02, ey + Math.sin(a) * er * 1.02); x.lineTo(ex + Math.cos(a) * R * 3, ey + Math.sin(a) * R * 3); x.stroke(); }
    // 中央圓章和圖案
    x.beginPath(); x.arc(ex, ey, er, 0, T); const g = x.createRadialGradient(ex, ey, 0, ex, ey, er); g.addColorStop(0, c === 4 ? '#fff' : t[1]); g.addColorStop(1, t[0]); x.fillStyle = g; x.fill(); x.lineWidth = er * .15; x.stroke();
    x.save(); x.translate(ex, ey); x.scale(er * .7, er * .7); x.lineJoin = 'round'; if (c === 1) { x.strokeStyle = '#0b1440'; x.lineWidth = .42; x.stroke(EP[1]); x.strokeStyle = '#e2f7ff'; x.lineWidth = .2; x.stroke(EP[1]); } else { x.fillStyle = c === 4 ? '#ffffff' : t[2]; x.strokeStyle = '#160a12'; x.lineWidth = .15; x.fill(EP[c]); x.stroke(EP[c]); } x.restore();
    // 邊緣壓暗，像鑲在石框裡
    x.strokeStyle = 'rgba(4,2,12,.5)'; x.lineWidth = R * .16; x.stroke(P); x.strokeStyle = '#0b090f'; x.lineWidth = R * .05; x.stroke(P); x.restore();
  }
  function dark(x, P, ex, ey, R) { x.save(); x.clip(P); const g = x.createRadialGradient(ex, ey, 0, ex, ey, R); g.addColorStop(0, '#2b3550'); g.addColorStop(1, '#131a2c'); x.fillStyle = g; x.fillRect(ex - R * 2, ey - R * 2, R * 4, R * 4); x.strokeStyle = 'rgba(5,6,14,.85)'; x.lineWidth = R * .035; for (let k = -9; k < 10; k++) { x.beginPath(); x.moveTo(ex + k * R * .3 - R * 2, ey - R * 2); x.lineTo(ex + k * R * .3 + R * 2, ey + R * 2); x.moveTo(ex + k * R * .3 + R * 2, ey - R * 2); x.lineTo(ex + k * R * .3 - R * 2, ey + R * 2); x.stroke(); } x.strokeStyle = 'rgba(0,0,0,.55)'; x.lineWidth = R * .2; x.stroke(P); x.restore(); }
  /* 關卡的障礙：石塊、灰塵、冰封、影子。P 是形狀，(ex,ey) 中心，R 大小，n 層數 */
  function block(x, P, ex, ey, R, k, n, seed) {
    x.save(); x.clip(P); const box = () => x.fillRect(ex - R * 2, ey - R * 2, R * 4, R * 4), rad2 = (l, dy) => { const g = x.createRadialGradient(ex, ey - R * (dy || 0), 0, ex, ey, R * 1.15); l.forEach((c, i) => g.addColorStop(i / (l.length - 1), c)); x.fillStyle = g; box(); }; sd = 31 + seed * 53;
    if (k === 'st') {
      x.save(); x.translate(ex + seed * 40, ey); x.scale(R / 110, R / 110); x.fillStyle = x.createPattern(ST, 'repeat'); x.fillRect(-1200, -1200, 2400, 2400); x.restore(); rad2(['rgba(236,220,206,.62)', 'rgba(170,152,146,.4)', 'rgba(20,12,24,.6)'], .4);
      x.lineCap = x.lineJoin = 'round'; if (n > 1) { for (const w of [[R * .2, '#241c26'], [R * .13, '#c9a35c'], [R * .04, '#fbe7b4']]) { x.lineWidth = w[0]; x.strokeStyle = w[1]; x.beginPath(); x.moveTo(ex - R * .8, ey - R * .8); x.lineTo(ex + R * .8, ey + R * .8); x.moveTo(ex + R * .8, ey - R * .8); x.lineTo(ex - R * .8, ey + R * .8); x.stroke(); } x.beginPath(); x.arc(ex, ey, R * .2, 0, T); x.fillStyle = '#c9a35c'; x.fill(); x.lineWidth = R * .05; x.strokeStyle = '#241c26'; x.stroke(); }
      else for (const [d, w, c] of [[R * .03, R * .07, 'rgba(255,240,225,.5)'], [0, R * .07, '#1b141e']]) { x.lineWidth = w; x.strokeStyle = c; x.beginPath(); for (const [a, b, e, f, g, h] of [[0, 0, -.35, -.3, -.3, -1], [0, 0, .4, -.12, .95, -.4], [0, 0, .12, .45, -.2, 1], [.4, -.12, .5, .3, .9, .6]]) { x.moveTo(ex + a * R + d, ey + b * R + d); x.lineTo(ex + e * R + d, ey + f * R + d); x.lineTo(ex + g * R + d, ey + h * R + d); } x.stroke(); }
    }
    if (k === 'du') {
      x.globalAlpha = n > 1 ? .9 : .66; rad2(['#8d7a63', '#6f5e50', '#3d3238']); x.globalAlpha = 1; x.save(); x.globalCompositeOperation = 'overlay'; x.translate(ex, ey); x.scale(R / 70, R / 70); x.fillStyle = x.createPattern(GL, 'repeat'); x.fillRect(-1200, -1200, 2400, 2400); x.restore();
      x.strokeStyle = 'rgba(240,230,214,.62)'; x.lineWidth = Math.max(.8, R * .022); const m = 9; for (let j = 0; j < m; j++) { const a = j / m * T + seed; x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex + Math.cos(a) * R * 1.6, ey + Math.sin(a) * R * 1.6); x.stroke(); for (let q = 1; q < (n > 1 ? 6 : 4); q++) { const b = a + T / m, e = R * .24 * q, o = a + T / m / 2; x.beginPath(); x.moveTo(ex + Math.cos(a) * e, ey + Math.sin(a) * e); x.quadraticCurveTo(ex + Math.cos(o) * e * .72, ey + Math.sin(o) * e * .72, ex + Math.cos(b) * e, ey + Math.sin(b) * e); x.stroke(); } }
    }
    if (k === 'ic') {
      rad2(['rgba(214,242,255,.3)', 'rgba(170,220,255,.5)', 'rgba(235,250,255,.95)']); for (let j = 0; j < 13; j++) { const a = j / 13 * T + rnd() * .3, l = .45 + rnd() * .4; x.fillStyle = `rgba(255,255,255,${.35 + rnd() * .45})`; x.beginPath(); x.moveTo(ex + Math.cos(a - .16) * R * 1.5, ey + Math.sin(a - .16) * R * 1.5); x.lineTo(ex + Math.cos(a) * R * l, ey + Math.sin(a) * R * l); x.lineTo(ex + Math.cos(a + .16) * R * 1.5, ey + Math.sin(a + .16) * R * 1.5); x.fill(); }
      x.strokeStyle = 'rgba(255,255,255,.9)'; x.lineWidth = R * .035; x.beginPath(); for (const [a, b, e, f] of [[-.5, -.1, -.1, -.5], [-.36, .1, .1, -.36], [.2, .5, .5, .2]]) { x.moveTo(ex + a * R, ey + b * R); x.lineTo(ex + e * R, ey + f * R); } x.stroke(); x.lineWidth = R * .16; x.strokeStyle = 'rgba(240,252,255,.9)'; x.stroke(P);
    }
    if (k === 'sh') {
      rad2(['#4a2a78', '#241042', '#0a0414']); x.lineCap = 'round'; for (let j = 0; j < 7; j++) { x.strokeStyle = `rgba(${j % 2 ? '150,96,230' : '10,2,22'},.6)`; x.lineWidth = R * (.05 + rnd() * .09); x.beginPath(); const a = rnd() * T, e = R * (.35 + rnd() * .6); x.arc(ex + (rnd() - .5) * R * .5, ey + (rnd() - .5) * R * .5, e, a, a + 1.5 + rnd() * 1.6); x.stroke(); }
      for (const q of [-1, 1]) { x.save(); x.translate(ex + q * R * .25, ey); x.rotate(q * .28); x.shadowColor = '#ffd98a'; x.shadowBlur = R * .3; x.fillStyle = '#ffe9a6'; x.beginPath(); x.ellipse(0, 0, R * .17, R * .12, 0, 0, T); x.fill(); x.shadowBlur = 0; x.fillStyle = '#1a0830'; x.beginPath(); x.ellipse(q * -R * .03, 0, R * .045, R * .1, 0, 0, T); x.fill(); x.restore(); }
    }
    x.lineWidth = R * .07; x.strokeStyle = k === 'ic' ? 'rgba(20,40,80,.8)' : '#0b090f'; x.stroke(P); x.restore();
  }
  let MK = null, mc = null; const KIND = ['du', 'ic', 'st', 'sh'];
  function veil() { const M = win.M; mc = cv(win.S, win.S); const q = mc.getContext('2d'); for (const k of KIND) MK[k].forEach((n, i) => { if (n) { if (k === 'du' && B[i] >= 0) q.globalAlpha = .62; block(q, win.P[i], M + CELL[i].x * win.R, M + CELL[i].y * win.R, win.R * (i ? .17 : .15), k, n, i); q.globalAlpha = 1; } }); }
  /* 換上新的障礙；被打掉的地方噴碎屑 */
  function cover(m) { const o = MK; MK = m; mc = null; if (o && m && win) for (const k of KIND) m[k].forEach((n, i) => { if (n < o[k][i]) { const [X, Y] = pt(i), z = win.R / D; rings.push({ x: X, y: Y, c: { du: '232,214,180', ic: '190,232,255', st: '214,196,184', sh: '176,120,255' }[k], t: 0 }); if (!calm) for (let j = 0; j < 14; j++) { const a = Math.random() * T, v = z * (.3 + Math.random() * .7); flow.push({ k: 3, x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, g: 190, d: 0, l: 1, f: 1 + Math.random() * .7, s: z * (.035 + Math.random() * .06), r: Math.random() * 3, p: 0, c: k === 'ic' ? 1 : k === 'sh' ? 4 : 5 }); } } }); dirty = true; wake(); }
  const badges = {}; function badge(k) { textures(); if (!badges[k]) { const v = cv(176, 220), x = v.getContext('2d'), P = path(LAN.map(p => [p[0] * 176, p[1] * 220]), 1); if (k === 'ic') pane(x, P, 88, 124, 45, 1, 3, 112, .45); if (k === 'du') dark(x, P, 88, 124, 110); block(x, P, 88, 124, 86, k, 1, 3); x.strokeStyle = '#4a424c'; x.lineWidth = 9; x.lineJoin = 'round'; x.stroke(P); x.strokeStyle = '#c4b8b2'; x.lineWidth = 3; x.stroke(P); badges[k] = v.toDataURL(); } return badges[k]; }
  /* 地圖上的圓形玻璃 */
  const rounds = {}; function round(c, seed) { const k = c + '-' + seed; textures(); if (!rounds[k]) { const v = cv(160, 160), x = v.getContext('2d'), P = new Path2D(); P.arc(80, 80, 70, 0, T); pane(x, P, 80, 80, 34, c, seed + 2, 78, seed); const g = x.createRadialGradient(80, 80, 0, 80, 80, 40); g.addColorStop(0, 'rgba(18,8,22,.82)'); g.addColorStop(.8, 'rgba(18,8,22,.62)'); g.addColorStop(1, 'rgba(18,8,22,0)'); x.fillStyle = g; x.beginPath(); x.arc(80, 80, 40, 0, T); x.fill(); for (const [w, q] of [[13, '#3b323e'], [7, '#cbbdb4'], [2, '#fff3df']]) { x.lineWidth = w; x.strokeStyle = q; x.stroke(P); } rounds[k] = v.toDataURL(); } return rounds[k]; }
  /* ---- 一扇窗：frame 是石框，sprites 是每格每色的小圖 ---- */
  function makeWin(R) {
    textures(); const M = R * 1.1, S = M * 2, frame = cv(S, S), x = frame.getContext('2d'), P = CELL.map(c => path(c.pts, R, M, M)); x.lineJoin = 'round';
    const ring = (r, w, a, b) => { const g = x.createLinearGradient(0, M - r, 0, M + r); g.addColorStop(0, a); g.addColorStop(1, b); x.strokeStyle = g; x.lineWidth = w; x.beginPath(); x.arc(M, M, r, 0, T); x.stroke(); };
    x.save(); x.beginPath(); x.arc(M, M, R * 1.085, 0, T); x.clip(); x.save(); x.scale(R / 330, R / 330); x.fillStyle = x.createPattern(ST, 'repeat'); x.fillRect(0, 0, 2000, 2000); x.restore();
    const g = x.createLinearGradient(0, 0, 0, S); g.addColorStop(0, 'rgba(214,196,190,.42)'); g.addColorStop(1, 'rgba(20,14,30,.5)'); x.fillStyle = g; x.fillRect(0, 0, S, S); x.restore();
    ring(R * 1.075, R * .022, '#cfc3bb', '#3c3440'); ring(R * 1.045, R * .012, '#1c1720', '#8b7f82'); ring(R * 1.018, R * .02, '#b9ada8', '#39313c');
    for (const p of P) { x.save(); x.translate(0, R * .006); x.strokeStyle = 'rgba(232,218,208,.62)'; x.lineWidth = R * .036; x.stroke(p); x.restore(); x.strokeStyle = '#2a232d'; x.lineWidth = R * .022; x.stroke(p); }
    CELL.forEach((c, i) => dark(x, P[i], M + c.x * R, M + c.y * R, R * (i ? .2 : .18)));
    GEM.forEach(([a, b, r], i) => { const X = M + a * R, Y = M + b * R; x.beginPath(); x.arc(X, Y, r * R, 0, T); const q = x.createRadialGradient(X, Y - r * R * .3, 0, X, Y, r * R); q.addColorStop(0, '#fff0bd'); q.addColorStop(.5, i % 2 ? '#c98a2c' : '#a04a58'); q.addColorStop(1, '#3a1a1c'); x.fillStyle = q; x.fill(); x.strokeStyle = '#17121a'; x.lineWidth = R * .014; x.stroke(); });
    const memo = new Map();
    return { R, M, S, frame, P, sprite(i, c) { const k = i * 5 + c; let s = memo.get(k); if (!s) { const q = CELL[i], Q = q.pts, x0 = Math.min(...Q.map(p => p[0])) * R - 2, y0 = Math.min(...Q.map(p => p[1])) * R - 2, w = Math.max(...Q.map(p => p[0])) * R - x0 + 4, h = Math.max(...Q.map(p => p[1])) * R - y0 + 4, v = cv(w, h); pane(v.getContext('2d'), path(Q, R, -x0, -y0), q.x * R - x0, q.y * R - y0, q.r * R * .52, c, (i * 3 + c) % 11 + 1, R * (i ? .235 : .2), q.a); memo.set(k, s = { v, x: x0, y: y0 }); } return s; } };
  }
  /* 手牌：尖拱小窗 */
  const LAN = [[.06, .97], [.06, .42]]; for (let k = 1; k < 10; k++) { const t = k / 10; LAN.push([.06 + .44 * t ** 1.35, .42 - .39 * Math.sin(t * Math.PI / 2)]); } LAN.push([.5, .02]); for (let k = 9; k > 0; k--) { const t = k / 10; LAN.push([.94 - .44 * t ** 1.35, .42 - .39 * Math.sin(t * Math.PI / 2)]); } LAN.push([.94, .42], [.94, .97]);
  const cards = []; function card(c) { textures(); if (!cards[c]) { const v = cv(176, 220), x = v.getContext('2d'), P = path(LAN.map(p => [p[0] * 176, p[1] * 220]), 1); pane(x, P, 88, 124, 45, c, c + 2, 112, .45); x.strokeStyle = '#4a424c'; x.lineWidth = 9; x.lineJoin = 'round'; x.stroke(P); x.strokeStyle = '#c4b8b2'; x.lineWidth = 3; x.stroke(P); cards[c] = v.toDataURL(); } return cards[c]; }

  /* ---- 主畫面 ---- */
  let C = null, x = null, W = 0, H = 0, D = 1, win = null, cx = 0, cy = 0, bg = null, floor = 0, B = Array(19).fill(-1), lit = new Float32Array(19), want = [], bump = new Float32Array(19), shine = new Float32Array(19), rings = [], twink = [], tnext = 0, pulse = [], hint = [], sel = -1, shards = [], flow = [], motes = [], raf = 0, old = 0, flash = 0, fcol = '255,255,255', quake = 0, calm = false, slow = false, dirty = true, acc = 0;
  const glow = cv(96, 96), gx = glow.getContext('2d'); const soft = cv(40, 10), sx = soft.getContext('2d'); let ray = null, rx = null;
  const proj = cv(224, 224), px = proj.getContext('2d'), mist = cv(56, 56), ms = mist.getContext('2d'); let fl = null, fx = null, hz = 0, cau = null, cap = 2, last = null, lag = 0, waves = [], arcs = [], bolts = [], embers = [], fury = 0, hot = false, rimf = 0, rimc = '255,200,110', sway = 0, lastL = 0;
  function init(el, still) { C = el; x = C.getContext('2d'); calm = still; for (let i = 0; i < 46; i++) motes.push([Math.random(), Math.random(), .4 + Math.random() * 1.5, Math.random() * T, .3 + Math.random()]); document.addEventListener('visibilitychange', () => { if (!document.hidden) wake(); }); }
  function layout(X, Y, R, low) {
    const r = C.getBoundingClientRect(); if (!r.width) return; last = [X, Y, R, low]; const d = Math.min(cap, devicePixelRatio || 1), same = W === r.width && H === r.height && win && Math.abs(win.R - R * d) < 1 && Math.abs(cx - X) < 1 && Math.abs(cy - Y) < 1; if (same) return wake();
    W = r.width; H = r.height; D = d; C.width = W * D; C.height = H * D; cx = X; cy = Y; floor = Math.min(H * .97, low || H); if (!win || Math.abs(win.R - R * D) >= 1) win = makeWin(R * D); ray = cv(W / 5, H / 5); rx = ray.getContext('2d'); hz = Math.min(H * .95, Math.max(Math.min(H * .87, floor - H * .05), cy + R * 1.09)); fl = cv(Math.min(420, W / 2.5), Math.min(90, (H - hz) / 1.8)); fx = fl.getContext('2d'); if (!cau) cau = caustic(); lastL = 0; wall(R); wake();
  }
  function wall(R) {
    bg = cv(W * D, H * D); const b = bg.getContext('2d'); b.scale(D, D); sd = 5; b.save(); b.scale(.8, .8); b.fillStyle = b.createPattern(ST, 'repeat'); b.fillRect(0, 0, W * 1.3, H * 1.3); b.restore();
    b.fillStyle = 'rgba(20,15,28,.62)'; b.fillRect(0, 0, W, H);
    const h = 46; for (let y = 0, j = 0; y < H; y += h, j++) for (let q = -(j % 2) * 60 - rnd() * 20; q < W;) { const w = 92 + rnd() * 60; b.fillStyle = rnd() > .5 ? `rgba(255,235,220,${rnd() * .035})` : `rgba(0,0,0,${rnd() * .16})`; b.fillRect(q, y, w, h); b.strokeStyle = 'rgba(0,0,0,.42)'; b.lineWidth = 1.6; b.strokeRect(q, y, w, h); b.fillStyle = 'rgba(255,238,225,.05)'; b.fillRect(q + 1, y + 1, w - 2, 1.5); q += w; }
    // 尖拱和兩側石柱
    const arch = (k, w, c1) => { const a = R * k, top = cy - R * (k + .42), base = H; b.beginPath(); b.moveTo(cx - a, base); b.lineTo(cx - a, cy); b.quadraticCurveTo(cx - a, cy - R * k * .82, cx, top); b.quadraticCurveTo(cx + a, cy - R * k * .82, cx + a, cy); b.lineTo(cx + a, base); b.strokeStyle = c1; b.lineWidth = w; b.stroke(); };
    [[1.38, R * .17, '#1b1620'], [1.39, R * .1, '#4e4450'], [1.36, R * .025, '#877a7c'], [1.25, R * .06, '#2c2530'], [1.245, R * .016, '#94878a']].forEach(q => arch(...q));
    if (W > R * 3.4) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const X = cx + s * (R * 1.72 + k * R * .15), w = R * .13, g = b.createLinearGradient(X - w / 2, 0, X + w / 2, 0); g.addColorStop(0, '#16121b'); g.addColorStop(s < 0 ? .7 : .3, '#6b6066'); g.addColorStop(1, '#16121b'); b.fillStyle = g; b.fillRect(X - w / 2, 0, w, H); }
    // 石板地面：越近越大塊，接縫往遠處收
    { const h = H - hz; b.save(); b.beginPath(); b.rect(0, hz, W, h); b.clip(); b.fillStyle = '#1a151f'; b.fillRect(0, hz, W, h); b.save(); b.globalAlpha = .55; b.translate(0, hz); b.scale(1.5, .4); b.fillStyle = b.createPattern(ST, 'repeat'); b.fillRect(0, 0, W, h * 3); b.restore();
      const row = [0, .1, .24, .43, .68, 1.02]; for (let j = 0; j < 5; j++) { const y0 = hz + h * row[j], y1 = hz + h * row[j + 1], k0 = .5 + row[j] * .8, k1 = .5 + row[j + 1] * .8, w = Math.max(120, R * .75);
        for (let q = -14; q < 14; q++) { const a = (q + (j % 2) / 2) * w; b.beginPath(); b.moveTo(cx + a * k0, y0); b.lineTo(cx + (a + w) * k0, y0); b.lineTo(cx + (a + w) * k1, y1); b.lineTo(cx + a * k1, y1); b.closePath(); b.fillStyle = rnd() > .5 ? `rgba(255,235,220,${rnd() * .06})` : `rgba(0,0,0,${rnd() * .22})`; b.fill(); b.strokeStyle = 'rgba(0,0,0,.6)'; b.lineWidth = 1.4; b.stroke(); }
        b.fillStyle = 'rgba(255,238,225,.07)'; b.fillRect(0, y0 + 1, W, 1); }
      const e = b.createLinearGradient(0, hz, 0, hz + h * .3); e.addColorStop(0, 'rgba(0,0,0,.65)'); e.addColorStop(1, 'rgba(0,0,0,0)'); b.fillStyle = e; b.fillRect(0, hz, W, h * .3); b.restore();
      b.fillStyle = '#332b38'; b.fillRect(0, hz - 7, W, 7); b.fillStyle = 'rgba(255,238,225,.13)'; b.fillRect(0, hz - 7, W, 1.2); }
    const v = b.createRadialGradient(cx, cy, R * .8, cx, cy, Math.max(W, H) * .85); v.addColorStop(0, 'rgba(8,5,14,.05)'); v.addColorStop(1, 'rgba(8,5,14,.86)'); b.fillStyle = v; b.fillRect(0, 0, W, H);
    b.save(); b.shadowColor = 'rgba(0,0,0,.8)'; b.shadowBlur = R * .1 * D; b.shadowOffsetY = R * .03 * D; b.drawImage(win.frame, cx - win.M / D, cy - win.M / D, win.S / D, win.S / D); b.restore();
  }
  const pt = i => [cx + CELL[i].x * win.R / D, cy + CELL[i].y * win.R / D];
  function set(b, now) { B = b.slice(); mc = null; for (let i = 0; i < 19; i++) if (now) lit[i] = B[i] < 0 ? 0 : 1; else if (B[i] < 0) lit[i] = 0; dirty = true; wake(); }
  function wake() { if (!raf && C && win && !document.hidden) { old = performance.now(); raf = requestAnimationFrame(frame); } }
  function drop(i, c, to) {
    zap(i, c, to); B[i] = c; mc = null; lit[i] = 0; bump[i] = 1; shine[i] = calm ? 0 : 1.25; const [X, Y] = pt(i), k0 = win.R / D / 180;
    if (!calm) {
      rings.push({ x: X, y: Y, c: TONE[c][3], t: -.16 }); const few = flow.length > 220, n = few ? 9 : 26;
      // 大顆四芒星往外迸開
      for (let k = 0; k < n; k++) { const a = k / n * T + Math.random() * .5, v = (110 + Math.random() * 290) * k0, o = (16 + Math.random() * 22) * k0; flow.push({ k: 3, x: X + Math.cos(a) * o, y: Y + Math.sin(a) * o, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 26, d: .16, l: 1, f: .6 + Math.random() * .45, s: (11 + Math.random() * 17) * k0, r: Math.random() * .8, p: Math.random() * T, c: Math.random() < .22 ? 5 : c }); }
      // 細星塵慢慢飄落
      for (let k = 0; k < (few ? 8 : 30); k++) { const a = Math.random() * T, q = (12 + Math.random() * 62) * k0; flow.push({ k: 3, x: X + Math.cos(a) * q, y: Y + Math.sin(a) * q, vx: (Math.random() - .5) * 60, vy: -30 + Math.random() * 40, g: 58, d: .16 + Math.random() * .35, l: 1, f: .42 + Math.random() * .4, s: (4.500 + Math.random() * 7) * k0, r: 0, p: Math.random() * T, c: Math.random() < .3 ? 5 : c }); }
    }
    dirty = true; wake();
  }
  function shatter(cells, c) {
    const RR = win.R / D; for (const i of cells) { if (B[i] < 0) continue; const own = B[i], P = CELL[i].pts, [X, Y] = [CELL[i].x, CELL[i].y]; if (!calm) for (let k = 0; k < P.length; k += 5) { const a = P[k], b = P[(k + 5) % P.length], mx = (a[0] + b[0] + X) / 3, my = (a[1] + b[1] + Y) / 3, m = .35 + Math.random() * .3, q = [X + (a[0] - X) * m, Y + (a[1] - Y) * m]; for (const t of [[[X, Y], q, b], [q, a, b]]) shards.push({ p: t.map(z => [(z[0] - mx) * RR, (z[1] - my) * RR]), x: cx + mx * RR, y: cy + my * RR, vx: (mx - X) * RR * (3 + Math.random() * 5) + (Math.random() - .5) * 70, vy: (my - Y) * RR * (3 + Math.random() * 5) - 50 - Math.random() * 90, r: 0, vr: (Math.random() - .5) * 11, l: 1, c: own, z: Math.random() }); } B[i] = -1; lit[i] = 0; }
    flash = .5; fcol = TONE[c][3]; quake = calm ? 0 : Math.min(9, 3 + cells.length); pulse = []; dirty = true; wake();
  }
  /* 圓框上的光永遠衝向對手：嵌玻璃時只到圓框邊（瞄準），放出魔法時再跳到對手身上（命中） */
  const toward = to => { const r = C.getBoundingClientRect(), X = to[0] - r.left, Y = to[1] - r.top; return { X, Y, b: Math.atan2(Y - cy, X - cx) }; };
  function launch(cells, c, to) { if (calm || !win) return; let X = 0, Y = 0; for (const i of cells) { const q = pt(i); X += q[0] / cells.length; Y += q[1] / cells.length; } const g = toward(to), a = Math.hypot(X - cx, Y - cy) < 4 ? g.b + Math.PI : Math.atan2(Y - cy, X - cx); arcs.push({ a, ...g, c: TONE[c][3], t: 0, big: 1 }); rimf = 1; rimc = TONE[c][3]; wake(); }
  /* 嵌進玻璃：同色的鄰居之間打出電光 */
  function zap(i, c, to) {
    if (calm) return; const [X, Y] = pt(i), a = i ? Math.atan2(Y - cy, X - cx) : -Math.PI / 2, col = TONE[c][3]; arcs.push({ a, b: a + Math.PI, ...(to ? toward(to) : {}), c: col, t: 0, big: 0 }); rimf = .6; rimc = col;
    const same = v => v === c || v === 4 || c === 4; let n = 0; for (const j of Glass.ADJ[i]) if (B[j] >= 0 && same(B[j])) { bolts.push({ x: X, y: Y, i: j, c: col, t: -.05 * n++ }); }
    if (hot) { quake = Math.max(quake, 5); waves.push({ q: 0, x: X, y: Y, c: col, v: 1.1 }); for (let k = 0; k < 2; k++) { const b = a + (k - .5) * .5; bolts.push({ x: X, y: Y, x1: cx + Math.cos(b) * win.R / D, y1: cy + Math.sin(b) * win.R / D, c: '255,214,140', t: -.03 * k }); } }
  }
  /* 每格重新亂抖一次，看起來才像電 */
  function bolt(b, RR) {
    const [X1, Y1] = b.i === undefined ? [b.x1, b.y1] : pt(b.i), n = 7, dx = X1 - b.x, dy = Y1 - b.y, a = 1 - b.t; x.beginPath(); x.moveTo(b.x, b.y); for (let k = 1; k < n; k++) { const j = (Math.random() - .5) * .34; x.lineTo(b.x + dx * k / n - dy * j, b.y + dy * k / n + dx * j); } x.lineTo(X1, Y1);
    x.lineJoin = 'round'; x.strokeStyle = `rgba(${b.c},${a * .5})`; x.lineWidth = RR * .045; x.stroke(); x.strokeStyle = `rgba(255,252,238,${a})`; x.lineWidth = RR * .012; x.stroke();
  }
  /* 圓框：平時只在嵌玻璃時亮一下；午夜後火光一直繞著跑 */
  function rim(t, st, RR) {
    fury += ((hot ? 1 : 0) - fury) * Math.min(1, st * 1.6); rimf = Math.max(0, rimf - st * 1.7); const Q = RR * .99, seg = (a, b, c, w, al) => { x.strokeStyle = `rgba(${c},${al})`; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, Q, a, b); x.stroke(); };
    x.lineCap = 'butt'; if (rimf > .02) { seg(0, T, rimc, RR * .13, rimf * .2); seg(0, T, rimc, RR * .035, rimf * .55); }
    if (fury > .02) { const h = (t * 1.87) % 1, beat = Math.exp(-h * 5) + .5 * Math.exp(-((h + .72) % 1) * 7), f = fury; seg(0, T, '255,84,18', RR * .17, f * (.1 + .16 * beat)); seg(0, T, '255,96,22', RR * .05, f * (.3 + .4 * beat)); seg(0, T, '255,170,80', RR * .012, f * (.4 + .4 * beat));
      for (let k = 0; k < 3; k++) { const d = k === 1 ? -1 : 1, a0 = d * t * (1.15 + k * .22) + k * 2.1; for (let j = 0; j < 26; j++) { const u = 1 - j / 26, a = a0 - d * j * .042; seg(a - .021, a + .021, '255,120,34', RR * .085 * Math.min(1, j / 5 + .12) * u, f * u * .8); if (j < 12) seg(a - .021, a + .021, '255,214,140', RR * .024 * Math.min(1, j / 4 + .2), f * (1 - j / 12) * .8); } star(cx + Math.cos(a0) * Q, cy + Math.sin(a0) * Q, RR * .09, t * 2, 3, f); }
      if (embers.length < 46 && Math.random() < st * 26 * f) { const a = Math.random() * T; embers.push({ x: cx + Math.cos(a) * Q, y: cy + Math.sin(a) * Q, v: 24 + Math.random() * 50, p: Math.random() * T, l: 1, s: RR * (.018 + Math.random() * .03) }); } }
    for (const e of embers) { e.l -= st * .55; e.y -= e.v * st; e.x += Math.sin(t * 3 + e.p) * 14 * st; if (e.l > 0) dot(e.x, e.y, e.s, '255,150,60', e.l * (.6 + .4 * Math.sin(t * 17 + e.p))); } embers = embers.filter(e => e.l > 0);
    for (const q of arcs) { q.t += st * 1.75; const u = Math.min(1, q.t), e = u * (2 - u), far = ((q.b - q.a) % T + T) % T, z = q.big ? 1.7 : .8;
      for (const [d, len] of [[1, far], [-1, T - far]]) { const n = q.big ? 34 : 22; for (let j = 0; j < n; j++) { const o = e * len - j * .038; if (o < 0) break; const v = (1 - j / n) * (q.big ? 1 : .75), a = q.a + d * o, w = Math.min(1, j / 6 + .1); seg(a - .019, a + .019, q.c, RR * .08 * z * w * v, v); if (j < 14) seg(a - .019, a + .019, '255,250,232', RR * .024 * z * w, (1 - j / 14) * .9); } star(cx + Math.cos(q.a + d * e * len) * Q, cy + Math.sin(q.a + d * e * len) * Q, RR * .12 * z, t * 4, 5, 1 - u * .2); }
      if (q.t >= 1) { const X = cx + Math.cos(q.b) * Q, Y = cy + Math.sin(q.b) * Q; rings.push({ x: X, y: Y, c: q.c, t: 0 }); const dx = q.X - X, dy = q.Y - Y;
        if (q.big) { for (let k = 0; k < 4; k++) bolts.push({ x: X, y: Y, x1: q.X, y1: q.Y, c: q.c, t: -.09 * k }); rings.push({ x: q.X, y: q.Y, c: q.c, t: -.1 }); }
        for (let k = 0; k < (q.big ? 26 : 7); k++) { const a = q.big ? Math.atan2(dy, dx) + (Math.random() - .5) * 1.1 : Math.random() * T, v = q.big ? Math.hypot(dx, dy) * (1 + Math.random() * 2) + 40 : RR * (.2 + Math.random() * .5); flow.push({ k: 3, x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: q.big ? 10 : 60, d: 0, l: 1, f: 1 + Math.random() * .5, s: RR * (.05 + Math.random() * .07), r: Math.random(), p: Math.random() * T, c: 5 }); } } } arcs = arcs.filter(q => q.t < 1);
    for (const b of bolts) { b.t += st * 3.2; if (b.t > 0 && b.t < 1) bolt(b, RR); } bolts = bolts.filter(b => b.t < 1);
  }
  /* 血量背景：受傷的一方，元素從自己那側的邊緣往中間爬。火舌、冰晶、藤蔓、金色碎玻璃 */
  const life = [null, null], RND = Array.from({ length: 160 }, (_, i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); });
  function setLife(l) { for (let k = 0; k < 2; k++) { const n = l && l[k], o = life[k]; if (!n) life[k] = null; else if (!o || o.f !== n.f) life[k] = { f: n.f, to: n.v, v: calm ? n.v : 1 }; else { o.to = n.v; if (calm) o.v = n.v; } } dirty = true; wake(); }
  /* 火焰：兩層往上捲的雜訊相乘，越靠邊越燙。先算成很小一張，放大後就是柔軟的火 */
  let FN = null; const FC = [];
  function flames(t, L, deep, hurt, al, side, wide, k) {
    if (!FN) { const a = noise(128, 7, 7, 4); let lo = 9, hi = -9; for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; } FN = a.map(v => (v - lo) / (hi - lo)); }
    const w = Math.max(40, Math.min(150, Math.round(L / 6.5))), D1 = deep * 1.35, h = Math.max(12, Math.min(64, Math.round(D1 / 6.5))); let c = FC[k]; if (!c || c.width !== w || c.height !== h) { c = FC[k] = cv(w, h); c.q = c.getContext('2d'); c.d = c.q.createImageData(w, h); }
    const p = c.d.data, up = wide ? 1 : k ? 1 : -1, S = (u, v) => FN[(v & 127) * 128 + (u & 127)], N = (u, v) => { const a = Math.floor(u), b = Math.floor(v), f = u - a, g = v - b; return (S(a, b) * (1 - f) + S(a + 1, b) * f) * (1 - g) + (S(a, b + 1) * (1 - f) + S(a + 1, b + 1) * f) * g; };
    for (let a = 0; a < w; a++) { const e = side((a + .5) / w); for (let b = 0; b < h; b++) { const d = (b + .5) / h * 1.35 / Math.max(.3, e), l = a * 1.25, z = b * .95, m = wide ? N(l * .8 + t * 34, z * 1.5 + 9) * .6 + N(l * 1.5 + t * 55, z * 2.4 + 60) * .4 : N(l * 1.5 + 9, z * .8 + up * t * 34) * .6 + N(l * 2.4 + 60, z * 1.5 + up * t * 55) * .4;
      let v = (m - .3) * 1.9 - d * .62 + .1; v = v < 0 ? 0 : v > 1 ? 1 : v; const s2 = v * v * (3 - 2 * v), n = (b * w + a) * 4; p[n] = 225 + 30 * s2; p[n + 1] = 34 + 118 * s2 ** 1.8; p[n + 2] = 8 + 40 * s2 ** 4; p[n + 3] = 255 * Math.min(1, s2 * 1.15 + .1 * Math.max(0, 1 - d)) * Math.min(.72, al * 1.3); } }
    c.q.putImageData(c.d, 0, 0); x.drawImage(c, 0, 0, L, D1);
  }
  function creep(t, st) {
    if (!life[0] && !life[1]) return; const wide = W > H * 1.3, RR = win.R / D; x.save(); x.beginPath(); x.rect(0, 0, W, H); x.arc(cx, cy, RR * 1.03, 0, T); x.clip('evenodd');
    life.forEach((o, k) => { if (!o) return; o.v += (o.to - o.v) * Math.min(1, st * 1.5); const hurt = Math.max(0, Math.min(1, (.9 - o.v) / .85)); if (hurt < .01) return;
      const L = wide ? H : W, deep = (wide ? Math.max(W * .2, cx - RR * .8) : Math.min(H * .4, W * .85)) * (.14 + .86 * hurt), low = o.v < .3 && !calm ? .5 + .5 * Math.sin(t * 5.5) : 0, al = (.26 + .3 * hurt) * (1 + low * .3) * (o.f === 1 ? .78 : 1), col = TONE[o.f][3];
      x.save(); if (wide) k ? x.transform(0, 1, 1, 0, 0, 0) : x.transform(0, 1, -1, 0, W, 0); else if (!k) x.transform(1, 0, 0, -1, 0, H);
      const side = u => .5 + .75 * Math.abs(u * 2 - 1) ** 1.6, g = x.createLinearGradient(0, 0, 0, deep * 1.2); g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(.45, `rgba(${col},${al * .45})`); g.addColorStop(1, `rgba(${col},0)`);
      const b = x.createLinearGradient(0, 0, 0, deep * .8); b.addColorStop(0, `rgba(${col},${al * .55})`); b.addColorStop(1, `rgba(${col},0)`); x.fillStyle = b; if (o.f) x.fillRect(0, 0, L, deep * .8);
      if (o.f === 0) flames(t, L, deep, hurt, al, side, wide, k);
      else if (o.f === 1) { // 冰晶
        const n = Math.max(12, Math.round(L / 26)); for (let i = 0; i < n; i++) { const u = (i + RND[i]) / n, X = u * L, h = deep * side(u) * (.35 + .75 * RND[i + 50]), a = (RND[i + 90] - .5) * .9, w = h * (.09 + .07 * RND[i + 30]), tx = X + Math.sin(a) * h, ty = Math.cos(a) * h, gl = .55 + .45 * Math.sin(t * 1.1 + i * 2.4), mx = X + Math.sin(a) * h * .72, my = Math.cos(a) * h * .72;
          x.fillStyle = g; x.beginPath(); x.moveTo(X - w, 0); x.lineTo(mx - w, my); x.lineTo(tx, ty); x.lineTo(mx + w, my); x.lineTo(X + w, 0); x.fill(); x.strokeStyle = `rgba(205,238,255,${al * .75 * gl})`; x.lineWidth = 1; x.beginPath(); x.moveTo(X - w, 0); x.lineTo(mx - w, my); x.lineTo(tx, ty); x.lineTo(mx + w * .2, my * .9); x.lineTo(X + w * .1, 0); x.stroke(); } }
      else if (o.f === 2) { // 藤蔓
        const n = Math.max(6, Math.round(L / 62)); x.lineCap = 'round'; for (let i = 0; i < n; i++) { const u = (i + .3 + .4 * RND[i]) / n, X = u * L, h = deep * side(u) * (.6 + .6 * RND[i + 50]), dir = RND[i + 20] > .5 ? 1 : -1, at = v => [X + dir * (Math.sin(v * 4.2 + RND[i] * 3) * h * .16) + Math.sin(t * .9 + i + v * 2) * h * .035 * v, v * h];
          x.strokeStyle = `rgba(${col},${al * .95})`; x.lineWidth = 2.6; x.beginPath(); for (let v = 0; v <= 1.001; v += .1) x.lineTo(...at(v)); x.stroke();
          for (let j = 1; j < 9; j++) { const v = j / 8.5, [a, b] = at(v), z = (7 + RND[i * 7 + j] * 9) * (1.15 - v * .5), q = (j % 2 ? 1 : -1) * (.9 + .15 * Math.sin(t * 1.4 + j + i)); x.save(); x.translate(a, b); x.rotate(-q); x.fillStyle = `rgba(${j % 3 ? col : '190,245,130'},${al * (1.05 - v * .5)})`; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(z * .55, z * .6, 0, z * 1.7); x.quadraticCurveTo(-z * .55, z * .6, 0, 0); x.fill(); x.restore(); } } }
      else { // 金色碎玻璃
        const n = Math.max(16, Math.round(L / 17)); for (let i = 0; i < n; i++) { const u = RND[i], v = RND[i + 60] ** 1.5, X = u * L, Y = v * deep * side(u) * 1.1 + Math.sin(t * .8 + i) * 4, z = (9 + 17 * RND[i + 30]) * (1.15 - v * .6), gl = .45 + .55 * Math.max(0, Math.sin(t * 1.3 + i * 1.9)), a = RND[i + 100] * T + Math.sin(t * .35 + i) * .35; x.beginPath(); for (let j = 0; j < 4; j++) { const q = a + j * T / 4 + RND[(i * 4 + j) % 160] * .8, m = z * (.6 + .6 * RND[(i * 3 + j) % 160]); x.lineTo(X + Math.cos(q) * m, Y + Math.sin(q) * m); } x.closePath(); x.fillStyle = `rgba(${col},${al * (1 - v * .6) * (.35 + .55 * gl)})`; x.fill(); x.strokeStyle = `rgba(255,240,190,${al * gl * (1 - v * .5)})`; x.lineWidth = 1; x.stroke(); } }
      x.restore(); }); x.restore();
  }
  /* 鐘聲：一圈圈光從窗心盪開 */
  function toll() { if (calm) return; for (let k = 0; k < 3; k++) waves.push({ q: -k * .16, x: cx, y: cy, c: '255,226,170', v: .42 }); for (let i = 0; i < 19; i++) if (B[i] >= 0) shine[i] = 1.25; quake = 3; wake(); }
  /* 午夜後威力大增：整扇窗爆出金光、所有玻璃一起發亮 */
  function strike() { if (calm) return; flash = .85; fcol = '255,206,120'; quake = 11; for (let i = 0; i < 19; i++) if (B[i] >= 0) { shine[i] = 1.25; bump[i] = .7; const [X, Y] = pt(i), k = win.R / D / 180; for (let n = 0; n < 5; n++) { const a = Math.atan2(Y - cy, X - cx) + (Math.random() - .5) * 1.4, v = (120 + Math.random() * 260) * k; flow.push({ k: 3, x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 40, d: 0, l: 1, f: .6 + Math.random() * .4, s: (9 + Math.random() * 14) * k, r: Math.random(), p: Math.random() * T, c: n % 2 ? B[i] : 5 }); } } dirty = true; wake(); }
  function stream(cells, c, X, Y, n) { if (calm) return; const r = C.getBoundingClientRect(); X -= r.left; Y -= r.top; for (let k = 0; k < n; k++) { const [a, b] = pt(cells[k % cells.length]); flow.push({ k: 2, x: a, y: b, x0: a, y0: b, x1: X + (Math.random() - .5) * 26, y1: Y + (Math.random() - .5) * 26, mx: (a + X) / 2 + (Math.random() - .5) * W * .7, my: (b + Y) / 2 + (Math.random() - .5) * 120, t: -Math.random() * .35, v: 1.7 + Math.random() * .5, c: TONE[c][3], s: 1.6 + Math.random() * 2.6 }); } wake(); }
  function boom(X, Y, c, n) { if (calm) return; const r = C.getBoundingClientRect(); X -= r.left; Y -= r.top; for (let k = 0; k < n; k++) { const a = Math.random() * T, v = 40 + Math.random() * 190; flow.push({ k: 1, x: X, y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: TONE[c][3], l: 1, s: 2.2 }); } wake(); }
  /* 光束：把窗的顏色縮小，一層層放大往下疊 */
  function light(t) {
    gx.clearRect(0, 0, 96, 96); gx.save(); gx.translate(48, 48); gx.scale(44, 44);
    for (let i = 0; i < 19; i++) if (B[i] >= 0) { const f = lit[i] * (.86 + .14 * Math.sin(t * .8 + i * 1.7)); gx.fillStyle = `rgba(${TONE[B[i]][3]},${f})`; gx.fill(UP[i]); } gx.restore();
    const w = ray.width, h = ray.height, R = win.R / D / W * w; rx.clearRect(0, 0, w, h); rx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 22; k++) { const s = R * (1.05 + k * .1), X = cx / W * w + sway * w / W * k / 22, Y = cy / H * h + R * k * .15; rx.globalAlpha = .2 * (1 - k / 22) ** 1.3; rx.drawImage(glow, X - s, Y - s, s * 2, s * 2); }
    const mx = cx / W * w, my = cy / H * h, mr = R * 1.12, mg = rx.createRadialGradient(mx, my, mr * .82, mx, my, mr); mg.addColorStop(0, 'rgba(0,0,0,.84)'); mg.addColorStop(1, 'rgba(0,0,0,0)'); rx.globalAlpha = 1; rx.globalCompositeOperation = 'destination-out'; rx.fillStyle = mg; rx.fillRect(0, 0, w, h); rx.globalCompositeOperation = 'lighter';
    // 光束裡一道道明暗慢慢掃動
    if (rx.createConicGradient) { const g = rx.createConicGradient(Math.PI, mx, my - R * .5), N = 40; for (let k = 0; k <= N; k++) { const a = k / N * 40, n = Math.sin(a * 1.7 + t * .33) + Math.sin(a * 3.1 - t * .47 + 1) + Math.sin(a * 5.3 + t * .21 + 4) * .7; g.addColorStop(k / N, `rgba(0,0,0,${Math.max(0, Math.min(.62, .2 + n * .2))})`); } rx.globalCompositeOperation = 'destination-out'; rx.fillStyle = g; rx.fillRect(0, 0, w, h); }
    rx.globalCompositeOperation = 'destination-out'; const fy = hz / H * h, fg = rx.createLinearGradient(0, fy - h * .12, 0, fy); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(0,0,0,.85)'); rx.fillStyle = fg; rx.fillRect(0, fy - h * .12, w, h); rx.globalCompositeOperation = 'source-over'; ground(t);
  }
  /* 地上的光影：整扇窗躺在地面上，邊緣像隔著水一樣晃 */
  function ground(t) {
    px.clearRect(0, 0, 224, 224); px.save(); px.translate(112, 112); px.scale(108, 108);
    for (let i = 0; i < 19; i++) if (B[i] >= 0) { px.fillStyle = `rgba(${TONE[B[i]][3]},${Math.min(1, lit[i] * (.74 + .16 * Math.sin(t * .9 + i * 1.7) + bump[i] * .3))})`; px.fill(UP[i]); } px.restore();
    // 邊緣暈開：縮小再放大，疊回去
    ms.globalCompositeOperation = 'copy'; ms.drawImage(proj, 0, 0, 56, 56); px.globalCompositeOperation = 'copy'; px.globalAlpha = .8; px.drawImage(mist, 0, 0, 224, 224); px.globalCompositeOperation = 'source-over'; px.globalAlpha = 1;
    const w = fl.width, h = fl.height, k = w / W, R = win.R / D * k, X = cx * k; fx.globalCompositeOperation = 'source-over'; fx.clearRect(0, 0, w, h); fx.globalAlpha = 1;
    for (let y = 0; y < h; y += 2) { const v = (y + 1) / h, z = Math.pow(v, .72), half = R * (1.75 + v * 1.35), o = sway * k * (1 + v * .5) + Math.sin(v * 8 - t * 1.25) * R * .07 * (.4 + v) + Math.sin(v * 21 + t * 1.9) * R * .03, q = 224 * (.02 + z * .94) + Math.sin(v * 13 + t * 1.1) * 4; fx.drawImage(proj, 0, Math.max(0, Math.min(222, q)), 224, 2, X - half + o, y, half * 2, 2); }
    // 水光紋：兩層同一張紋理錯開流動；再加大片雲影
    const pat = (m, dx, dy, sx, sy, a) => { fx.save(); fx.globalCompositeOperation = m; fx.globalAlpha = a; fx.beginPath(); fx.rect(0, 0, w, h); fx.clip(); fx.scale(sx, sy); const n = 256, ox = ((dx % n) + n) % n - n, oy = ((dy % n) + n) % n - n; for (let a = ox; a < w / sx; a += n) for (let b = oy; b < h / sy; b += n) fx.drawImage(cau, a, b); fx.restore(); };
    pat('destination-out', t * 15, t * 9, .85, .34, .86); pat('destination-out', -t * 11, t * 6 + 90, 1.5, .55, .6);
    const c = fx.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 12; i++) c.addColorStop(i / 12, `rgba(0,0,0,${Math.max(0, .1 + .26 * Math.sin(i * .9 - t * .42) + .14 * Math.sin(i * 1.9 + t * .27))})`); fx.globalCompositeOperation = 'destination-out'; fx.fillStyle = c; fx.fillRect(0, 0, w, h);
    fx.globalCompositeOperation = 'source-over';
  }
  /* 水光紋理：亮線的地方透明、暗處有遮罩，可以無縫拼接 */
  function caustic() { const n = 256, c = cv(n, n), q = c.getContext('2d'), d = q.createImageData(n, n), P = Array.from({ length: 34 }, () => [rnd() * n, rnd() * n]); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 1e9, b = 1e9; for (const p of P) { let u = Math.abs(p[0] - x), v = Math.abs(p[1] - y); if (u > n / 2) u = n - u; if (v > n / 2) v = n - v; const e = u * u + v * v; if (e < a) { b = a; a = e; } else if (e < b) b = e; } d.data[(y * n + x) * 4 + 3] = 255 * Math.min(1, (Math.sqrt(b) - Math.sqrt(a)) / 17) ** .8; } q.putImageData(d, 0, 0); return c; }
  const UP = CELL.map(c => path(c.pts, 1));
  function frame(now) {
    raf = 0; const gap = now - old; // 連續跟不上就降低解析度，最多降兩級
    if (gap > 0 && gap < 400 && !calm) { lag = lag * .95 + gap * .05; if (lag > 36 && cap > 1) { cap = cap > 1.5 ? 1.4 : 1; lag = 0; if (last && (devicePixelRatio || 1) > cap) { layout(...last); old = now; } } }
    const dt = Math.min(.05, gap / 1000); old = now; const t = now / 1000, busy = shards.length || waves.length || arcs.length || bolts.length || rimf > .02 || flow.length || flash > 0 || quake > .2 || pulse.length || rings.length || shine.some(v => v > 0) || bump.some(v => v > 0) || lit.some((v, i) => B[i] >= 0 && v < 1);
    acc += dt; if (!busy && acc < .032 && !dirty) { raf = requestAnimationFrame(frame); return; } const st = busy ? dt : acc; acc = 0; dirty = false;
    for (let i = 0; i < 19; i++) { if (B[i] >= 0) lit[i] = Math.min(1, lit[i] + st * 3.2); bump[i] = Math.max(0, bump[i] - st * 3.4); shine[i] = Math.max(0, shine[i] - st * 1.9); }
    sway = calm ? 0 : (Math.sin(t * .37) * .2 + Math.sin(t * .83 + 1) * .06) * win.R / D; if (calm || now - lastL > 30 || now < lastL || !lastL) { lastL = now; light(calm ? 0 : t); } x.setTransform(1, 0, 0, 1, 0, 0); const qx = (Math.random() - .5) * quake * D, qy = (Math.random() - .5) * quake * D; quake *= .86; x.drawImage(bg, qx, qy); const ox = cx * D + qx, oy = cy * D + qy;
    for (let i = 0; i < 19; i++) if (B[i] >= 0) { const s = win.sprite(i, B[i]), b = bump[i]; x.globalAlpha = .35 + .65 * lit[i]; if (b > 0) { const k = 1 + b * b * .5, X = ox + CELL[i].x * win.R, Y = oy + CELL[i].y * win.R; x.save(); x.translate(X, Y); x.scale(k, k); x.drawImage(s.v, s.x - CELL[i].x * win.R, s.y - CELL[i].y * win.R); x.restore(); } else x.drawImage(s.v, ox + s.x, oy + s.y); }
    x.globalAlpha = 1; x.setTransform(D, 0, 0, D, qx, qy); const RR = win.R / D;
    if (MK) { if (!mc || mc.width !== win.frame.width) veil(); x.drawImage(mc, cx - win.M / D, cy - win.M / D, win.S / D, win.S / D); x.globalCompositeOperation = 'lighter'; MK.sh.forEach((n, i) => { if (n) { const [X, Y] = pt(i); dot(X, Y, RR * .2, '150,80,255', .3 + .25 * Math.sin(t * 2.4 + i)); } }); x.globalCompositeOperation = 'source-over'; }
    // 可以放的格子
    if (sel >= 0) { x.lineWidth = 2; for (let i = 0; i < 19; i++) if (B[i] < 0 && !(MK && (MK.st[i] || MK.sh[i]))) { x.save(); x.translate(cx, cy); x.scale(RR, RR); x.fillStyle = `rgba(${TONE[sel][3]},${.17 + .07 * Math.sin(t * 3)})`; x.fill(UP[i]); x.lineWidth = .012; x.strokeStyle = `rgba(${TONE[sel][3]},${hint[i] ? 1 : .5})`; x.stroke(UP[i]); x.restore(); if (hint[i]) { const [X, Y] = pt(i), r = RR * .085 * (1 + .05 * Math.sin(t * 5)); x.fillStyle = `rgb(${TONE[sel === 4 ? 4 : sel][3]})`; x.beginPath(); x.arc(X, Y, r, 0, T); x.fill(); x.fillStyle = '#14080f'; x.font = `900 ${r * 1.25}px "Noto Serif TC",serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(hint[i], X, Y + r * .06); } } }
    x.globalCompositeOperation = 'lighter';
    for (const [i, c] of pulse) { x.save(); x.translate(cx, cy); x.scale(RR, RR); const a = .3 + .3 * Math.sin(t * 13); x.fillStyle = `rgba(${TONE[c][3]},${a})`; x.fill(UP[i]); x.strokeStyle = `rgba(255,250,225,${.5 + a})`; x.lineWidth = .02; x.stroke(UP[i]); x.restore(); }
    x.globalAlpha = .9; x.imageSmoothingEnabled = true; x.drawImage(ray, 0, 0, W, H); x.globalAlpha = 1; const fh = H - hz; x.drawImage(fl, 0, hz, W, fh); x.globalAlpha = .8; x.drawImage(fl, 0, hz, W, fh);
    creep(t, st);
    // 柔光暈：縮成很小一張再放大
    sx.globalCompositeOperation = 'copy'; sx.drawImage(fl, 0, 0, 40, 10); x.globalAlpha = .6; x.drawImage(soft, 0, hz, W, fh); x.globalAlpha = 1;
    if (!calm) for (const m of motes) { m[1] += st * .008 * m[4]; m[0] += Math.sin(t * .3 + m[3]) * st * .004; if (m[1] > 1) m[1] = 0; const X = m[0] * W, Y = m[1] * H, d = Math.abs(X - cx) / (RR * 1.25 + Math.max(0, Y - cy) * .4), a = Math.max(0, 1 - d) * (.35 + .35 * Math.sin(t * m[4] + m[3])); if (a > .02) { x.fillStyle = `rgba(255,240,214,${a})`; x.beginPath(); x.arc(X, Y, m[2], 0, T); x.fill(); } }
    for (const s of shards) { s.l -= st * 1.05; s.vy += 420 * st; s.x += s.vx * st; s.y += s.vy * st; s.r += s.vr * st; x.save(); x.translate(s.x, s.y); x.rotate(s.r); x.scale(1, Math.cos(s.r * 1.7 + s.z * 3)); x.globalAlpha = Math.max(0, Math.min(1, s.l * 1.6)); x.fillStyle = `rgba(${TONE[s.c][3]},.8)`; x.beginPath(); s.p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.closePath(); x.fill(); x.strokeStyle = 'rgba(255,255,240,.75)'; x.lineWidth = .8; x.stroke(); x.restore(); } shards = shards.filter(s => s.l > 0 && s.y < H + 30);
    for (const f of flow) { if (f.k === 3) { if (f.d > 0) { f.d -= st; continue; } f.l -= st * f.f; f.vx *= 1 - st * 2.3; f.vy = f.vy * (1 - st * 2.3) + f.g * st; f.x += f.vx * st; f.y += f.vy * st; if (f.l > 0) star(f.x, f.y, f.s * (.35 + .65 * Math.abs(Math.sin(t * 7 + f.p))) * Math.min(1, f.l * 2.2), f.r, f.c, Math.min(1, f.l * 1.8)); } else if (f.k === 1) { f.l -= st * 1.5; f.x += f.vx * st; f.y += f.vy * st; f.vx *= .96; f.vy *= .96; if (f.l > 0) dot(f.x, f.y, f.s * 3.2, f.c, f.l); } else { f.t += st * f.v; if (f.t > 0) { const u = Math.min(1, f.t), e = u * u * (3 - 2 * u), v = 1 - e; f.x = v * v * f.x0 + 2 * v * e * f.mx + e * e * f.x1; f.y = v * v * f.y0 + 2 * v * e * f.my + e * e * f.y1; dot(f.x, f.y, f.s * 4, f.c, 1); } } } flow = flow.filter(f => f.k !== 2 ? f.l > 0 : f.t < 1);
    // 反光掃過剛嵌好的玻璃
    for (let i = 0; i < 19; i++) if (shine[i] > 0 && shine[i] < 1 && B[i] >= 0) { const u = 1 - shine[i], w = .34; x.save(); x.translate(cx, cy); x.scale(RR, RR); x.clip(UP[i]); x.translate(CELL[i].x, CELL[i].y); x.rotate(-.6); const q = -.36 + u * .72, g = x.createLinearGradient(q - w / 2, 0, q + w / 2, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,248,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(-.5, -.5, 1, 1); x.restore(); }
    for (const q of rings) { q.t += st * 2.1; if (q.t > 0 && q.t < 1) { const e = 1 - (1 - q.t) ** 3; x.strokeStyle = `rgba(${q.c},${(1 - q.t) * .9})`; x.lineWidth = RR * .035 * (1 - q.t) + .5; x.beginPath(); x.arc(q.x, q.y, RR * (.06 + e * .3), 0, T); x.stroke(); star(q.x, q.y, RR * .3 * Math.sin(q.t * Math.PI), 0, 5, (1 - q.t) * .8); } } rings = rings.filter(q => q.t < 1);
    rim(t, st, RR);
    for (const w of waves) { const q = w.q += st * w.v; if (q > 0 && q < 1) { const e = 1 - (1 - q) ** 2; x.strokeStyle = `rgba(${w.c},${(1 - q) ** 1.6 * .5})`; x.lineWidth = RR * (.02 + .07 * q); x.beginPath(); x.arc(w.x, w.y, RR * (.1 + e * 2.3), 0, T); x.stroke(); } } waves = waves.filter(w => w.q < 1);
    // 亮著的玻璃平時偶爾閃一下
    if (!calm) { if (t > tnext) { tnext = t + .25 + Math.random() * .7; const L = B.map((c, i) => c < 0 ? -1 : i).filter(i => i >= 0); if (L.length && twink.length < 6) { const i = L[Math.random() * L.length | 0], [a, b] = pt(i); twink.push({ x: a + (Math.random() - .5) * RR * .2, y: b + (Math.random() - .5) * RR * .2, i, t: 0, s: RR * (.07 + Math.random() * .08), c: Math.random() < .5 ? 5 : B[i] }); } } for (const w of twink) { w.t += st * 1.3; if (B[w.i] >= 0) star(w.x, w.y, w.s * Math.sin(Math.min(1, w.t) * Math.PI), w.t * .5, w.c, 1); } twink = twink.filter(w => w.t < 1); }
    if (flash > 0) { flash -= st * 1.5; const g = x.createRadialGradient(cx, cy, 0, cx, cy, RR * 2.4); g.addColorStop(0, `rgba(${fcol},${Math.max(0, flash)})`); g.addColorStop(1, `rgba(${fcol},0)`); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    x.globalCompositeOperation = 'source-over'; if (!document.hidden && !(calm && !busy)) raf = requestAnimationFrame(frame);
  }
  // 四芒星：預先畫好每種顏色一張，之後只縮放
  const STAR = []; function star(X, Y, r, rot, c, a) {
    if (r < .4 || a <= 0) return; let d = STAR[c]; if (!d) { const col = c === 5 ? '255,244,214' : TONE[c][3]; d = STAR[c] = cv(96, 96); const q = d.getContext('2d'); q.translate(48, 48); const g = q.createRadialGradient(0, 0, 0, 0, 0, 30); g.addColorStop(0, `rgba(${col},.75)`); g.addColorStop(1, `rgba(${col},0)`); q.fillStyle = g; q.fillRect(-48, -48, 96, 96);
      for (const [L, w, f] of [[47, 6.500, `rgba(${col},.95)`], [25, 2.300, '#fffdf2']]) { q.fillStyle = f; q.beginPath(); for (let k = 0; k < 8; k++) { const z = k * T / 8, m = k % 2 ? w : L; q.lineTo(Math.cos(z) * m, Math.sin(z) * m); } q.fill(); } }
    x.save(); x.globalAlpha = Math.min(1, a); x.translate(X, Y); if (rot) x.rotate(rot); x.drawImage(d, -r, -r, r * 2, r * 2); x.restore();
  }
  const DOT = {}; function dot(X, Y, r, c, a) { let d = DOT[c]; if (!d) { d = DOT[c] = cv(32, 32); const q = d.getContext('2d'), g = q.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, 'rgba(255,255,245,1)'); g.addColorStop(.25, `rgba(${c},.9)`); g.addColorStop(1, `rgba(${c},0)`); q.fillStyle = g; q.fillRect(0, 0, 32, 32); } x.globalAlpha = Math.max(0, a); x.drawImage(d, X - r, Y - r, r * 2, r * 2); x.globalAlpha = 1; }
  /* 畫面座標落在哪一格 */
  function cellAt(X, Y) { const r = C.getBoundingClientRect(), k = win.R / D, u = (X - r.left - cx) / k, v = (Y - r.top - cy) / k; let b = -1, m = .2; CELL.forEach((c, i) => { const d = Math.hypot(c.x - u, c.y - v) - (i > 6 ? .02 : 0); if (d < m) { m = d; b = i; } }); return b; }
  /* 把一局放過的魔法排成一扇窗，當作紀念 */
  function keepsake(el, path) { const n = el.width, w = makeWin(n / 2 / 1.1), q = el.getContext('2d'); q.drawImage(w.frame, 0, 0, n, n); path.slice(-19).forEach((s, k) => { const z = w.sprite(k, s[1]); q.drawImage(z.v, w.M + z.x, w.M + z.y); }); }
  return { cover, badge, round, init, layout, set, drop, shatter, launch, toll, strike, stream, boom, cellAt, card, keepsake, CELL, TONE, EMB, get cap() { return cap; }, get noise() { textures(); return GL; }, mark(s, h) { sel = s; hint = h || []; dirty = true; wake(); }, pulse(p) { pulse = p; wake(); }, life: setLife, fury(on) { hot = on; if (!on) embers = []; wake(); }, wake };
})();
