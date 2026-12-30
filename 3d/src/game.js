/* =========================================================
   所多瑪 3D：遊戲規則（和 2D 版相同，長度單位改為「公尺感」的 3D 單位）
   座標：x 向右、z 向鏡頭；角度 0 朝右、90 度朝鏡頭
   ========================================================= */
const $ = s => document.querySelector(s), stage = $('#stage'), ov = $('#ov'), ox = ov.getContext('2d');
const rand = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rand(a, b + 1)), pick = a => a[Math.floor(Math.random() * a.length)];
const d2 = (ax, az, bx, bz) => { const dx = ax - bx, dz = az - bz; return dx * dx + dz * dz; }, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => t * t * (3 - 2 * t);
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
const store = {
  get(k) { try { return parseInt(localStorage.getItem('disaster3d_' + k) || '0', 10) || 0; } catch (e) { return 0; } },
  set(k, v) { try { localStorage.setItem('disaster3d_' + k, String(v)); } catch (e) {} },
  has(k) { try { return localStorage.getItem('disaster3d_' + k) !== null; } catch (e) { return false; } }
};
const fmtTime = t => { t = Math.floor(t); return String(Math.floor(t / 60)).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'); };

/* ---------- 設定值（想調整難度可以改這裡） ---------- */
const SODOM_TIME = 90;          // 限時模式秒數，也是「一天」的長度：日出 → 正午 → 黃昏 → 夜晚
const POP_LIMIT = 150;          // 人口爆炸模式的上限
let POP_GROWTH = 0.068;         // 人口爆炸模式：每秒人口成長速度的增加量
const COMBO_PER = 10;           // 連殺：一次擊中 3 個以上時，每個多加幾分
const RESCUE_SCORE = 300;       // 救出／失去義人的分數
const FIRE_COUNT = 20, FIRE_HIT = 1.95; // 天火：每次幾顆硫磺火球、每顆的燒灼半徑
const DIS = { // cd 冷卻秒數；r 範圍半徑
  bolt:    { name: '鹽柱',     cd: 0,   r: 1.8, desc: '無冷卻・化為鹽柱' },
  meteor:  { name: '天火',     cd: 4.5, r: 8,   desc: '硫磺火雨' },
  tornado: { name: '忌邪之眼', cd: 6,   r: 3.5, desc: '使人瘋狂' },
  ghost:   { name: '天使救援', cd: 1.2, r: 4,   desc: '接走義人' },
};
const DIS_ORDER = ['bolt', 'meteor', 'tornado', 'ghost'];
const CARS = { // 模型, 長, 寬, 速度, 分數, 出現比重, 大小
  donkey:  { m: 'donkey',     len: 2.5, wid: 1.0, spd: [3.2, 4.2], pts: 15, w: 3, s: 1.12 },
  cart:    { m: 'cart',       len: 5.1, wid: 1.8, spd: [2.7, 3.6], pts: 20, w: 4, s: .95 },
  chariot: { m: 'warchariot', len: 4.7, wid: 1.8, spd: [5.8, 7.2], pts: 25, w: 2, s: .88 },
  gold:    { m: 'chariot',    len: 5.5, wid: 1.9, spd: [3.0, 3.8], pts: 50, w: 1, s: .83 },
};
const PS = 1.3;                 // 人物大小
let ROAD, SIDE, LANE, SW, HALF; // 街道尺寸：手機直式的街道稍窄，人物才能更大
function streets(narrow) { ROAD = narrow ? 4.4 : 4.8; SIDE = narrow ? 1.25 : 1.4; LANE = narrow ? 1.08 : 1.15; SW = ROAD / 2 + SIDE / 2; HALF = ROAD / 2 + SIDE; }
const RICH = ['#6a2a7c', '#a32238', '#255a96', '#c98a24', '#2f6d58', '#8c2352', '#b8501f'].map(E.color), PLAIN = ['#b08a58', '#8f6a42', '#a9713f', '#7f8a5a', '#6f8294', '#a4573a', '#c4a878', '#76563c'].map(E.color), RUGS = ['#a8323e', '#28608c', '#c98a24', '#6a2a7c', '#5f7a42', '#b8501f'].map(E.color);

let G = null, W = 38, H = 80, city = null, READY = false;
const isPop = () => !!G && G.mode === 'sodompop';

/* =========================================================
   城市配置。原則：斜俯視時，任何建築都不能擋住後方的街道，
   所以房子一律靠近鏡頭側，北邊留矮矮的院子
   ========================================================= */
const SPEC = { // [左, 右, 後(北), 前(南), 遮擋長度, 大小]
  house: [3.75, 4.55, 3.1, 4.1, 5.0, .80], cottage: [3.0, 2.85, 3.0, 4.2, 3.3, .82], beehive: [2.95, 2.95, 2.35, 2.0, 1.9, .96], stall: [1.6, 1.75, 1.0, 2.05, 1.35, 1.06],
};
function genCity() {
  const narrow = W < 40; streets(narrow); const nv = Math.max(2, Math.round(W / 25)), nh = Math.max(2, Math.round(H / 21)), mx = narrow ? 3.1 : W < 52 ? 6.2 : 8, zt = H < 45 ? 6 : 7, zb = H < 45 ? 8 : 9.4;
  const lay = (n, a, b) => Array.from({ length: n }, (_, i) => a + (b - a) * (n > 1 ? i / (n - 1) : .5)), vr = lay(nv, mx + HALF, W - mx - HALF), hr = lay(nh, zt + HALF, H - zb - HALF);
  const xs = [-5], ys = [-5]; vr.forEach(x => xs.push(x - SW, x + SW)); xs.push(W + 5); hr.forEach(y => ys.push(y - SW, y + SW)); ys.push(H + 5);
  const L = [], foot = [], fires = [], pools = [];
  const put = (name, x, z, s, o = {}) => { L.push({ name, x, z, s, ...o }); return o; };
  const fireOf = (x, z, s, mir, list) => (list || []).forEach(f => { const q = [x + f[0] * s * (mir ? -1 : 1), f[2] * s, z - f[1] * s, f[3] * s]; fires.push(q); pools.push([q[0], q[2] + .4, q[1] > 3 ? 4.6 : 3.8 * Math.max(.7, f[3]), q[1] > 3 ? .5 : .95]); });
  const free = (x, z, hx, hz) => foot.every(f => Math.abs(f[0] - x) > f[2] + hx || Math.abs(f[1] - z) > f[3] + hz);
  function build(k, x, zFront, s) { // x 為中心、zFront 為前緣
    const q = SPEC[k], mir = Math.random() < .5, l = mir ? q[1] : q[0], r = mir ? q[0] : q[1], cx = x + (l - r) / 2 * s, z = zFront - q[3] * s;
    put(k, cx, z, s, { mirror: mir, dye: k === 'stall' ? pick(RUGS) : null }); foot.push([x, z + (q[3] - q[2]) / 2 * s, (l + r) / 2 * s - .1, (q[3] + q[2]) / 2 * s - .25]);
    fireOf(cx, z, s, mir, E.lib[k].mark.fire); const m = mir ? -1 : 1; if (k === 'house') pools.push([cx + .55 * m * s, z + 3.9 * s, 2.6, .7]); if (k === 'beehive') pools.push([cx - 1.15 * m * s, z + 2.5 * s, 1.9, .55]); if (k === 'cottage') pools.push([cx - .5 * m * s, z + 3.1 * s, 2.3, .6]);
    return z - q[2] * s;
  }
  function yard(b, z1) { // 房子北邊的院子：只放矮東西
    const items = [['garden', 1.9, 1.3], ['jars', 1.0, .8], ['oven', 1.1, .8], ['hay', 1.2, 1.0], ['well', 1.2, .9]]; let g = 0; const once = {};
    for (let i = 0; i < 26 && g < (b.x1 - b.x0) * (z1 - b.z0) / 9; i++) { const [n, hx, hz] = pick(items), x = rand(b.x0 + hx, b.x1 - hx), z = rand(b.z0 + hz + .1, z1 - hz); if (z1 - b.z0 < hz * 2 || once[n] || !free(x, z, hx, hz)) continue; if (n === 'well' || n === 'oven') once[n] = 1; foot.push([x, z, hx - .3, hz - .3]); put('props', x, z, .95, { part: n, r: n === 'garden' ? 0 : pick([0, .3, -.3]) }); if (n === 'oven') fireOf(x, z, .95, 0, [[0, 0, .72, .45]]); g++; }
  }
  function palms(b, n) { for (let i = 0; i < 40 && n > 0; i++) { const s = rand(.62, .82), x = rand(b.x0 + .7, b.x1 - .7), z = rand(b.z0 + (b.open ? .8 : 6.6 * s), b.z1 - .6); if (z > b.z1 - .5 || !free(x, z, 1.0, .9)) continue; foot.push([x, z, .15, .15]); put('palm', x, z, s, { r: rand(0, 6) }); n--; } }
  function row(b, zf, kinds) { // 由左到右排一排房子
    let left = b.x1 - b.x0, list = [], back = b.z0 - 9; const wid = k => (SPEC[k][0] + SPEC[k][1]), dep = k => (SPEC[k][2] + SPEC[k][3]);
    for (let t = 0; t < 30; t++) { const k = pick(kinds), S = SPEC[k][5], s = Math.min(S, left / wid(k), (zf - b.z0) / dep(k)); if (s < S * .84) continue; if (!b.open && zf - (dep(k) + SPEC[k][4]) * s < b.z0 - .7) continue; if (list.length && list[list.length - 1][0] === k && kinds.length > 1 && Math.random() < .6) continue; list.push([k, s, wid(k) * s]); left -= wid(k) * s + .5; if (left < 2.6) break; }
    if (!list.length) return zf; const gap = (left + .5 * list.length) / (list.length + 1); let x = b.x0, zz = zf; for (const [k, s, w] of list) { x += Math.max(0, gap); zz = Math.min(zz, build(k, x + w / 2, zf - rand(0, .3), s)); x += w; } return zz;
  }
  // 街區
  const span = (r, m, e = 1.1) => { const o = [[e, r[0] - HALF]]; for (let i = 0; i < r.length - 1; i++) o.push([r[i] + HALF, r[i + 1] - HALF]); o.push([r[r.length - 1] + HALF, m - e]); return o; }, blocks = [];
  span(vr, W, narrow ? -.6 : 1.1).forEach(([x0, x1], i) => span(hr, H).forEach(([z0, z1], j) => blocks.push({ x0: x0 + .25, x1: x1 - .25, z0: z0 + .2, z1: z1 - .2, i, j, inner: i > 0 && i < nv && j > 0 && j < nh, open: j === 0 })));
  const inner = blocks.filter(b => b.inner).sort((a, b) => d2((a.x0 + a.x1) / 2, a.z0, W / 2, H * .22) - d2((b.x0 + b.x1) / 2, b.z0, W / 2, H * .22)); // 巨塔放最顯眼的位置
  const tw = inner[0], oa = inner.length > 1 ? inner[inner.length > 2 ? 1 : 1] : null, mk = inner[2] || blocks.find(b => !b.inner && b.x1 - b.x0 > 9 && b.j === nh) || null;
  for (const b of blocks) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + b.x1) / 2;
    if (b === tw) {
      const s = Math.min(.76, w / 16.6, (d + .5) / 20.4), z = b.z1 - 12.3 * s; put('tower', cx, z, s); foot.push([cx, z, 8 * s, 8 * s], [cx, z + 10 * s, 2 * s, 2.2 * s]); fireOf(cx, z, s, 0, E.lib.tower.mark.fire); pools.push([cx, z + 12.6 * s, 5, .9]);
      if (w > 16.6 * s + 5) for (const m of [-1, 1]) { const q = { x0: m < 0 ? b.x0 : cx + 8.4 * s, x1: m < 0 ? cx - 8.4 * s : b.x1, z0: b.z0, z1: b.z1, open: 0 }; const zz = row(q, q.z1, ['beehive', 'stall', 'cottage']); yard(q, zz - .2); palms(q, 1); }
    } else if (w < 4.2) { // 手機直式兩側的窄邊：攤位、棕櫚與菜圃
      const zz = row(b, b.z1, ['stall']); if (d > 9) { yard(b, zz - .2); palms({ ...b, z1: zz - .4 }, 1); } else yard(b, zz - .2); if (d > 12) palms(b, 1);
    } else if (b === oa) {
      const s = Math.min(1.3, (w - .2) / 8.9), z = b.z1 - 3.2 * s - 2.1; put('pond', cx, z, s, { r: 0 }); foot.push([cx, z, 3.3 * s, 2.4 * s]); for (const a of [.12, .42, .60, .90, .98, .35, .5, .02]) { const t = a * Math.PI * 2, q = rand(.6, .8), px = cx + Math.cos(t) * 4.5 * s, pz = z + Math.sin(t) * 3.5 * s; if (px > b.x0 + .5 && px < b.x1 - .5 && pz > b.z0 + 5.6 * q && pz < b.z1 - .5) { put('palm', px, pz, q, { r: rand(0, 6) }); foot.push([px, pz, .15, .15]); } } yard(b, z - 2.9 * s); if (w > 14) palms(b, 4);
    } else if (b === mk) {
      const zz = row(b, b.z1, narrow ? ['house', 'cottage'] : ['stall', 'stall', 'stall', 'beehive']); const z2 = d > 9 ? row({ ...b }, zz - 1.2, ['stall', 'beehive']) : zz; yard(b, z2 - .2); palms(b, 1);
    } else {
      let zz = row(b, b.z1, b.open ? ['cottage', 'beehive', 'house'] : ['house', 'cottage', 'house', 'beehive']); if (zz - b.z0 > 8.5) zz = row(b, zz - 1.3, ['cottage', 'house', 'beehive']); yard(b, zz - .2); palms(b, w > 8 ? 3 : 1);
    }
  }
  // 城牆與城門
  const wall = (a, b, f) => { const n = Math.max(1, Math.round((b - a) / 6)), l = (b - a) / n; for (let i = 0; i < n; i++) f(a + l * (i + .5), l / 6); }, GT = HALF + 1.3;
  const line = (roads, max) => { const o = []; let p = 0; for (const r of roads) { o.push([p, r - GT]); p = r + GT; } o.push([p, max]); return o; };
  for (const [a, b] of line(vr, W)) for (const z of [0, H]) wall(a, b, (x, k) => put('wall', x, z, .92, { part: 'body', sx: k * 1.01, sy: .9 }));
  if (!narrow) for (const [a, b] of line(hr, H)) for (const x of [0, W]) wall(a, b, (z, k) => put('wall', x, z, .92, { part: 'body', sx: k * 1.01, sy: .9, r: Math.PI / 2 }));
  const gate = (x, z, s) => { put('wall', x, z, s, { part: 'gate' }); fireOf(x, z, s, 0, E.lib.wall.mark.fire); };
  for (const x of vr) for (const m of [-1, 1]) { gate(x + m * GT, 0, .92); gate(x + m * GT, H, .92); } if (!narrow) for (const z of hr) for (const m of [-1, 1]) { gate(0, z + m * GT, .92); gate(W, z + m * GT, .92); }
  if (!narrow) for (const x of [0, W]) for (const z of [0, H]) put('wall', x, z, .98, { part: 'gate' });
  // 城外：岩石、棕櫚、帳篷
  const rect = E.visibleRect(), out = (x, z, m) => (x < -m || x > W + m || z < -m || z > H + m) && vr.every(v => Math.abs(v - x) > HALF + m * .6) && hr.every(v => Math.abs(v - z) > HALF + m * .6);
  for (let i = 0, n = 0; i < 260 && n < 26; i++) { const x = rand(rect[0], rect[2]), z = rand(rect[1], rect[3]), k = pick(['rocks', 'rocks', 'palm', 'tent', 'rocks', 'hay']), m = k === 'tent' ? 4 : 2.2; if (!out(x, z, m) || z > H || !free(x, z, m, m * .8)) continue; foot.push([x, z, k === 'palm' ? .15 : k === 'tent' ? 2 : .7, k === 'palm' ? .15 : k === 'tent' ? 1.2 : .5]); if (k === 'palm') put('palm', x, z, rand(.6, .85), { r: rand(0, 6) }); else put('props', x, z, k === 'rocks' ? rand(.7, 1.7) : .95, { part: k, r: k === 'tent' ? rand(-.3, .3) : rand(0, 6) }); n++; }
  foot.sort((a, b) => b[2] * b[3] - a[2] * a[3]); city = { vr, hr, xs, ys, blocks, fires, pools };
  E.setCity(L, rect, [...vr.map(v => [1, v, ROAD / 2]), ...hr.map(v => [0, v, ROAD / 2])], foot.slice(0, 48));
}

