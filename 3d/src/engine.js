/* =========================================================
   3D 畫面引擎：載入模型、日夜光影、特效、自動調整畫質
   手機順暢的關鍵：
   1. 同一種模型不管有幾個，都用一個繪圖指令一次畫完（InstancedMesh）
   2. 走路動作在顯示卡上算，不佔用手機處理器
   3. 夜晚的火光事先烘焙成貼圖，不用即時光源
   4. 特效共用三個「特效池」，數量再多也只有三個繪圖指令
   5. 影子只看輪廓，所以畫影子時換成精簡模型（一個人約 110 個三角形）
   6. 天空光用公式、雲霧火焰用預先算好的雜訊圖，不必每個像素重算
   7. 文字和驚嘆號也由顯示卡一次畫完，畫面上不用再疊一層透明畫布
   8. 每秒畫面數太低時，自動降低解析度與影子細緻度
   ========================================================= */
const E = (() => {
  const T3 = THREE, uTime = { value: 0 }, uNight = { value: 0 }, uFlick = { value: 1 };
  const b64 = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  const unzip = async s => new Response(new Blob([b64(s)]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const lib = {};

  /* ---------- 載入 ---------- */
  function unpack(buf) { // 還原 pack.js 壓縮的模型：回傳每個零件的頂點資料與旋轉中心
    const b = new Uint8Array(buf), hl = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + hl))); let o = 4 + hl;
    const planes = (n, by) => { const a = new Uint32Array(n); for (let s = 0; s < by; s++) { for (let i = 0; i < n; i++) a[i] |= b[o + i] << (8 * s); o += n; } return a; };
    return head.map(h => {
      const code = planes(h.i, 3), I = new Uint32Array(h.i); let hi = 0; for (let i = 0; i < h.i; i++) { I[i] = hi - code[i]; if (!code[i]) hi++; }
      const J = planes(h.j, 3); let q = 0; for (let i = 0; i < h.j; i++) { q += J[i] & 1 ? -((J[i] + 1) >> 1) : J[i] >> 1; J[i] = q; }
      const c = Array.from({ length: 7 }, () => { const a = planes(h.v, 2); let p = 0; for (let i = 0; i < h.v; i++) { p += a[i] & 1 ? -((a[i] + 1) >> 1) : a[i] >> 1; a[i] = p; } return a; });
      const P = new Float32Array(h.v * 3), U = new Float32Array(h.v * 2), N = new Float32Array(h.v * 3);
      for (let i = 0; i < h.v; i++) {
        for (let k = 0; k < 3; k++) P[i * 3 + k] = h.mn[k] + c[k][i] * h.sc; U[i * 2] = c[3][i] / h.ub; U[i * 2 + 1] = c[4][i] / h.ub;
        let x = c[5][i] / h.nb - 1, y = c[6][i] / h.nb - 1, z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
        const l = 1 / Math.hypot(x, y, z); N[i * 3] = x * l; N[i * 3 + 1] = y * l; N[i * 3 + 2] = z * l;
      }
      return { name: h.n, t: h.t, P, U, N, I, J, n: h.v };
    });
  }
  async function tex(s, srgb) {
    const blob = new Blob([b64(s)], { type: 'image/webp' }); let im;
    try { im = await createImageBitmap(blob); } catch (e) { im = await new Promise((ok, no) => { const q = new Image(); q.onload = () => ok(q); q.onerror = no; q.src = URL.createObjectURL(blob); }); }
    const t = new T3.Texture(im); t.flipY = false; t.anisotropy = 2; if (srgb) t.colorSpace = T3.SRGBColorSpace; t.needsUpdate = true; return t;
  }
  async function load(name, d) {
    const [buf, col, orm, nrm, ngt] = await Promise.all([unzip(d.glb), tex(d.col, 1), tex(d.orm), d.nrm && tex(d.nrm), d.ngt && tex(d.ngt, 1)]);
    lib[name] = { parts: unpack(buf), col, orm, nrm, ngt, mark: d.mark };
  }

  /* ---------- 合併零件，並標記每個頂點怎麼動 ---------- */
  const motion = (n, t) => { // [擺動幅度, 相位]；輪子的幅度 = 10 + 1/半徑
    if (n.startsWith('wheel')) return [10 + 1 / t[1], 0];
    if (n === 'legL') return [.55, 0]; if (n === 'legR') return [.55, Math.PI]; if (n === 'armL') return [.45, Math.PI]; if (n === 'armR') return [.16, 0];
    const m = /^([AB]?)leg([FH][LR])$/.exec(n); return m ? [.42, (m[1] === 'B' ? .9 : 0) + (m[2] === 'FL' || m[2] === 'HR' ? 0 : Math.PI)] : [0, 0];
  };
  function merged(name, only, mirror) {
    const ps = lib[name].parts.filter(p => !only || p.name === only), nv = ps.reduce((s, p) => s + p.n, 0), sum = k => ps.reduce((s, p) => s + p[k].length, 0), ix = n => nv > 65535 ? new Uint32Array(n) : new Uint16Array(n);
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), U = new Float32Array(nv * 2), V = new Float32Array(nv * 3), M = new Float32Array(nv * 2), I = ix(sum('I')), J = ix(sum('J')); let v = 0, k = 0, j = 0;
    for (const p of ps) {
      const t = only ? [0, 0, 0] : p.t, mv = motion(p.name, p.t);
      for (let i = 0; i < p.n; i++) for (let c = 0; c < 3; c++) { const s = mirror && c === 0 ? -1 : 1; P[(v + i) * 3 + c] = (p.P[i * 3 + c] + t[c]) * s; N[(v + i) * 3 + c] = p.N[i * 3 + c] * s; V[(v + i) * 3 + c] = t[c] * s; if (c < 2) { U[(v + i) * 2 + c] = p.U[i * 2 + c]; M[(v + i) * 2 + c] = mv[c]; } }
      const add = (to, at, from) => { for (let i = 0; i < from.length; i += 3) { to[at++] = from[i] + v; to[at++] = from[i + (mirror ? 2 : 1)] + v; to[at++] = from[i + (mirror ? 1 : 2)] + v; } return at; }; k = add(I, k, p.I); j = add(J, j, p.J);
      v += p.n;
    }
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(N, 3)); g.setAttribute('uv', new T3.BufferAttribute(U, 2)); g.setIndex(new T3.BufferAttribute(I, 1));
    if (ps.some(p => motion(p.name, p.t)[0])) { g.setAttribute('aPv', new T3.BufferAttribute(V, 3)); g.setAttribute('aMv', new T3.BufferAttribute(M, 2)); }
    g.userData.shadow = J; return g;
  }

  /* ---------- 材質：一般／瘋狂／鹽柱／燒焦 都在同一個材質裡切換 ---------- */
  const SKY = 'vec3 skyLight(vec3 n){ return max(vec3(0.), vec3(.581, .501, .467) + vec3(-.055, -.044, -.029) * n.x + vec3(.133, .221, .353) * n.y + vec3(.069, .055, .037) * n.z + vec3(-.029, -.001, .042) * n.y * n.y); }'; // 由 makeEnv 的天空擬合而來
  const mats = {};
  function material(name, moving) {
    if (mats[name]) return mats[name];
    const a = lib[name], m = new T3.MeshStandardMaterial({ map: a.col, normalMap: a.nrm || null, roughnessMap: a.orm, roughness: 1, metalness: 1, side: name === 'palm' ? T3.DoubleSide : T3.FrontSide });
    if (a.ngt) { m.emissive = new T3.Color('#ffffff'); m.emissiveMap = a.ngt; m.emissiveIntensity = 1; }
    const lum = (a.mark.lum || .2).toFixed(3), freq = /donkey|cart|chariot/.test(name) ? 2.6 : 1;
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uTime, uNight, uFlick });
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
        attribute vec4 iA; attribute vec3 iDye; varying vec4 vA; varying vec3 vDye; varying vec3 vO;
        ${moving ? `attribute vec3 aPv; attribute vec2 aMv;
        float actA(){ return aMv.x > 9. ? -iA.x * (aMv.x - 10.) : sin(iA.x * ${freq.toFixed(1)} + aMv.y) * aMv.x * iA.y; }
        vec3 actR(vec3 q, float a){ float c = cos(a), s = sin(a); return vec3(c*q.x - s*q.y, s*q.x + c*q.y, q.z); }` : ''}`)
        .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${moving ? 'float an = actA(); if (aMv.x != 0.) objectNormal = actR(objectNormal, an);' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>\nvA = iA; vDye = iDye; ${moving ? 'if (aMv.x != 0.) transformed = aPv + actR(transformed - aPv, an);' : ''} vO = transformed;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec4 vA; varying vec3 vDye; varying vec3 vO; uniform float uTime, uNight, uFlick; vec3 xEm = vec3(0.); ${SKY}
        float hsh(vec3 p){ return fract(sin(dot(floor(p), vec3(127.1, 311.7, 74.7))) * 43758.5453); }`)
        .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metalness * texelRoughness.b;
        { float dm = texelRoughness.r * step(.001, vDye.r + vDye.g + vDye.b), L = dot(diffuseColor.rgb, vec3(.30, .55, .15)); diffuseColor.rgb = mix(diffuseColor.rgb, vDye * min(L / ${lum}, 1.7) * .72, dm); }
        ${moving ? `if (vA.z > .5) {
          float L = dot(diffuseColor.rgb, vec3(.33));
          if (vA.z < 1.5) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.85, .10, .04), .48); xEm = vec3(.55, .05, .01) * (.55 + .45 * sin(uTime * 16. + vA.x)); }   // 瘋狂
          else if (vA.z < 2.5) { // 鹽柱：從腳到頭逐漸結晶
            float f = smoothstep(-.12, .05, vA.w * 2.6 - vO.y - .1 * hsh(vO * 9.)), cr = hsh(vO * 13.);
            diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.42, .43, .47), vec3(.92), smoothstep(.0, .40, L) * .65 + cr * .35), f); roughnessFactor = mix(roughnessFactor, .35 + .5 * cr, f); metalnessFactor *= 1. - f;
            xEm = vec3(.05, .055, .07) * (1. + uNight) * f + vec3(.9, .95, 1.) * step(.988, hsh(vO * 26. + floor(uTime * 5.))) * f + vec3(1.) * smoothstep(.10, .0, abs(vA.w * 2.6 - vO.y)) * .9; }
          else if (vA.z < 3.5) { float cr = hsh(vO * 8.); diffuseColor.rgb = diffuseColor.rgb * .10 + .012; metalnessFactor *= .3; roughnessFactor = .95; xEm = vec3(1., .28, .04) * step(.80, cr) * vA.w * (.7 + .3 * sin(uTime * 9. + cr * 40.)); }   // 燒焦
          else { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .97, .88), .25); xEm = vec3(.42, .38, .27) * (.35 + .65 * uNight); }                                                 // 義人微微發光
        }` : ''}`)
        .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance = xEm;\n${a.ngt ? 'if (uNight > .01) totalEmissiveRadiance += texture2D(emissiveMap, vEmissiveMapUv).rgb * vec3(1.05, .72, .46) * uNight * uFlick * .78;' : ''}`)
        .replace('#include <lights_fragment_maps>', `{ vec3 wn = normalize((vec4(geometryNormal, 0.) * viewMatrix).xyz), sk = skyLight(wn) * envMapIntensity; iblIrradiance += PI * sk;
          radiance += metalnessFactor > .05 || material.roughness < .3 ? getIBLRadiance(geometryViewDir, geometryNormal, material.roughness) : sk; }`); // 只有黃金等亮面才查反射圖
    };
    return mats[name] = m;
  }

  /* ---------- 大量相同物件 ---------- */
  const all = [];
  class Inst {
    constructor(geo, mat, cap, dynamic, shadow = true) {
      const m = this.mesh = new T3.InstancedMesh(geo, mat, cap); this.cap = cap; this.n = 0; m.frustumCulled = false; m.castShadow = shadow; m.receiveShadow = true;
      const b = this.buf = new T3.InstancedInterleavedBuffer(new Float32Array(cap * 23), 23, 1), at = (n, o) => new T3.InterleavedBufferAttribute(b, n, o); m.instanceMatrix = at(16, 0); geo.setAttribute('iA', at(4, 16)); geo.setAttribute('iDye', at(3, 20)); if (dynamic) b.setUsage(T3.DynamicDrawUsage); // 位置＋狀態＋染色放同一塊，每格只傳一次
      const J = geo.userData.shadow; if (J && shadow) { const l = this.low = new T3.BufferGeometry(); l.setAttribute('position', geo.attributes.position); l.setIndex(new T3.BufferAttribute(J, 1)); } this.geo = geo; all.push(this);
    }
    begin() { this.n = 0; }
    add(x, y, z, ang, s, phase = 0, amp = 1, mode = 0, w = 0, dye = null, sy = s, sx = s) {
      if (this.n >= this.cap) return; const i = this.n++, c = Math.cos(ang), q = -Math.sin(ang), e = this.buf.array, o = i * 23;
      e[o] = c * sx; e[o + 1] = 0; e[o + 2] = -q * sx; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = sy; e[o + 6] = 0; e[o + 7] = 0; e[o + 8] = q * s; e[o + 9] = 0; e[o + 10] = c * s; e[o + 11] = 0; e[o + 12] = x; e[o + 13] = y; e[o + 14] = z; e[o + 15] = 1;
      e[o + 16] = phase; e[o + 17] = amp; e[o + 18] = mode; e[o + 19] = w; e[o + 20] = dye ? dye.r : 0; e[o + 21] = dye ? dye.g : 0; e[o + 22] = dye ? dye.b : 0;
    }
    end() { const m = this.mesh; m.count = this.n; m.visible = this.n > 0; if (this.n) { const b = this.buf; b.clearUpdateRanges(); b.addUpdateRange(0, this.n * 23); b.needsUpdate = true; } }
  }

  /* ---------- 特效池：粒子、地面圖案、光柱 ---------- */
  const NOISE = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
    float fb(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*n(p); p = p*2.03+7.1; a *= .5; } return s; }`;
  // 特效版：查預先算好的雜訊圖（紅＝雲霧、綠＝單層雜訊），比逐像素計算省很多
  const uNoise = { value: null }, NTEX = 'uniform sampler2D uNoise; float n(vec2 p){ return texture2D(uNoise, p / 16.).g; } float fb(vec2 p){ return texture2D(uNoise, p / 8.).r; }';
  class Pool {
    constructor(base, cap, vs, fs, order, more = {}) {
      const g = new T3.InstancedBufferGeometry(); g.index = base.index; g.attributes = { ...base.attributes }; this.cap = cap; this.at = {};
      for (const k of ['iP', 'iC', 'iQ']) { const a = this.at[k] = new T3.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(T3.DynamicDrawUsage); g.setAttribute(k, a); }
      // 預乘透明度：同一個指令裡可以混用「發光」與「半透明」
      const m = new T3.ShaderMaterial({ uniforms: { uTime, uNight, uNoise, ...more.u }, transparent: true, depthWrite: false, depthTest: !more.top, side: T3.DoubleSide, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor,
        vertexShader: 'attribute vec4 iP, iC, iQ; varying vec2 u; varying vec4 c, q; uniform float uTime;' + vs, fragmentShader: 'varying vec2 u; varying vec4 c, q; uniform float uTime, uNight;' + NTEX + fs + '\n' });
      this.g = g; this.mesh = new T3.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; this.n = 0;
    }
    begin() { this.n = 0; }
    add(p0, p1, p2, p3, r, gg, b, a, q0 = 0, q1 = 0, q2 = 0, q3 = 0) {
      if (this.n >= this.cap) return; const o = this.n++ * 4, P = this.at.iP.array, C = this.at.iC.array, Q = this.at.iQ.array;
      P[o] = p0; P[o + 1] = p1; P[o + 2] = p2; P[o + 3] = p3; C[o] = r; C[o + 1] = gg; C[o + 2] = b; C[o + 3] = a; Q[o] = q0; Q[o + 1] = q1; Q[o + 2] = q2; Q[o + 3] = q3;
    }
    end() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) for (const k in this.at) { const a = this.at[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 4); a.needsUpdate = true; } }
  }
  const quad = new T3.PlaneGeometry(2, 2), flat = new T3.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), tube = new T3.CylinderGeometry(1, 1, 1, 28, 1, true).translate(0, .5, 0);
  const TONE = '\ngl_FragColor.rgb /= max(1., max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)));\n#include <colorspace_fragment>\n'; // 發光特效保持原色相，不會被沖成白色
  // iP = 位置, 大小；iC = 顏色, 透明度；iQ = 種類(0 光點 1 煙 2 火焰), 發光程度, 種子, 拉長
  const parts = new Pool(quad, 1100, `void main(){ u = uv; c = iC; q = iQ; vec4 e = viewMatrix * vec4(iP.xyz, 1.); vec2 s = position.xy * iP.w; if (q.x > 1.5) { s.y = (position.y * .5 + .42) * iP.w * 2.1; e.z += iP.w * .4; } else { float a = q.z * 6.28; s = vec2(cos(a)*s.x - sin(a)*s.y, sin(a)*s.x + cos(a)*s.y); } e.xy += s; gl_Position = projectionMatrix * e; }`,
    `void main(){ vec2 p = u * 2. - 1.; float r = length(p), a; vec3 k = c.rgb;
      if (q.x < .5) { a = pow(max(0., 1. - r), 1.6); k += pow(max(0., 1. - r * 1.9), 2.) * .8 * q.y; }
      else if (q.x < 1.5) { float f = fb(p * 1.6 + q.z * 17.); a = smoothstep(1., .25, r + (f - .5) * .9); k *= .72 + .55 * f; }
      else { float t = uTime + q.z * 9., w = n(vec2(u.x*4., u.y*3. - t*2.6)) * .6 + n(vec2(u.x*9., u.y*6. - t*4.2)) * .4, x = p.x + (w - .5) * .75 * u.y, d = mix(.62, .04, pow(u.y, .8));
        a = smoothstep(d, d*.25, abs(x)) * smoothstep(0., .12, u.y) * smoothstep(1., .35, u.y + w * .35); k = mix(vec3(1.,.20,.02), vec3(1.,.72,.2), a); k = mix(k, vec3(1.,.95,.75), smoothstep(.72, 1., a) * (1. - u.y)) * 1.5; }
      a *= c.a; gl_FragColor = vec4(k, 1.); ${TONE} gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - q.y)); }`, 5);
  // iP = x, z, 半徑, 高度；iQ = 種類, 進度/種子, 角度
  const decals = new Pool(flat, 260, `void main(){ u = uv; c = iC; q = iQ; float a = q.z; vec2 s = position.xz * iP.z; s = vec2(cos(a)*s.x - sin(a)*s.y, sin(a)*s.x + cos(a)*s.y); gl_Position = projectionMatrix * viewMatrix * vec4(iP.x + s.x, iP.w, iP.y + s.y, 1.); }`,
    `void main(){ vec2 p = u * 2. - 1.; float r = length(p), th = atan(p.y, p.x), a = 0., add = 1.; vec3 k = c.rgb; if (r > 1.) discard;
      if (q.x < .5) { a = smoothstep(1., .15, r + (fb(p * 3. + q.y * 13.) - .5) * .7); add = 0.; }                                         // 0 焦痕
      else if (q.x < 1.5) { float w = mix(.30, .08, q.y); a = smoothstep(w, 0., abs(r - (1. - w))) ; }                                       // 1 衝擊波
      else if (q.x < 2.5) { float t = uTime * .35; vec2 g = p * 3.2 + q.y * 9.; float f = fb(g + vec2(fb(g + t), fb(g - t)) * 1.4), e = smoothstep(1., .55, r + (fb(p * 4. + q.y * 5.) - .5) * .5);   // 2 熔岩
        k = mix(vec3(.10,.025,.01), vec3(1.6,.34,.03), smoothstep(.38,.55,f)); k = mix(k, vec3(2.2,1.35,.35), smoothstep(.55,.72,f)); k = mix(k * vec3(.35,.22,.2), k, c.r); a = e; add = .12; }
      else if (q.x < 3.5) { a = pow(1. - r, 1.9); }                                                                                          // 3 火光照地
      else if (q.x < 4.5) { a = smoothstep(.12, 0., abs(r - .82)) * .8 + pow(1. - r, 2.) * .35 + smoothstep(.75, 1., cos(th * 12. + uTime * 1.4)) * smoothstep(.95, .7, r) * smoothstep(.55, .7, r) * .5; }   // 4 義人光環
      else if (q.x < 5.5) { a = smoothstep(.035, .0, abs(r - .955)) * step(.0, sin(th * 24. - uTime * 6.)) + smoothstep(.4, 1., r) * .16; }                                        // 5 範圍圈
      else { float s = smoothstep(.03, 0., abs(r - .94)) + smoothstep(.02, 0., abs(r - .80)) * .7 + smoothstep(.10, 0., abs(r - .87)) * step(.4, sin(th * 20. + uTime * 1.2)) * .9; a = s + pow(1. - r, 1.2) * .55; }   // 6 神的視線
      a *= c.a; gl_FragColor = vec4(k, 1.); ${TONE} gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1. - add)); }`, 2);
  // iP = 底部 x, z, 底半徑, 頂半徑；iQ = 頂端 dx, 高, dz, 種類
  const beams = new Pool(tube, 16, `varying float f; void main(){ u = uv; c = iC; q = iQ; float t = position.y; vec3 b = vec3(iP.x, 0., iP.y) + vec3(q.x, q.y, q.z) * t; b.xz += position.xz * mix(iP.z, iP.w, t); vec4 e = viewMatrix * vec4(b, 1.); vec3 nn = normalize((viewMatrix * vec4(position.x, 0., position.z, 0.)).xyz); f = abs(dot(nn, normalize(-e.xyz))); gl_Position = projectionMatrix * e; }`,
    `varying float f; void main(){ float s = .75 + .5 * n(vec2(u.x * 26., u.y * 2. - uTime * 1.6)), a = pow(f, 1.5) * s * c.a; if (q.w < .5) a *= smoothstep(1., .1, u.y); else a *= mix(.6, 1., smoothstep(0., .3, u.y)) * smoothstep(1., .72, u.y); gl_FragColor = vec4(c.rgb, 1.); ${TONE} gl_FragColor = vec4(gl_FragColor.rgb * a, 0.); }`, 6);

  /* ---------- 文字層：每個字是一張小貼圖，全部一個指令畫完（座標是螢幕上的點） ---------- */
  const uView = { value: new T3.Vector2(1, 1) }, uAtlas = { value: null }, GL = [...'0123456789+-連殺義人得救殞落來不及了…瘋狂自爆！'], EXTRA = { warn: GL.length, spiral: GL.length + 1, arrow: GL.length + 2 }, adv = {}, COLS = 8;
  function makeAtlas() {
    const q = 96, rows = Math.ceil((GL.length + 3) / COLS), c = document.createElement('canvas'); c.width = COLS * q; c.height = rows * q; const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = x.lineCap = 'round';
    const cell = (i, f) => { x.save(); x.beginPath(); x.rect(i % COLS * q, Math.floor(i / COLS) * q, q, q); x.clip(); x.translate((i % COLS + .5) * q, (Math.floor(i / COLS) + .5) * q); x.beginPath(); f(); x.restore(); }; // 紅＝字身、綠＝描邊
    const word = (s, w) => () => { x.lineWidth = w; x.strokeStyle = '#0f0'; x.strokeText(s, 0, 4); x.fillStyle = '#f00'; x.fillText(s, 0, 4); };
    x.font = '900 64px "PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; GL.forEach((s, i) => { adv[s] = x.measureText(s).width / 64; cell(i, word(s, 15)); }); cell(EXTRA.warn, word('!', 21));
    cell(EXTRA.spiral, () => { for (let i = 0; i <= 60; i++) { const a = i / 60 * 11, r = 32 * i / 60; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.strokeStyle = '#0f0'; x.lineWidth = 24; x.stroke(); x.strokeStyle = '#f00'; x.lineWidth = 12; x.stroke(); });
    cell(EXTRA.arrow, () => { for (const [a, b] of [[0, 34], [-29, -2], [-12, -2], [-12, -34], [12, -34], [12, -2], [29, -2]]) x.lineTo(a, b); x.closePath(); x.strokeStyle = '#0f0'; x.lineWidth = 12; x.stroke(); x.fillStyle = '#f00'; x.fill(); });
    const t = new T3.CanvasTexture(c); t.flipY = false; uAtlas.value = t; uGrid.value.set(COLS, rows);
  }
  const uGrid = { value: new T3.Vector2(1, 1) };
  // iP = 畫面 x, y, 字級, 種類(0 描邊 1 字身 2 倒數圈)；iC = 顏色, 透明度；iQ = 第幾格, 旋轉或進度
  const tags = new Pool(quad, 1400, `uniform vec2 uView, uGrid; varying float k; void main(){ k = iP.w; c = iC; q = iQ; u = k > 1.5 ? position.xy : (vec2(mod(iQ.x, uGrid.x), floor(iQ.x / uGrid.x)) + vec2(position.x, -position.y) * .5 + .5) / uGrid; float a = k > 1.5 ? 0. : -iQ.y; vec2 p = position.xy * iP.z * (k > 1.5 ? 1. : .75); p = vec2(cos(a)*p.x - sin(a)*p.y, sin(a)*p.x + cos(a)*p.y);
      gl_Position = vec4(iP.x / uView.x * 2. - 1. + p.x * 2. / uView.x, 1. - iP.y / uView.y * 2. + p.y * 2. / uView.y, 0., 1.); }`,
    `uniform sampler2D uAtlas; varying float k; void main(){ float a; vec3 col = c.rgb;
      if (k > 1.5) { float r = length(u), w = fwidth(r), t = fract(atan(u.x, u.y) / 6.28319 + 1.), arc = smoothstep(.22 + w, .22 - w, abs(r - .54)) * step(t, q.y); a = max(smoothstep(1., 1. - 2. * w, r) * .72, arc); col = mix(vec3(.118, .071, .047), col, arc); }
      else { vec2 s = texture2D(uAtlas, u).rg; a = k < .5 ? max(s.r, s.g) : s.r; } a *= c.a; gl_FragColor = vec4(col * a, a); }`, 9, { top: true, u: { uView, uGrid, uAtlas } });
  const rgb = {}, hex = h => rgb[h] || (rgb[h] = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255));
  function glyph(i, x, y, size, fill, line, a = 1, rot = 0) { const f = hex(fill), l = hex(line); tags.add(x, y, size, 0, l[0], l[1], l[2], a, i, rot); tags.add(x, y, size, 1, f[0], f[1], f[2], a, i, rot); }
  Object.assign(glyph, EXTRA);
  const width = (s, size) => { let w = 0; for (const c of s) w += adv[c] === undefined ? .3 : adv[c]; return w * size; };
  function text(s, x, y, size, fill, line, a = 1) { // 置中；先畫整句的描邊，再畫字身
    const w = width(s, size), f = hex(fill), l = hex(line); x = Math.max(w / 2 + 4, Math.min(view.w - w / 2 - 4, x));
    for (let k = 0; k < 2; k++) { let p = x - w / 2; const c = k ? f : l; for (const g of s) { const i = GL.indexOf(g), v = (adv[g] === undefined ? .3 : adv[g]) * size; if (i >= 0) tags.add(p + v / 2, y, size, k, c[0], c[1], c[2], a, i, 0); p += v; } }
  }
  const ringTag = (x, y, r, color, k) => { const c = hex(color); tags.add(x, y, r, 2, c[0], c[1], c[2], 1, 0, k); };
  // 全畫面的白光與紅色警示邊框
  const uVeil = { value: new T3.Vector4() }, uRed = { value: 0 }, veil = new T3.Mesh(quad, new T3.ShaderMaterial({ uniforms: { uVeil, uRed }, transparent: true, depthWrite: false, depthTest: false, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 u; void main(){ u = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 u; uniform vec4 uVeil; uniform float uRed; void main(){ float r = smoothstep(.45, 1.3, length(u)) * uRed; gl_FragColor = vec4(uVeil.rgb * uVeil.a + vec3(.78, 0., 0.) * r, uVeil.a + r); }' }));
  veil.frustumCulled = false; veil.renderOrder = 8; veil.visible = false; const setVeil = (r, g, b, a, red) => { uVeil.value.set(r, g, b, a); uRed.value = red; veil.visible = a > .003 || red > .003; };
  // 影子邊緣：固定四點柔化，取代原本每個像素要算五次三角函數的版本
  const SH = 'shadowmap_pars_fragment', sh0 = T3.ShaderChunk[SH]; T3.ShaderChunk[SH] = sh0.replace(/float phi = interleavedGradientNoise[\s\S]*?\) \* 0\.2;/, 'vec2 o1 = vec2(.33, .78) * radius, o2 = vec2(.78, -.33) * radius; shadow = (texture(shadowMap, vec3(shadowCoord.xy + o1, shadowCoord.z)) + texture(shadowMap, vec3(shadowCoord.xy - o1, shadowCoord.z)) + texture(shadowMap, vec3(shadowCoord.xy + o2, shadowCoord.z)) + texture(shadowMap, vec3(shadowCoord.xy - o2, shadowCoord.z))) * .25;'); if (T3.ShaderChunk[SH] === sh0) console.warn('影子簡化沒有套用');

  /* ---------- 場景、鏡頭、光線 ---------- */
  let R, scene, cam, sun, hemi, noiseRT; const herd = {}, single = {};
  const PITCH = 52 * Math.PI / 180, FOV = 22, dirV = new T3.Vector3(0, Math.sin(PITCH), Math.cos(PITCH)), view = { w: 1, h: 1, d: 100, cz: 0, W: 38, H: 80 };
  function init(canvas) {
    R = new T3.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false }); R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFShadowMap; R.shadowMap.autoUpdate = false; R.toneMapping = T3.ACESFilmicToneMapping; R.info.autoReset = true;
    scene = new T3.Scene(); scene.background = new T3.Color('#b98a58'); cam = new T3.PerspectiveCamera(FOV, 1, 10, 400);
    sun = new T3.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.radius = 1.7; sun.shadow.normalBias = .05; sun.shadow.bias = -.0004; hemi = new T3.HemisphereLight('#fff', '#a87', 1); scene.add(sun, sun.target, hemi);
    makeAtlas(); makeEnv(); canvas.addEventListener('webglcontextlost', e => e.preventDefault()); canvas.addEventListener('webglcontextrestored', () => setTimeout(() => { makeEnv(); if (lastCity) setCity(...lastCity); setRes(); }, 0)); // 手機切到別的 App 再回來，畫面資料可能被系統清掉：自動重建
    scene.add(decals.mesh, parts.mesh, beams.mesh, tags.mesh, veil);
    const draw = R.shadowMap.render; R.shadowMap.render = function (...a) { const on = all.filter(i => i.low); for (const i of on) i.mesh.geometry = i.low; draw.apply(this, a); for (const i of on) i.mesh.geometry = i.geo; }; // 只在畫影子時換成精簡模型
  }
  function makeEnv() { // 開場時先算好：特效用的雜訊圖、一張很小的天空反射（給黃金與水面用）
    if (uNoise.value) noiseRT.dispose(); const rt = noiseRT = new T3.WebGLRenderTarget(256, 256, { generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter, wrapS: T3.RepeatWrapping, wrapT: T3.RepeatWrapping, depthBuffer: false });
    const nm = new T3.ShaderMaterial({ depthTest: false, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 u; float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
      float t(vec2 p, float P){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec2 a = mod(i, P), b = mod(i + 1., P); return mix(mix(h(a),h(vec2(b.x,a.y)),f.x), mix(h(vec2(a.x,b.y)),h(b),f.x), f.y); }
      void main(){ float s = 0., a = .5, P = 8.; for (int i = 0; i < 4; i++) { s += a * t(u * P + float(i) * 3., P); a *= .5; P *= 2.; } gl_FragColor = vec4(s, t(u * 16., 16.), 0., 1.); }` });
    const ns = new T3.Scene(), no = new T3.Mesh(quad, nm); no.frustumCulled = false; ns.add(no); const tm = R.toneMapping; R.toneMapping = 0; R.setRenderTarget(rt); R.render(ns, new T3.Camera()); R.setRenderTarget(null); R.toneMapping = tm; nm.dispose(); uNoise.value = rt.texture;
    const s = new T3.Scene(), g = new T3.SphereGeometry(20, 24, 16), m = new T3.ShaderMaterial({ side: T3.BackSide, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec3 p; void main(){ vec3 d = normalize(p); vec3 k = d.y > 0. ? mix(vec3(1.,.80,.58), vec3(.34,.50,.82), pow(d.y,.6)) : vec3(.42,.28,.16); k += vec3(3.4,2.7,1.8) * pow(max(dot(d, normalize(vec3(-.4,.7,.5))), 0.), 24.); gl_FragColor = vec4(k, 1.); }' });
    s.add(new T3.Mesh(g, m)); const pm = new T3.PMREMGenerator(R); scene.environment = pm.fromScene(s, .03).texture; pm.dispose(); g.dispose(); m.dispose();
  }
  // 讓整張地圖剛好塞滿畫面：用二分法找鏡頭距離
  const tmp = new T3.Vector3();
  function place(d, cz, W) { cam.position.set(W / 2, 0, cz).addScaledVector(dirV, d); cam.lookAt(W / 2, 0, cz); cam.updateMatrixWorld(); }
  const ndc = (x, z, y = 0) => tmp.set(x, y, z).project(cam);
  function fit(W, H, aspect, top = 2.2, side = .9, bottom = 1.2) {
    cam.aspect = aspect; cam.updateProjectionMatrix(); let dw, dh, cz = H / 2;
    const center = d => { let a = -H, b = 2 * H; for (let i = 0; i < 22; i++) { cz = (a + b) / 2; place(d, cz, W); const s = ndc(W / 2, -top).y + ndc(W / 2, H + bottom).y; if (s > 0) b = cz; else a = cz; } return cz; };
    const solve = ok => { let a = 20, b = 380; for (let i = 0; i < 20; i++) { const d = (a + b) / 2; center(d); if (ok()) b = d; else a = d; } return b; };
    dw = solve(() => Math.abs(ndc(-side, H + bottom).x) < 1); dh = solve(() => ndc(W / 2, -top).y < 1); return { dw, dh };
  }
  function chooseSize(w, h) {
    const a = w / h, W = a < 1 ? 30 : 46; let H = 96; for (; H > 36; H -= 2) { const f = fit(W, H, a, 2.2, W < 40 ? -.4 : .9); if (f.dh <= f.dw * 1.005) break; } return { W, H }; // 固定直向：寬度不變，螢幕越長城市越長
  }
  function resize(w, h) {
    view.w = w; view.h = h; const f = fit(view.W, view.H, w / h, 2.2, view.W < 40 ? -.4 : .9); view.d = Math.max(f.dw, f.dh); uView.value.set(w, h); // 重新置中
    let a = -view.H, b = 2 * view.H; for (let i = 0; i < 22; i++) { view.cz = (a + b) / 2; place(view.d, view.cz, view.W); if (ndc(view.W / 2, -2.2).y + ndc(view.W / 2, view.H + 1.2).y > 0) b = view.cz; else a = view.cz; }
    cam.near = view.d * .4; cam.far = view.d * 2; cam.updateProjectionMatrix(); setRes();
    const c = sun.shadow.camera, r = Math.hypot(view.W, view.H) / 2 + 3; c.left = c.bottom = -r; c.right = c.top = r; c.near = 1; c.far = r * 3.4; c.updateProjectionMatrix();
  }
  const ray = new T3.Raycaster(), plane = new T3.Plane(new T3.Vector3(0, 1, 0), -.9), hit = new T3.Vector3(), v2 = new T3.Vector2();
  // 螢幕座標 → 城市座標。以「人的腰部高度」為準，點身體就等於點到這個人
  function pick(px, py) { v2.set(px / view.w * 2 - 1, 1 - py / view.h * 2); ray.setFromCamera(v2, cam); return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null; }
  function project(x, y, z) { const p = ndc(x, z, y); return { x: (p.x + 1) / 2 * view.w, y: (1 - p.y) / 2 * view.h }; }

  /* ---------- 日夜變化：日出 → 正午 → 黃昏 → 夜晚 ---------- */
  const C = h => new T3.Color(h);
  const DAY = [ // 時間, 太陽方位(度，90=東 -90=西), 高度(度), 太陽色, 強度, 天空色, 地面反光色, 環境強度, 反射強度, 夜晚程度
    [.00, 82, 19, C('#ffad8c'), 3.3, C('#b4c0f6'), C('#c99a94'), 1.45, .55, .18],
    [.08, 74, 27, C('#ffcaa4'), 3.7, C('#b8c8f8'), C('#c99c86'), 1.22, .6, .0],
    [.22, 50, 44, C('#ffe2ba'), 3.6, C('#b4cdf6'), C('#bd905c'), .92, .6, 0],
    [.42, 8, 66, C('#fff1da'), 3.5, C('#b4d0f2'), C('#b98a54'), .78, .65, 0],
    [.60, -42, 42, C('#ffd89c'), 3.7, C('#b6c2e6'), C('#bd864e'), .86, .6, 0],
    [.74, -72, 25, C('#ff9a48'), 3.8, C('#b295d2'), C('#c4703e'), .92, .55, .15],
    [.82, -84, 14, C('#ff6a3a'), 2.2, C('#9a82c8'), C('#a85f58'), .95, .5, .6],
    [.875, -88, 12, C('#e0486a'), .0, C('#6a66b4'), C('#5e4868'), .95, .42, .95],
    [.876, 62, 40, C('#9cb6ff'), .0, C('#6a66b4'), C('#5e4868'), .95, .42, .95],
    [.94, 55, 50, C('#8fb0ff'), 2.1, C('#4f6cd0'), C('#33386a'), 1.25, .45, 1],
    [1.0, 48, 56, C('#8fb0ff'), 2.2, C('#4b68cc'), C('#303566'), 1.25, .45, 1],
  ];
  const cA = new T3.Color(), cB = new T3.Color(); let dayK = 0;
  function setDay(k, loop) { // loop：日夜不斷輪替時，讓月落與日出平順銜接
    dayK = k; let i = 0; while (i < DAY.length - 2 && k > DAY[i + 1][0]) i++; const a = DAY[i], b = DAY[i + 1], t = Math.min(1, Math.max(0, (k - a[0]) / (b[0] - a[0]))), L = j => a[j] + (b[j] - a[j]) * t;
    const az = L(1) * Math.PI / 180, el = L(2) * Math.PI / 180, r = Math.hypot(view.W, view.H) / 2 + 3; sun.target.position.set(view.W / 2, 0, view.H / 2); sun.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el) * .75 + .12).normalize().multiplyScalar(r * 1.7).add(sun.target.position);
    sun.color.copy(cA.copy(a[3]).lerp(b[3], t)); sun.intensity = L(4); hemi.color.copy(cA.copy(a[5]).lerp(b[5], t)); hemi.groundColor.copy(cB.copy(a[6]).lerp(b[6], t)); hemi.intensity = L(7) * 1.25; scene.environmentIntensity = L(8) * .5; uNight.value = L(9);
    if (loop) { if (k > .95) { const q = (k - .95) / .05, z = DAY[0]; sun.intensity *= 1 - q; hemi.color.lerp(z[5], q); hemi.groundColor.lerp(z[6], q); uNight.value += (z[9] - uNight.value) * q; } else if (k < .04) sun.intensity *= k / .04; }
  }

  /* ---------- 地面：開場時一次畫成貼圖 ---------- */
  let ground;
  function makeGround(rect, roads, foot, q) { // rect=[x0,z0,x1,z1]；roads=[垂直?,中心,半寬]；foot=建築佔地 [cx,cz,hx,hz]
    const [x0, z0, x1, z1] = rect, sx = x1 - x0, sz = z1 - z0, big = Math.max(sx, sz), max = q > 1 ? 2048 : 1536, rw = Math.round(max * sx / big), rh = Math.round(max * sz / big);
    const pre = NOISE + `uniform vec3 rd[8]; uniform vec4 ft[48]; uniform vec4 B; uniform vec4 M; varying vec2 u;
      vec3 road(vec2 p){ float m = 0., rut = 0., wk = 0.; for(int i=0;i<8;i++){ vec3 r = rd[i]; if(r.z <= 0.) continue; float c0 = (r.x > .5 ? p.x : p.y) - r.y, d = abs(c0) + (fb(p*1.1)-.5)*.5; m = max(m, smoothstep(r.z+.18, r.z-.18, d)); wk = max(wk, smoothstep(r.z+1.55, r.z+1.25, d));
          float w = (n((r.x > .5 ? p.yy : p.xx)*.35)-.5)*.22; for(int k=0;k<4;k++){ float c = (k<2?-1.:1.)*(r.z*.48) + (mod(float(k),2.)-.5)*1.05 + w; rut = max(rut, smoothstep(.13,.02,abs(c0-c))); } } return vec3(m, rut*m, wk); }
      float peb(vec2 p, float s){ vec2 i = floor(p*s), f = fract(p*s), c = vec2(h(i+3.), h(i+9.))*.6+.2; float r = h(i+5.); return r > .84 ? smoothstep(.17*r, .10*r, length((f-c)*vec2(1.,1.25))) : 0.; }
      float slab(vec2 p, float s){ vec2 q = p*s; float row = floor(q.y); q.x += mod(row,2.)*.5; vec2 f = fract(q); float e = min(min(f.x,1.-f.x)*1.0, min(f.y,1.-f.y)); return smoothstep(.02,.10,e + (n(p*5.)-.5)*.05); }
      float height(vec2 p){ vec3 r = road(p); float wk = r.z*(1.-r.x); return fb(p*1.3)*.8*(1.-wk*.7) + fb(p*7.)*.2 + n(p*30.)*.05 - r.x*.32 - r.y*.26 + peb(p,2.4)*.24*(1.-wk) + wk*slab(p,1.15)*.30; }`;
    const pass = (body, srgb) => {
      const rt = new T3.WebGLRenderTarget(rw, rh, { generateMipmaps: true, minFilter: T3.LinearMipmapLinearFilter, depthBuffer: false }); if (srgb) rt.texture.colorSpace = T3.SRGBColorSpace; rt.texture.anisotropy = 2;
      const arr = (n, a, V) => Array.from({ length: n }, (_, i) => a[i] ? new V(...a[i]) : new V());
      const m = new T3.ShaderMaterial({ depthTest: false, toneMapped: false, uniforms: { rd: { value: arr(8, roads, T3.Vector3) }, ft: { value: arr(48, foot, T3.Vector4) }, B: { value: new T3.Vector4(x0, z0, sx, sz) }, M: { value: new T3.Vector4(view.W, view.H, 0, 0) } }, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: pre + body });
      const s = new T3.Scene(), o = new T3.Mesh(quad, m); o.frustumCulled = false; s.add(o); const old = R.toneMapping; R.toneMapping = 0; R.setRenderTarget(rt); R.render(s, new T3.Camera()); R.setRenderTarget(null); R.toneMapping = old; m.dispose(); return rt;
    };
    const P = 'vec2 p = vec2(B.x + u.x*B.z, B.y + (1.-u.y)*B.w);';
    const col = pass(`void main(){ ${P} vec3 r = road(p); float a = fb(p*.32), b = fb(p*2.2), g = n(p*40.), wk = r.z*(1.-r.x), inn = smoothstep(-1.5,1.5,min(min(p.x,M.x-p.x),min(p.y,M.y-p.y)));
      vec3 sand = mix(vec3(.47,.275,.125), vec3(.62,.405,.205), smoothstep(.3,.7,a)); sand = mix(sand, vec3(.42,.255,.125), smoothstep(.55,.8,b)*.4); sand = mix(sand*vec3(1.05,1.02,.98), sand*.94, inn);
      vec3 rc = mix(vec3(.37,.21,.095), vec3(.48,.295,.145), smoothstep(.3,.7,b)), pv = mix(vec3(.52,.365,.215), vec3(.66,.49,.305), h(floor(vec2(p.x*1.15 + mod(floor(p.y*1.15),2.)*.5, p.y*1.15)))) * (.62 + .38*slab(p,1.15));
      vec3 c = mix(sand, pv, wk*.85); c = mix(c, rc, r.x*.92); c = mix(c, vec3(.27,.155,.075), r.y*.42); c *= .90 + .2*g; float pb = peb(p,2.4)*(1.-wk); c = mix(c, mix(vec3(.46,.34,.22), vec3(.78,.64,.46), h(floor(p*2.4))), pb*.8);
      float ao = 1.; for(int i=0;i<48;i++){ vec4 f = ft[i]; if(f.z <= 0.) continue; vec2 d = abs(p - f.xy) - f.zw; float q = length(max(d,0.)) + min(max(d.x,d.y),0.); ao *= mix(.42, 1., smoothstep(-.3, 1.5, q)); } c *= mix(vec3(ao*.9,ao*.86,ao*.84), vec3(1.), ao); gl_FragColor = vec4(c, 1.); }`, 1);
    const nrm = pass(`void main(){ ${P} float e = B.z/${rw}.; float a = height(p), x = height(p+vec2(e,0.)), y = height(p+vec2(0.,e)); gl_FragColor = vec4(normalize(vec3((a-x)*1.9, (y-a)*1.9, e*8.))*.5+.5, 1.); }`);
    if (ground) { scene.remove(ground); ground.userData.rt.forEach(r => r.dispose()); ground.material.dispose(); ground.geometry.dispose(); }
    ground = new T3.Mesh(new T3.PlaneGeometry(sx, sz).rotateX(-Math.PI / 2), groundMat(col.texture, nrm.texture)); ground.renderOrder = 1; // 最後畫地面：被房子和人蓋住的部分就不用算
    ground.userData.rt = [col, nrm]; ground.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2); ground.receiveShadow = true; scene.add(ground);
  }
  function groundMat(map, normalMap) {
    const m = new T3.MeshLambertMaterial({ map, normalMap }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SKY).replace('#include <lights_fragment_maps>', 'iblIrradiance += PI * envMapIntensity * skyLight(normalize((vec4(geometryNormal, 0.) * viewMatrix).xyz));'); }; return m;
  }
  // 畫面看得到的地面範圍
  function visibleRect() { const pts = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => { v2.set(a * 2 - 1, 1 - b * 2); ray.setFromCamera(v2, cam); const o = ray.ray, t = -o.origin.y / o.direction.y; return [o.origin.x + o.direction.x * t, o.origin.z + o.direction.z * t]; }); const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]); return [Math.min(...xs) - 2, Math.min(...zs) - 2, Math.max(...xs) + 2, Math.max(...zs) + 2]; }

  /* ---------- 城市（不會動的東西） ---------- */
  const statics = {}, geoCache = {};
  let lastCity = null;
  function setCity(list, rect, roads, foot) { lastCity = [list, rect, roads, foot]; // list: {name, part, mirror, x, z, r, s, sx, dye}
    for (const k in statics) statics[k].begin();
    for (const o of list) {
      const key = o.name + (o.part || '') + (o.mirror ? '~' : '');
      if (!statics[key]) { const s = statics[key] = new Inst(merged(o.name, o.part, o.mirror), material(o.name, false), 48, false); scene.add(s.mesh); }
      statics[key].add(o.x, o.y || 0, o.z, o.r || 0, o.s, 0, 0, 0, 0, o.dye || null, o.sy || o.s, o.sx || o.s);
    }
    for (const k in statics) statics[k].end();
    if (!water) { water = new Inst(new T3.ShapeGeometry(new T3.Shape(lib.pond.mark.water.map(p => new T3.Vector2(p[0], p[1])))).rotateX(-Math.PI / 2), waterMat(), 4, false, false); scene.add(water.mesh); }
    water.begin(); for (const o of list) if (o.name === 'pond') water.add(o.x, .035 * o.s, o.z, o.r || 0, o.s); water.end();
    makeGround(rect, roads, foot, tier); R.shadowMap.needsUpdate = true;
  }
  let water;
  function waterMat() {
    const m = new T3.MeshStandardMaterial({ color: '#0d5a62', roughness: .1, metalness: .25, transparent: true, opacity: .9 });
    m.onBeforeCompile = s => { s.uniforms.uTime = uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nwp = (instanceMatrix * vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 wp; uniform float uTime;').replace('#include <normal_fragment_maps>', 'vec2 w = wp.xz * 1.3; float t = uTime; vec3 nn = vec3(sin(w.x*3.1+t*1.1)+sin(w.x*1.7+w.y*4.3-t*.9)+.6*sin(w.y*9.+w.x*6.+t*1.7), 12., sin(w.y*3.7-t*1.2)+sin(w.y*2.1+w.x*3.9+t)+.6*sin(w.x*8.-w.y*5.-t*1.5)); normal = normalize((viewMatrix * vec4(normalize(nn), 0.)).xyz);'); };
    return m;
  }

  /* ---------- 會動的東西 ---------- */
  function setup() {
    for (const [n, cap] of [['rich_man', 90], ['rich_woman', 90], ['commoner', 130], ['jar_woman', 130], ['righteous', 6], ['donkey', 40], ['cart', 40], ['warchariot', 30], ['chariot', 24]]) { const h = herd[n] = new Inst(merged(n), material(n, true), cap, true); scene.add(h.mesh); }
    // 小幽靈、鹽結晶：用程式直接產生的簡單模型
    const pr = [[0, 1.02], [.20, .98], [.36, .84], [.42, .62], [.41, .40], [.46, .16], [.50, .02], [.36, .10], [.0, .12]].map(p => new T3.Vector2(...p)).reverse(), gs = [new T3.LatheGeometry(pr, 12)]; for (const s of [-1, 1]) gs.push(new T3.SphereGeometry(.075, 8, 6).scale(1, 1.4, .6).translate(s * .15, .68, .37));
    herd.soul = new Inst(join(gs, ['#ffffff', '#2a2030', '#2a2030']), new T3.MeshLambertMaterial({ vertexColors: true, emissive: '#8a90a8', emissiveIntensity: .55 }), 70, true, false); scene.add(herd.soul.mesh);
    const cg = []; for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .22 + .30 * Math.sqrt(i / 9), s = .10 + .13 * ((i * 37 % 10) / 10); const b = new T3.BoxGeometry(s, s, s); b.rotateY(i * 1.3).rotateX(.5 * Math.sin(i * 5)).rotateZ(.5 * Math.cos(i * 3)); cg.push(b.translate(Math.cos(a) * r, s * .35, Math.sin(a) * r)); }
    herd.crystal = new Inst(join(cg, []), new T3.MeshStandardMaterial({ color: '#f4f6fa', roughness: .28, metalness: 0, emissive: '#8f98a8', emissiveIntensity: .18 }), 140, true, false); scene.add(herd.crystal.mesh);
    for (const n of ['angel', 'eye']) single[n] = [];
  }
  function join(gs, cols) { // 合併簡單幾何
    let nv = 0, ni = 0; gs.forEach(g => { nv += g.attributes.position.count; ni += g.index.count; }); const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), K = new Float32Array(nv * 3), I = new Uint16Array(ni); let v = 0, k = 0;
    gs.forEach((g, j) => { P.set(g.attributes.position.array, v * 3); N.set(g.attributes.normal.array, v * 3); const c = new T3.Color(cols[j] || '#fff'); for (let i = 0; i < g.attributes.position.count; i++) { K[(v + i) * 3] = c.r; K[(v + i) * 3 + 1] = c.g; K[(v + i) * 3 + 2] = c.b; } for (let i = 0; i < g.index.count; i++) I[k++] = g.index.array[i] + v; v += g.attributes.position.count; });
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', new T3.BufferAttribute(N, 3)); g.setAttribute('color', new T3.BufferAttribute(K, 3)); g.setIndex(new T3.BufferAttribute(I, 1)); return g;
  }
  function solo(name, i) { // 天使、神之眼：數量少，用一般物件
    const a = single[name]; if (!a[i]) {
      const o = a[i] = new T3.Group(), d = lib[name], m = mats['solo_' + name] ||= new T3.MeshStandardMaterial({ map: d.col, roughnessMap: d.orm, metalnessMap: d.orm, roughness: 1, metalness: 1, emissive: '#fff', emissiveMap: d.col, emissiveIntensity: .25 }); o.part = {};
      for (const p of d.parts) { const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.BufferAttribute(p.P, 3)); g.setAttribute('normal', new T3.BufferAttribute(p.N, 3)); g.setAttribute('uv', new T3.BufferAttribute(p.U, 2)); g.setIndex(new T3.BufferAttribute(p.I, 1)); const q = new T3.Mesh(g, m); q.position.fromArray(p.t); q.castShadow = name === 'angel'; o.add(o.part[p.name] = q); }
      scene.add(o);
    } a[i].visible = true; return a[i];
  }

  /* ---------- 畫質自動調整 ----------
     目標是每秒 60 張。連續三秒不到 52 張（或兩秒不到 40 張）就降一級；降級後不會因為「沒變快」就升回去（人越多本來就越慢）。
     手機從中間那級開始，確認夠順才往上。只有在開始新的一局時，才會試著升一級，玩到一半不會忽然卡一下。
     手機若開低電量模式，瀏覽器只給每秒 30 張：降到最低、又從沒看過超過 34 張時，才判定是這種情況，並恢復畫質。 */
  const phone = matchMedia('(pointer: coarse)').matches, TOP = phone ? 2 : 3, KEY = 'disaster3d_quality';
  const TIER = [{ dpr: 1.25, sh: 1024, every: 2, fx: .5 }, { dpr: 1.7, sh: 1024, every: 1, fx: .8 }, { dpr: 2, sh: 1536, every: 1, fx: 1 }, { dpr: 2, sh: 2048, every: 1, fx: 1 }];
  let tier = phone ? 1 : TOP, fN = 0, fT = 0, good = 0, bad = 0, tries = 0, rest = 0, peak = 0, lock30 = false, frame = 0, fps = 0;
  try { const t = localStorage.getItem(KEY); if (t !== null) tier = Math.max(0, Math.min(TOP, +t)); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, tier); } catch (e) {} };
  function setRes() { const t = TIER[tier]; R.setPixelRatio(Math.min(window.devicePixelRatio || 1, t.dpr)); R.setSize(view.w, view.h, false); if (sun.shadow.mapSize.x !== t.sh) { sun.shadow.mapSize.set(t.sh, t.sh); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } } R.shadowMap.needsUpdate = true; }
  function setTier(v) { tier = v; good = bad = 0; rest = 2; setRes(); save(); }
  function watch(now, active) { // 每一格都呼叫；active：正在玩（選單與暫停只觀察螢幕更新率）
    fN++; if (!fT) { fT = now; fN = 0; return; } const el = now - fT; if (el < 1000) return; const v = fN * 1000 / el; fN = 0; fT = now; if (el > 2500 || document.hidden) return; fps = Math.round(v); peak = Math.max(peak, v); if (peak > 34) lock30 = false;
    if (!active || rest-- > 0) return; const goal = lock30 ? 30 : 60;
    if (v < goal * .87) { good = 0; if (++bad >= (v < goal * .67 ? 2 : 3)) { if (tier > 0) setTier(tier - 1); else if (!lock30 && peak <= 34 && v > 28) { lock30 = true; setTier(TOP); } bad = 0; } }
    else { bad = 0; if (v > goal * .96) good++; }
  }

  function render(t, shake) {
    uTime.value = t % 1000; uFlick.value = .92 + .08 * Math.sin(t * 9.1) * Math.sin(t * 5.3); frame++;
    place(view.d, view.cz, view.W); if (shake > 0) { cam.position.x += (Math.random() - .5) * shake; cam.position.z += (Math.random() - .5) * shake; cam.updateMatrixWorld(); }
    if (frame % TIER[tier].every === 0) R.shadowMap.needsUpdate = true; R.render(scene, cam);
  }
  return { init, load, setup, lib, herd, single, solo, parts, decals, beams, chooseSize, resize, pick, project, setDay, setCity, visibleRect, render, watch, view, color: C,
    get info() { return { tier, top: TOP, fps, calls: R.info.render.calls, tris: R.info.render.triangles, dpr: R.getPixelRatio() }; }, get night() { return uNight.value; }, get fx() { return TIER[tier].fx; }, get renderer() { return R; }, get scene() { return scene; }, get cam() { return cam; }, resetWatch() { fT = 0; bad = 0; if (good >= 20 && tier < TOP && tries < 3) { tries++; setTier(tier + 1); } }, set tier(v) { tier = v; setRes(); }, tags, text, glyph, ringTag, setVeil };
})();
