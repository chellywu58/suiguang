/* 配樂：平時四首、午夜鐘響（威力 +2）後的戰鬥曲三首，都是 Kevin MacLeod 的作品（CC BY 4.0，音量調整並重新壓縮），一次只載入一首。
   用 Web Audio 播放，才能無縫重播，並在重要音效出現時讓開。 */
const BGM = (() => {
  const LIST = [['frost', '霜之圓舞曲', 'Frost Waltz', 0, 8.5219, 129.013], ['lute', '吟遊詩人', 'Suonatore di Liuto', 0, 50.1161, 132.402], ['valley', '魔法山谷', 'Enchanted Valley', 0, 44.1072, 119.488], ['tale', '午夜故事', 'Midnight Tale', 0, 8.6846, 113.068],
    // 戰鬥曲：數字是：從第幾秒切入、循環的頭、循環的尾（檔案裡接縫已經疊好，聽不出來）
    ['armies', '五軍之戰', 'Five Armies', 9.349, 0.988, 44.1547], ['wizards', '黑巫師決戰', 'Final Battle of the Dark Wizards', 0.97, 6.1847, 75.0597], ['clash', '無畏衝鋒', 'Clash Defiant', 0.958, 0.988, 125.232]], CALM = 4;
  const raws = {}, raw = k => raws[k] || (raws[k] = fetch(`loop/${k}.mp3`).then(r => { if (!r.ok) throw r.status; return r.arrayBuffer(); }).catch(e => { delete raws[k]; throw e; }));
  const VOL = .5; let ac = null, out = null, src = null, srcGain = null, on = false, now = -1, job = 0, cooked = null;
  const ramp = (p, v, s, at) => { const t = ac.currentTime + (at || 0); if (!at) { p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); } p.linearRampToValueAtTime(v, t + s); };
  const drop = s => { if (!src) return; const a = src, g = srcGain; src = srcGain = null; ramp(g.gain, 0, s); try { a.stop(ac.currentTime + s + .05); } catch (e) {} };
  const decode = d => new Promise((y, n) => ac.decodeAudioData(d, y, n));
  async function load(i, wait = 0) {
    const id = ++job, k = LIST[i][0]; now = i;
    try { let buf = cooked && cooked.i === i ? cooked.buf : null; cooked = null; const due = ac.currentTime + wait; if (!buf) { const data = (await raw(k)).slice(0); if (id !== job) return; buf = await decode(data); } if (id !== job || !on) return;
      const at = Math.max(0, due - ac.currentTime), [, , , from, back, end] = LIST[i];
      drop(1.1); src = ac.createBufferSource(); srcGain = ac.createGain(); srcGain.gain.value = 0; src.buffer = buf; src.loop = true; src.loopStart = back; src.loopEnd = Math.min(end, buf.duration); src.connect(srcGain).connect(out); src.start(ac.currentTime + at, from); ramp(srcGain.gain, 1, i < CALM ? 1.6 : .04, at); }
    catch (e) { if (id === job) now = -1; } // 載不到就安靜，下次點畫面再試
  }
  return {
    LIST, CALM, get on() { return on; }, get playing() { return !!src; },
    start(ctx, i, wait) { if (!out) { ac = ctx; out = ac.createGain(); out.gain.value = VOL; out.connect(ac.destination); } on = true; if (now !== i) load(i, wait); },
    // 先下載好；cook 是連解碼也先做好，換曲時才接得準
    async ready(i, cook) { try { const d = await raw(LIST[i][0]); if (cook && on && now !== i && !(cooked && cooked.i === i)) { cooked = { i }; const buf = await decode(d.slice(0)); if (cooked && cooked.i === i) cooked.buf = buf; } } catch (e) { cooked = null; } },
    hush(s) { now = -1; job++; drop(s); }, // 先靜下來，等下一首
    stop() { on = false; now = -1; job++; drop(.35); },
    duck(s, low = .35) { if (!on || !out) return; ramp(out.gain, VOL * low, .15); const t = ac.currentTime + s; out.gain.setValueAtTime(VOL * low, t); out.gain.linearRampToValueAtTime(VOL, t + 1.5); },
  };
})();
