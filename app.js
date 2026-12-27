{
const $ = id => document.getElementById(id), D = Glass;
const LINK = location.origin + location.pathname;
/* 手機用系統的分享選單，電腦用複製 */
const send = t => { if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ text: t }).catch(e => { if (e.name !== 'AbortError') copy(t); }); else copy(t); };
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const load = (k, d) => { try { const v = JSON.parse(localStorage.getItem('glass.' + k)); return v === null || v === undefined ? d : v; } catch (e) { return d; } };
const save = (k, v) => { try { v === null ? localStorage.removeItem('glass.' + k) : localStorage.setItem('glass.' + k, JSON.stringify(v)); } catch (e) {} };
const me = Object.assign({ f: 0, name: '', sound: true, bgm: true, song: 0, war: 0, night: 0, best: 0, wins: 0, streak: 0, seen: false }, load('me', {}));
const keep = () => save('me', me);
const seedNew = () => Math.floor(Math.random() * 2e9);

/* ---------- 音效 ---------- */
let ac = null, hall = null, rite = false, tolls = null, bellBuf = null;
/* 午夜鐘聲：巴黎聖母院大鐘的實地錄音，敲三聲，第三聲和戰鬥配樂一起響 */
async function getBell() { if (bellBuf || !ac || !me.sound) return; bellBuf = 'loading'; try { const r = await fetch('music/bell.mp3'); if (!r.ok) throw 0; const d = await r.arrayBuffer(); bellBuf = await new Promise((y, n) => ac.decodeAudioData(d, y, n)); } catch (e) { bellBuf = null; } }
function toll(at, v) { if (!live()) return; if (!bellBuf || !bellBuf.duration) return void bell(-12, .3, at); if (!tolls) { tolls = { g: ac.createGain(), l: [] }; tolls.g.connect(ac.destination); } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bellBuf; g.gain.value = v; s.connect(g).connect(tolls.g); s.start(ac.currentTime + at); tolls.l.push(s); }
function endRite() { if (!rite) return; rite = false; if (tolls) { const t = tolls; tolls = null; t.g.gain.setTargetAtTime(0, ac.currentTime, .2); setTimeout(() => t.l.forEach(s => { try { s.stop(); } catch (e) {} }), 1200); } if (me.bgm && ac) BGM.start(ac, tune()); }
function wake() { if (!me.sound && !me.bgm) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume().catch(() => {}); if (!hall) { // 大教堂的殘響
  const n = ac.sampleRate * 2.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); }
  const v = ac.createConvolver(), g = ac.createGain(); v.buffer = b; g.gain.value = .32; hall = ac.createGain(); hall.connect(ac.destination); hall.connect(v).connect(g).connect(ac.destination); } if (me.bgm && !rite) BGM.start(ac, tune()); } catch (e) {} }
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) ac.suspend().catch(() => {}); else wake(); });
const live = () => me.sound && ac && hall && ac.state === 'running';
function tone(f, dur, vol, type, at, to) { if (!live()) return; const t = ac.currentTime + (at || 0), o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(hall); o.start(t); o.stop(t + dur + .02); }
function hiss(vol, dur, lo, at) { if (!live()) return; const n = ac.sampleRate * dur | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = lo; f.Q.value = .6; g.gain.value = vol; s.connect(f).connect(g).connect(hall); s.start(ac.currentTime + (at || 0)); }
const semi = n => 293.66 * Math.pow(2, n / 12), bell = (n, v, at) => [[1, 1], [2.01, .5], [2.98, .3], [4.2, .16]].forEach(([k, a]) => tone(semi(n) * k, 1.3 / k + .2, v * a, 'sine', at));
const CH = [[0, 3, 7, 12], [5, 8, 12, 17], [-2, 2, 5, 10], [3, 7, 10, 15], [7, 12, 15, 19]];
/* 玻璃聲：敲玻璃的泛音不是整數倍，所以聽起來是玻璃、不是鈴 */
const glass = (n, v, at) => [[1, 1, .5], [2.76, .5, .28], [5.4, .22, .12]].forEach(([k, a, d]) => tone(semi(n) * k, d, v * a, 'sine', at));
const run = (l, v, gap, at) => l.forEach((n, i) => glass(n, v, (at || 0) + i * gap));
const ELEM = [ // 四位巫師各自的聲音：火劈啪、霜結晶、林風、星點
  () => { run([0, 7, 12], .06, .07); for (let i = 0; i < 9; i++) hiss(.1 + Math.random() * .1, .03, 900 + Math.random() * 1800, .05 + Math.random() * .4); }, () => { run([24, 19, 27, 31], .035, .06); hiss(.05, .4, 7000); },
  () => { hiss(.09, .6, 700); tone(semi(7), .4, .06, 'triangle', .05, semi(12)); tone(semi(15), .5, .05, 'triangle', .3, semi(14)); }, () => { run([12, 19, 24, 26, 31, 36], .035, .055); }];
