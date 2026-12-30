/* 模型樣品展示頁 */
{
const $ = s => document.querySelector(s), view = $('#view');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TABS = {
  scene:  ['遊戲視角', '用正式遊戲的俯視角度看一小段街景。拖曳可以旋轉，雙指或滾輪可以縮放。'],
  people: ['人物', '由左到右：富商、貴婦、平民、義人。可以切換 Q 版與寫實比例。'],
  house:  ['富人泥磚屋', '兩層厚牆、樑頭、彩繪飾帶，屋頂正在開宴席。'],
  cottage:['平民小屋', '灰泥剝落的磚牆、曬椰棗的屋頂、院子裡的陶爐。'],
  tower:  ['梯形巨塔', '四層泥磚平台、紅毯長階，頂端供奉金牛像。'],
  oasis:  ['綠洲', '棗椰樹、石砌水池、蘆葦和睡蓮。'],
  chariot:['黃金馬車', '雙白馬拉的貴族馬車，車輪和馬腿都會動。'],
  angel:  ['天使', '三層羽翼會拍動，用來接走義人。'],
};
const S = { tab: 'scene', ang: 52, prop: 'q', time: 'dusk' };
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; view.prepend(renderer.domElement);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, .5, 400), ctl = new OrbitControls(cam, view);
ctl.enableDamping = true; ctl.dampingFactor = .08; ctl.maxPolarAngle = 1.5; ctl.enablePan = false;
const sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; sun.shadow.normalBias = .04; sun.shadow.bias = -.0003; scene.add(sun, sun.target);
const fireLights = []; const envs = {}; let world, ticks = [], dirtyShadow = true;

