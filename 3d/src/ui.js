/* =========================================================
   介面：分數列、日晷、天災按鈕、選單、教學
   ========================================================= */
const ICON = {
  bolt: '<svg viewBox="0 0 48 48"><path d="M17 41V25c-3-1.500-4.500-5-4.500-9a11.500 11.500 0 0 1 23 0c0 4-1.500 7.500-4.500 9v16z" fill="#fff"/><path d="M27 41V8.500c5 1 8.500 4 8.500 8.500 0 3.500-1.500 7-4.500 8v16z" fill="#d5dbe3"/><path d="M8 36l6-3 6 3v7H8zM29 35l6-3 6 3v8H29z" fill="#fff"/><path d="M14 36l6 0v7h-6zM35 35h6v8h-6z" fill="#c3cbd6"/></svg>',
  meteor: '<svg viewBox="0 0 48 48"><path d="M25 3c2 9 13 13 13 26a14 14 0 0 1-28 0c0-6 3-9 5-13 1 4 2.500 5.500 5 7 1.500-7 0-13 5-20z" fill="#ff7a1f"/><path d="M25 18c1 6 7 8 7 15a8 8 0 0 1-16 0c0-4 2-6 3.500-8 .8 2 1.500 3 3 4 1-4 .5-7 2.500-11z" fill="#ffd34a"/><path d="M24 30c.5 3 3.500 4 3.500 7a3.700 3.700 0 0 1-7.400 0c0-3 2.900-4 3.900-7z" fill="#fff6d8"/></svg>',
  tornado: '<svg viewBox="0 0 48 48"><g stroke="#f0b93c" stroke-width="3" stroke-linecap="round"><path d="M24 3v6M10 8l3.500 5M38 8l-3.500 5M24 45v-6M10 40l3.500-5M38 40l-3.500-5"/></g><path d="M3 24c6-8.500 13-12 21-12s15 3.500 21 12c-6 8.500-13 12-21 12S9 32.500 3 24z" fill="#fff8e6" stroke="#f0b93c" stroke-width="2.500"/><circle cx="24" cy="24" r="9" fill="#e88a12"/><ellipse cx="24" cy="24" rx="2.600" ry="7" fill="#2a1008"/></svg>',
  ghost: '<svg viewBox="0 0 48 48"><path d="M20 23C15 13 9 11 3 12c0 5 1.500 8 4 10-1.500.5-2 .7-3 .7 1 4 3.500 6.500 7 7.300-1 .6-2 .9-3 1 3 4.500 8 5 12 3z" fill="#fff"/><path d="M28 23c5-10 11-12 17-11 0 5-1.500 8-4 10 1.500.5 2 .7 3 .7-1 4-3.500 6.500-7 7.300 1 .6 2 .9 3 1-3 4.500-8 5-12 3z" fill="#e6ebf2"/><path d="M24 21l7 23H17z" fill="#fffaf0"/><circle cx="24" cy="17.500" r="5" fill="#f0c49c"/><ellipse cx="24" cy="8" rx="7.500" ry="2.700" fill="none" stroke="#f0b93c" stroke-width="2.600"/></svg>',
};
const bar = $('#bar');
DIS_ORDER.forEach((k, i) => { const d = DIS[k], b = document.createElement('button'); b.className = 'dis'; b.dataset.k = k; b.innerHTML = `<span class="key">${i + 1}</span>${ICON[k]}<span class="nm">${d.name}</span><span class="ds">${d.desc}</span><i class="cdv"></i><b class="cdt"></b>`; b.addEventListener('pointerdown', e => { e.preventDefault(); selectDis(k); }); bar.append(b); });
function selectDis(k) { if (!G) return; G.sel = k; for (const b of bar.children) b.classList.toggle('sel', b.dataset.k === k); tutEvent('select', k); }
let toastT = 0; function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 1600); }