/* 每種按鈕的聲音 */
const UI = {
  local() { run([7, 12], .07, .09); run([0, 5], .04, .09, .045); }, online() { hiss(.05, .45, 500); run([0, 5, 12, 17], .055, .08); }, relay() { run([12, 19, 12, 24], .05, .1); }, help() { hiss(.12, .16, 3600); hiss(.08, .12, 2400, .1); glass(15, .04, .12); },
  main() { hiss(.05, .5, 5200, .05); [-12, 0, 3, 7].forEach((n, i) => tone(semi(n), .9, .05, 'triangle', i * .035)); run([12, 15, 19, 24], .05, .06, .06); }, back() { run([12, 7, 3], .05, .065); hiss(.04, .15, 1500); }, soft() { run([7, 14], .05, .06); },
  on() { run([7, 12, 19], .055, .06); }, off() { run([12, 5], .05, .08); }, next() { hiss(.09, .1, 2600); run([5, 12], .045, .06, .05); }, over(n) { glass(n, .012); }, cell(i) { glass([0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24][i % 11] + 12, .016); },
};
const KIND = { local: 'local', online: 'online', relay: 'relay', help: 'help', story: 'main', goStory: 'main', startLocal: 'main', continue: 'main', createRoom: 'main', startOnline: 'main', relayNew: 'main', backRoom: 'main', rematch: 'main', rerun: 'main', takeover: 'main', home: 'back', quit: 'back', toHome: 'back', leaveOnline: 'back', closeDlg: 'back' };
/* 第一次點時聲音系統還在醒來，等它醒了再出聲 */
const say1 = f => { if (!me.sound || !ac) return; if (ac.state === 'running') f(); else ac.resume().then(f, () => {}); };
/* 按下去時，從手指的位置迸出小星星 */
function sparks(b, e) {
  if (calm.matches) return; const r = b.getBoundingClientRect(), hit = e.clientX || e.clientY, X = hit ? e.clientX : r.left + r.width / 2, Y = hit ? e.clientY : r.top + r.height / 2, box = document.createElement('div'); box.className = 'sparks'; box.style.cssText = `left:${X}px;top:${Y}px`; document.body.append(box);
  for (let i = 0; i < 9; i++) { const s = document.createElement('i'), a = i / 9 * 6.283 + Math.random() * .5, d = 26 + Math.random() * 46, z = 11 + Math.random() * 15; s.style.cssText = `width:${z}px;height:${z}px;margin:${-z / 2}px`; box.append(s); s.animate([{ transform: 'scale(.2)', opacity: 1, easing: 'cubic-bezier(.2,.7,.3,1)' }, { transform: `translate(${Math.cos(a) * d * .8}px,${Math.sin(a) * d * .8}px) scale(1) rotate(30deg)`, opacity: 1, offset: .45 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d + 14}px) scale(0) rotate(70deg)`, opacity: 0 }], { duration: 620 + Math.random() * 320, fill: 'forwards' }); }
  setTimeout(() => box.remove(), 1000);
}
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || b.disabled) return; const a = b.dataset.act; if (['cell', 'hand', 'undo', 'ult', 'sound', 'bgm', 'mage', 'song'].includes(a)) return void (a === 'mage' && sparks(b, e)); say1(UI[KIND[a] || 'soft']); if (b.matches('.main,.alt,.modes button')) sparks(b, e); }, true);
/* 電腦：滑過按鈕和空格時輕輕響一下 */
if (matchMedia('(hover:hover)').matches) { let last = null; document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const b = e.target.closest('button'); if (b === last) return; last = b; if (b && !b.disabled && b.dataset.act !== 'cell' && live()) UI.over(b.matches('.main') ? 12 : 19 + [...b.parentElement.children].indexOf(b) * 2); });
  let at = -1; document.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || !e.target.closest('#win')) return void (at = -1); const i = GFX.cellAt(e.clientX, e.clientY); if (i === at) return; at = i; if (i >= 0 && live() && myTurn() && seen().b[i] < 0) UI.cell(i); }); }
const sfx = {
  ready() { [0, 7, 12, 16, 19, 24].forEach((n, i) => glass(n, .075, i * .07)); [0, 7, 12].forEach(n => tone(semi(n - 12), 1.5, .05, 'triangle', .42)); hiss(.07, .6, 5200, .1); },
  pick() { tone(semi(12), .12, .05); }, put(c) { if (fight) { tone(78, .55, .34, 'sine', 0, 34); hiss(.2, .22, 260); tone(semi(CH[c][0] - 12), .5, .05, 'sawtooth'); } if (!calm.matches) { glass(CH[c][0] + 24, .05, .56); glass(CH[c][2] + 24, .04, .59); } bell(CH[c][2] + 12, .09); hiss(.12, .05, 3000); for (let i = 0; i < 6; i++) tone(semi(CH[c][i % 4] + 36), .3, .018, 'sine', .14 + i * .05 + Math.random() * .02); },
  cast(c, n) { hiss(.5, .35, 5200); hiss(.35, .5, c === 0 ? 500 : 2600, .03); for (let i = 0; i < 7; i++) tone(1800 + Math.random() * 3600, .25 + Math.random() * .3, .025, 'sine', Math.random() * .22); CH[c].forEach((s, i) => { tone(semi(s), 1.1, .06, 'triangle', i * .05); if (n > 3) tone(semi(s + 12), 1.2, .04, 'triangle', .1 + i * .06); }); },
  hit() { tone(120, .4, .3, 'sine', 0, 45); hiss(.3, .2, 300); }, ice() { [24, 27, 31].forEach((s, i) => tone(semi(s), .5, .05, 'sine', i * .05)); }, ult() { BGM.duck(1.2); [-12, -5, 0, 7, 12, 19].forEach((s, i) => tone(semi(s), 1.6, .07, 'triangle', i * .06)); },
  war() { [0, .28, .5, .66, .78, .88, .97].forEach((t, i) => { tone(82 - (i % 2) * 14, .5, .1 + i * .025, 'sine', t, 44); hiss(.05 + i * .012, .12, 240, t); }); tone(65, 1.8, .34, 'sine', 1.12, 36); hiss(.22, 1, 420, 1.12); [-24, -17, -12, -9].forEach(n => tone(semi(n), 1.7, .045, 'sawtooth', 1.12)); },
  bell() { toll(0, .62); toll(3.2, .7); }, turn() { bell(7, .1); bell(14, .13, .13); glass(26, .05, .15); }, nudge() { bell(14, .07); }, tick(n) { tone(n < 4 ? 1320 : 880, .07, n < 4 ? .16 : .1, 'triangle'); tone(110, .1, .12, 'sine', 0, 60); }, no() { tone(150, .13, .12, 'triangle', 0, 110); },
  win() { BGM.duck(3.2, .02); [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => bell(s, .09, i * .13)); }, lose() { BGM.duck(2.2, .1); [7, 3, 0, -5].forEach((s, i) => tone(semi(s), .9, .09, 'triangle', i * .22)); },
};
for (const e of ['pointerdown', 'keydown', 'click']) document.addEventListener(e, wake, true);
const buzz = x => { try { navigator.vibrate && me.sound && (!navigator.userActivation || navigator.userActivation.hasBeenActive) && navigator.vibrate(x); } catch (e) {} };

/* ---------- 共用 ---------- */
let toastT = 0;
function toast(s) { const t = $('toast'); t.textContent = s; try { t.hidePopover(); t.showPopover(); } catch (e) {} void t.offsetWidth; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2400); }
function show(v) { for (const x of ['home', 'story', 'setup', 'online', 'game']) $(x).hidden = x !== v; if (v === 'home') drawHome(); place(); mood(); }
function dialog(html) { const d = $('dlg'); d.innerHTML = `<div class="box">${html}</div>`; if (!d.open) d.showModal(); d.scrollTop = 0; }
const closeDlg = () => { if ($('dlg').open) $('dlg').close(); };
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) closeDlg(); });
async function copy(text) {
  try { await navigator.clipboard.writeText(text); toast('已複製，貼給朋友吧'); }
  catch (e) { dialog('<h2>長按複製</h2><div class="fld"><input id="copyText" readonly aria-label="要複製的內容"></div><button class="alt" data-act="closeDlg">關閉</button>'); $('copyText').value = text; $('copyText').focus(); $('copyText').select(); }
}

/* ---------- 首頁、故事、同桌 ---------- */
document.querySelectorAll('[data-act=home],[data-act=leaveOnline],[data-act=quit]').forEach(b => b.innerHTML = icon('back'));
document.querySelectorAll('.icon[data-act=help]').forEach(b => b.innerHTML = icon('help'));
/* 平時是輕柔的曲子，午夜鐘響、威力 +2 起換戰鬥曲；打完或離開就回到輕柔 */
let fight = false;
const tune = () => fight ? BGM.CALM + me.war % (BGM.LIST.length - BGM.CALM) : me.song % BGM.CALM;
/* 把雙方血量交給背景：0 是自己這側，1 是對手那側 */
const lifeLine = h => { const g = G.g; GFX.life([low, 1 - low].map(p => ({ f: g.fl[p], v: Math.max(0, h[p]) / g.max[p] }))); };
function mood() {
  const g = !$('game').hidden && G ? seen() : null, f = !!g && g.round >= D.BELL && !g.over; if (g && me.bgm && !f && !g.over && g.round >= D.BELL - 3) BGM.ready(BGM.CALM + me.war % (BGM.LIST.length - BGM.CALM), g.round >= D.BELL - 1);
  if (g && !f && !g.over && g.round >= D.BELL - 3) getBell(); if (!g || g.over) endRite();
  if (g) lifeLine(g.hp); else GFX.life(null);
  if (f === fight) return; fight = f; GFX.fury(f); if (f) { rite = false; toll(1.12, .78); tolls = null; } drawSound(); if (me.bgm && BGM.on) BGM.start(ac, tune(), f ? 1.12 : 0); if (f) { if (live()) sfx.war(); setTimeout(() => { if (fight) { GFX.strike(); buzz([60, 40, 120]); } }, 1120); }
}
const drawSound = () => { document.querySelectorAll('.snd').forEach(b => { b.innerHTML = icon(me.sound || me.bgm ? 'on' : 'off'); }); for (const [k, i, t] of [['bgm', 'note', '音樂'], ['sound', 'on', '音效']]) { const b = document.querySelector(`#snd [data-act=${k}]`); b.innerHTML = icon(i) + `<b>${t}</b><small>${me[k] ? '開' : '關'}</small>`; b.setAttribute('aria-checked', me[k]); } $('songName').textContent = BGM.LIST[tune()][1]; };
const NUM = ['一', '二', '三', '四', '五', '六', '七'], face = f => `<img src="${FACE[f]}" alt="">`, pic = c => `<img src="${GFX.card(c)}" alt="${SPELL[c][0]}">`;
/* 把 canvas 的窗對準目前畫面上的空位 */
function place() {
  const el = !$('game').hidden ? $('win') : $('home').hidden ? null : $('homeWin'); if (!el) return; const r = el.getBoundingClientRect(), game = el.id === 'win'; if (r.width < 40 || r.height < 40) return;
  const R = Math.min(r.width + (game && innerWidth < 560 ? 18 : 0), r.height) / 2 / 1.1; GFX.layout(r.left + r.width / 2, r.top + r.height / 2, R, innerHeight * .95);
  if (game && !$('cells').children.length) $('cells').innerHTML = GFX.CELL.map((c, i) => `<button type="button" data-act="cell" data-v="${i}" aria-label="第 ${i + 1} 格"></button>`).join('');
  if (game) [...$('cells').children].forEach((b, i) => { b.style.left = r.width / 2 + GFX.CELL[i].x * R + 'px'; b.style.top = r.height / 2 + GFX.CELL[i].y * R + 'px'; });
}
const HOMEWIN = [4, 0, 3, 1, 2, 0, 1, 0, 3, 1, 2, 3, 0, 2, 1, 3, 0, 1, 2];
function drawHome() {
  $('pick').innerHTML = MAGE.map((s, i) => `<button type="button" role="radio" aria-checked="${i === me.f}" aria-label="${s.name}" data-act="mage" data-v="${i}" style="--c:${s.c}">${face(i)}</button>`).join('');
  const s = MAGE[me.f]; $('mageInfo').innerHTML = `<b>${s.kind} ${s.name}</b><br>${s.tip}<br>大魔法「${s.ult}」：${s.utip}`;
  $('record').textContent = me.wins ? `勝 ${me.wins} 場` + (me.streak > 1 ? `，${me.streak} 連勝` : '') : '';
  $('btnStory').textContent = me.night >= 7 ? '重讀七夜' : `第${NUM[me.night]}夜：${STORY[me.night].t}`;
  const rm = load('room', null); $('btnContinue').hidden = !load('save', null); $('btnRoom').hidden = !rm; if (rm) $('btnRoom').textContent = `回到房間 ${rm.code}`;
  // 首頁的窗：外圈一直亮著，內圈和中心要闖過七夜才會亮
  GFX.mark(-1); GFX.pulse([]); GFX.set(HOMEWIN.map((c, i) => i > 6 || (i ? i <= me.night : me.night > 6) ? c : -1), true);
}
const foeOf = i => STORY[i].fl === me.f ? (me.f + 1) % 4 : STORY[i].fl;
function drawStory() {
  $('storySum').textContent = `窗已亮起 ${Math.min(me.night, 7)} / 7 片`;
  $('scroll').innerHTML = STORY.map((s, i) => {
    if (i > me.night) return `<li class="lock"><span class="pic">${icon('lock')}</span><div><h3>第${NUM[i]}夜</h3><small>撐過第${NUM[i - 1]}夜後解鎖</small></div></li>`;
    const done = i < me.night;
    return `<li ${done ? '' : 'id="nowCh"'}><span class="pic">${face(foeOf(i))}</span><div><h3>第${NUM[i]}夜　${s.t}</h3><small>對手：${s.foe}</small></div><div class="txt"><p>${s.a}</p>${done ? `<p>${s.b}</p>` : ''}</div>${done ? `<button class="replay" data-act="goStory" data-v="${i}">再對決一次</button>` : `<button class="main" data-act="goStory" data-v="${i}">開始對決</button>`}</li>`;
  }).join('');
}
function goStory(i) { const s = STORY[i]; begin({ mode: 'story', ch: i, start: { seed: seedNew(), fl: [me.f, foeOf(i)], hp: [s.hp[0] + (me.lost && me.lost.ch === i ? Math.min(6, me.lost.n * 2) : 0), s.hp[1]] }, seats: [{ kind: 'me', name: '你' }, { kind: 'ai', lv: s.lv, name: s.foe }] }); }
const KINDS = ['玩家', '電腦新手', '電腦穩健', '電腦老練'];
let setup = Object.assign({ f: [me.f, (me.f + 1) % 4], k: [0, 0] }, load('setup', {}));
function drawSetup() { $('seats').innerHTML = [0, 1].map(p => { const m = MAGE[setup.f[p]]; return `<div class="seat">${face(setup.f[p])}<span class="nm">${m.name}<small>${m.tip}。${m.ult}：${m.utip}</small></span><div class="btns"><button type="button" data-act="swap" data-v="${p}">換巫師</button><button type="button" data-act="kind" data-v="${p}">${KINDS[setup.k[p]]}</button></div></div>`; }).join(''); }
function startLocal() { save('setup', setup); begin({ mode: 'local', start: { seed: seedNew(), fl: setup.f.slice() }, seats: setup.f.map((f, p) => setup.k[p] ? { kind: 'ai', lv: setup.k[p], name: MAGE[f].name } : { kind: 'me', name: MAGE[f].name }) }); }

/* ---------- 對局 ---------- */
let KEYS = false; addEventListener('keydown', () => { KEYS = true; }, true); addEventListener('pointerdown', () => { KEYS = false; }, true);
let G = null, pick = -1, pend = [], low = 0; // pend：這回合先放、還能收回的第一片；low：畫面下方是誰
const solo = () => G.seats.filter(s => s.kind === 'me').length === 1;
const mySeat = () => G.seats.findIndex(s => s.kind === 'me');
const mine = () => !!G && !G.g.over && G.seats[G.g.turn].kind === 'me';
const idle = () => !!G && !G.running && !G.hold && G.log === G.target;
const seen = () => { if (!pend.length) return G.g; const g = D.clone(G.g); for (const a of pend) D.apply(g, a); return g; };
function begin(o, full, from) {
  closeDlg(); pick = -1; pend = []; full = full || ''; const shown = from === undefined ? full : full.slice(0, from);
  G = Object.assign({}, o, { g: D.replay(o.start, shown), log: shown, target: full, running: false, ended: false, hold: false, since: Date.now(), at: Date.now(), auto: {}, end: null });
  for (const x of ['relayBox', 'takeover', 'again']) $(x).hidden = true; $('dock').hidden = false;
  low = Math.max(0, mySeat()); store(); show('game');
  $('gTitle').textContent = o.mode === 'story' ? `第${NUM[o.ch]}夜` : o.mode === 'online' ? '房間 ' + o.code : o.mode === 'relay' ? '連結接力' : '同桌對決';
  GFX.set(G.g.b, true); drawAll();
  if (!me.seen) { me.seen = true; keep(); const my = G; my.hold = true; help(); $('dlg').addEventListener('close', () => { my.hold = false; if (G === my) { drawAll(); pump(); } }, { once: true }); }
  pump();
}
function store() { if (G.mode === 'story' || G.mode === 'local') save('save', G.g.over ? null : { mode: G.mode, ch: G.ch, start: G.start, seats: G.seats, log: G.target }); }
const cd = (c, ice, cls, tag, attr) => `<${tag || 'span'} class="cd${ice ? ' ice' : ''}${c < 0 ? ' gone' : ''}${cls || ''}" ${attr || ''}>${pic(c < 0 ? 0 : c)}</${tag || 'span'}>`;
function drawDuel(el, p, big) {
  const g = seen(), m = MAGE[g.fl[p]], k = Math.max(0, g.hp[p] / g.max[p] * 100); el.style.setProperty('--c', m.c); el.dataset.act = 'info'; el.dataset.v = p; el.className = 'duel' + (g.turn === p && !g.over ? ' now' : '');
  if (el.dataset.k !== p + FACE[g.fl[p]].length + el.id + G.start.seed) { el.dataset.k = p + FACE[g.fl[p]].length + el.id + G.start.seed; el.innerHTML = `<button type="button" class="face" aria-label="看${esc(G.seats[p].name)}的能力">${face(g.fl[p])}</button><div class="t"><div class="top"><span class="nm">${esc(G.seats[p].name)}</span><span class="hp"></span></div><div class="hpb"><i class="lag"></i><i class="now"></i></div><div class="ch">${'<i></i>'.repeat(D.NEED)}</div></div>${big ? '' : '<div class="minis"></div>'}`; }
  el.querySelector('.hp').textContent = g.hp[p]; el.querySelectorAll('.hpb i').forEach(i => i.style.width = k + '%'); [...el.querySelector('.ch').children].forEach((i, n) => i.classList.toggle('on', n < g.ch[p]));
  if (!big) el.querySelector('.minis').innerHTML = g.hand[p].map((c, s) => cd(c, g.ice[p][s])).join('');
}
const myTurn = () => idle() && mine();
const told = [false, false];
function drawHand() {
  const g = seen(), p = low, act = myTurn() && g.turn === p; if (!act) pick = -1; else if (pick < 0 || g.hand[p][pick] < 0 || g.ice[p][pick]) pick = [0, 1, 2].findIndex(s => g.hand[p][s] >= 0 && !g.ice[p][s]);
  $('hand').innerHTML = g.hand[p].map((c, s) => cd(c, g.ice[p][s], s === pick ? ' sel' : '', 'button', `type="button" data-act="hand" data-v="${s}" ${!act || c < 0 || g.ice[p][s] ? 'disabled' : ''} style="--c:rgb(${GFX.TONE[Math.max(0, c)][3]})" aria-label="${c < 0 ? '已用' : SPELL[c][0]}${g.ice[p][s] ? '（結冰）' : ''}"`)).join('');
  // 標出會湊成魔法的格子和傷害
  const h = []; if (pick >= 0) { const c = g.hand[p][pick], b = g.b.slice(); for (const i of D.ALL) if (b[i] < 0) { b[i] = c; const d = D.groups(b, D.ALL).reduce((t, x) => t + D.effect(g, p, x)[0], 0), d0 = base(g, p); if (d > d0) h[i] = d; b[i] = -1; } }
  GFX.mark(pick >= 0 ? g.hand[p][pick] : -1, h); GFX.pulse(pend.length ? D.groups(g.b, D.ALL).flatMap(x => x.cells.map(i => [i, x.c])) : []);
  const m = MAGE[g.fl[p]], can = act && !pend.length && D.canUlt(g) && g.turn === p, u = $('ult'); u.disabled = !can; const full = g.ch[p] >= D.NEED && !g.over; u.className = can ? 'ready' : full ? 'full' : ''; u.style.setProperty('--g', GFX.TONE[g.fl[p]][3].replace(/,/g, ' ')); u.style.setProperty('--p', g.ch[p] / D.NEED); u.innerHTML = `<b>${m.ult}</b><small>${can ? '大魔法，點我' : g.ch[p] >= D.NEED ? '已蓄滿' : `再碎 ${D.NEED - g.ch[p]} 片`}</small>${can ? '<i class="tw"></i>'.repeat(3) : ''}`;
  // 第一次可以發動時，爆一次星光並響一聲
  if (!full) told[p] = false; else if (can && !told[p]) { told[p] = true; requestAnimationFrame(() => { const r = u.getBoundingClientRect(); if (!r.width) return; GFX.boom(r.left + r.width / 2, r.top + r.height / 2, g.fl[p], 44); sparks(u, {}); setTimeout(() => sparks(u, {}), 160); sfx.ready(); buzz([20, 40, 30]); }); }
  $('undo').disabled = !pend.length; $('undo').innerHTML = icon('undo') + '收回';
}
const base = (g, p) => D.groups(g.b, D.ALL).reduce((t, x) => t + D.effect(g, p, x)[0], 0);
function drawStatus() {
  mood();
  const g = seen(), s = G.seats[g.turn], you = solo() || G.mode === 'online' || G.mode === 'relay', d = pend.length ? base(g, g.turn) : 0;
  $('gRound').textContent = g.round >= D.BELL ? `第 ${g.round} 輪，威力 +2` : `第 ${g.round} 輪`;
  const txt = g.over ? '光熄滅了' : !myTurn() ? (s.kind === 'ai' ? `${s.name}正在施法` : s.kind === 'net' ? `等${s.name}出手` : '') : g.ice[g.turn].some(x => x) && !pend.length ? '有玻璃結冰了，這回合不能用' : g.fresh ? `${you ? '輪到你' : `輪到${s.name}`}，${g.turns ? `嵌${g.left > 1 ? '兩' : '一'}片玻璃` : '先手只嵌一片'}` : g.left === 1 && !pend.length ? '再嵌一片' : d ? `已湊成 ${d} 點傷害，再嵌一片就發動` : '再嵌一片，三片同色就發動';
  // 小窗格：這回合還能嵌幾片
  const all = Math.max(g.left, pend.length + g.left), n = myTurn() ? all : 0; $('status').innerHTML = (n ? `<span aria-hidden="true" style="display:flex;gap:7px">${Array.from({ length: n }, (_, i) => `<i class="${i < g.left ? 'on' : ''}"></i>`).join('')}</span>` : '') + `<span>${esc(txt)}</span>`;
}
function drawAll() { if (!solo() && G.mode === 'local' && G.seats[G.g.turn].kind === 'me') low = G.g.turn; drawDuel($('foe'), 1 - low); drawDuel($('me'), low, true); drawHand(); drawStatus(); }

async function pump() {
  if (!G || G.running || G.hold) return; const my = G; my.running = true;
  while (G === my && my.log !== my.target) {
    if (!my.target.startsWith(my.log)) { my.g = D.replay(my.start, my.target); my.log = my.target; pend = []; GFX.set(my.g.b, true); if (my.ended && !my.g.over) { my.ended = false; $('again').hidden = true; $('dock').hidden = false; closeDlg(); } break; }
    const rest = my.target.slice(my.log.length), a = rest[0] === 'u' ? 'u' : rest.slice(0, 2), ev = [], t0 = my.g.turns, had = pend[0] === a; pend = had ? pend.slice(1) : [];
    D.apply(my.g, a, ev); my.log += a; GFX.mark(-1); $('hand').querySelectorAll('button').forEach(b => b.disabled = true); $('ult').disabled = $('undo').disabled = true; if (my.seats[my.g.turn].kind === 'me' || my.g.over) $('status').textContent = '';
    await play(ev, my, had); if (G !== my) return; if (my.g.turns !== t0) my.since = Date.now();
  }
  if (G !== my) return; my.running = false; $('takeover').hidden = true; store(); GFX.set(my.g.b); drawAll();
  if (my.g.over) return finish();
  const s = my.seats[my.g.turn];
  if (s.kind === 'ai') { await sleep(my.g.fresh ? 480 : 260); if (G !== my || !idle()) return; push(D.think(my.g, s.lv)); }
  else if (s.kind === 'me' && my.g.fresh) yourTurn(true);
  if (my.mode === 'relay') relayDock();
}
function push(a) {
  const g = D.clone(G.g); for (const x of D.dec(a)) if (!D.apply(g, x)) return false; G.target += a; store();
  if (G.mode === 'online') onlinePush(); if (G.mode === 'relay') relaySave(); pump(); return true;
}
/* 玩家嵌一片：這回合還有下一片就先暫放，最後一片才送出 */
function putAt(i) {
  if (!ready() || pick < 0) return false; const g = seen(); if (!D.canPlace(g, pick, i)) { sfx.no(); return false; }
  const a = pick + String.fromCharCode(97 + i), c = g.hand[g.turn][pick], t = D.clone(g); GFX.drop(i, c, mid(1 - g.turn)); sfx.put(c); buzz(8); D.apply(t, a);
  const more = !t.over && t.turn === g.turn && t.turns === g.turns && t.hand[g.turn].some(x => x < 0); // 還沒結算
  pend.push(a); G.at = Date.now() - 200; if (more) { pick = -1; drawAll(); return true; } return push(pend.join(''));
}
const boxOf = p => (p === low ? $('me') : $('foe')).querySelector('.face').getBoundingClientRect(), mid = p => { const r = boxOf(p); return [r.left + r.width / 2, r.top + r.height / 2]; };
function float(p, txt, col) { const r = (p === low ? $('me') : $('foe')).querySelector('.hp').getBoundingClientRect(), e = document.createElement('div'); e.className = 'num'; e.textContent = txt; e.style.cssText = `left:${Math.min(innerWidth - 90, r.left - 26)}px;top:${r.top - 8}px;color:${col}`; document.body.append(e); const a = e.animate([{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: .2 }, { transform: 'translateY(-10px)', opacity: 1, offset: .7 }, { transform: `translateY(-34px)`, opacity: 0 }], { duration: 1100 }); a.onfinish = a.oncancel = () => e.remove(); }
const jolt = p => { if (!calm.matches) (p === low ? $('me') : $('foe')).animate([[7, 0], [-7, 2], [5, -2], [-3, 0], [0, 0]].map(([a, b]) => ({ transform: `translate(${a}px,${b}px)` })), { duration: 340 }); };
async function play(ev, my, had) {
  const nap = ms => sleep(ms * (calm.matches ? .4 : 1)); let hp = null, two = 0;
  const show1 = h => { lifeLine(h); for (const p of [0, 1]) { const el = p === low ? $('me') : $('foe'), k = Math.max(0, h[p] / my.g.max[p] * 100); el.querySelector('.hp').textContent = h[p]; el.querySelectorAll('.hpb i').forEach(i => i.style.width = k + '%'); } };
  for (const e of ev) {
    if (G !== my) return; const me1 = e.p === low, q = 1 - e.p, foe = (me1 ? $('foe') : $('me'));
    if (e.t === 'place') { if (!had) { GFX.drop(e.i, e.c, mid(q)); sfx.put(e.c); const c = (me1 ? $('hand') : $('foe').querySelector('.minis')).children[e.s]; if (c) c.classList.add('gone'); await nap(330); } else await nap(120); }
    else if (e.t === 'burst') { two = e.n; GFX.pulse(ev.filter(x => x.t === 'cast').flatMap(x => x.cells.map(i => [i, x.c]))); await nap(430); if (G !== my) return; if (two > 1) { say('雙重施法！', 900); await nap(300); } }
    else if (e.t === 'cast') {
      const r = boxOf(q), n = e.cells.length; GFX.shatter(e.cells, e.c); GFX.launch(e.cells, e.c, mid(q)); sfx.cast(e.c, n); buzz(n > 3 ? [30, 20, 50] : 25); say(n > 5 ? `${SPELL[e.c][0]}・神蹟` : n > 3 ? `${SPELL[e.c][0]}・${NUM[n - 1]}連` : SPELL[e.c][0], 900);
      GFX.stream(e.cells, e.c, r.left + r.width / 2, r.top + r.height / 2, 16 + n * 7); if (e.h) { const w = boxOf(e.p); GFX.stream(e.cells, 2, w.left + w.width / 2, w.top + w.height / 2, 14); }
      await nap(640); if (G !== my) return; show1(e.hp); GFX.boom(r.left + r.width / 2, r.top + r.height / 2, e.c, 26); sfx.hit(); jolt(q); float(q, '-' + e.d, '#ff8d80'); if (e.h) float(e.p, '+' + e.h, '#a4f29a');
      if (e.ice.length) { sfx.ice(); const k = q === low ? $('hand').children : $('foe').querySelector('.minis').children; e.ice.forEach(i => k[i] && k[i].classList.add('ice')); } await nap(560);
    } else if (e.t === 'clear') { GFX.pulse([]); [...(me1 ? $('me') : $('foe')).querySelector('.ch').children].forEach((i, n) => i.classList.toggle('on', n < my.g.ch[e.p])); }
    else if (e.t === 'ult') { const r = boxOf(q), w = boxOf(e.p); sfx.ult(); buzz([40, 30, 80]); say(MAGE[e.f].ult, 1300); if (e.f !== 3) GFX.launch([0], e.f, mid(q)); GFX.boom(w.left + w.width / 2, w.top + w.height / 2, e.f, 60); await nap(650); if (G !== my) return; if (e.f !== 3) { GFX.boom(r.left + r.width / 2, r.top + r.height / 2, e.f, 60); sfx.hit(); jolt(q); float(q, '-' + [5, 2, 3][e.f], '#ff8d80'); if (e.f === 2) float(e.p, '+6', '#a4f29a'); show1(e.hp); } if (e.ice.length) sfx.ice(); drawDuel($('foe'), 1 - low); await nap(600); }
    else if (e.t === 'again') { say('再嵌一片', 800); await nap(300); }
    else if (e.t === 'full') { say('玫瑰窗滿了', 1100); GFX.shatter(D.ALL, 4); sfx.cast(4, 6); await nap(900); }
    else if (e.t === 'bell') { // 鐘敲三聲：前兩聲靜靜聽，第三聲開戰
      const loud = !!live(); rite = true; if (me.bgm && BGM.on) BGM.hush(1.4); sfx.bell(); say('午夜鐘響', loud ? 3000 : 1300); GFX.toll(); buzz(60); $('game').classList.add('rite');
      const part = async ms => { for (let t = 0; t < ms && G === my; t += 100) await sleep(100); };
      await part(loud ? 3200 : 900); if (G === my) { toast('從這輪起，所有魔法威力 +2'); if (loud) { GFX.toll(); buzz(60); await part(2000); } } $('game').classList.remove('rite'); if (G !== my) return void endRite(); }
    else if (e.t === 'turn') { const f = $('me').dataset.k; drawAll(); if (f !== $('me').dataset.k) await nap(150); }
  }
}
/* ---------- 出手倒數與提醒 ----------
   平常 30 秒，午夜鐘響後 20 秒；第一夜和連結接力不計時。線上時兩邊各自計時，單機時切出去或看說明會暫停。 */
const limitOf = () => !G || G.g.over || G.mode === 'relay' || (G.mode === 'story' && G.ch === 0) ? 0 : G.g.round >= D.BELL ? 20 : 30;
const NUDGE = 10000, TITLE = document.title; let nudges = 0, touchAt = 0, tickAt = Date.now(), shown = -1;
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { touchAt = Date.now(); nudges = 0; }, true);
/* 輪到你：大字、鈴聲、震動、手牌依序跳一下 */
function yourTurn(first) {
  touchAt = Date.now(); nudges = first ? 0 : nudges + 1; const n = G.seats[G.g.turn].name; if (first || nudges % 2 === 0) { say(solo() ? '換你出手' : `換${n}`, 1150); sfx.turn(); } else sfx.nudge(); buzz(first ? [35, 60, 35] : [60, 50, 60]);
  if (!calm.matches) { [...$('hand').children].forEach((b, i) => { if (!b.disabled) b.animate([{ translate: '0 0' }, { translate: '0 -16px', offset: .4 }, { translate: '0 0', offset: .75 }, { translate: '0 -4px', offset: .87 }, { translate: '0 0' }], { duration: 620, delay: i * 90, easing: 'ease-out' }); }); $('me').animate([{ boxShadow: '0 0 0 0 #fbf1e2cc' }, { boxShadow: '0 0 0 14px #fbf1e200' }], { duration: 900, iterations: 2 }); }
}
function clock() {
  const now = Date.now(), dt = now - tickAt; tickAt = now; const el = $('clock'), my = G, wait = !!my && !my.g.over && !$('game').hidden && idle(), on = wait && mine();
  document.title = document.hidden && on && Math.floor(now / 1000) % 2 ? '● 換你出手' : TITLE;
  const lim = wait && my.seats[my.g.turn].kind !== 'ai' ? limitOf() * 1000 : 0; el.hidden = !lim; if (my && my.nth !== my.g.turns) { my.nth = my.g.turns; my.spent = 0; shown = -1; }
  const live = wait && (my.mode === 'online' || (!document.hidden && !$('dlg').open));
  if (on && live && !document.hidden && now - touchAt > NUDGE && !$('dlg').open) yourTurn(false);
  if (!lim) { $('mine').classList.remove('rush'); return; }
  // 切出去很久才回來，至少留 5 秒給你
  if (live) my.spent = dt > 2500 && on ? Math.max(my.spent, Math.min(my.spent + dt, lim - 5000)) : my.spent + dt;
  const rest = Math.max(0, lim - my.spent), n = Math.ceil(rest / 1000), hot = n <= 8; el.style.setProperty('--k', rest / lim); el.classList.toggle('hot', hot); $('mine').classList.toggle('rush', hot && on);
  if (n !== shown) { shown = n; el.firstChild.textContent = n; el.setAttribute('aria-label', `剩 ${n} 秒`); if (hot && n) { if (!calm.matches) el.animate([{ scale: 1.35 }, { scale: 1 }], { duration: 320, easing: 'ease-out' }); if (on && !document.hidden) { sfx.tick(n); if (n < 4) buzz(25); } } }
  if (!rest && on) { if (drag) { if (drag.el) drag.el.remove(); drag = null; } toast('時間到，電腦幫你嵌'); push(pend.join('') + D.think(seen(), 1)); }
}
setInterval(clock, 200);
let sayA = null;
function say(t, ms) { const s = $('say'); s.textContent = t; if (sayA) sayA.cancel(); sayA = s.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'scale(1.08)', offset: .18 }, { opacity: 1, transform: 'none', offset: .72 }, { opacity: 0, transform: 'scale(1.15)' }], { duration: ms }); }

