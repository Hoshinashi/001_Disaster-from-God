// 模型壓縮：座標與貼圖座標量化、改存「和前一點的差」，再 gzip。網頁端（kit.js 的 unpack）反向還原
const fs = require('fs'), zlib = require('zlib');
module.exports = function pack(file, PB = 16383, UB = 4095, NB = 127) { // 位置、貼圖座標、法線的精細度
  const b = fs.readFileSync(file), jl = b.readUInt32LE(12), g = JSON.parse(b.subarray(20, 20 + jl)), bin = b.subarray(28 + jl), head = [], chunks = [];
  const read = i => { const a = g.accessors[i], v = g.bufferViews[a.bufferView], T = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType], n = a.count * { SCALAR: 1, VEC2: 2, VEC3: 3 }[a.type], o = (v.byteOffset || 0) + (a.byteOffset || 0); return new T(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * T.BYTES_PER_ELEMENT)); };
  for (const nd of g.nodes) { if (nd.mesh === undefined) continue;
    const pr = g.meshes[nd.mesh].primitives[0], P = read(pr.attributes.POSITION), N = read(pr.attributes.NORMAL), U = read(pr.attributes.TEXCOORD_0), I = read(pr.indices);
    const map = new Map(), order = [], code = new Uint32Array(I.length); let hi = 0;                       // 依使用順序重排頂點，索引就幾乎都是小數字
    I.forEach((v, k) => { let m = map.get(v); if (m === undefined) { m = order.length; map.set(v, m); order.push(v); } code[k] = hi - m; if (m === hi) hi++; });
    const nv = order.length, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { mn[i % 3] = Math.min(mn[i % 3], P[i]); mx[i % 3] = Math.max(mx[i % 3], P[i]); }
    const sc = Math.max(...mx.map((x, k) => x - mn[k])) / PB || 1, um = [Infinity, Infinity]; const cols = Array.from({ length: 7 }, () => new Uint16Array(nv)), prev = new Array(7).fill(0);
    order.forEach((v, k) => { const n = [N[v * 3], N[v * 3 + 1], N[v * 3 + 2]], l = Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2]) || 1; let x = n[0] / l, y = n[1] / l; if (n[2] < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)];
      const q = [0, 1, 2].map(c => Math.round((P[v * 3 + c] - mn[c]) / sc)).concat(Math.round(U[v * 2] * UB), Math.round(U[v * 2 + 1] * UB), Math.round((x + 1) * NB), Math.round((y + 1) * NB)); q.forEach((a, c) => { const d = a - prev[c]; cols[c][k] = d < 0 ? -d * 2 - 1 : d * 2; prev[c] = a; }); });
    head.push({ n: nd.name, t: nd.translation || [0, 0, 0], v: nv, i: I.length, mn, sc, ub: UB, nb: NB });
    const planes = (a, by) => { for (let s = 0; s < by; s++) chunks.push(Buffer.from(Uint8Array.from(a, x => x >>> (8 * s)))); }; planes(code, 3); cols.forEach(c => planes(c, 2)); }
  const h = Buffer.from(JSON.stringify(head)), len = Buffer.alloc(4); len.writeUInt32LE(h.length); return zlib.gzipSync(Buffer.concat([len, h, ...chunks]), { level: 9 }).toString('base64');
};