/* 日晷：太陽沿弧線走，天色就是倒數計時 */
const dialPt = k => { const a = Math.PI * (1 - k); return [46 + Math.cos(a) * 38, 33 - Math.sin(a) * 25]; }; let hudKey = '', sunAt = ''; const shown = {}, put = (s, v) => { if (shown[s] !== v) { shown[s] = v; $(s).textContent = v; } }; // 只有內容真的改變才更新，省下重排版面的時間
function updateHud() {
  if (!G || G.mode === 'demo') return; put('#scoreNum', G.score);
  for (const b of bar.children) { const k = b.dataset.k, cd = G.cd[k], c = DIS[k].cd; v = cd > 0 ? cd.toFixed(1) : ''; if (b.cdText !== v) { b.cdText = v; b.children[4].style.transform = `scaleY(${c ? cd / c : 0})`; b.children[5].textContent = v; } if (k === 'ghost') b.classList.toggle('alert', G.people.some(p => p.righteous && !p.dead && p.state !== 'rescue')); }
  const k = dayNow(), day = Math.min(1, k / .875), moon = k > .875, [x, y] = moon ? [46, 10] : dialPt(day), at = `translate(${x.toFixed(1)} ${y.toFixed(1)})`; if (at !== sunAt) $('#sun').setAttribute('transform', sunAt = at);
  const n = G.people.length + G.cars.length, left = Math.max(0, SODOM_TIME - G.t), key = G.tutorial ? 'tut' : isPop() ? `${n}|${Math.floor(G.t / SODOM_TIME)}|${G.saved}|${moon}` : `${Math.ceil(left)}|${G.saved}|${moon}`; if (key === hudKey) return; hudKey = key;
  $('#dial').classList.toggle('moon', moon); const info = $('#info'), pop = isPop() && !G.tutorial; info.classList.toggle('crowd', pop); $('#pop').hidden = !pop;
  if (G.tutorial) { put('#main', '新手教學'); put('#subinfo', ''); info.classList.remove('warn'); return; }
  if (isPop()) { const u = $('#pop u'); u.style.transform = `scaleX(${Math.min(1, n / POP_LIMIT)})`; u.style.background = n > POP_LIMIT * .8 ? '#ff5a4d' : n > POP_LIMIT * .55 ? '#ffb52e' : '#7bd650'; put('#main', `${n}/${POP_LIMIT}`); put('#subinfo', `第 ${Math.floor(G.t / SODOM_TIME) + 1} 天・救出 ${G.saved}`); info.classList.toggle('warn', n > POP_LIMIT * .85); }
  else { put('#main', Math.ceil(left) + ' 秒'); put('#subinfo', `救出 ${G.saved}`); info.classList.toggle('warn', left <= 10); }
}

/* ---------- 尺寸與操作 ---------- */
let sized = '';
function resize(force) {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h || (!force && sized === w + 'x' + h)) return; sized = w + 'x' + h; E.resize(w, h);
}
let rz = 0; new ResizeObserver(() => { clearTimeout(rz); rz = setTimeout(() => READY && resize(), 120); }).observe(stage);
const root = $('#root'), at = e => { // 手指位置 → 遊戲畫面座標（遊戲被轉回直向時，位置也要反轉）
  const w = root.offsetWidth, h = root.offsetHeight, x = e.clientX - root.offsetLeft - w / 2, y = e.clientY - root.offsetTop - h / 2, a = -turnDeg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return E.pick(x * c - y * s + w / 2 - stage.offsetLeft, x * s + y * c + h / 2 - stage.offsetTop);
};
stage.addEventListener('pointerdown', e => { if (e.target.closest('#tut')) return; e.preventDefault(); if (!READY) return; const p = at(e); if (p && p.x > -.5 && p.z > -.5 && p.x < W + .5 && p.z < H + .5) useDisaster(G.sel, p.x, p.z); });
stage.addEventListener('pointermove', e => { if (G && e.pointerType === 'mouse') G.hover = at(e); }); stage.addEventListener('pointerleave', () => { if (G) G.hover = null; });
addEventListener('keydown', e => { if (!G || G.mode === 'demo') return; const i = parseInt(e.key, 10); if (i >= 1 && i <= 4) selectDis(DIS_ORDER[i - 1]); if (e.key === 'Escape' || e.key === 'p') togglePause(); });
// 手機：禁止雙指縮放與點兩下放大
['gesturestart', 'gesturechange', 'gestureend'].forEach(v => document.addEventListener(v, e => e.preventDefault(), { passive: false }));
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || (e.scale && e.scale !== 1)) e.preventDefault(); }, { passive: false }); document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
if (window.visualViewport) { const vp = document.querySelector('meta[name=viewport]'), base = vp.content; visualViewport.addEventListener('resize', () => { if (visualViewport.scale > 1.01) { vp.content = base + ',x=1'; setTimeout(() => { vp.content = base; }, 50); } }); }