/* ---------- 結算 ---------- */
async function finish() {
  if (G.ended) return; G.ended = true; const my = G, g = G.g, w = g.winner, one = solo(), m = mySeat(), won = G.seats[w].kind === 'me', hero = one ? m : w;
  const id = G.mode === 'relay' ? relayId(G.start) : G.mode === 'online' ? G.code + G.start.seed : '', done = load('done', []);
  if (one && !(id && done.includes(id))) { if (id) save('done', [id].concat(done).slice(0, 40)); if (won) me.wins++; me.streak = won ? me.streak + 1 : 0; me.best = Math.max(me.best, g.best[m]); }
  let extra = '', btn = '', side = '';
  if (G.mode === 'story') {
    me.lost = won ? null : { ch: G.ch, n: me.lost && me.lost.ch === G.ch ? me.lost.n + 1 : 1 };
    if (won) { me.night = Math.max(me.night, G.ch + 1); extra = `<p class="tale">${STORY[G.ch].b}</p>`; btn = `<button class="main" data-act="story">${G.ch < 6 ? `翻開第${NUM[G.ch + 1]}夜` : '合上這本書'}</button>`; }
    else { extra = `<p>光碎了一地。${me.lost.n < 4 ? '撿起來，下次你會多 2 點生命。' : '撿起來，還能再嵌一次。'}</p>`; btn = `<button class="main" data-act="goStory" data-v="${G.ch}">再對決一次</button>`; }
  } else if (G.mode === 'local') { btn = '<button class="main" data-act="rerun">再來一局</button>'; side = '<button class="alt" data-act="local">換巫師</button>'; }
  else if (G.mode === 'online') btn = m >= 0 ? '<button class="main" data-act="rematch">再來一局</button>' : '<button class="main" data-act="closeDlg">等下一局</button>';
  else { btn = '<button class="main" data-act="relayCopy">複製結果連結給對方</button>'; side = '<button class="alt" data-act="relay">再開一局</button>'; }
  keep(); $('dock').hidden = true; $('relayBox').hidden = true; GFX.mark(-1); place(); await sleep(200); if (G !== my) return;
  // 勝利時整扇窗亮起來
  const v = Array(19).fill(-1); (won || !one ? sfx.win : sfx.lose)(); say(one ? (won ? '勝利' : '光熄滅了') : `${G.seats[w].name}獲勝`, 1900);
  if (won || !one) for (const i of [0, ...D.ALL.slice(1)]) { v[i] = i ? (i % 3 ? g.fl[w] : (g.fl[w] + 3) % 4) : 4; GFX.drop(i, v[i]); await sleep(calm.matches ? 5 : 55); if (G !== my) return; }
  await sleep(900); if (G !== my) return; $('again').hidden = false; place(); G.end = `<div class="lead"><canvas id="keep" width="520" height="520" role="img" aria-label="這一局放過的魔法排成的玫瑰窗"></canvas><div><img src="${FACE[g.fl[hero]]}" alt=""><h2>${one ? (won ? '守住了<wbr>這扇窗' : `${esc(G.seats[w].name)}贏了`) : `${esc(G.seats[w].name)}贏了`}</h2><small>由這局的魔法拼成</small></div></div>${extra}
  <div class="facts"><div><b>${g.cast[hero]}</b>次施法</div><div><b>${g.best[hero]}</b>最強一擊</div><div><b>${g.round}</b>輪結束</div></div>${btn}<div class="row">${side}<button class="alt" data-act="${G.mode === 'online' ? 'leaveOnline' : 'toHome'}">${G.mode === 'online' ? '離開房間' : '回首頁'}</button></div>`; result();
}
function result() { if (G && G.end) { dialog(G.end); GFX.keepsake($('keep'), G.g.path); } }
function help() {
  dialog(`<h2>怎麼玩</h2><ol class="how">
  <li><span class="pic">${pic(0)}${pic(1)}</span><span>兩人共用一扇窗，每回合嵌<b>兩片</b>玻璃。</span></li>
  <li><span class="pic">${pic(0)}${pic(0)}${pic(0)}</span><span><b>三片同色</b>相連就碎成魔法，越多越強。對手放的也能用。</span></li>
  <li><span class="pic">${pic(1)}${pic(4)}${pic(1)}</span><span>稜鏡什麼顏色都能連，連起兩色就是雙重施法。</span></li></ol>
  <div class="sp">${[0, 1, 2, 3].map(c => `<div>${pic(c)}<span><b>${SPELL[c][0]}</b>${SPELL[c][1]}</span></div>`).join('')}</div>
  <p style="text-align:left">碎滿 ${D.NEED} 片就能放大魔法。先把對手的生命打到 0 就贏。每回合 30 秒，午夜鐘響後剩 20 秒，時間到由電腦代嵌。</p><p class="credit">配樂：<a href="https://incompetech.com" target="_blank" rel="noopener">Kevin MacLeod</a>，<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>，${BGM.LIST.map(x => x[2]).join('、')}，音量與長度有調整。鐘聲：巴黎聖母院，Mxsmanic 錄音（CC0）</p><button class="main" data-act="closeDlg">懂了</button>`);
}