/* =========================================================
   遊戲狀態與規則
   ========================================================= */
function newState(mode) {
  return { mode, t: 0, score: 0, killsP: 0, killsC: 0, maxCombo: 0, people: [], cars: [], fx: [], pt: [], decals: [], wrecks: [], floaters: [], meteors: [], eyes: [], lava: [], statues: [],
    saved: 0, lost: 0, rCount: 0, nextR: 5, spawnP: 0, spawnC: 0, shake: 0, flash: 0, over: false, paused: false, cd: { bolt: 0, meteor: 0, tornado: 0, ghost: 0 }, sel: (G && G.sel) || 'bolt', hover: null, carId: 0 };
}
const density = () => clamp(W * H / 3000, .8, 1.45), reach = () => clamp(Math.sqrt(W * H / 2700), .80, 1); // 小地圖的大範圍天災等比例縮小

const rad = k => DIS[k].r * (k === 'meteor' || k === 'tornado' ? reach() : 1);

/* ---------- 行人 ---------- */
function newPerson(edge, righteous) {
  const nx = city.xs.length, ny = city.ys.length, rich = Math.random() < .38, type = righteous ? 'righteous' : rich ? pick(['rich_man', 'rich_woman']) : pick(['commoner', 'jar_woman']);
  const p = { righteous: !!righteous, type, dye: righteous ? null : Math.random() < .85 ? pick(rich ? RICH : PLAIN) : null, size: PS * rand(.94, 1.06), spd: rand(2.0, 3.1), ang: 0, ph: rand(0, 6), flee: 0, state: 'walk', born: 0, jx: rand(-.3, .3), jy: rand(-.3, .3), pi: -1, pj: -1, x: 0, z: 0 };
  if (edge) {
    const s = ri(0, 3);
    if (s === 0) { p.ci = 0; p.cj = ri(1, ny - 2); p.ti = 1; p.tj = p.cj; } else if (s === 1) { p.ci = nx - 1; p.cj = ri(1, ny - 2); p.ti = nx - 2; p.tj = p.cj; }
    else if (s === 2) { p.cj = 0; p.ci = ri(1, nx - 2); p.tj = 1; p.ti = p.ci; } else { p.cj = ny - 1; p.ci = ri(1, nx - 2); p.tj = ny - 2; p.ti = p.ci; }
    p.x = city.xs[p.ci] + p.jx; p.z = city.ys[p.cj] + p.jy;
  } else {
    p.ci = ri(1, nx - 2); p.cj = ri(1, ny - 2); p.x = city.xs[p.ci] + p.jx; p.z = city.ys[p.cj] + p.jy; nextNode(p);
    const k = Math.random(); p.x += (city.xs[p.ti] + p.jx - p.x) * k; p.z += (city.ys[p.tj] + p.jy - p.z) * k;
  }
  p.ang = p.va = Math.atan2(city.ys[p.tj] - city.ys[p.cj], city.xs[p.ti] - city.xs[p.ci]); return p;
}
const isEdge = (i, j) => i === 0 || j === 0 || i === city.xs.length - 1 || j === city.ys.length - 1;
function nextNode(p) {
  const nx = city.xs.length, ny = city.ys.length; let opts = [[p.ci + 1, p.cj], [p.ci - 1, p.cj], [p.ci, p.cj + 1], [p.ci, p.cj - 1]].filter(([i, j]) => i >= 0 && j >= 0 && i < nx && j < ny);
  if (isPop() || p.righteous) opts = opts.filter(([i, j]) => !isEdge(i, j)); else if (Math.random() < .7) { const o = opts.filter(([i, j]) => !isEdge(i, j)); if (o.length) opts = o; }
  const o2 = opts.filter(([i, j]) => !(i === p.pi && j === p.pj)); if (o2.length) opts = o2; if (!opts.length) opts = [[p.pi, p.pj]];
  const ch = p.flee > 0 && p.fx !== undefined ? opts.reduce((b, o) => d2(city.xs[o[0]], city.ys[o[1]], p.fx, p.fz) > d2(city.xs[b[0]], city.ys[b[1]], p.fx, p.fz) ? o : b, opts[0]) : pick(opts);
  p.pi = p.ci; p.pj = p.cj; p.ti = ch[0]; p.tj = ch[1];
}
function updatePerson(p, dt) {
  if (p.born < 1) p.born = Math.min(1, p.born + dt * 3);
  if (p.state === 'mad') updateMad(p, dt);
  else if (p.state !== 'rescue') {
    p.flee -= dt; const sp = p.spd * (p.flee > 0 ? 2.3 : 1), tx = city.xs[p.ti] + p.jx, tz = city.ys[p.tj] + p.jy, dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz); p.ph += sp * dt * 3.6;
    if (d <= sp * dt) { p.x = tx; p.z = tz; p.ci = p.ti; p.cj = p.tj; if (isEdge(p.ci, p.cj) && !isPop() && !p.righteous) { p.gone = true; return; } nextNode(p); }
    else { p.x += dx / d * sp * dt; p.z += dz / d * sp * dt; p.ang = Math.atan2(dz, dx); }
  }
  p.va += turn(p.ang - p.va) * Math.min(1, dt * 11);
}
/* 瘋狂者只攻擊還沒發瘋的罪人：不攻擊其他瘋狂者，也不攻擊義人 */
function updateMad(p, dt) {
  p.pt += dt; let best = null, bd = 1e9; for (const o of G.people) { if (o === p || o.dead || o.righteous || o.state !== 'walk') continue; const q = d2(p.x, p.z, o.x, o.z); if (q < bd) { bd = q; best = o; } }
  const sp = 8;
  if (best) { const d = Math.sqrt(bd);
    if (d < .85) { kill(best, 'burn'); p.kills++; ring(best.x, best.z, 2, .35, 1, .35, .1); if (p.kills >= 3) return madBoom(p.x, p.z); }
    else { p.x += (best.x - p.x) / d * sp * dt; p.z += (best.z - p.z) / d * sp * dt; p.ang = Math.atan2(best.z - p.z, best.x - p.x); if (d < 14) { best.flee = Math.max(best.flee, 1); best.fx = p.x; best.fz = p.z; } } }
  p.ph += sp * dt * 2.6; p.x = clamp(p.x, .8, W - .8); p.z = clamp(p.z, .8, H - .8); if (p.pt > p.maxT) madBoom(p.x, p.z);
}

