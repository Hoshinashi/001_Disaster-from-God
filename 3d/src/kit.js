/* 所多瑪 3D 模型庫：載入模型、材質、燈光、特效。之後的正式遊戲也會共用這個檔案 */
const Kit = (() => {
  const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const unzip = async s => new Response(new Blob([b64(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const lib = {};
  // 還原 build.js 壓縮的模型：每個零件一個 Mesh，原點就是它的旋轉中心
  function unpack(buf, mat) {
    const b = new Uint8Array(buf), hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + hl))), g = new THREE.Group(); let o = 4 + hl;
    const planes = (n, by) => { const a = new Uint32Array(n); for (let s = 0; s < by; s++) { for (let i = 0; i < n; i++) a[i] |= b[o + i] << (8 * s); o += n; } return a; };
    for (const h of head) {
      const code = planes(h.i, 3), I = h.v > 65535 ? new Uint32Array(h.i) : new Uint16Array(h.i); let hi = 0; for (let i = 0; i < h.i; i++) { I[i] = hi - code[i]; if (!code[i]) hi++; }
      const c = Array.from({ length: 7 }, () => { const a = planes(h.v, 2); let p = 0; for (let i = 0; i < h.v; i++) { p += a[i] & 1 ? -((a[i] + 1) >> 1) : a[i] >> 1; a[i] = p; } return a; });
      const P = new Float32Array(h.v * 3), U = new Float32Array(h.v * 2), N = new Int8Array(h.v * 4);
      for (let i = 0; i < h.v; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = h.mn[k] + c[k][i] * h.sc; U[i * 2] = c[3][i] / 4095; U[i * 2 + 1] = c[4][i] / 4095;
        let x = c[5][i] / 127 - 1, y = c[6][i] / 127 - 1, z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]; const l = 127 / Math.hypot(x, y, z); N[i * 4] = x * l; N[i * 4 + 1] = y * l; N[i * 4 + 2] = z * l; }
      const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.BufferAttribute(U, 2)); q.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); q.setIndex(new THREE.BufferAttribute(I, 1));
      const m = new THREE.Mesh(q, mat); m.name = h.n; m.position.fromArray(h.t); m.castShadow = m.receiveShadow = true; g.add(m);
    }
    return g;
  }
  const tex = (s, srgb) => new Promise((ok, no) => {
    const im = new Image(); im.onerror = no;
    im.onload = () => { const t = new THREE.Texture(im); t.flipY = false; t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; ok(t); };
    im.src = 'data:image/webp;base64,' + s;
  });
  async function load(name) {
    const d = window.MODELS[name];
    const [glb, col, nrm, orm] = await Promise.all([unzip(d.glb), tex(d.col, true), tex(d.nrm), tex(d.orm)]);
    const mat = new THREE.MeshStandardMaterial({ map: col, normalMap: nrm, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, envMapIntensity: 1, side: name === 'palm' ? THREE.DoubleSide : THREE.FrontSide });
    lib[name] = { root: unpack(glb, mat), lod: d.lod ? unpack(await unzip(d.lod), mat) : null, mat, mark: d.mark };
  }
  // 取得一份模型（幾何與貼圖共用，不重複佔記憶體）
  function make(name, light = false) { // light：遊戲用的輕量版
    const o = (light && lib[name].lod || lib[name].root).clone(true); o.name = name; o.userData.mark = lib[name].mark; o.userData.part = {};
    o.children.forEach(c => o.userData.part[c.name] = c);
    (o.userData.mark.fire || []).forEach(f => { const z = flame(f[3]); z.position.set(f[0], f[2], -f[1]); o.add(z); });
    if (o.userData.mark.water) { // 水面
      const s = new THREE.Shape(o.userData.mark.water.map(p => new THREE.Vector2(p[0], p[1])));
      const w = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), waterMat()); w.position.y = .035; w.receiveShadow = true; o.add(w);
    }
    return o;
  }
  /* ---------- 動作：走路、馬車、天使拍翅 ---------- */
  function walk(o, t, amp = 1) {
    const p = o.userData.part, s = Math.sin(t), k = .55 * amp;
    if (p.legL) { p.legL.rotation.z = s * k; p.legR.rotation.z = -s * k; }
    if (p.armL) p.armL.rotation.z = -s * .45 * amp; if (p.armR) p.armR.rotation.z = s * .14 * amp;
    if (p.head) p.head.rotation.x = Math.sin(t * .5) * .03;
    o.children.forEach(c => { if (c.isMesh && c.name === 'body') c.rotation.x = s * .035 * amp; }); o.position.y = Math.abs(Math.cos(t)) * .035 * amp;
  }
  function drive(o, dist) {
    const p = o.userData.part, t = dist * 2.6;
    for (const n of ['FL', 'FR', 'BL', 'BR']) if (p['wheel' + n]) p['wheel' + n].rotation.z = -dist / .62;
    ['A', 'B'].forEach((h, i) => ['FL', 'HR', 'FR', 'HL'].forEach((l, j) => { const q = p[h + 'leg' + l]; if (q) q.rotation.z = Math.sin(t + i * .9 + (j > 1 ? Math.PI : 0)) * .42; }));
  }
  function fly(o, t) {
    const p = o.userData.part, f = Math.sin(t * 3.4) * .30 + .06; if (p.wingL) { p.wingL.rotation.x = f; p.wingR.rotation.x = -f; }
    if (p.legL) p.legL.rotation.z = p.legR.rotation.z = -.12 + Math.sin(t * 1.7) * .06; if (p.halo) p.halo.rotation.y = t * .8;
  }
  /* ---------- 地面：沙土、街道、車轍、碎石（開場時一次畫好成貼圖，不拖慢遊戲） ---------- */
  function ground(renderer, size, roads, res = 2048) {
    const n = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fb(vec2 p){ float a = .5, s = 0.; for(int i=0;i<5;i++){ s += a*n(p); p = p*2.03+7.1; a *= .5; } return s; }
      uniform vec3 rd[8]; uniform float S; varying vec2 u;
      vec4 road(vec2 p){ float m = 0., rut = 0.; for(int i=0;i<8;i++){ vec3 r = rd[i]; if(r.z <= 0.) continue; float d = abs((r.x > .5 ? p.x : p.y) - r.y) + (fb(p*.8)-.5)*.9; m = max(m, smoothstep(r.z+.35, r.z-.35, d));
          float q = (r.x > .5 ? p.x : p.y) - r.y, w = (n((r.x > .5 ? p.yy : p.xx)*.25)-.5)*.35; for(int k=0;k<4;k++){ float c = (float(k)-1.5)*r.z*.52 + w; rut = max(rut, smoothstep(.17,.03,abs(q-c)) * m); } } return vec4(m, rut, 0., 0.); }
      float peb(vec2 p, float s){ vec2 i = floor(p*s), f = fract(p*s); vec2 c = vec2(h(i+3.), h(i+9.))*.6+.2; float r = h(i+5.); return r > .80 ? smoothstep(.17*r, .10*r, length((f-c)*vec2(1.,1.25))) : 0.; }
      float height(vec2 p){ vec4 r = road(p); return fb(p*1.1)*.9 + fb(p*6.)*.22 + n(p*28.)*.05*(1.-r.x) - r.x*.35 - r.y*.30*(.6+.4*n(p*2.)) + peb(p,2.1)*.28 + peb(p+3.,4.7)*.12; }`;
    const pass = (frag) => {
      const rt = new THREE.WebGLRenderTarget(res, res, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
      const m = new THREE.ShaderMaterial({ depthTest: false, uniforms: { rd: { value: Array.from({ length: 8 }, (_, i) => new THREE.Vector3(...(roads[i] || [0, 0, 0]))) }, S: { value: size } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: n + frag });
      const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); renderer.setRenderTarget(rt); renderer.render(s, new THREE.Camera()); renderer.setRenderTarget(null); m.dispose(); rt.texture.anisotropy = 8; return rt.texture;
    };
    const P = 'vec2 p = vec2(u.x-.5, .5-u.y)*S;';
    const col = pass(`void main(){ ${P} vec4 r = road(p); float a = fb(p*.35), b = fb(p*2.2), g = n(p*40.);
      vec3 sand = mix(vec3(.55,.34,.165), vec3(.69,.475,.255), smoothstep(.3,.7,a)); sand = mix(sand, vec3(.46,.29,.15), smoothstep(.55,.8,b)*.45);
      vec3 rc = mix(vec3(.45,.27,.13), vec3(.56,.36,.185), smoothstep(.3,.7,b)); vec3 c = mix(sand, rc, r.x*.85); c = mix(c, vec3(.33,.20,.10), r.y*.42); c *= .90 + .2*g;
      float pb = max(peb(p,2.1), peb(p+3.,4.7)); c = mix(c, mix(vec3(.50,.38,.26), vec3(.80,.68,.50), h(floor(p*2.1))), pb*.85); gl_FragColor = vec4(c, 1.); }`);
    const nrm = pass(`void main(){ ${P} float e = S/${res}.; float a = height(p), x = height(p+vec2(e,0.)), y = height(p+vec2(0.,e)); vec3 n = normalize(vec3((a-x)*2.2, (a-y)*-2.2, e*9.)); gl_FragColor = vec4(n*.5+.5, 1.); }`);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: col, normalMap: nrm, roughness: .96, metalness: 0 })); m.receiveShadow = true; return m;
  }

  /* ---------- 天空與光線：三種時段 ---------- */
  const TIMES = {
    dusk:  { sun: [-.80, .66, .46], sunC: '#ffcd94', sunI: 4.3, top: '#6f95d6', mid: '#ffd0a4', low: '#c08a5c', env: .80, fog: '#dba679', exp: 1.0 },
    noon:  { sun: [-.42, 1.0, .40], sunC: '#fff3dc', sunI: 4.0, top: '#5d9fe0', mid: '#dcebf5', low: '#d9b98a', env: .75, fog: '#e9d8b8', exp: .92 },
    night: { sun: [.62, .80, .30], sunC: '#8fb2ff', sunI: 1.7, top: '#0b1430', mid: '#33406e', low: '#2a2130', env: .42, fog: '#1b2038', exp: 1.45 },
  };
  function skyTexture(renderer, t) {
    const s = new THREE.Scene(), g = new THREE.SphereGeometry(50, 32, 20);
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: { a: { value: new THREE.Color(t.top) }, b: { value: new THREE.Color(t.mid) }, c: { value: new THREE.Color(t.low) }, d: { value: new THREE.Vector3(...t.sun).normalize() }, e: { value: new THREE.Color(t.sunC) } },
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: 'varying vec3 p; uniform vec3 a,b,c,d,e; void main(){ vec3 n = normalize(p); vec3 k = n.y > 0. ? mix(b, a, pow(n.y, .55)) : mix(b, c, min(1., -n.y * 4.)); float s = max(dot(n, d), 0.); k += e * (pow(s, 6.) * .55 + pow(s, 180.) * 9.); gl_FragColor = vec4(k, 1.); }',
    });
    s.add(new THREE.Mesh(g, m)); const pm = new THREE.PMREMGenerator(renderer), r = pm.fromScene(s, .02); pm.dispose(); g.dispose(); m.dispose(); return r.texture;
  }

  /* ---------- 特效 ---------- */
  const spriteTex = (stops, size = 128) => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2); stops.forEach(([k, v]) => g.addColorStop(k, v)); x.fillStyle = g; x.fillRect(0, 0, size, size); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
  let glowT;
  function glow(color, size, op = 1) {
    glowT ||= spriteTex([[0, 'rgba(255,255,255,1)'], [.25, 'rgba(255,255,255,.45)'], [.6, 'rgba(255,255,255,.10)'], [1, 'rgba(255,255,255,0)']]);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(size); return s;
  }
  // 火焰：三片會搖曳的火舌
  const flames = []; let time = { value: 0 };
  function flame(size) {
    const g = new THREE.Group();
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u = uv; vec4 c = modelViewMatrix * vec4(0.,0.,0.,1.); vec3 s = vec3(length(modelMatrix[0].xyz)); c.xy += position.xy * s.xy; c.z += .25 * s.x; gl_Position = projectionMatrix * c; }',
      fragmentShader: `varying vec2 u; uniform float t;
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
        void main(){ vec2 p = u; float q = n(vec2(p.x*4., p.y*3. - t*2.6)) * .6 + n(vec2(p.x*9., p.y*6. - t*4.2)) * .4;
          float x = (p.x - .5) * 2. + (q - .5) * .75 * p.y; float w = mix(.62, .04, pow(p.y, .8)); float a = smoothstep(w, w*.25, abs(x)) * smoothstep(0., .12, p.y) * smoothstep(1., .35, p.y + q * .35);
          vec3 c = mix(vec3(1.,.22,.02), vec3(1.,.78,.25), a); c = mix(c, vec3(1.,.97,.8), smoothstep(.72, 1., a) * (1. - p.y)); gl_FragColor = vec4(c * 1.5, a); }`,
    });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(.95, 1.5).translate(0, .62, 0), m); q.frustumCulled = false; g.add(q);
    const l = glow('#ff8a2a', 3.2, .5); l.position.y = .45; g.add(l); g.scale.setScalar(size); flames.push({ m, l, k: Math.random() * 9 }); g.userData.flame = true; return g;
  }
  const waterMat = () => { // 水面：法線起伏反射天空
    const m = new THREE.MeshPhysicalMaterial({ color: '#0f6f78', roughness: .08, metalness: 0, transparent: true, opacity: .88, envMapIntensity: 1.5 });
    m.onBeforeCompile = s => { s.uniforms.t = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp = (modelMatrix * vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp; uniform float t;').replace('#include <normal_fragment_maps>', `vec2 w = wp.xz; vec3 nn = vec3(sin(w.x*3.1+t*1.1)+sin(w.x*1.7+w.y*4.3-t*.9)+.6*sin(w.y*9.+w.x*6.+t*1.7), 14., sin(w.y*3.7-t*1.2)+sin(w.y*2.1+w.x*3.9+t)+.6*sin(w.x*8.-w.y*5.-t*1.5)); normal = normalize((viewMatrix * vec4(normalize(nn), 0.)).xyz);`); };
    return m;
  };
  function tick(t) { time.value = t; for (const f of flames) { f.m.uniforms.t.value = t + f.k; f.l.material.opacity = .42 + .12 * Math.sin(t * 11 + f.k) + .06 * Math.sin(t * 23 + f.k * 2); } }
  return { load, make, walk, drive, fly, ground, lib, TIMES, skyTexture, glow, flame, waterMat, spriteTex, tick, time };
})();
