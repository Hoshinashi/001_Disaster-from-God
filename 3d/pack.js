// 模型壓縮：先刪掉手機上看不出來的三角形，再把座標量化、改存「和前一點的差」，最後 gzip。網頁端（engine.js 的 unpack）反向還原
const fs = require('fs'), zlib = require('zlib'), { MeshoptSimplifier: S } = require('meshoptimizer');
// 精簡後的三角形如果取到貼圖空白處，畫面上會出現黑斑：先標出原本用到的貼圖範圍（外擴 2 格），再算新三角形有多少比例跑到外面
const N0 = 512;
function raster(I, U, f) { for (let t = 0; t < I.length; t += 3) { const p = [0, 1, 2].map(k => [U[I[t + k] * 2] * N0, U[I[t + k] * 2 + 1] * N0]), [a, b, c] = p, d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(d) < 1e-6) continue; const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))), x1 = Math.min(N0 - 1, Math.ceil(Math.max(a[0], b[0], c[0]))), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))), y1 = Math.min(N0 - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const X = x + .5, Y = y + .5, u = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d, v = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; if (u >= 0 && v >= 0 && u + v <= 1) f(x, y); } } }
function outside(I0, I, U) { const m = new Uint8Array(N0 * N0); raster(I0, U, (x, y) => { for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < N0 && Y < N0) m[Y * N0 + X] = 1; } }); let n = 0, o = 0; raster(I, U, (x, y) => { n++; if (!m[y * N0 + x]) o++; }); return n ? o / n : 0; }
// err：允許的外形誤差（遊戲單位；手機上 1 單位約 13 點，.02 就是四分之一個點）；影子只看輪廓，可以更省
async function pack(file, err = .02, shadowErr = .09, PB = 4095, UB = 2047, NB = 40) { // PB、UB、NB：位置、貼圖座標、法線的精細度
  await S.ready; const stat = [0, 0, 0];
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl), head = [], chunks = [];
  const read = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], o = (v.byteOffset || 0) + (a.byteOffset || 0); return new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); };
  for (const nd of g.nodes) { if (nd.mesh === undefined) continue;
    const pr = g.meshes[nd.mesh].primitives[0], P = read(pr.attributes.POSITION), N = read(pr.attributes.NORMAL), U = read(pr.attributes.TEXCOORD_0), I0 = Uint32Array.from(read(pr.indices));
    const A = new Float32Array(P.length / 3 * 5); for (let i = 0; i < P.length / 3; i++) A.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], U[i * 2], U[i * 2 + 1]], i * 5);
    let I = I0; for (let e = err; e > .004; e *= .6) { const q = S.simplifyWithAttributes(I0, P, 3, A, 5, [.25, .25, .25, 1.5, 1.5], null, 0, e, ['ErrorAbsolute'])[0]; if (outside(I0, q, U) < .002) { I = q; break; } }
    let J = S.simplify(I, P, 3, 0, shadowErr, ['ErrorAbsolute', 'Permissive', 'Prune'])[0]; if (!J.length) J = I; [I0, I, J].forEach((a, i) => { stat[i] += a.length / 3; });
    const map = new Map(), order = [], code = new Uint32Array(I.length); let hi = 0;                       // 依使用順序重排頂點，索引就幾乎都是小數字
    I.forEach((v, k) => { let m = map.get(v); if (m === undefined) { m = order.length; map.set(v, m); order.push(v); } code[k] = hi - m; if (m === hi) hi++; });
    const nv = order.length, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { mn[i % 3] = Math.min(mn[i % 3], P[i]); mx[i % 3] = Math.max(mx[i % 3], P[i]); }
    const sc = Math.max(...mx.map((x, k) => x - mn[k])) / PB || 1, um = [Infinity, Infinity]; const cols = Array.from({ length: 7 }, () => new Uint16Array(nv)), prev = new Array(7).fill(0);
    order.forEach((v, k) => { const n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], l = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) || 1; let x = n[0] / l, y = n[1] / l; if (n[2] < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
      const q = [0, 1, 2].map(c => Math.round((P[v * 3 + c] - mn[c]) / sc)).concat(Math.round(U[v * 2] * UB), Math.round(U[v * 2 + 1] * UB), Math.round((x + 1) * NB), Math.round((y + 1) * NB)); q.forEach((a, c) => { const d = a - prev[c]; cols[c][k] = d < 0 ? -d * 2 - 1 : d * 2; prev[c] = a; }); });
    head.push({ n: nd.name, t: nd.translation || [0, 0, 0], v: nv, i: I.length, j: J.length, mn, sc, ub: UB, nb: NB });
    const planes = (a, by) => { for (let s = 0; s < by; s++) chunks.push(Buffer.from(Uint8Array.from(a, x => x >>> (8 * s)))); }; planes(code, 3); let pv = 0; planes(Uint32Array.from(J, v => { const m = map.get(v), d = m - pv; pv = m; return d < 0 ? -d * 2 - 1 : d * 2; }), 3); cols.forEach(c => planes(c, 2)); }
  const h = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(h.length); return { data: zlib.gzipSync(Buffer.concat([len, h, ...chunks]), { level: 9 }).toString('base64'), stat };
}
module.exports = pack;
