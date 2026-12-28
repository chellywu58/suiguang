"""把 Claude 版的《碎光》轉成可以放在任何網站的免登入版。用法：python3 tools/build.py <Claude 版資料夾>"""
import re, shutil, sys, pathlib
src = pathlib.Path(sys.argv[1]); out = pathlib.Path(__file__).resolve().parent.parent
def sub(s, pairs):
    for a, b in pairs:
        assert s.count(a) == 1, (s.count(a), a[:80]); s = s.replace(a, b)
    return s
for f in ['style.css', 'engine.js', 'gfx.js', 'art.js', 'story.js', 'bgm.js', 'road.js', 'foes.js', 'map.js']: shutil.copy(src / f, out / f)
shutil.copytree(src / 'loop', out / 'loop', dirs_exist_ok=True); (out / 'music').mkdir(exist_ok=True); shutil.copy(src / 'music/bell.mp3', out / 'music/bell.mp3')
# 連線：沿用原本的資料檢查和「挑最長紀錄」，只換傳輸方式
n = (src / 'net.js').read_text(); i = n.index('  const str = '); j = n.index('  async function open('); k = n.index('  /* 從所有名片挑出')
core = '(() => {\n' + n[i:j] + n[k:].replace('  return { open, best };\n})();', '  return { cleanCard, best };\n})()').rstrip()
p = (out / 'tools/net-p2p.src.js').read_text(); assert p.count('= CORE;') == 1
(out / 'net.js').write_text(p.replace('= CORE;', '= ' + core + ';'))
a = (src / 'app.js').read_text()
a = re.sub(r"const LINK = '[^']*';", "const LINK = location.origin + location.pathname;\n/* 手機用系統的分享選單，電腦用複製 */\nconst send = t => { if (navigator.share && matchMedia('(pointer:coarse)').matches) navigator.share({ text: t }).catch(e => { if (e.name !== 'AbortError') copy(t); }); else copy(t); };", a, count=1)
a = sub(a, [
 ('線上房間要用 Claude 帳號登入，而且要先被邀請到這個遊戲。朋友沒有帳號的話，用「連結接力」就能玩。', '不用帳號。開房間後把連結傳給朋友，對方點開就能一起玩。兩個人的手機會直接連線，少數網路連不上時，可以改用「連結接力」。'),
 ("'連線中斷了，請重新整理再回到房間'", "'連線中斷，正在重新連上'"),
 ("return drawOnline('這裡連不上線上房間。請確認已登入 Claude，並用被邀請的帳號開啟。');", "return drawOnline(net.why() === 'service' ? '現在連不上配對服務。檢查一下網路，或先用「連結接力」玩。' : '找到房間了，但兩邊連不起來。請朋友把遊戲開在畫面上再試一次；還是不行，就換 Wi-Fi，或改用「連結接力」。');"),
 ('複製房間連結</button><claude-share hidden><button class="alt" type="button" style="width:100%">邀請帳號</button></claude-share></div>', '傳連結給朋友</button></div>'),
 ('copyRoom() { copy(', "shareWeb() { send(`碎光：把光嵌進窗裡，再讓它碎成魔法\\n${LINK}`); }, copyRoom() { send("),
 ('還沒找到這個房間，確認一下房號', '房主還沒連上。留在這裡等，他回到遊戲就會出現；等太久的話，確認一下房號'),
 ('relayCopy() { copy(', 'relayCopy() { send('),
])
(out / 'app.js').write_text(a)
h = (src / 'index.html').read_text(); h = re.sub(r'<meta name="claude:search"[^>]*>', '<meta name="description" content="兩人回合制的彩繪玻璃魔法對決。不用帳號，傳連結就能和朋友連線玩。">\n<link rel="icon" href="icon.svg">', h, count=1)
h = sub(h, [('<claude-share hidden><button class="ghost" type="button">分享</button></claude-share>', '<button class="ghost" type="button" data-act="shareWeb">分享</button>'), ('<script src="net.js"></script>', '<script src="peerjs.min.js"></script>\n<script src="net.js"></script>')])
# 全部包進一個檔案：GitHub Pages 會讓瀏覽器把每個檔案各自留十分鐘，分開放的話更新時會新舊混在一起
h = h.replace('<link rel="stylesheet" href="style.css">', '<style>\n' + (out / 'style.css').read_text() + '</style>')
def inline(m):
    t = (out / m[1]).read_text(); assert '</script' not in t.lower(), m[1]; return '<script>\n' + t + '\n</script>'
h = re.sub(r'<script src="([\w.-]+\.js)"></script>', inline, h); assert 'src="app.js"' not in h
(out / 'index.html').write_text(h); (out / 'src').mkdir(exist_ok=True)
for f in ['style.css', 'engine.js', 'gfx.js', 'art.js', 'story.js', 'bgm.js', 'road.js', 'foes.js', 'map.js', 'net.js', 'app.js', 'peerjs.min.js']: shutil.copy(out / f, out / 'src' / f)
for f in ['style.css', 'engine.js', 'gfx.js', 'art.js', 'story.js', 'bgm.js', 'road.js', 'foes.js', 'map.js', 'net.js']: (out / f).unlink()
# 手機裡留著的舊首頁會來要 app.js：請它重新載入最新的首頁
(out / 'app.js').write_text("/* 給舊版首頁用：換成最新的首頁。現在的首頁不會載入這個檔案 */\nfetch(location.pathname, { cache: 'reload' }).then(() => { let n = 0; try { n = +sessionStorage.fresh || 0; sessionStorage.fresh = n + 1; } catch (e) {} if (n < 2) location.reload(); });\n")
left = [(f.name, m) for f in [*out.glob('*.*'), *out.glob('src/*')] if f.suffix in ('.js', '.html', '.css') for m in re.findall(r'.{0,30}claude.{0,30}', f.read_text())]
print('剩下提到 claude 的地方', left)