/* ---------- 車輛 ---------- */
function newCar(rnd) {
  const ks = Object.keys(CARS); let r = Math.random() * ks.reduce((s, k) => s + CARS[k].w, 0), kind = ks[0]; for (const k of ks) { r -= CARS[k].w; if (r <= 0) { kind = k; break; } }
  const q = CARS[kind], { vr, hr } = city, idx = ri(0, vr.length + hr.length - 1), c = { kind, len: q.len, wid: q.wid, max: rand(...q.spd), id: G.carId++, turned: false, dist: rand(0, 9), born: rnd ? 1 : 0, dye: pick(kind === 'gold' ? RICH : RUGS) }; c.spd = c.max;
  if (idx < vr.length) { c.dx = 0; c.dz = pick([1, -1]); c.x = vr[idx] - LANE * c.dz; c.z = c.dz > 0 ? -8 : H + 8; if (rnd) c.z = rand(0, H); if (Math.random() < .5) { c.turnK = ri(0, hr.length - 1); c.turnD = pick([1, -1]); } }
  else { c.dz = 0; c.dx = pick([1, -1]); c.z = hr[idx - vr.length] + LANE * c.dx; c.x = c.dx > 0 ? -8 : W + 8; if (rnd) c.x = rand(0, W); if (Math.random() < .5) { c.turnK = ri(0, vr.length - 1); c.turnD = pick([1, -1]); } }
  c.ang = Math.atan2(c.dz, c.dx); for (const o of G.cars) if (o.dx === c.dx && o.dz === c.dz && d2(o.x, o.z, c.x, c.z) < 56) return null; return c;
}
function updateCar(c, dt) {
  if (c.born < 1) c.born = Math.min(1, c.born + dt * 2.5); let target = c.max;
  for (const o of G.cars) { if (o === c || o.dead) continue; const rx = o.x - c.x, rz = o.z - c.z, along = rx * c.dx + rz * c.dz, lat = Math.abs(rx * c.dz - rz * c.dx); if (along <= 0 || along > 9) continue; const same = o.dx === c.dx && o.dz === c.dz;
    if (same && lat < .6) { const g = along - (c.len + o.len) / 2; if (g < .6) target = 0; else if (g < 2) target = Math.min(target, o.spd * .9); } else if (!same && lat < o.len / 2 + .5 && along < c.len / 2 + o.wid / 2 + 1.1 && c.id > o.id) target = 0; }
  c.spd += (target - c.spd) * Math.min(1, dt * 5); const px = c.x, pz = c.z; c.x += c.dx * c.spd * dt; c.z += c.dz * c.spd * dt; c.dist += c.spd * dt;
  if (c.turnK !== undefined && !c.turned) { if (c.dx) { const t = city.vr[c.turnK] - LANE * c.turnD; if ((t - px) * (t - c.x) <= 0) { c.x = t; c.dx = 0; c.dz = c.turnD; c.turned = true; } } else { const t = city.hr[c.turnK] + LANE * c.turnD; if ((t - pz) * (t - c.z) <= 0) { c.z = t; c.dz = 0; c.dx = c.turnD; c.turned = true; } } }
  c.ang += turn(Math.atan2(c.dz, c.dx) - c.ang) * Math.min(1, dt * 6);
  if (c.spd > 4.5 && Math.random() < dt * 5) puff(c.x - Math.cos(c.ang) * c.len * .4, .2, c.z - Math.sin(c.ang) * c.len * .4, 1, { r: .5, r1: 1.3, c: [.62, .46, .28], a: .28, life: .8, up: .5, sp: .4, k: 1 });
  if (c.x < -10 || c.x > W + 10 || c.z < -10 || c.z > H + 10) c.gone = true;
}

