/* 四位巫師的彩繪玻璃肖像 */
const MAGE = [
  { name: '伊格妮絲', kind: '燼之巫女', c: '#f0414a', ult: '隕火', tip: '火焰威力 +1', utip: '對手立刻受 5 點傷害' },
  { name: '賽倫', kind: '霜之隱士', c: '#5a9bff', ult: '永夜', tip: '霜雪威力 +1', utip: '傷害 2，再凍住對手兩片玻璃' },
  { name: '艾爾文', kind: '森之鹿靈', c: '#3ecb82', ult: '回春', tip: '森林威力 +1', utip: '傷害 3，自己回 6 點生命' },
  { name: '奧芮兒', kind: '星之司書', c: '#ffc13d', ult: '重鑄', tip: '星光威力 +1', utip: '手牌全換新，其中一片是稜鏡' },
];
const SPELL = [['火焰', '傷害最高'], ['霜雪', '凍住對手的玻璃'], ['森林', '自己也會回血'], ['星光', '可以再嵌一片'], ['稜鏡', '什麼顏色都能連']];
function mage(f) {
  const L = 'stroke="#0d0a12" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"', l = 'stroke="#2a1216" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" fill="none"', g = 'fill="#0d0a12"';
  const K = [
    { sky: ['#5b0f2a', '#8f1d33', '#3d0b2a', '#b5402f'], halo: ['#ffd36b', '#f39a2b'], robe: ['#d4212f', '#a3121f', '#f0574a', '#7c0b1a'], hair: ['#ff8a2a', '#e85a12'], skin: '#ffe0c4', trim: '#ffcf5a' },
    { sky: ['#0c1f5c', '#173a8c', '#0a1746', '#2c5fb8'], halo: ['#dff4ff', '#9ad2f2'], robe: ['#2c6fe0', '#1a49a8', '#6fb4ff', '#0f2f7c'], hair: ['#eaf3fb', '#b9d2ea'], skin: '#e9e2ea', trim: '#d8f1ff' },
    { sky: ['#06382c', '#0d5a40', '#052a26', '#1c7a4c'], halo: ['#e9f7a0', '#b5d948'], robe: ['#1c9a5a', '#0f6e42', '#5fcf7a', '#0a4a34'], hair: ['#8a4f26', '#6a3818'], skin: '#f3cfa6', trim: '#ffe27a' },
    { sky: ['#1d1650', '#33267a', '#150f3c', '#4c3a9c'], halo: ['#fff3b8', '#ffc83a'], robe: ['#f2ae1c', '#c97f0a', '#ffd766', '#96580a'], hair: ['#2b2146', '#40306a'], skin: '#c98f68', trim: '#fffbe0' },
  ][f];
  const ray = Array.from({ length: 12 }, (_, k) => { const a = k * 30 * Math.PI / 180, b = a + Math.PI / 6, p = (r, t) => (100 + Math.cos(t) * r).toFixed(1) + ' ' + (108 + Math.sin(t) * r).toFixed(1); return `<path d="M100 108L${p(230, a)}L${p(230, b)}Z" fill="${K.sky[k % 4]}" stroke="#0d0a12" stroke-width="3"/>`; }).join('');
  const back = [
    `<path d="M58 96C36 150 44 206 60 224L82 196 80 120ZM142 96c22 54 14 110-2 128l-22-28 2-76Z" fill="${K.hair[1]}" ${L}/><path d="M60 118q-10 48 6 84M140 118q10 48-6 84" ${L} fill="none"/>`,
    `<path d="M60 90C34 160 40 236 48 268L86 240 80 110ZM140 90c26 70 20 146 12 178l-38-28 6-130Z" fill="${K.hair[0]}" ${L}/><path d="M62 130q-10 60-2 112M138 130q10 60 2 112" stroke="#6f93b8" stroke-width="3" fill="none"/>`,
    `<g fill="none" stroke="#0d0a12" stroke-width="15" stroke-linecap="round"><path d="M78 66Q50 52 46 14M56 42Q34 40 24 22M122 66q28-14 32-52M144 42q22-2 32-20"/></g><g fill="none" stroke="#e8c98c" stroke-width="7.500" stroke-linecap="round"><path d="M78 66Q50 52 46 14M56 42Q34 40 24 22M122 66q28-14 32-52M144 42q22-2 32-20"/></g>`,
    `<path d="M56 84C38 150 40 230 34 262L84 236V110ZM144 84c18 66 16 146 22 178l-50-26V110Z" fill="#fff2c4" ${L}/><path d="M58 128q-8 54-12 106M142 128q8 54 12 106" stroke="#c8963a" stroke-width="3" fill="none"/>`][f];
  const front = [
    `<path d="M62 104C58 74 74 66 100 68s42 6 38 36c-8-4-14-14-16-22-10 10-34 12-42 6-4 8-10 16-18 16Z" fill="${K.hair[0]}" ${L}/><path d="M32 80Q100 48 168 80 140 92 100 84 60 92 32 80Z" fill="${K.robe[1]}" ${L}/><path d="M62 72Q78 24 118 4q-4 16 8 28 8 20 12 40Q100 56 62 72Z" fill="${K.robe[0]}" ${L}/><path d="M66 62Q100 48 135 62l3 11Q100 57 62 73Z" fill="${K.trim}" ${L}/><path d="M92 26q18 6 34 6" ${L} fill="none"/>`,
    `<path d="M62 112C54 66 74 58 100 58s46 8 38 54c-8-10-12-20-14-32-14-4-34-4-48 0-2 12-6 22-14 32Z" fill="${K.hair[0]}" ${L}/><path d="M66 66l6-26 14 14 14-34 14 34 14-14 6 26Q100 52 66 66Z" fill="#8fd6ff" ${L}/><path d="M100 24v32M74 46l6 16M126 46l-6 16" stroke="#eafaff" stroke-width="3" fill="none"/>`,
    `<path d="M54 122C46 70 70 54 100 54s54 16 46 68c-6-2-10-8-12-16-2-20-14-32-34-32s-32 12-34 32c-2 8-6 14-12 16Z" fill="${K.robe[1]}" ${L}/><path d="M68 102c0-20 12-28 32-28s32 8 32 28c-12-2-18-8-22-14-12 10-30 14-42 14Z" fill="${K.hair[0]}" ${L}/><path d="M100 50q-16 8 0 22 16-14 0-22ZM74 58q-10 12 8 18 4-16-8-18ZM126 58q10 12-8 18-4-16 8-18Z" fill="${K.robe[2]}" ${L}/>`,
    `<path d="M58 116C48 66 72 52 100 52s52 14 42 64c-6-6-10-18-12-30-20-10-40-10-60 0-2 12-6 24-12 30Z" fill="#fff6d6" ${L}/><path d="M70 88q30-12 60 0l-2-12q-28-12-56 0Z" fill="${K.robe[0]}" ${L}/><path d="M100 60l4 9 9 3-9 3-4 9-4-9-9-3 9-3Z" fill="#fffbe0" ${L}/>`][f];
  const held = [
    `<path d="M100 172c4 16 20 22 20 42 0 14-9 22-20 22s-20-8-20-22c0-10 6-16 8-26 5 3 6 7 7 11 4-9 6-18 5-27Z" fill="#ffb03a" ${L}/><path d="M100 202q9 10 9 19t-9 9-9-9 9-19Z" fill="#fff3b0" ${L}/>`,
    `<path d="M100 178a27 27 0 1 0 26 34 22 22 0 0 1-26-34Z" fill="#f4fbff" ${L}/><circle cx="112" cy="196" r="5" fill="#bfe8ff" ${L}/>`,
    `<path d="M100 236V196" ${L}/><path d="M100 206q-30-2-32-28 30 0 32 28ZM100 206q30-2 32-28-30 0-32 28ZM100 190q-14-14 0-32 14 18 0 32Z" fill="#a6e85a" ${L}/>`,
    `<path d="M66 190q18-8 34 2 16-10 34-2v42q-18-8-34 2-16-10-34-2Z" fill="#fff8dc" ${L}/><path d="M100 192v42M76 202h14M76 212h14M110 202h14M110 212h14" stroke="#8a5a14" stroke-width="3"/><path d="M100 158l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="#ffd34a" ${L}/>`][f];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" width="400" height="600"><defs><clipPath id="a"><path d="M8 296V112C8 60 48 22 100 4c52 18 92 56 92 108v184Z"/></clipPath><radialGradient id="g" cx=".5" cy=".38" r=".75"><stop stop-color="#fff" stop-opacity=".3"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#05020c" stop-opacity=".55"/></radialGradient></defs><g clip-path="url(#a)">${ray}
  <circle cx="100" cy="102" r="62" fill="${K.halo[1]}" ${L}/><circle cx="100" cy="102" r="51" fill="${K.halo[0]}" ${L}/>${Array.from({ length: 12 }, (_, k) => `<path d="M100 40v11" transform="rotate(${k * 30} 100 102)" ${L}/>`).join('')}
  ${back}
  <path d="M14 304C16 214 48 158 100 158s84 56 86 146Z" fill="${K.robe[0]}" ${L}/><path d="M14 304c2-60 14-96 40-122l22 122ZM186 304c-2-60-14-96-40-122l-22 122Z" fill="${K.robe[1]}" ${L}/><path d="M54 182l24 60-22 62M146 182l-24 60 22 62" fill="none" ${L}/><path d="M32 226l30 18M168 226l-30 18" ${L}/><path d="M78 242h44l6 62H72Z" fill="${K.robe[2]}" ${L}/><path d="M100 262v42" ${L}/>
  <path d="M70 164q30 26 60 0l10 14q-40 34-80 0Z" fill="${K.trim}" ${L}/><path d="M86 136h28v26q-14 14-28 0Z" fill="${K.skin}" ${L}/>
  <path d="M68 98c0-22 14-32 32-32s32 10 32 32c0 28-16 48-32 48s-32-20-32-48Z" fill="${K.skin}" ${L}/>
  <path d="M78 103q8 6 16 0M106 103q8 6 16 0M77 93q9-6 16-2M123 93q-9-6-16-2M101 104l-4 17h6M92 131q8 5 16 0" ${l}/><path d="M94 131q6-4 12 0-6 6-12 0Z" fill="#b8363e"/>
  ${front}
  ${held}
  <path d="M62 236c4-14 14-16 22-10l8 10-10 14c-10 4-18-2-20-14ZM138 236c-4-14-14-16-22-10l-8 10 10 14c10 4 18-2 20-14Z" fill="${K.skin}" ${L}/><path d="M42 214l24 14-8 28-28-12ZM158 214l-24 14 8 28 28-12Z" fill="${K.robe[3]}" ${L}/><path d="M66 226l-9 31M134 226l9 31" stroke="${K.trim}" stroke-width="7"/>
  <rect width="200" height="300" fill="url(#g)"/></g><path d="M8 296V112C8 60 48 22 100 4c52 18 92 56 92 108v184Z" fill="none" stroke="#3a323d" stroke-width="9"/><path d="M8 296V112C8 60 48 22 100 4c52 18 92 56 92 108v184Z" fill="none" stroke="#cdbfb6" stroke-width="3"/></svg>`;
}
/* 轉成帶玻璃紋理的圖片 */
const FACE = MAGE.map((_, f) => 'data:image/svg+xml,' + encodeURIComponent(mage(f)));
const bake = done => MAGE.forEach((_, f) => { const im = new Image(); im.onload = () => { try { const c = document.createElement('canvas'); c.width = 320; c.height = 480; const x = c.getContext('2d'); x.drawImage(im, 0, 0, 320, 480); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .3; x.drawImage(GFX.noise, 0, 0, 320, 480); FACE[f] = c.toDataURL('image/png'); done(f); } catch (e) {} }; im.src = FACE[f]; });
const ICON = { note: '<path d="M9 18V6l10-2v11.500"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>', back: '<path d="M15 5l-7 7 7 7"/>', help: '<path d="M8.500 9a3.500 3.500 0 1 1 5 3.200c-1 .6-1.500 1.100-1.500 2.300M12 18.200v.1"/>', on: '<path d="M4 10v4h3l5 4V6L7 10zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>', off: '<path d="M4 10v4h3l5 4V6L7 10zM16 10l5 5m0-5l-5 5"/>', lock: '<path d="M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z"/>', undo: '<path d="M8 5L4 9l4 4M4 9h10a5 5 0 0 1 0 10H9"/>' };
const icon = k => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg>`;