/* ---------- 選單與流程 ---------- */
function showOnly(id) { for (const o of ['menu', 'pauseMenu', 'over']) $('#' + o).classList.toggle('hide', o !== id); }
function refreshBest() { document.querySelectorAll('[data-best]').forEach(el => { const k = 'best_' + el.dataset.best; el.innerHTML = store.has(k) ? `最高分<b>${store.get(k)}</b>` : ''; }); }
let resetT = 0; const resetTxt = '重置分數紀錄（可重新看新手教學）';
$('#resetBtn').addEventListener('click', () => { const b = $('#resetBtn'), off = () => { b.classList.remove('armed'); b.textContent = resetTxt; }; clearTimeout(resetT); if (!b.classList.contains('armed')) { b.classList.add('armed'); b.textContent = '確定要刪除所有最高分紀錄嗎？再按一次確認'; resetT = setTimeout(off, 3000); return; }
  try { Object.keys(localStorage).filter(k => k.startsWith('disaster3d_best_')).forEach(k => localStorage.removeItem(k)); } catch (e) {} tutSeen = false; off(); refreshBest(); toast('已清除分數紀錄，下次開始會重新出現新手教學'); });
function startGame(mode, noTut) {
  closeTut(); document.body.classList.toggle('demo', mode === 'demo'); resizeWorld(); genCity(); G = newState(mode); hudKey = ''; const n = density(); if (mode === 'sodompop') { seed(40, 7); } else seed(Math.round(42 * n), Math.round(9 * n)); selectDis(G.sel); if (mode !== 'demo') startBGM(); else stopBGM();
  showOnly(mode === 'demo' ? 'menu' : null); E.resetWatch(); low = 999; if (!noTut && mode !== 'demo' && needTutorial()) startTutorial(mode);
}
function resizeWorld() { const w = stage.clientWidth, h = stage.clientHeight, s = E.chooseSize(w, h); W = E.view.W = s.W; H = E.view.H = s.H; resize(true); }
function seed(a, b) { for (let i = 0; i < a; i++) { const p = newPerson(false); p.born = 1; G.people.push(p); } for (let i = 0; i < b; i++) { const c = newCar(true); if (c) G.cars.push(c); } }
function endGame(title) {
  if (G.over) return; G.over = true; G.overT = 0; $('#overTitle').textContent = title; $('#overScore').textContent = G.score; $('#stP').textContent = G.killsP; $('#stC').textContent = G.killsC; $('#stCombo').textContent = G.maxCombo; $('#stTime').textContent = fmtTime(G.t); $('#stR').textContent = `${G.saved} 位（失去 ${G.lost} 位）`; stopBGM();
  const key = 'best_' + G.mode, best = store.get(key); if (!store.has(key) || G.score > best) { store.set(key, G.score); $('#overRec').innerHTML = '<b class="newrec">新紀錄！</b>'; } else $('#overRec').textContent = '最高紀錄：' + best;
  const me = G; setTimeout(() => { if (G === me) showOnly('over'); }, isPop() || G.t < SODOM_TIME - 1 ? 1700 : 1100);
}
function togglePause() { if (!G || G.mode === 'demo' || G.over) return; G.paused = !G.paused; showOnly(G.paused ? 'pauseMenu' : null); if (G.paused) stopBGM(); else { startBGM(); E.resetWatch(); } }
function goMenu() { refreshBest(); startGame('demo'); }
let pending = null; document.querySelectorAll('.mode').forEach(b => b.addEventListener('click', () => { if (READY) startGame(b.dataset.mode); else { pending = b.dataset.mode; document.querySelectorAll('.mode').forEach(x => x.classList.toggle('wait', x === b)); } }));
$('#pauseBtn').addEventListener('click', togglePause); $('#resumeBtn').addEventListener('click', togglePause); $('#quitBtn').addEventListener('click', goMenu); $('#menuBtn').addEventListener('click', goMenu); $('#againBtn').addEventListener('click', () => startGame(G.mode));
$('#finishBtn').addEventListener('click', () => { G.paused = false; showOnly(null); if (G.tutorial) finishTutorial(); else endGame('本局結束'); });
$('#muteBtn').addEventListener('click', () => { muted = !muted; $('#muteBtn').classList.toggle('off', muted); if (muted) stopBGM(); else if (G && !G.paused && !G.over) startBGM(); });
let showFps = false; $('#fpsBtn').addEventListener('click', () => { showFps = !showFps; $('#fpsBtn').textContent = showFps ? '隱藏流暢度' : '顯示流暢度'; $('#fps').hidden = !showFps; });
document.addEventListener('visibilitychange', () => { if (document.hidden && G && G.mode !== 'demo' && !G.over && !G.paused) togglePause(); });
if (!/github\.io$|^localhost$/.test(location.hostname)) $('#to2d').href = 'https://hoshinashi.github.io/001_Disaster-from-God/'; // 不在網站上（單獨下載、Claude 裡的成品）時，旁邊沒有 2D 版的檔案，改開公開網址