/* ---------- 特效小工具 ---------- */
// o：r/r1 起訖大小、c 顏色、a 透明度、life 壽命、sp 向外速度、up 向上速度、g 重力、add 發光、k 種類
function puff(x, y, z, n, o) { if (G.pt.length > 620) n = Math.ceil(n / 3); for (let i = 0; i < n; i++) { const a = rand(0, 7), s = (o.sp || 0) * rand(.35, 1), c = Array.isArray(o.c[0]) ? pick(o.c) : o.c; G.pt.push({ x: x + rand(-1, 1) * (o.w || 0), y: y + rand(0, o.h || 0), z: z + rand(-1, 1) * (o.w || 0), vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: (o.up || 0) * rand(.5, 1.2), g: o.g || 0, r: o.r * rand(.7, 1.2), r1: (o.r1 === undefined ? o.r : o.r1) * rand(.8, 1.2), c, a: o.a || 1, t: 0, life: o.life * rand(.7, 1.2), drag: o.drag || 1.2, add: o.add || 0, k: o.k || 0, s: Math.random() }); } }
const ring = (x, z, r, life, cr, cg, cb, a = 1) => G.fx.push({ k: 'ring', x, z, r, t: 0, life, c: [cr, cg, cb], a });
const FIREC = [[2.4, .55, .06], [2.6, 1.1, .16], [2.6, 1.9, .5]];
function floater(x, y, z, text, color, size) { G.floaters.push({ x, y, z, text, color: color || '#ffe066', size: size || 14, t: 0, life: 1 }); }

