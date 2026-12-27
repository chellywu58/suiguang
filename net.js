/* 線上房間（免登入版）：玩家的瀏覽器直接互連（WebRTC），中間沒有遊戲伺服器。
   用房號當作「中心」的名字：先到的人當中心，其他人連過來。中心離開（例如手機切到別的 App），
   別人會自動接手，原本的中心回來時就改當客人。每個人都存著所有人的名片，所以誰離線都接得回來。 */
const Net = (() => {
  const Core = (() => {
  const str = (v, k) => typeof v === 'string' ? v.slice(0, k) : '';
  const okInt = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
  function cleanGame(g) {
    if (!g || typeof g !== 'object' || !g.start || !Array.isArray(g.seats)) return null;
    const s = g.start;
    if (!okInt(g.gid, 1, 9999) || !Number.isInteger(s.seed) || !Array.isArray(s.fl)) return null;
    if (s.fl.length < 2 || s.fl.length > 2 || !s.fl.every(f => okInt(f, 0, 3)) || new Set(s.fl).size !== s.fl.length || g.seats.length !== s.fl.length) return null;
    if (typeof g.log !== 'string' || g.log.length > 900) return null;
    return { gid: g.gid, start: { seed: s.seed | 0, fl: s.fl.slice() }, seats: g.seats.map(x => ({ pid: str(x && x.pid, 16), name: str(x && x.name, 8) })), log: g.log };
  }
  function cleanCard(c) {
    if (!c || typeof c !== 'object' || !/^[a-z0-9]{4,16}$/.test(c.pid || '')) return null;
    return { pid: c.pid, name: str(c.name, 8), f: okInt(c.f, 0, 3) ? c.f : 0, join: +c.join || 0, t: +c.t || 0, host: c.host === true, left: c.left === true, rm: c.rm === true, gm: cleanGame(c.gm) };
  }
  /* 從所有名片挑出現在該顯示的那一局 */
  function best(cards) {
    let b = null;
    for (const c of cards.values()) {
      const g = c.gm; if (!g) continue;
      const key = JSON.stringify([g.start, g.seats]);
      if (b && (g.gid < b.gid || (g.gid === b.gid && key > b.key))) continue;
      if (b && g.gid === b.gid && key === b.key && !(g.log.length > b.log.length || (g.log.length === b.log.length && g.log < b.log))) continue;
      if (!(b && b.key === key && b.log === g.log) && !Glass.replay(g.start, g.log)) continue;
      b = { gid: g.gid, start: g.start, seats: g.seats, log: g.log, key };
    }
    return b;
  }
  return { cleanCard, best };
})();
  const PREFIX = 'suiguang-v1-', sleep = ms => new Promise(r => setTimeout(r, ms));
  const newPeer = id => { const o = { debug: 0, ...(window.PEER_OPT || {}) }; return id ? new Peer(id, o) : new Peer(o); };
  /* 等到連上配對服務；失敗時回傳錯誤種類 */
  const opened = (p, ms) => new Promise(r => { const t = setTimeout(() => r('timeout'), ms); p.on('open', () => { clearTimeout(t); r(''); }); p.on('error', e => { clearTimeout(t); r(e.type || 'error'); }); });
  async function open(code, onChange, onLost) {
    const ID = PREFIX + code.toUpperCase(), cards = new Map(), conns = new Map();
    let peer = null, up = null, role = '', closed = false, last = null, here = new Set(), busy = false, told = false, why = '', saveT = 0, seen = 0, hid = Infinity;
    try { const s = JSON.parse(localStorage['glass.cards'] || 'null'); if (s && s.code === code) for (const c of s.cards) take(c); } catch (e) {}
    function take(raw) {
      let c; try { c = Core.cleanCard(raw); } catch (e) { return false; }
      if (!c || (!cards.has(c.pid) && cards.size > 11)) return false;
      const old = cards.get(c.pid); if (old && old.t >= c.t) return false;
      cards.set(c.pid, c); keepCards(); return true;
    }
    function keepCards() { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage['glass.cards'] = JSON.stringify({ code, cards: [...cards.values()] }); } catch (e) {} }, 200); }
    const send = (c, m) => { try { if (c && c.open) c.send(m); } catch (e) {} };
    const all = (m, not) => { for (const c of conns.keys()) if (c !== not) send(c, m); };
    const changed = () => { if (!closed) onChange(cards); };
    /* 中心：告訴大家現在誰在線上 */
    function roll() { const l = new Set([...conns.values()].map(v => v.pid).filter(Boolean)); if (last) l.add(last.pid); here = l; all({ k: 'here', l: [...l] }); changed(); }
    function drop(c) { if (!conns.has(c)) return; conns.delete(c); try { c.close(); } catch (e) {} roll(); }
    function hear(c, m) {
      if (!m || typeof m !== 'object') return; const v = conns.get(c); if (v) v.at = Date.now(); else if (c === up) seen = Date.now(); else return;
      if (m.k === 'p') return send(c, { k: 'q' });
      if (m.k === 'cards' && Array.isArray(m.l)) { let ch = false; for (const x of m.l.slice(0, 12)) if (take(x)) { ch = true; if (v) all({ k: 'cards', l: [x] }, c); } if (v && typeof m.me === 'string' && v.pid !== m.me) { v.pid = m.me; roll(); } else if (ch) changed(); }
      if (m.k === 'here' && c === up && Array.isArray(m.l)) { here = new Set(m.l.slice(0, 12)); changed(); }
    }
    const hello = c => send(c, { k: 'cards', l: [...cards.values()], me: last ? last.pid : undefined });
    function accept(c) {
      if (conns.size > 9) return c.close();
      c.on('open', () => { conns.set(c, { pid: '', at: Date.now() }); hello(c); roll(); });
      c.on('data', m => hear(c, m)); c.on('close', () => drop(c)); c.on('error', () => drop(c));
    }
    function tear() { const p = peer; peer = null; up = null; role = ''; conns.clear(); if (p) try { p.destroy(); } catch (e) {} }
    function asHub(p) {
      peer = p; role = 'hub'; p.on('connection', accept); roll();
      // 和配對服務斷線：先試著要回原本的名字，要不回來代表別人已經接手
      p.on('disconnected', async () => { for (let k = 0; !closed && peer === p && p.disconnected && !p.destroyed && k < 6; k++) { try { p.reconnect(); } catch (e) {} await sleep(1500 + k * 1500); } if (!closed && peer === p && p.disconnected) lost(); });
      p.on('error', e => { if (peer === p && e.type === 'unavailable-id') lost(); });
    }
    /* 當客人：連到中心 */
    async function asGuest() {
      const p = newPeer(); let e = await opened(p, 9000); if (e || closed) { p.destroy(); return e || 'closed'; }
      const c = p.connect(ID, { reliable: true, serialization: 'json' });
      e = await new Promise(r => { const t = setTimeout(() => r('blocked'), 12000), f = x => { clearTimeout(t); r(x); }; c.on('open', () => f('')); c.on('error', () => f('blocked')); p.on('error', x => f(x.type === 'peer-unavailable' ? 'gone' : 'blocked')); });
      if (e || closed) { p.destroy(); return e || 'closed'; }
      peer = p; up = c; role = 'guest'; seen = Date.now(); const bye = () => { if (up === c) lost(); };
      c.on('data', m => hear(c, m)); c.on('close', bye); c.on('error', bye); hello(c); return '';
    }
    async function once() {
      const p = newPeer(ID), e = await opened(p, 9000); if (closed) { p.destroy(); return 'closed'; }
      if (!e) { asHub(p); return ''; } p.destroy();
      return e === 'unavailable-id' ? asGuest() : 'service';
    }
    async function link(tries) {
      if (busy) return; busy = true;
      for (let k = 0; !closed && !role && k < tries; k++) { why = await once(); if (role || (tries < 9 && k > 0 && why !== "gone")) break; if (k + 1 < tries) await sleep(why === 'gone' ? 300 + Math.random() * 500 : 1000 + Math.min(6000, k * 1000)); }
      busy = false; if (role && told) { told = false; onLost('back'); }
    }
    function lost() { if (closed) return; tear(); setTimeout(() => { if (!role && !closed && !told) { told = true; onLost('lost'); } }, 5000); link(1e9); }
    /* 定時互相確認還在 */
    const beat = setInterval(() => check(12000), 3000);
    function check(ms) {
      const n = Date.now(); if (role === 'guest') { if (n - seen > ms) return lost(); send(up, { k: 'p' }); }
      if (role === 'hub') for (const [c, v] of [...conns]) { if (n - v.at > ms) drop(c); }
    }
    const nudge = () => { if (!document.hidden && !closed) { if (role === 'guest') { send(up, { k: 'p' }); const s = seen; setTimeout(() => { if (role === 'guest' && seen === s && Date.now() - seen > 2400) lost(); }, 2500); } else if (role === 'hub' && Date.now() - hid > 1500) { hid = Infinity; if (conns.size && !peer.disconnected) peer.disconnect(); else lost(); } } else if (document.hidden) hid = Date.now(); };
    /* 離開畫面太久，和配對服務的連線可能已經失效卻不自知；回來時重新登記房號 */
    document.addEventListener('visibilitychange', nudge); window.addEventListener('online', nudge); window.addEventListener('pageshow', nudge);
    const bye = () => tear(); window.addEventListener('pagehide', bye);
    const back = () => { if (!closed && !role && !busy) link(1e9); }; window.addEventListener('pageshow', back);
    await link(4);
    return {
      why: () => why, cards, ok: () => !!role, get role() { return role; },
      offline: pid => { const c = cards.get(pid); return !!(role && c && !here.has(pid) && pid !== (last && last.pid)); },
      publish(card) { const c = JSON.parse(JSON.stringify(card)); c.rm = true; const first = !last || last.pid !== c.pid; last = c; cards.set(c.pid, c); keepCards(); const m = { k: 'cards', l: [c], me: c.pid }; if (role === 'hub') { all(m); if (first) roll(); } else send(up, m); },
      close() { closed = true; clearInterval(beat); document.removeEventListener('visibilitychange', nudge); for (const [e, f] of [['online', nudge], ['pageshow', nudge], ['pageshow', back], ['pagehide', bye]]) window.removeEventListener(e, f); tear(); },
    };
  }
  return { open, best: Core.best };
})();