/* ---------- 連結接力 ---------- */
const relayId = s => `${s.seed.toString(36)}-${s.fl.join('')}`, relayCode = () => `r-${relayId(G.start)}-${G.target}`, relayMem = () => load('relay', {});
function relayParse(t) {
  const m = /r-([0-9a-z]{1,7})-([0-3])([0-3])-([u0-2a-s]{0,900})(?![0-9a-zA-Z])/.exec(t || ''); if (!m || m[2] === m[3]) return null;
  const start = { seed: parseInt(m[1], 36), fl: [+m[2], +m[3]] }; return D.replay(start, m[4]) ? { start, log: m[4] } : null;
}
function relaySave() { const r = relayMem(); r[relayId(G.start)] = { seat: mySeat(), log: G.target, t: Date.now() }; Object.keys(r).sort((a, b) => r[b].t - r[a].t).slice(20).forEach(x => delete r[x]); save('relay', r); }
function relayNew() { begin({ mode: 'relay', start: { seed: seedNew(), fl: [me.f, (me.f + 1 + Math.floor(Math.random() * 3)) % 4] }, seats: [{ kind: 'me', name: '你' }, { kind: 'net', name: '朋友' }] }); }
function relayOpen(p, force) {
  const id = relayId(p.start), old = relayMem()[id]; let log = p.log;
  if (old && !force && !log.startsWith(old.log) && !old.log.startsWith(log)) return dialog(`<h2>兩份紀錄不一樣</h2><p>這個連結裡的步驟，和你這裡玩過的對不起來。要用哪一份？</p><button class="main" data-act="relayGo" data-v="r-${id}-${old.log}">用我這裡的</button><button class="alt" data-act="relayForce" data-v="r-${id}-${log}">用連結裡的</button>`);
  if (old && !force && old.log.length > log.length) log = old.log;
  const g = D.replay(p.start, log), seat = old ? old.seat : g.over ? (g.turn + 1) % 2 : g.turn;
  // 從對方那一回合的開頭重播
  let from = 0, turns = -1; const h = D.create(p.start), acts = D.dec(log); let k = 0;
  for (const a of acts) { if (h.turns !== turns) { if (h.turn !== seat) from = k; turns = h.turns; } D.apply(h, a); k += a.length; }
  const mid = !g.over && g.turn === seat && (!g.fresh || g.used); // 自己回合下到一半就直接接續
  begin({ mode: 'relay', start: p.start, seats: [0, 1].map(s => s === seat ? { kind: 'me', name: '你' } : { kind: 'net', name: '朋友' }) }, log, mid ? undefined : from); relaySave();
}
function relayDock() {
  const w = !mine() && !G.g.over; $('relayBox').hidden = !w; $('dock').hidden = w;
  if (w) { $('status').textContent = '換朋友了，把連結傳過去'; $('relayBox').innerHTML = '<button class="main" data-act="relayCopy">複製連結</button><button class="alt" data-act="relayPaste">貼上朋友的</button>'; } place();
}
function relayMenu() {
  const live = Object.entries(relayMem()).sort((a, b) => b[1].t - a[1].t).map(([k, v]) => ({ k, v, p: relayParse(`r-${k}-${v.log}`) })).filter(x => x.p && !D.replay(x.p.start, x.p.log).over).slice(0, 3);
  dialog(`<div class="lead who"><img src="${FACE[me.f]}" alt=""><div><h2>連結接力</h2><small>不用同時在線上</small></div></div><h2 hidden>連結接力</h2><p>你玩完一回合，複製連結傳給朋友；對方打開會看到你剛才那回合，玩完再傳回來。</p><button class="main" data-act="relayNew">開新的一局</button>${live.map(x => { const g = D.replay(x.p.start, x.p.log); return `<button class="alt" data-act="relayGo" data-v="r-${x.k}-${x.v.log}">繼續第 ${g.round} 輪（生命 ${g.hp[x.v.seat]} 比 ${g.hp[1 - x.v.seat]}）</button>`; }).join('')}<button class="alt" data-act="relayPaste">貼上朋友的連結</button>`);
}