/* ---------- 新手教學 ---------- */
let TUT = null, tutSeen = false; const needTutorial = () => !tutSeen && !store.has('best_sodom') && !store.has('best_sodompop');
const steps = pop => [
  { need: 'next', text: '很久很久以前，約旦河平原上有一座繁華的城——<b>所多瑪</b>。<br>城裡金碧輝煌、富足安逸，人們卻驕傲奢華、欺壓窮困，罪惡的聲音直達天上。<br>神終於決定：<b>降下審判，毀滅這座城。</b>' },
  { need: 'select', k: 'bolt', hl: 'bolt', enter: () => selectDis('meteor'), text: '第一種天災：<b>鹽柱</b>。<br>《創世記》記載，羅得的妻子回頭一望，就變成了一根鹽柱。', goal: '點選畫面下方的「鹽柱」' },
  { need: 'cast', k: 'bolt', count: 3, hl: 'bolt', text: '鹽柱<b>沒有冷卻時間</b>，想點就點！<br>點擊城裡的人或馬車，把他們化為鹽柱。', goal: '點擊城市 3 次（{n} / 3）' },
  { need: 'select', k: 'meteor', hl: 'meteor', text: '第二種天災：<b>天火</b>。<br>聖經記載，神從天上降下<b>硫磺與火</b>。', goal: '點選「天火」' },
  { need: 'cast', k: 'meteor', hl: 'meteor', delay: 2400, text: '天火會降下一陣硫磺火雨，落地處變成<b>熔岩</b>，持續燒灼約 6 秒。<br>它有冷卻時間，所以要<b>瞄準人多的地方</b>：一次燒掉越多人，連殺加分越多！', goal: '對著人群降下天火' },
  { need: 'select', k: 'tornado', hl: 'tornado', text: '第三種天災：<b>忌邪之眼</b>。<br>神的視線會在城中游移，罪人無所遁形。', goal: '點選「忌邪之眼」' },
  { need: 'cast', k: 'tornado', hl: 'tornado', delay: 3200, text: '被神看見的罪人會<b>失去理智</b>（全身發紅），飛快地衝向身邊還正常的人攻擊，最後自爆。', goal: '點擊城市，降下忌邪之眼' },
  { need: 'next', text: '但是，即使是這樣的罪惡之城，城裡仍有少數心地善良的<b>「義人」</b>。<br>神不願義人和惡人一同滅亡，於是<b>差派天使去拯救他們</b>。' },
  { need: 'select', k: 'ghost', hl: 'ghost', arrow: true, skipOn: 'rescue', enter: () => spawnRighteous(20, true), text: '看！那位<b>發著白光</b>的人就是義人，頭上的圈是剩下的時間。<br>義人出現時，「天使救援」按鈕也會發光提醒你。', goal: '點選「天使救援」' },
  { need: 'rescue', hl: 'ghost', arrow: true, delay: 2300, enter: ensureRighteous, text: '點擊義人，讓天使把他接走！', goal: '點擊發白光的義人' },
  { need: 'next', text: '做得好！救出義人 <b>+300</b>。<br>但要小心：倒數歸零、或是被你的天災波及，都會 <b>-300</b>。義人剛出現時有短暫護盾，而且<b>救援時限會一位比一位短</b>——鹽柱別亂點喔！' },
  { need: 'next', btn: '開始遊戲', text: pop ? '教學結束！<b>人口爆炸</b>：罪人會越聚越多，城裡超過 <b>150</b> 個人車就輸。日夜會不斷輪替，看你能撐過幾天！' : '教學結束！<b>限時審判</b>：從日出到入夜共 <b>90 秒</b>，天色就是你的倒數計時。審判，開始！' },
];
function startTutorial(mode) { tutSeen = true; TUT = { mode, steps: steps(mode === 'sodompop'), i: -1, n: 0, seq: 0 }; G.tutorial = true; hudKey = ''; $('#tut').classList.remove('hide'); nextTut(); }
function nextTut() { if (!TUT) return; TUT.i++; TUT.n = 0; TUT.wait = false; TUT.seq++; const s = TUT.steps[TUT.i]; if (!s) return finishTutorial(); renderTut(); if (s.enter) s.enter(); if (s.need === 'select' && G.sel === s.k) tutLater(1200, 1); }
function renderTut() { const s = TUT.steps[TUT.i], g = $('#tutGoal'); $('#tutStep').textContent = `新手教學 ${TUT.i + 1} / ${TUT.steps.length}`; $('#tutText').innerHTML = s.text; g.textContent = s.goal ? s.goal.replace('{n}', TUT.n) : ''; g.hidden = !s.goal; $('#tutNext').hidden = s.need !== 'next'; $('#tutNext').textContent = s.btn || '下一步'; for (const b of bar.children) b.classList.toggle('tut-hl', b.dataset.k === s.hl); TUT.arrow = !!s.arrow; }
function tutLater(ms, jump) { TUT.wait = true; const q = ++TUT.seq; setTimeout(() => { if (TUT && TUT.seq === q) { TUT.i += jump - 1; nextTut(); } }, ms); }
function ensureRighteous() { if (!G.people.some(q => q.righteous && !q.dead && !q.gone && q.state !== 'rescue')) spawnRighteous(20, true); }
const tutMatch = (s, type, k) => s && s.need === type && (!s.k || s.k === k);
function tutEvent(type, k) { if (!TUT) return; const s = TUT.steps[TUT.i]; if (s && s.skipOn === type) return tutLater(2300, 2); if (TUT.wait) { if (tutMatch(TUT.steps[TUT.i + 1], type, k)) { nextTut(); tutEvent(type, k); } return; } if (!tutMatch(s, type, k)) return; TUT.n++; renderTut(); if (TUT.n >= (s.count || 1)) { const d = s.delay != null ? s.delay : type === 'select' ? 0 : 500; if (!d) return nextTut(); tutLater(d, 1); } }
function closeTut() { TUT = null; $('#tut').classList.add('hide'); for (const b of bar.children) b.classList.remove('tut-hl'); }
function finishTutorial() { const m = TUT ? TUT.mode : G.mode; startGame(m, true); toast('正式開始！'); }
$('#tutNext').addEventListener('click', () => { const s = TUT && TUT.steps[TUT.i]; if (s && s.need === 'next') nextTut(); }); $('#tutSkip').addEventListener('click', finishTutorial);