/* ---------- 擊殺與計分 ---------- */
function kill(e, style) {
  if (e.dead) return 0;
  if (e.righteous) { // 義人：無敵時間或被天使接走中不會死；否則扣分
    if (e.inv > 0 || e.state === 'rescue' || G.tutorial) return 0;
    e.dead = true; G.lost++; G.score -= RESCUE_SCORE; G.fx.push({ k: 'soul', x: e.x, z: e.z, t: 0, life: 1.8, sway: 0 }); floater(e.x, 2.6, e.z, '義人殞落 -' + RESCUE_SCORE, '#ff6b5e', 18); toast('義人被災禍波及了…'); sfx('fail'); return 0;
  }
  e.dead = true; const car = !!e.kind, pts = car ? CARS[e.kind].pts : 10; if (G.mode !== 'demo') G.score += pts; if (car) G.killsC++; else G.killsP++;
  floater(e.x, car ? 3 : 2.4, e.z, '+' + pts, car ? '#ffd43b' : '#ffffff', car ? 16 : 14);
  if (style === 'salt') { G.statues.push({ e, x: e.x, z: e.z, ang: car ? e.ang : e.va, t: 0, life: 9, seed: rand(0, 6) }); puff(e.x, .6, e.z, 5, { r: .16, r1: .02, c: [1.6, 1.7, 1.9], life: .8, up: 2.4, sp: 1.2, add: 1, w: .4, h: 1.2 }); }
  else if (car) { G.wrecks.push({ e, x: e.x, z: e.z, ang: e.ang, t: 0, life: 6 }); puff(e.x, .8, e.z, 7, { r: .7, r1: 2, c: [.16, .13, .11], a: .6, life: 1.4, up: 2.2, sp: 1.4, k: 1, w: .7 }); puff(e.x, .8, e.z, 8, { r: .5, r1: .1, c: FIREC, life: .5, up: 3, sp: 3, add: 1, w: .6 }); sfx('crash'); }
  else { G.fx.push({ k: 'soul', x: e.x, z: e.z, t: 0, life: 1.4, sway: rand(0, 6) }); if (style === 'burn') puff(e.x, .8, e.z, 5, { r: .42, r1: .05, c: FIREC, life: .55, up: 3.2, sp: 1.2, add: 1, w: .25 }); puff(e.x, .9, e.z, 4, { r: .45, r1: 1.0, c: [.85, .80, .74], a: .5, life: .5, up: .8, sp: 1.8, k: 1 }); }
  sfx('pop'); return 1;
}
function killArea(x, z, r, style, noCombo) {
  let n = 0; for (const p of G.people) if (!p.dead && d2(p.x, p.z, x, z) <= (r + .45) ** 2) n += kill(p, style); for (const c of G.cars) if (!c.dead && d2(c.x, c.z, x, z) <= (r + c.len * .35) ** 2) n += kill(c, style);
  if (!noCombo) combo(n, x, z); alarm(x, z, r + 9); return n;
}
function softFlash() { if (G.t - (G.lastSoft || -9) < .4) return; G.lastSoft = G.t; G.flash = Math.max(G.flash, .1); G.flashC = '255,255,248'; } // 閃光減弱且限制頻率，避免刺眼
function combo(n, x, z) { if (n > G.maxCombo) G.maxCombo = n; if (n >= 3 && G.mode !== 'demo') { const b = n * COMBO_PER; G.score += b; floater(x, 4.6, z, n + ' 連殺！+' + b, '#ff9a4d', 17 + Math.min(n, 13)); } }
function alarm(x, z, r) { for (const p of G.people) if (!p.dead && p.state === 'walk' && d2(p.x, p.z, x, z) < r * r) { p.flee = 2.5; p.fx = x; p.fz = z; } }

/* ---------- 四種天災 ---------- */
function useDisaster(k, x, z) {
  if (!G || G.over || G.paused || G.mode === 'demo') return; const D = DIS[k], R = rad(k);
  if (G.cd[k] > 0) { toast(D.name + '還在冷卻中…'); return; }
  if (k === 'bolt') { // 鹽柱
    G.fx.push({ k: 'salt', x, z, t: 0, life: .6 }); ring(x, z, R * 1.5, .45, 1.3, 1.4, 1.6, .8); puff(x, .3, z, 12, { r: .17, r1: .03, c: [1.7, 1.8, 2.0], life: .8, up: 4.5, sp: 4.5, g: 9, add: 1 }); softFlash(); sfx('salt'); killArea(x, z, R, 'salt');
  } else if (k === 'meteor') { // 天火：隨機落下的硫磺火雨
    G.fx.push({ k: 'zone', x, z, r: R, t: 0, life: 1.5 }); const grp = { x, z, n: 0, left: FIRE_COUNT };
    for (let i = 0; i < FIRE_COUNT; i++) { const a = rand(0, 7), d = Math.sqrt(Math.random()) * R * .85; G.meteors.push({ x: x + Math.cos(a) * d, z: z + Math.sin(a) * d, sx: rand(8, 13), sz: rand(-9, -4), sy: rand(24, 30), s: rand(.85, 1.25), t: -(i * .05 + rand(0, .12)), dur: .58, grp }); } sfx('fire');
  } else if (k === 'tornado') { G.eyes.push({ x, z, ang: rand(0, 7), t: 0, life: 5.5, nextAlarm: 0 }); sfx('eye'); // 忌邪之眼
  } else { // 天使救援
    let best = null, bd = R * R; for (const p of G.people) { if (!p.righteous || p.dead || p.state === 'rescue') continue; const q = d2(p.x, p.z, x, z); if (q < bd) { bd = q; best = p; } }
    if (!best) { toast('天使只會接走發著白光的「義人」！'); return; }
    best.state = 'rescue'; G.saved++; G.score += RESCUE_SCORE; floater(best.x, 3, best.z, '義人得救 +' + RESCUE_SCORE, '#fff3c4', 18); G.fx.push({ k: 'angel', p: best, x: best.x, z: best.z, t: 0, life: 2.3 }); sfx('angel');
  }
  G.cd[k] = D.cd; tutEvent(k === 'ghost' ? 'rescue' : 'cast', k);
}
function fireImpact(m) {
  const { x, z } = m; ring(x, z, 3, .4, 2.2, 1.0, .2, .8); puff(x, .3, z, 5, { r: .75, r1: .12, c: FIREC, life: .5, up: 4, sp: 3.4, add: 1 }); puff(x, .2, z, 4, { r: .13, r1: .04, c: FIREC, life: .8, up: 7, sp: 4, g: 14, add: 1 }); puff(x, .4, z, 2, { r: .7, r1: 1.9, c: [.15, .11, .09], a: .5, life: 1.3, up: 1.8, sp: .8, k: 1 });
  G.lava.push({ x, z, r: rand(1.75, 2.3), t: 0, life: 6, s: Math.random(), a: rand(0, 6) }); if (G.lava.length > 110) G.lava.shift(); G.decals.push({ x, z, r: 2.6, t: 0, life: 14, s: Math.random() }); G.shake = Math.max(G.shake, .35); sfx('fboom');
  const g = m.grp; g.n += killArea(x, z, FIRE_HIT, 'burn', true); if (--g.left === 0) combo(g.n, g.x, g.z);
}
function madBoom(x, z) {
  ring(x, z, 4.6, .5, 2.4, .8, .15); puff(x, .8, z, 12, { r: .7, r1: .1, c: FIREC, life: .6, up: 4, sp: 6, add: 1 }); puff(x, .6, z, 4, { r: .8, r1: 2.2, c: [.17, .12, .1], a: .55, life: 1.2, up: 2, sp: 1.6, k: 1 });
  G.decals.push({ x, z, r: 2.5, t: 0, life: 10, s: Math.random() }); G.shake = Math.max(G.shake, .35); floater(x, 3, z, '瘋狂自爆！', '#ff9c6e', 15); sfx('madboom'); killArea(x, z, 3.2, 'burn');
}
function updateEye(t, dt) {
  t.t += dt; let best = null, bd = 256; for (const a of [G.people, G.cars]) for (const e of a) { if (e.dead || e.righteous || (e.state && e.state !== 'walk')) continue; const q = d2(e.x, e.z, t.x, t.z); if (q < bd) { bd = q; best = e; } }
  if (best) t.ang += turn(Math.atan2(best.z - t.z, best.x - t.x) - t.ang) * Math.min(1, dt * 1.6); t.ang += rand(-1, 1) * dt * 2.5; t.x += Math.cos(t.ang) * 5.7 * dt; t.z += Math.sin(t.ang) * 5.7 * dt;
  if (t.x < 1.5 || t.x > W - 1.5) { t.ang = Math.PI - t.ang; t.x = clamp(t.x, 1.5, W - 1.5); } if (t.z < 1.5 || t.z > H - 1.5) { t.ang = -t.ang; t.z = clamp(t.z, 1.5, H - 1.5); }
  if (t.t > .25 && t.t < t.life - .3) { const r = rad('tornado');
    for (const p of G.people) if (!p.dead && p.state === 'walk' && !p.righteous && d2(p.x, p.z, t.x, t.z) < r * r) { p.state = 'mad'; p.kills = 0; p.pt = 0; p.maxT = rand(4, 7); p.flee = 0; ring(p.x, p.z, 1.4, .35, 2, .4, .1); }
    for (const c of G.cars) if (!c.dead && d2(c.x, c.z, t.x, t.z) < (r + c.len * .3) ** 2) kill(c, 'crash');
    t.nextAlarm -= dt; if (t.nextAlarm <= 0) { alarm(t.x, t.z, 10.5); t.nextAlarm = .5; } }
  if (Math.random() < dt * 22) puff(t.x, .2, t.z, 1, { r: .14, r1: .05, c: [2.2, 1.7, .7], life: 1.1, up: 2.6, add: 1, w: 2.6 });
}