function setTime() {
  const T = Kit.TIMES[S.time]; envs[S.time] ||= Kit.skyTexture(renderer, T); scene.environment = envs[S.time]; scene.environmentIntensity = T.env;
  scene.background = new THREE.Color(T.fog); scene.fog = shot.plain ? new THREE.Fog(T.fog, shot.d * 1.15, shot.d * 2.6) : new THREE.Fog(T.fog, 62, 150); sun.color.set(T.sunC); sun.intensity = T.sunI; renderer.toneMappingExposure = T.exp;
  fireLights.forEach(l => l.intensity = S.time === 'night' ? l.userData.k : l.userData.k * .12);
}
function put(name, x, z, ry = 0, light = false, sc = 1) { const o = Kit.make(name, light); o.position.set(x, 0, z); o.rotation.y = ry; o.scale.setScalar(sc); world.add(o); return o; }
function lamp(o) { (o.userData.mark.fire || []).slice(0, 2).forEach(f => { const l = new THREE.PointLight('#ff8a35', 1, 11, 1.8); l.userData.k = 38 * f[3]; l.position.set(f[0], f[2] + .7, -f[1]); o.add(l); fireLights.push(l); }); return o; }
function holy(o, h = 1.6) { // 義人的白光
  const g = Kit.glow('#ffeec2', 3.0, .3); g.position.y = .8; const r = new THREE.Mesh(new THREE.CircleGeometry(1.25, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: Kit.spriteTex([[0, 'rgba(255,246,214,.0)'], [.55, 'rgba(255,240,200,.10)'], [.74, 'rgba(255,240,200,.62)'], [.86, 'rgba(255,235,190,.20)'], [1, 'rgba(255,240,200,0)']]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); r.position.y = .05;
  o.add(g, r); ticks.push(t => { g.material.opacity = (S.time === 'night' ? .34 : .20) + .06 * Math.sin(t * 2.4); r.scale.setScalar(1 + .06 * Math.sin(t * 2.4)); });
}
// 沿著折線來回走
function route(o, pts, speed, off, kind = 'walk') {
  const P = pts.map(p => new THREE.Vector3(p[0], 0, p[1])), L = []; let sum = 0; for (let i = 0; i < P.length; i++) { const d = P[i].distanceTo(P[(i + 1) % P.length]); L.push(d); sum += d; }
  ticks.push(t => { let d = (t * speed + off * sum) % sum, i = 0; const D = t * speed + off * sum; while (d > L[i]) { d -= L[i]; i = (i + 1) % L.length; } const a = P[i], b = P[(i + 1) % P.length], k = d / L[i]; o.position.x = a.x + (b.x - a.x) * k; o.position.z = a.z + (b.z - a.z) * k;
    const want = Math.atan2(-(b.z - a.z), b.x - a.x); let e = want - o.rotation.y; e = Math.atan2(Math.sin(e), Math.cos(e)); o.rotation.y += Math.abs(e) > 1.5 && !o.userData.init ? e : e * .14; o.userData.init = 1;
    if (kind === 'walk') Kit.walk(o, D * 4.6 / (S.prop === 'q' ? 1 : 1.5), S.prop === 'q' ? 1 : .4); else Kit.drive(o, D); });
}
const who = n => `${n}_${S.prop}`;
const BUILD = {
  scene() {
    world.add(Kit.ground(renderer, 90, [[0, 9.5, 3.1], [1, -13.5, 2.7], [1, 15.5, 2.7], [0, -19, 2.5]]));
    lamp(put('tower', 1, -3.4, 0, true)); lamp(put('cottage', -20, 1.8, 0, true)); put('house', -20.5, -8.5, 0, true); put('house', 23.5, 1.6, Math.PI / 2, true); put('cottage', 23, -8.2, 0, true);
    put('house', -7.6, 18.2, Math.PI, true); put('cottage', 23.5, 18.5, Math.PI, true); put('cottage', -21, 18, Math.PI / 2, true); put('house', -26, 27, 0, true); put('cottage', -2, 28.5, 0, true); put('house', 11, 28, 0, true);
    put('cottage', -4, -27, 0, true); put('house', 7, -27.5, 0, true); put('house', -21, -27, 0, true); put('cottage', 24, -27, 0, true); put('cottage', -32, 3, 0, true); put('house', -33, -9, 0, true); put('house', 35, 1, 0, true); put('cottage', 35, -9, 0, true);
    put('pond', 4.8, 18.6, .3); for (const [x, z, r, s] of [[1.2, 20.4, 0, 1], [8.8, 20.8, 2.2, .92], [.6, 16.2, 4, .8], [2.2, 23, 1, .85], [12.2, 20.6, 5.2, 1.05], [-10.2, -14.6, 2, .95], [12, -14.4, .5, 1.05], [-15.8, 23.5, 3, .9], [29, 9.9, 1.7, .9]]) put('palm', x, z, r, false, s);
    route(put('chariot', 0, 0, 0, true), [[-34, 10.6], [34, 10.6], [40, 10.6], [40, 8.2], [34, 8.2], [-34, 8.2], [-40, 8.2], [-40, 10.6]], 3.1, .085, 'drive');
    const Y = [['rich_man', [[-11, 13.2], [13, 13.2]], .10], ['rich_woman', [[-9.6, 13.7], [13, 13.6]], .16], ['commoner', [[-17, -14], [-17, 13.4], [-10.4, 13.4], [-10.4, -14]], .52], ['commoner', [[-8.6, 5.9], [-30, 5.9]], .30], ['rich_man', [[12.2, 5.6], [12.2, -13]], .06], ['rich_woman', [[5.4, 6.2], [12, 6.0]], .25], ['commoner', [[18.6, 13.2], [31, 13.2]], .2], ['rich_man', [[18.8, 5.6], [18.8, -14]], .42], ['commoner', [[12.4, 24], [12.4, 13.6]], .7], ['rich_woman', [[-13.5, 13.9], [-13.5, 26]], .15], ['commoner', [[-3.4, 6.9], [-9.5, 6.9]], .8], ['rich_man', [[-3.4, 12.6], [-3.6, 8]], .3], ['rich_woman', [[6.8, 7], [12, 7]], .7], ['commoner', [[13.4, 7.4], [20, 7.4]], .35], ['commoner', [[-12, 6.6], [-12, -8]], .12], ['rich_woman', [[14.6, 13.3], [21, 13.1]], .6], ['rich_man', [[-14.2, 12.4], [-22, 12.6]], .22], ['commoner', [[6.2, 12.8], [-2, 12.9]], .5], ['rich_man', [[-16.4, 14], [-30, 14]], .5]];
    for (const [n, p, k] of Y) route(put(who(n), p[0][0], p[0][1], 0, true), p, .95, k);
    const R = put(who('righteous'), 9.4, 12.6, -2.2); holy(R); ticks.push(t => Kit.walk(R, 0, 0));
    const A = put('angel', 9.4, 12.5, -1.5, false, 1.15); ticks.push(t => { Kit.fly(A, t); A.position.y = 3.1 + Math.sin(t * 1.3) * .22; });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.35, 9, 32, 1, true).translate(0, 4.5, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 u; varying vec3 n, e; void main(){ u = uv; vec4 q = modelViewMatrix * vec4(position,1.); n = normalMatrix * normal; e = -q.xyz; gl_Position = projectionMatrix * q; }', fragmentShader: 'varying vec2 u; varying vec3 n, e; void main(){ float f = pow(abs(dot(normalize(n), normalize(e))), 1.6); gl_FragColor = vec4(1., .92, .68, f * .34 * smoothstep(1., .25, u.y)); }' })); beam.position.set(9.4, 0, 12.6); world.add(beam);
    return { at: [2.2, 0, 8.6], d: 45, az: 14, shadow: 32 };
  },
  people() { ['rich_man', 'rich_woman', 'commoner', 'righteous'].forEach((n, i) => { const o = put(who(n), (i - 1.5) * 1.35, 0, -1.5); ticks.push(t => Kit.walk(o, t * 4.2 + i, still ? 0 : S.prop === 'q' ? .8 : n === 'commoner' ? .5 : .28)); if (i === 3) holy(o); }); return { at: [0, S.prop === 'q' ? .72 : .84, 0], d: 7, wide: 5.7, el: 9, az: 0, shadow: 4, plain: 1 }; },
  house() { put('house', 0, 0); return { at: [.3, 2.4, 0], d: 25, el: 34, az: 24, shadow: 10, plain: 1 }; },
  cottage() { lamp(put('cottage', 0, 0)); return { at: [0, 1.6, -.4], d: 22, el: 34, az: 22, shadow: 9, plain: 1 }; },
  tower() { lamp(put('tower', 0, 0)); return { at: [0, 4.6, 1], d: 50, el: 32, az: 24, shadow: 20, plain: 1 }; },
  oasis() { put('pond', 0, .6); [[-2.6, -2.6, 0, 1.05], [2.4, -3.2, 2.2, .95], [4.2, -.9, 4, .8]].forEach(p => put('palm', p[0], p[1], p[2], false, p[3])); return { at: [0, 1.9, 0], d: 25, el: 28, az: 16, shadow: 10, plain: 1 }; },
  chariot() { const o = put('chariot', 0, 0); ticks.push(t => Kit.drive(o, still ? 0 : t * 1.6)); return { at: [.3, 1.5, 0], d: 15.5, el: 24, az: 28, shadow: 8, plain: 1 }; },
  angel() { const o = put('angel', 0, 0, -1.4); ticks.push(t => { Kit.fly(o, still ? 0 : t); o.position.y = .55 + (still ? 0 : Math.sin(t * 1.3) * .08); }); const g = Kit.glow('#ffe9b0', 5, .45); g.position.set(0, 1.4, -.8); world.add(g); return { at: [0, 1.35, 0], d: 9.5, wide: 4.4, el: 8, az: 0, shadow: 4, plain: 1 }; },
};
let shot;
function build(keepCam) {
  if (world) scene.remove(world); world = new THREE.Group(); ticks = []; fireLights.length = 0; scene.add(world);
  shot = BUILD[S.tab](); if (shot.plain) world.add(Kit.ground(renderer, shot.d * 5, []));
  fT = 0; $('#fps').textContent = ''; const c = sun.shadow.camera, r = shot.shadow; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = r * 6 + 40; c.updateProjectionMatrix();
  setTime(); if (!keepCam) aim(); ui();
}
function aim() {
  const el = (S.tab === 'scene' ? S.ang : shot.el) * Math.PI / 180, az = shot.az * Math.PI / 180, a = cam.aspect; let d = shot.d; if (shot.wide) d = Math.max(d, shot.wide / a / .5); else if (a < 1) d *= S.tab === 'scene' ? 1.4 : Math.min(1.9, 1 / a * .95);
  ctl.target.set(...shot.at); if (a < 1 && S.tab === 'scene') ctl.target.set(4.6, 0, 9.5); cam.position.set(Math.sin(az) * Math.cos(el) * d, Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d).add(ctl.target); ctl.minDistance = d * .3; ctl.maxDistance = d * 1.5; ctl.update();
}
function ui() {
  $('#cap').textContent = TABS[S.tab][1]; $('#fAng').hidden = S.tab !== 'scene'; $('#fProp').hidden = !['scene', 'people'].includes(S.tab);
  document.querySelectorAll('button').forEach(b => { const d = b.dataset; b.setAttribute('aria-pressed', d.tab === S.tab || d.ang == S.ang || d.prop === S.prop || d.time === S.time); });
}
$('#tabs').innerHTML = Object.entries(TABS).map(([k, v]) => `<button data-tab="${k}">${v[0]}</button>`).join('');
document.addEventListener('click', e => { const d = e.target.closest('button')?.dataset; if (!d || !world) return;
  if (d.tab) { S.tab = d.tab; e.target.scrollIntoView({ inline: 'center', block: 'nearest', behavior: still ? 'auto' : 'smooth' }); build(); }
  if (d.ang) { S.ang = +d.ang; aim(); ui(); } if (d.prop) { S.prop = d.prop; build(true); } if (d.time) { S.time = d.time; setTime(); ui(); } });
$('#opts').addEventListener('pointerdown', e => e.stopPropagation());
function size() { const w = view.clientWidth, h = view.clientHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); const was = cam.aspect; cam.aspect = w / h; cam.updateProjectionMatrix(); if (shot && Math.abs(was - cam.aspect) > .2) aim(); }
new ResizeObserver(size).observe(view); size();
let t0, fN = 0, fT = 0;
function loop(now) {
  requestAnimationFrame(loop); fN++; if (now - fT > 1000) { if (fT) $('#fps').textContent = `流暢度：每秒 ${Math.round(fN * 1000 / (now - fT))} 張畫面`; fN = 0; fT = now; } t0 ??= now; const t = window.FREEZE ?? (now - t0) / 1000 + 4; Kit.tick(t); for (const f of ticks) f(t);
  ctl.update(); const T = Kit.TIMES[S.time].sun, k = shot.shadow * 2 + 15; sun.target.position.set(...shot.at); sun.position.set(...T).normalize().multiplyScalar(k).add(sun.target.position); renderer.render(scene, cam);
}
(async () => {
  const names = Object.keys(MODELS); let n = 0;
  for (const m of names) { await Kit.load(m); $('#load b').style.width = ++n / names.length * 100 + '%'; await new Promise(r => setTimeout(r)); }
  build(); requestAnimationFrame(loop); $('#load').classList.add('off'); window.READY = true; window.APP = { S, build, aim, setTime, renderer, cam, ctl };
})().catch(e => { $('#msg').textContent = '這個瀏覽器無法顯示 3D 畫面：' + e.message; console.error(e); });
}