/* ---------- 主迴圈 ---------- */
let last = 0, clock = 0, half = 0, low = 999, cpu = 0, fpsAt = 0;
function loop(now) {
  requestAnimationFrame(loop); const playing = G.mode !== 'demo' && !G.paused && !G.over, t0 = performance.now(); E.watch(now, playing); if (!playing && (half ^= 1)) return; // 選單與暫停時只跑一半畫面數，省電
  const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!G.paused) { clock += dt; if (!G.over) update(dt); else { G.overT += dt; animate(dt); } }
  E.setDay(dayNow(), G.mode === 'demo' || isPop()); sync(clock); overlay(clock); E.render(clock, G.shake * .9); updateHud(); cpu += (performance.now() - t0 - cpu) * .05;
  if (showFps && now - fpsAt > 500) { fpsAt = now; const i = E.info; if (playing && G.t > 3 && i.fps) low = Math.min(low, i.fps); $('#fps').textContent = `每秒 ${i.fps} 張（最低 ${low > 900 ? '—' : low}）・畫質 ${i.tier + 1}/${i.top + 1}・運算 ${cpu.toFixed(1)} 毫秒・${(i.tris / 1000).toFixed(0)}k`; }
}

/* ---------- 載入：模型一個一個到，進度條跟著走 ---------- */
let got = 0; const jobs = []; let inited = false;
function LOAD(name, d, share) { if (!inited) { inited = true; try { E.init($('#gl')); } catch (e) { return fail(e); } } if (LOAD.bad) return; jobs.push(E.load(name, d).then(() => { got += share; $('#prog b').style.width = got * 100 + '%'; $('#ptext').textContent = `正在建造所多瑪城 ${Math.round(got * 100)}%`; })); }
function fail(e) { LOAD.bad = true; console.error(e); $('#ptext').textContent = '這台裝置的瀏覽器無法顯示 3D 畫面，請更新瀏覽器，或改玩 2D 版。'; $('#prog').hidden = true; }
async function DONE() {
  if (LOAD.bad) return; try { await Promise.all(jobs); E.setup(); READY = true; $('#loading').hidden = true; if (pending) { startGame(pending); refreshBest(); } else goMenu(); last = performance.now(); requestAnimationFrame(loop); window.GAME_READY = true; } catch (e) { fail(e); }
}