/* ---------- 線上 ---------- */
let N = null, lobbyKey = '';
const pidOf = () => Math.random().toString(36).slice(2, 12).padEnd(6, '0');
function drawOnline(msg) {
  lobbyKey = '';
  $('onlineBody').innerHTML = `<label class="fld">你的名字<input id="nick" maxlength="8" autocomplete="off" placeholder="${MAGE[me.f].name}"></label><button class="main" data-act="createRoom">開新房間</button>
  <div class="join"><label class="fld">或輸入房號<input id="roomCode" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD"></label><button class="alt" data-act="joinRoom" style="height:52px">加入</button></div><p id="onMsg" aria-live="polite"></p>
  <p class="note">不用帳號。開房間後把連結傳給朋友，對方點開就能一起玩。兩個人的手機會直接連線，少數網路連不上時，可以改用「連結接力」。</p>`;
  $('nick').value = me.name; $('onMsg').textContent = msg || ''; $('nick').addEventListener('input', e => { me.name = e.target.value.trim().slice(0, 8); keep(); });
}
async function enter(code, host, pid) {
  if (N) return; const busy = N = { code };
  $('onlineBody').innerHTML = `<div class="seat"><img src="${FACE[me.f]}" alt=""></div><p style="text-align:center">正在連線</p>`;
  const net = await Net.open(code, () => N && N.net && onCards(), k => { if (N && N.net) toast(k === 'back' ? '連線恢復了' : k === 'retry' ? '網路不穩，正在重送' : '連線中斷，正在重新連上'); });
  if (N !== busy) { net.close(); return; }
  try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  if (!net.ok()) { net.close(); N = null; return drawOnline(net.why() === 'service' ? '現在連不上配對服務。檢查一下網路，或先用「連結接力」玩。' : '找到房間了，但兩邊連不起來。請朋友把遊戲開在畫面上再試一次；還是不行，就換 Wi-Fi，或改用「連結接力」。'); }
  const old = pid && net.cards.get(pid);
  N = { net, code, gid: 0, card: { pid: pid || pidOf(), name: (me.name || '').slice(0, 8), f: me.f, join: old ? old.join : Date.now(), host: old ? old.host : host, left: false, gm: old ? old.gm : null, t: Date.now() } };
  save('room', { code, pid: N.card.pid, host: N.card.host });
  if (!pid) net.publish(N.card);
  else setTimeout(() => { if (!N || N.net !== net) return; const o = net.cards.get(pid); if (o) Object.assign(N.card, { join: o.join || N.card.join, host: o.host || N.card.host, gm: N.card.gm || o.gm }); N.card.t = Date.now(); net.publish(N.card); }, 1500);
  onCards();
}
const people = () => [...N.net.cards.values()].filter(c => !c.left).sort((a, b) => a.join - b.join || (a.pid < b.pid ? -1 : 1));
function onCards() {
  const b = Net.best(N.net.cards);
  if (b && (b.gid !== N.gid || b.key !== N.key)) {
    N.gid = b.gid; N.key = b.key; N.lobby = false; N.card.gm = { gid: b.gid, start: b.start, seats: b.seats, log: b.log }; N.card.t = Date.now(); N.net.publish(N.card, false);
    begin({ mode: 'online', code: N.code, pids: b.seats.map(s => s.pid), start: b.start, seats: b.seats.map((s, k) => ({ kind: s.pid === N.card.pid ? 'me' : 'net', name: s.pid === N.card.pid ? '你' : s.name || MAGE[b.start.fl[k]].name })) }, b.log);
    if (!b.seats.some(s => s.pid === N.card.pid)) toast('這局已經開始，你先觀戰'); return;
  }
  if (b && G && G.mode === 'online' && b.log !== G.target) {
    if (b.log.length > G.target.length || (b.log.length === G.target.length && b.log < G.target)) { G.target = b.log; N.card.gm.log = b.log; N.card.t = Date.now(); N.net.publish(N.card, false); pump(); }
    return;
  }
  if (!N.gid || N.lobby) drawLobby();
}
function onlinePush() { N.card.gm.log = G.target; N.card.t = Date.now(); N.net.publish(N.card); }
function drawLobby() {
  const ps = people().filter(p => !N.net.offline(p.pid)); if (ps.some(p => p.host)) N.saw = true;
  const host = ps.find(p => p.host) || (ps.length > 1 || N.saw ? ps[0] : null), iHost = !!host && host.pid === N.card.pid;
  const key = JSON.stringify([ps.map(p => [p.pid, p.name, p.f]), host && host.pid]); if (key === lobbyKey) return; lobbyKey = key;
  $('onlineBody').innerHTML = `<div class="code">房號<b>${N.code}</b></div><div class="row"><button class="alt" data-act="copyRoom">傳連結給朋友</button></div>
  <div id="seats2" style="display:grid;gap:10px">${ps.map((p, k) => `<div class="seat"><img src="${FACE[p.f]}" alt=""><span class="nm">${esc(p.name || MAGE[p.f].name)}<small>${p === host ? '房主' : '準備好了'}${k > 1 ? '，這局先觀戰' : ''}${p.pid === N.card.pid ? '・你' : ''}</small></span></div>`).join('')}</div>
  ${iHost ? `<button class="main" data-act="startOnline" ${ps.length < 2 ? 'disabled' : ''}>${ps.length < 2 ? '等朋友加入' : '開始對決'}</button>` : `<p style="text-align:center">${host ? '等房主開始' : '房主還沒連上。留在這裡等，他回到遊戲就會出現；等太久的話，確認一下房號'}</p>`}<p class="note">一局兩個人，其他人可以觀戰。選到同一位巫師時，會自動幫後加入的人換一位。</p>`;
}
function startOnline() {
  let ps = people().filter(p => !N.net.offline(p.pid));
  // 有人觀戰時輪流上場：上一局贏家留下
  if (ps.length > 2 && G && G.mode === 'online' && G.g.over) { const w = G.pids[G.g.winner], l = G.pids[1 - G.g.winner], k = p => p.pid === w ? 0 : p.pid === l ? 2 : 1; ps.sort((a, b) => k(a) - k(b)); }
  ps = ps.slice(0, 2);
  if (ps.length < 2) { toast('朋友不在房間裡，等他們回來再開始'); if (N.gid) { N.lobby = true; G = null; closeDlg(); lobbyKey = ''; show('online'); drawLobby(); } return; }
  closeDlg(); const used = new Set(), fl = ps.map(p => { let f = p.f; while (used.has(f)) f = (f + 1) % 4; used.add(f); return f; }), r = N.gid % ps.length, rot = a => a.slice(r).concat(a.slice(0, r));
  N.card.gm = { gid: N.gid + 1, start: { seed: seedNew(), fl: rot(fl) }, seats: rot(ps).map(p => ({ pid: p.pid, name: p.name })), log: '' }; N.card.t = Date.now(); N.net.publish(N.card); onCards();
}
function leaveOnline() { if (N && N.net) { N.card.left = true; N.card.t = Date.now(); N.net.publish(N.card); const n = N.net; setTimeout(() => n.close(), 1500); } N = null; G = null; save('room', null); closeDlg(); show('home'); }
setInterval(() => {
  if (!G || !N || !N.net || G.mode !== 'online' || G.g.over || !idle() || G.seats[G.g.turn].kind !== 'net' || mySeat() < 0) return;
  const t = G.g.turn, card = pid => N.net.cards.get(pid), c = card(G.pids[t]);
  if (G.auto[t] && c && c.t > G.auto[t]) { delete G.auto[t]; toast(`${G.seats[t].name}回來了`); }
  const driver = G.pids.find(p => card(p) && !card(p).left && !N.net.offline(p));
  if (G.auto[t] || (c && c.left && driver === N.card.pid)) return void push(D.think(G.g, 2));
  $('takeover').hidden = Date.now() - G.since < (N.net.offline(G.pids[t]) ? 12000 : 40000);
}, 900);

