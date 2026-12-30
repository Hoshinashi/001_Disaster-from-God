// 把 3D 引擎、模型、程式合併成單一 HTML（雙擊就能開）。執行：node 3d/build.js（需要 three 與 esbuild，可用 NODE_PATH 指定位置）
const fs = require('fs'), path = require('path'), D = __dirname, R = p => fs.readFileSync(path.join(D, p));
const esbuild = require('esbuild'), nm = process.env.NODE_PATH;
const vendor = esbuild.buildSync({ entryPoints: [path.join(D, 'src/vendor.js')], bundle: true, minify: true, write: false, format: 'iife', nodePaths: nm ? [nm] : [], legalComments: 'inline' }).outputFiles[0].text;
// 模型壓縮：座標與貼圖座標量化、改存「和前一點的差」，再 gzip。網頁端（kit.js 的 unpack）反向還原
const zlib = require('zlib');
function pack(p) {
  const b = R(p), jl = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl), head = [], chunks = [];
  const read = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], o = (v.byteOffset || 0) + (a.byteOffset || 0); return new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); };
  for (const nd of g.nodes) { if (nd.mesh === undefined) continue;
    const pr = g.meshes[nd.mesh].primitives[0], P = read(pr.attributes.POSITION), N = read(pr.attributes.NORMAL), U = read(pr.attributes.TEXCOORD_0), I = read(pr.indices);
    const map = new Map(), order = [], code = new Uint32Array(I.length); let hi = 0;                       // 依使用順序重排頂點，索引就幾乎都是小數字
    I.forEach((v, k) => { let m = map.get(v); if (m === undefined) { m = order.length; map.set(v, m); order.push(v); } code[k] = hi - m; if (m === hi) hi++; });
    const nv = order.length, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { mn[i % 3] = Math.min(mn[i % 3], P[i]); mx[i % 3] = Math.max(mx[i % 3], P[i]); }
    const sc = Math.max(...mx.map((x, k) => x - mn[k])) / 16383 || 1, um = [Infinity, Infinity]; const cols = Array.from({ length: 7 }, () => new Uint16Array(nv)), prev = new Array(7).fill(0);
    order.forEach((v, k) => { const n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], l = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) || 1; let x = n[0] / l, y = n[1] / l; if (n[2] < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
      const q = [0, 1, 2].map(c => Math.round((P[v * 3 + c] - mn[c]) / sc)).concat(Math.round(U[v * 2] * 4095), Math.round(U[v * 2 + 1] * 4095), Math.round((x + 1) * 127), Math.round((y + 1) * 127)); q.forEach((a, c) => { const d = a - prev[c]; cols[c][k] = d < 0 ? -d * 2 - 1 : d * 2; prev[c] = a; }); });
    head.push({ n: nd.name, t: nd.translation || [0, 0, 0], v: nv, i: I.length, mn, sc });
    const planes = (a, by) => { for (let s = 0; s < by; s++) chunks.push(Buffer.from(Uint8Array.from(a, x => x >>> (8 * s)))); }; planes(code, 3); cols.forEach(c => planes(c, 2)); }
  const h = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(h.length); return zlib.gzipSync(Buffer.concat([len, h, ...chunks]), { level: 9 }).toString('base64');
}
(async () => {
const names = fs.readdirSync(path.join(D, 'models')).filter(f => /^[a-z_]+\.glb$/.test(f)).map(f => f.slice(0, -4)), M = {};
for (const n of names) M[n] = { glb: pack(`models/${n}.glb`), mark: JSON.parse(R(`models/${n}.json`)), ...(fs.existsSync(path.join(D, `models/${n}.lod.glb`)) && { lod: pack(`models/${n}.lod.glb`) }), ...Object.fromEntries(['col', 'nrm', 'orm'].map(k => [k, R(`models/${n}_${k}.webp`).toString('base64')])) };
const esc = s => s.replace(/<\/script/g, '<\\/script');
let h = R('src/preview.html').toString();
const put = (k, v) => { h = h.split(`<!--${k}-->`).join(v); };
put('VENDOR', `<script>${esc(vendor)}</script>`);
put('MODELS', `<script>window.MODELS=${JSON.stringify(M)}</script>`);
put('KIT', `<script>\n${R('src/kit.js')}</script>`); put('APP', `<script>\n${R('src/preview.js')}</script>`);
fs.writeFileSync(path.join(D, 'preview.html'), h);
console.log('preview.html', (h.length / 1e6).toFixed(2) + ' MB', names.map(n => n + ' ' + Math.round(JSON.stringify(M[n]).length / 1e3) + 'K').join(', '));
})();