/* ---------- 義人 ---------- */
function spawnRighteous(win, central) {
  let p = newPerson(false, true); for (let i = 0; central && i < 50 && !(p.z > H * .45 && p.z < H * .85 && p.x > W * .15 && p.x < W * .85); i++) p = newPerson(false, true);
  p.inv = 2.5; p.rt = p.rmax = win; G.people.push(p); sfx('chime'); puff(p.x, .5, p.z, 14, { r: .2, r1: .04, c: [2, 1.9, 1.5], life: 1.1, up: 3.4, sp: 1.2, add: 1, w: .7 }); return p;
}
function updateSodom(dt) {
  G.nextR -= dt; // 救援時限一位比一位短（12 秒起，每位少 1.5 秒，最低 5 秒）
  if (!G.tutorial && G.mode !== 'demo' && G.nextR <= 0 && (isPop() || G.t < SODOM_TIME - 5)) { spawnRighteous(Math.max(5, 12 - G.rCount * 1.5)); G.rCount++; G.nextR = rand(12, 17); toast('義人出現了！快切換「天使救援」！'); }
  for (const p of G.people) { if (!p.righteous || p.dead || p.gone) continue; p.inv -= dt; if (p.state === 'rescue') continue; if (!G.tutorial) p.rt -= dt;
    if (p.rt <= 0) { p.gone = true; G.lost++; G.score -= RESCUE_SCORE; G.fx.push({ k: 'soul', x: p.x, z: p.z, t: 0, life: 1.8, sway: 0 }); floater(p.x, 2.6, p.z, '來不及了… -' + RESCUE_SCORE, '#ff6b5e', 18); toast('太晚了，義人沒能逃出所多瑪…'); sfx('fail'); } }
  for (const l of G.lava) { l.t += dt; if (l.t > l.life - 1) continue; const r2 = l.r * l.r * .75; for (const p of G.people) if (!p.dead && d2(p.x, p.z, l.x, l.z) < r2) kill(p, 'burn'); for (const c of G.cars) if (!c.dead && d2(c.x, c.z, l.x, l.z) < r2) kill(c, 'burn');
    if (Math.random() < dt * 1.6) puff(l.x, .2, l.z, 1, { r: .13, r1: .03, c: FIREC, life: 1.2, up: 2.4, add: 1, w: l.r * .6 }); if (Math.random() < dt * .8) puff(l.x, .4, l.z, 1, { r: .7, r1: 1.8, c: [.16, .12, .10], a: .32, life: 1.7, up: 1.5, k: 1, w: l.r * .5 }); }
  G.lava = G.lava.filter(l => l.t < l.life);
  for (const s of G.statues) { s.t += dt; if (s.t > s.life - .7 && !s.cr) { s.cr = 1; puff(s.x, .6, s.z, s.e.kind ? 12 : 7, { r: .5, r1: 1.2, c: [.92, .92, .95], a: .55, life: .9, up: .8, sp: 1.6, k: 1, w: .5, h: 1 }); } } G.statues = G.statues.filter(s => s.t < s.life);
}

/* ---------- 每一幀 ---------- */
function spawn(dt) {
  if (isPop() && !G.tutorial) { const rp = 1.1 + G.t * POP_GROWTH, rc = .45 + G.t * .006; G.spawnP -= dt; while (G.spawnP <= 0) { G.people.push(newPerson(Math.random() < .5)); G.spawnP += 1 / rp; } G.spawnC -= dt; while (G.spawnC <= 0) { const c = newCar(false); if (c) G.cars.push(c); G.spawnC += 1 / rc; } }
  else { const tp = Math.round(54 * density()), tc = Math.round(13 * density()); G.spawnP -= dt; if (G.spawnP <= 0 && G.people.length < tp) { G.people.push(newPerson(Math.random() < .55)); G.spawnP = .16; } G.spawnC -= dt; if (G.spawnC <= 0 && G.cars.length < tc) { const c = newCar(false); if (c) G.cars.push(c); G.spawnC = .45; } }
}
function animate(dt) { // 特效推進（結束畫面也要繼續播完）
  for (const f of G.fx) { f.t += dt; if (f.k === 'angel' && f.t >= .75 && !f.picked) { f.picked = true; f.p.gone = true; puff(f.x, 1, f.z, 16, { r: .22, r1: .04, c: [2.2, 2, 1.5], life: 1, up: 4, sp: 2.4, add: 1 }); } } G.fx = G.fx.filter(f => f.t < f.life);
  for (const p of G.pt) { p.t += dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * (p.g ? 1 : k) - p.g * dt; p.x += p.vx * dt; p.y = Math.max(.05, p.y + p.vy * dt); p.z += p.vz * dt; } G.pt = G.pt.filter(p => p.t < p.life);
  for (const f of G.floaters) f.t += dt; G.floaters = G.floaters.filter(f => f.t < f.life); for (const d of G.decals) d.t += dt; G.decals = G.decals.filter(d => d.t < d.life); if (G.decals.length > 60) G.decals.splice(0, G.decals.length - 60);
  for (const w of G.wrecks) { w.t += dt; if (w.t < w.life - 1.5) { if (Math.random() < dt * 5) puff(w.x, .9, w.z, 1, { r: .6, r1: 1.7, c: [.14, .11, .10], a: .5, life: 1.6, up: 2.2, k: 1, w: .7 }); if (Math.random() < dt * 9) puff(w.x, .7, w.z, 1, { r: .5, r1: .08, c: FIREC, life: .6, up: 2.6, add: 1, w: .9 }); } } G.wrecks = G.wrecks.filter(w => w.t < w.life);
  G.shake = Math.max(0, G.shake - dt * 2.5); G.flash = Math.max(0, G.flash - dt * 1.4);
}
function update(dt) {
  G.t += dt; for (const k in G.cd) G.cd[k] = Math.max(0, G.cd[k] - dt); spawn(dt);
  for (const p of G.people) if (!p.dead) updatePerson(p, dt); for (const c of G.cars) if (!c.dead) updateCar(c, dt);
  for (const m of G.meteors) { m.t += dt; if (m.t >= m.dur) { m.done = true; fireImpact(m); } } G.meteors = G.meteors.filter(m => !m.done);
  for (const t of G.eyes) updateEye(t, dt); G.eyes = G.eyes.filter(t => t.t < t.life); updateSodom(dt); animate(dt);
  G.people = G.people.filter(p => !p.dead && !p.gone); G.cars = G.cars.filter(c => !c.dead && !c.gone);
  if (G.tutorial || G.mode === 'demo') return;
  if (isPop() && G.people.length + G.cars.length >= POP_LIMIT) endGame('罪惡之城擠爆了！'); if (G.mode === 'sodom' && G.t >= SODOM_TIME) endGame('夜幕低垂，所多瑪已成焦土');
}