/* ---------- 按鈕 ---------- */
function toHome() { if (N) return leaveOnline(); G = null; closeDlg(); show('home'); }
const ready = () => idle() && mine() && Date.now() - G.at > 350;
const ACT = {
  home: toHome, toHome, closeDlg, help, startLocal, startOnline, leaveOnline, relay: relayMenu, relayNew, result,
  hand(v) { if (!myTurn()) return; pick = +v; sfx.pick(); drawHand(); }, cell(v) { putAt(+v); },
  ult() { if (ready() && !pend.length && D.canUlt(G.g)) push('u'); },
  undo() { if (!myTurn() || !pend.length) return; pend = []; pick = -1; GFX.set(G.g.b, true); sfx.pick(); drawAll(); },
  info(v) { if (!G || G.running) return; const g = seen(), s = MAGE[g.fl[v]]; dialog(`<div class="lead who"><img src="${FACE[g.fl[v]]}" alt=""><div><h2>${s.name}</h2><small>${s.kind}</small><small>生命 ${g.hp[v]} / ${g.max[v]}</small><small>${g.ch[v] >= D.NEED ? '大魔法已蓄滿' : `大魔法再碎 ${D.NEED - g.ch[v]} 片`}</small></div></div><p class="abl"><b>拿手</b>　${s.tip}</p><p class="abl"><b>${s.ult}</b>　${s.utip}</p><button class="alt" data-act="closeDlg">關閉</button>`); },
  sound() { me.sound = !me.sound; keep(); drawSound(); wake(); if (me.sound) say1(UI.on); }, bgm() { me.bgm = !me.bgm; keep(); drawSound(); say1(me.bgm ? UI.on : UI.off); if (me.bgm) wake(); else BGM.stop(); },
  song(v) { const k = fight ? 'war' : 'song', n = fight ? BGM.LIST.length - BGM.CALM : BGM.CALM; me[k] = (me[k] + +v + n) % n; me.bgm = true; keep(); drawSound(); say1(UI.next); wake(); }, mage(v) { me.f = +v; keep(); drawHome(); say1(ELEM[v]); const k = document.querySelector('#pick [aria-checked=true]'); k.focus({ preventScroll: true, focusVisible: KEYS }); },
  story() { closeDlg(); G = null; drawStory(); show('story'); const n = $('nowCh'); if (n) n.scrollIntoView({ block: 'center' }); }, goStory(v) { goStory(+v); },
  local() { closeDlg(); G = null; drawSetup(); show('setup'); }, kind(v) { setup.k[v] = (setup.k[v] + 1) % 4; drawSetup(); }, swap(v) { do setup.f[v] = (setup.f[v] + 1) % 4; while (setup.f[v] === setup.f[1 - v]); drawSetup(); },
  rerun() { const f = G.start.fl, s = G.seats; begin({ mode: 'local', start: { seed: seedNew(), fl: [f[1], f[0]] }, seats: [s[1], s[0]] }); },
  backRoom() { const r = load('room', null); if (r) { show('online'); enter(r.code, r.host, r.pid); } }, continue() { const s = load('save', null); if (s && D.replay(s.start, s.log)) begin(s, s.log); else { save('save', null); drawHome(); } },
  quit() { if (G && !G.g.over && G.mode === 'online' && mySeat() >= 0) return dialog('<h2>要離開房間嗎？</h2><p>對戰還在進行，離開後會由電腦幫你玩完。</p><button class="main" data-act="closeDlg">繼續玩</button><button class="alt" data-act="leaveOnline">離開</button>'); if (G && G.mode === 'story') return ACT.story(); toHome(); },
  online() { drawOnline(); show('online'); }, createRoom() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ'; enter(Array.from({ length: 4 }, () => A[Math.floor(Math.random() * A.length)]).join(''), true); },
  joinRoom() { const c = $('roomCode').value.trim().toUpperCase(); if (!/^[A-Z]{4}$/.test(c)) return toast('房號是四個英文字母'); const r = load('room', null), o = r && r.code === c; enter(c, !!o && r.host, o ? r.pid : undefined); },
  shareWeb() { send(`碎光：把光嵌進窗裡，再讓它碎成魔法\n${LINK}`); }, copyRoom() { send(`來巫師對決，房號 ${N.code}\n${LINK}#join-${N.code}`); }, rematch() { startOnline(); },
  takeover() { if (!G || !idle() || G.seats[G.g.turn].kind !== 'net') return; $('takeover').hidden = true; const c = N.net.cards.get(G.pids[G.g.turn]); G.auto[G.g.turn] = Math.max(1, c ? c.t : 0); push(D.think(G.g, 2)); },
  relayGo(v) { relayOpen(relayParse(v)); }, relayForce(v) { relayOpen(relayParse(v), true); }, goRelay(v) { leaveOnline(); relayOpen(relayParse(v)); },
  relayCopy() { send(`${G.g.over ? '這局結束了，來看結果' : `換你施法了！你的生命剩 ${G.g.hp[1 - mySeat()]}，我剩 ${G.g.hp[mySeat()]}`}\n${LINK}#${relayCode()}`); },
  relayPaste() { dialog('<h2>貼上連結</h2><label class="fld">朋友傳來的整段文字都可以<input id="pasteBox" autocomplete="off"></label><button class="main" data-act="pasteGo">打開</button><button class="alt" data-act="closeDlg">取消</button>'); $('pasteBox').focus(); },
  pasteGo() { const p = relayParse($('pasteBox').value); if (!p) return toast('這段文字裡找不到對局連結'); if (N) leaveOnline(); relayOpen(p); },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !b.disabled && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset.v); });