/* =========================================================
   把遊戲狀態畫成 3D
   ========================================================= */
const MADC = null;
function dayNow() { // 目前時刻 0（日出）～1（夜晚）
  if (G.mode === 'demo') return (.10 + G.t / 75) % 1; if (G.tutorial) return .30; let k = isPop() ? (G.t / SODOM_TIME) % 1 : clamp(G.t / SODOM_TIME, 0, 1);
  if (G.over && k < .97) k += (.97 - k) * ease(clamp(G.overT / 1.5, 0, 1)); return k; // 提早結束時，快轉到夜晚
}
function sync(t) {
  const h = E.herd, P = E.parts, D = E.decals, B = E.beams, night = E.night; for (const k in h) h[k].begin(); P.begin(); D.begin(); B.begin();
  // 地面：焦痕 → 熔岩 → 火光 → 光環
  for (const d of G.decals) D.add(d.x, d.z, d.r, .03, .035, .02, .012, .82 * Math.min(1, (d.life - d.t) / 3), 0, d.s, d.s * 6);
  for (const l of G.lava) { const a = Math.min(1, l.t / .18) * clamp((l.life - l.t) / .9, 0, 1); D.add(l.x, l.z, l.r * 1.3, .05 + l.s * .02, clamp((l.life - l.t) / 2.2, .12, 1), 0, 0, a, 2, l.s, l.a); if (night > .1 && l.t < 5) D.add(l.x, l.z, l.r * 2.2, .02, 1.3, .32, .05, .16 * a * night, 3); }
  if (night > .02) for (const p of city.pools) D.add(p[0], p[1], p[2] * 1.3, .06, 1.15, .44, .12, p[3] * .50 * night * (.92 + .08 * Math.sin(t * 9 + p[0])), 3);
  for (const f of city.fires) { const s = f[3]; P.add(f[0], f[1], f[2], .62 * s, 1, .6, .2, .95, 2, 1, (f[0] * .37) % 1); P.add(f[0], f[1] + .4 * s, f[2], (1.4 + night * 1.2) * s, 1.3, .46, .10, .18 + .16 * night + .05 * Math.sin(t * 11 + f[0]), 0, 1); }
  // 人、車、鹽柱、殘骸
  for (const p of G.people) { const b = p.born < 1 ? ease(p.born) : 1, s = p.size * b, mode = p.righteous ? 4 : p.state === 'mad' ? 1 : 0, run = p.flee > 0 || mode === 1 ? 1.45 : 1; h[p.type].add(p.x, Math.abs(Math.cos(p.ph)) * .07 * run, p.z, p.va, s, p.ph, p.state === 'rescue' ? 0 : run, mode, 0, p.dye); }
  for (const c of G.cars) { const q = CARS[c.kind], b = c.born < 1 ? ease(c.born) : 1; h[q.m].add(c.x, 0, c.z, c.ang, q.s * b, c.dist / q.s, clamp(c.spd / 2.5, 0, 1), 0, 0, c.dye); }
  for (const s of G.statues) { const e = s.e, car = !!e.kind, q = car ? CARS[e.kind] : null, dn = clamp((s.life - s.t) / .7, 0, 1), w = clamp(s.t / .32, 0, 1), sc = car ? q.s : e.size; h[car ? q.m : e.type].add(s.x, 0, s.z, s.ang, sc, car ? e.dist / q.s : e.ph, car ? .6 : 1, 2, w, null, sc * dn); if (w > .5) h.crystal.add(s.x, 0, s.z, s.seed, (car ? 2 : 1.15) * ease(clamp((s.t - .15) * 4, 0, 1)) * (.3 + .7 * dn)); }
  for (const w of G.wrecks) { const q = CARS[w.e.kind], dn = clamp((w.life - w.t) / 1.2, 0, 1); h[q.m].add(w.x, -.6 * (1 - dn), w.z, w.ang, q.s, w.e.dist / q.s, .5, 3, clamp(1 - w.t / 4.5, 0, 1), null, q.s * (.86 * (.4 + .6 * dn))); if (w.t < 4) P.add(w.x, .5, w.z, .9, 1, .5, .1, .8, 2, 1, w.x * .3 % 1); }
  // 義人光環
  for (const p of G.people) if (p.righteous && p.state !== 'rescue') { D.add(p.x, p.z, 1.75 + .1 * Math.sin(t * 3), .08, 1.5, 1.35, .9, .95, 4, 0, 0); P.add(p.x, 1.3, p.z, 2.4, 1.2, 1.1, .8, .22 + .16 * night, 0, 0); if (p.inv > 0) P.add(p.x, 1.2, p.z, 1.9, 1.6, 1.5, 1.0, .25 + .15 * Math.sin(t * 20), 0, 1); }
  // 一次性特效
  E.single.angel.forEach(o => o.visible = false); E.single.eye.forEach(o => o.visible = false); let na = 0;
  for (const f of G.fx) { const k = f.t / f.life;
    if (f.k === 'ring') D.add(f.x, f.z, f.r * (.25 + .75 * Math.sqrt(k)), .10, f.c[0], f.c[1], f.c[2], (1 - k) * f.a, 1, k);
    else if (f.k === 'soul') { const s = Math.min(1, f.t * 6) * clamp((1 - k) * 3, 0, 1) * 1.1; h.soul.add(f.x + Math.sin(f.t * 6 + f.sway) * .22, .9 + f.t * 2.5, f.z, Math.PI / 2 - Math.PI / 2, s); }
    else if (f.k === 'salt') { const a = 1 - k; B.add(f.x, f.z, 1.8 * (1 - k * .5), 1.5 * (1 - k * .5), 1.6, 1.7, 1.9, a * 1.1, 0, 60, 0, 1); P.add(f.x, .8, f.z, 3.4 * (.6 + k), 1.4, 1.5, 1.7, a * .7, 0, 1); }
    else if (f.k === 'zone') D.add(f.x, f.z, f.r, .09, 2.2, .75, .12, (1 - k) * .95, 5);
    else if (f.k === 'angel') {
      const o = E.solo('angel', na++), T = f.t, up = T > 1.0 ? (T - 1.0) : 0, y = T < .75 ? 1.9 + 22 * Math.pow(1 - T / .75, 2) : 1.9 + up * up * 15, a = clamp((f.life - T) / .4, 0, 1); o.position.set(f.x, y, f.z - .5); o.rotation.y = -Math.PI / 2; o.scale.setScalar(1.45 * Math.max(.01, a)); const w = Math.sin(T * 13) * .42 + .1; o.part.wingL.rotation.x = w; o.part.wingR.rotation.x = -w;
      if (f.picked) h.righteous.add(f.x, Math.max(0, y - 1.9), f.z, Math.PI / 2, f.p.size * a, 0, 0, 4); B.add(f.x, f.z, 1.7, 1.2, 1.7, 1.45, .85, .5 * a * Math.min(1, T * 4), 0, 60, 0, 1); D.add(f.x, f.z, 2.6, .08, 1.6, 1.4, .9, .9 * a, 4); P.add(f.x, y + 1.2, f.z, 4, 1.5, 1.3, .8, .32 * a, 0, 0);
    } }
  // 忌邪之眼
  G.eyes.forEach((e, i) => { const o = E.solo('eye', i), a = Math.min(1, e.t / .35, (e.life - e.t) / .4), y = 9.2 + Math.sin(t * 2.2) * .3; o.position.set(e.x, y, e.z - 3.4); o.rotation.x = -.72; o.scale.setScalar(1.06 * Math.max(.01, ease(clamp(a, 0, 1)))); o.part.rays.rotation.z = t * .7; o.part.ball.rotation.set(.34 + .1 * Math.sin(t * 3.1), Math.cos(e.ang) * .35 + .1 * Math.sin(t * 5.3), 0);
    B.add(e.x, e.z, rad('tornado') * .98, .5, 1.5, 1.12, .42, .42 * a, 0, y - .3, -3.0, 1); D.add(e.x, e.z, rad('tornado'), .09, 1.9, 1.35, .42, .85 * a, 6); P.add(e.x, y, e.z - 3.8, 4.6, 1.5, 1.05, .4, .30 * a, 0, 0); });
  // 火球：頭部＋拖尾
  for (const m of G.meteors) { if (m.t < 0) continue; for (let i = 0; i < 12; i++) { const k = clamp(m.t / m.dur - i * .017, 0, 1), e = k * k; if (i && k <= 0) break; const x = m.x + m.sx * (1 - e), y = .3 + m.sy * (1 - e), z = m.z + m.sz * (1 - e), s = m.s * (i ? .66 * (1 - i / 13) : .62); if (!i) P.add(x, y, z, s * .55, .30, .13, .05, 1, 1, 0, .4); P.add(x, y, z, s * 1.35, 1, i < 2 ? .74 : .52 - i * .032, i < 2 ? .28 : .07, i ? .62 - i * .045 : 1, 0, 1); } }
  for (const p of G.pt) { const k = p.t / p.life; P.add(p.x, p.y, p.z, p.r + (p.r1 - p.r) * k, p.c[0], p.c[1], p.c[2], p.a * (p.k === 1 ? Math.min(1, k * 6) * (1 - k) : 1 - k * k), p.k, p.add, p.s); }
  if (G.hover && G.mode !== 'demo' && !G.over && !G.paused) { const c = G.sel === 'ghost' ? [1.6, 1.4, .9] : G.sel === 'meteor' ? [2, .7, .15] : [1.4, 1.4, 1.4]; D.add(G.hover.x, G.hover.z, rad(G.sel), .1, ...c, G.cd[G.sel] <= 0 ? .75 : .25, 5); }
  for (const k in h) h[k].end(); P.end(); D.end(); B.end();
}
/* ---------- 文字層：分數、倒數圈、驚嘆號（畫在 3D 上方的透明畫布） ---------- */
let ovDpr = 1, ovDirty = false;
function overlay(t) {
  const need = G.floaters.length || G.flash > 0 || isPop() || TUT || G.people.some(p => p.righteous || p.state === 'mad' || p.flee > 0); if (!need && !ovDirty) return; ovDirty = !!need;
  const w = E.view.w, h = E.view.h; ox.setTransform(ovDpr, 0, 0, ovDpr, 0, 0); ox.clearRect(0, 0, w, h); if (G.mode === 'demo') return;
  ox.textAlign = 'center'; ox.lineJoin = 'round'; const F = '"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif', u = E.project(W / 2, 0, H / 2), u2 = E.project(W / 2 + 1, 0, H / 2), px = u2.x - u.x; // px：一單位幾像素
  for (const p of G.people) { if (p.dead) continue;
    if (p.righteous && p.state !== 'rescue') { const q = E.project(p.x, 3.0, p.z), k = clamp(p.rt / p.rmax, 0, 1), r = Math.max(8.5, px * .55); ox.fillStyle = 'rgba(30,18,12,.72)'; ox.beginPath(); ox.arc(q.x, q.y, r + 2.5, 0, 7); ox.fill(); ox.strokeStyle = k > .5 ? '#7bd650' : k > .25 ? '#ffb52e' : '#ff5a4d'; ox.lineWidth = r * .52; ox.beginPath(); ox.arc(q.x, q.y, r * .68, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ox.stroke(); }
    else if (p.state === 'mad') { const q = E.project(p.x, 2.75, p.z), r = Math.max(5, px * .3); ox.strokeStyle = '#3a0a00'; ox.lineWidth = 4; for (const c of ['#3a0a00', '#ff7a45']) { ox.strokeStyle = c; ox.lineWidth = c === '#3a0a00' ? 4.5 : 2.2; ox.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * 11 + t * 9, s = r * i / 18; ox.lineTo(q.x + Math.cos(a) * s, q.y + Math.sin(a) * s); } ox.stroke(); } }
    else if (p.flee > 0) { const q = E.project(p.x, 2.55, p.z), s = Math.max(11, px * .75); ox.font = '900 ' + s + 'px sans-serif'; ox.lineWidth = 3.5; ox.strokeStyle = '#fff'; ox.strokeText('!', q.x, q.y); ox.fillStyle = '#d3182b'; ox.fillText('!', q.x, q.y); } }
  if (TUT && TUT.arrow) { const r = G.people.find(q => q.righteous && !q.dead && q.state !== 'rescue'); if (r) { const q = E.project(r.x, 3.4, r.z), b = q.y - 26 - Math.abs(Math.sin(t * 5)) * 10; ox.fillStyle = '#f0b93c'; ox.strokeStyle = '#5a1a08'; ox.lineWidth = 2.5; ox.beginPath(); for (const [x, y] of [[0, 14], [-12, -3], [-5, -3], [-5, -17], [5, -17], [5, -3], [12, -3]]) ox.lineTo(q.x + x, b + y); ox.closePath(); ox.fill(); ox.stroke(); ox.font = '900 16px ' + F; ox.lineWidth = 5; ox.strokeText('義人', q.x, b - 23); ox.fillStyle = '#fff6dd'; ox.fillText('義人', q.x, b - 23); } }
  for (const f of G.floaters) { const k = f.t / f.life, q = E.project(f.x, f.y + k * 1.8, f.z), s = f.size * (f.t < .12 ? .6 + f.t * 3.5 : 1); ox.globalAlpha = 1 - k * k * k; ox.font = '900 ' + s + 'px ' + F; ox.lineWidth = 4.5; ox.strokeStyle = 'rgba(38,20,12,.9)'; const x = clamp(q.x, ox.measureText(f.text).width / 2 + 4, w - ox.measureText(f.text).width / 2 - 4); ox.strokeText(f.text, x, q.y); ox.fillStyle = f.color; ox.fillText(f.text, x, q.y); } ox.globalAlpha = 1;
  if (G.flash > 0) { ox.fillStyle = 'rgba(' + (G.flashC || '255,255,255') + ',' + Math.min(.5, G.flash) + ')'; ox.fillRect(0, 0, w, h); }
  if (isPop() && !G.tutorial) { const r = (G.people.length + G.cars.length) / POP_LIMIT; if (r > .75) { const a = Math.min(.6, (r - .75) * 2.2 * (.6 + .4 * Math.sin(t * 8))), g = ox.createRadialGradient(w / 2, h / 2, Math.min(w, h) * .35, w / 2, h / 2, Math.max(w, h) * .7); g.addColorStop(0, 'rgba(200,0,0,0)'); g.addColorStop(1, 'rgba(200,0,0,' + a + ')'); ox.fillStyle = g; ox.fillRect(0, 0, w, h); } }
}