document.addEventListener('keydown', e => { if (e.key !== 'Enter' || e.isComposing) return; if (e.target.id === 'roomCode') ACT.joinRoom(); if (e.target.id === 'pasteBox') ACT.pasteGo(); });
/* 點窗格，或把玻璃拖上去 */
$('win').addEventListener('click', e => { if (e.target.closest('[data-act]')) return; if (!myTurn()) return; const i = GFX.cellAt(e.clientX, e.clientY); if (i >= 0) putAt(i); });
let drag = null;
$('hand').addEventListener('pointerdown', e => { const b = e.target.closest('.cd'); if (!b || b.disabled || !myTurn()) return; drag = { id: e.pointerId, s: +b.dataset.v, x: e.clientX, y: e.clientY, el: null }; });
addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; if (!drag.el) { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return; pick = drag.s; drawHand(); const c = seen().hand[low][drag.s]; if (c < 0) return void (drag = null); drag.el = document.createElement('div'); drag.el.className = 'ghosty'; drag.el.innerHTML = pic(c); document.body.append(drag.el); } drag.el.style.transform = `translate(${e.clientX - 37}px,${e.clientY - 84}px)`; });
const dropIt = e => { if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.el) return; d.el.remove(); if (e.type === 'pointerup' && myTurn()) { const i = GFX.cellAt(e.clientX, e.clientY - 38); if (i >= 0) { pick = d.s; putAt(i); } } };
addEventListener('pointerup', dropIt); addEventListener('pointercancel', dropIt);


function route() {
  const h = location.hash.slice(1), j = /^join-([A-Za-z]{4})$/.exec(h), r = relayParse(h);
  if (r) { if (N) dialog(`<h2>要離開房間嗎？</h2><p>你打開了一局連結接力，過去看的話會離開目前的房間。</p><button class="main" data-act="closeDlg">留在房間</button><button class="alt" data-act="goRelay" data-v="${h}">離開並打開接力</button>`); else relayOpen(r); return true; }
  if (/^r-/.test(h)) { toast('這個接力連結不完整，請朋友重新複製一次'); return false; }
  if (j) { if (N) return true; drawOnline(); show('online'); $('roomCode').value = j[1].toUpperCase(); toast('按「加入」進房間'); return true; }
  return false;
}
window.addEventListener('hashchange', route);
drawSound(); GFX.init($('gl'), calm.matches); show('home'); bake(f => { if (!$('home').hidden) drawHome(); else if (G) drawAll(); });
const sizeRO = new ResizeObserver(() => place()); for (const x of ['gl', 'win', 'homeWin']) sizeRO.observe($(x)); if (document.fonts) document.fonts.ready.then(() => place());
const hot = window.claude && window.claude.hot, boot = d => { if (!route() && d && d.live && load('save', null)) ACT.continue(); };
if (hot && hot.snapshot) hot.snapshot(() => ({ live: !!G && (G.mode === 'story' || G.mode === 'local') }));
if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
}
