// 把遊戲合併成單一檔案 3d/index.html（雙擊就能玩，也能直接放上 GitHub Pages）。執行：node 3d/build-game.js
const fs = require('fs'), path = require('path'), D = __dirname, R = p => fs.readFileSync(path.join(D, p)), pack = require('./pack.js'), nm = process.env.NODE_PATH;
const vendor = require('esbuild').buildSync({ entryPoints: [path.join(D, 'src/vendor-game.js')], bundle: true, minify: true, write: false, format: 'iife', nodePaths: nm ? [nm] : [], legalComments: 'inline', target: 'es2020' }).outputFiles[0].text;
const ORDER = ['commoner', 'jar_woman', 'rich_man', 'rich_woman', 'righteous', 'donkey', 'cart', 'warchariot', 'chariot', 'house', 'cottage', 'tower', 'beehive', 'stall', 'wall', 'props', 'palm', 'pond', 'angel', 'eye'];
const has = p => fs.existsSync(path.join(D, p)), ERR = { donkey: .06, cart: .06, warchariot: .06, chariot: .06, jar_woman: .012 }, tris = [0, 0, 0]; // ERR：車輛可以多省一點；頂水婦女的頭巾很薄，省太多會讓頭髮穿出來
(async () => {
const M = []; for (const n of ORDER) { const g = await pack(path.join(D, `game/${n}.glb`), ERR[n] || .045), o = { glb: g.data, mark: JSON.parse(R(`game/${n}.json`)) }; g.stat.forEach((v, i) => { tris[i] += v; }); for (const k of ['col', 'orm', 'nrm', 'ngt']) if (has(`game/${n}_${k}.webp`)) o[k] = R(`game/${n}_${k}.webp`).toString('base64'); M.push([n, JSON.stringify(o)]); }
const total = M.reduce((s, m) => s + m[1].length, 0), esc = s => s.replace(/<\/script/g, '<\\/script'), tag = s => `<script>${s}</script>`;
const howd = `for (const k of DIS_ORDER) $('#howd').insertAdjacentHTML('beforeend', '<dt>' + ICON[k] + '</dt><dd><b>' + DIS[k].name + '</b>：' + { bolt: '<b>無冷卻</b>，把小範圍內的人和馬車化為鹽柱', meteor: '降下一陣硫磺火雨，落地處的熔岩會持續燒灼約 6 秒', tornado: '神的視線在城中游移，被看見的罪人陷入瘋狂、攻擊身邊的人，最後自爆', ghost: '差派天使，接走城中的義人' }[k] + '</dd>');`;
// 順序：畫面先出現 → 程式 → 模型一個一個載入（進度條跟著走）
const code = [tag(esc(vendor)), tag('\n' + ['engine', 'game', 'audio', 'ui'].map(f => R(`src/${f}.js`)).join('\n') + '\n' + howd + 'refreshBest();\n'), ...M.map(m => tag(`LOAD('${m[0]}',${m[1]},${(m[1].length / total).toFixed(4)})`)), tag('DONE()')].join('\n');
const html = R('src/game.html').toString().split('<!--CODE-->').join(code); fs.writeFileSync(path.join(D, 'index.html'), html);
const gz = require('zlib').gzipSync(html, { level: 6 }).length; console.log(`3d/index.html ${(html.length / 1e6).toFixed(2)} MB，傳輸時壓縮後約 ${(gz / 1e6).toFixed(2)} MB（3D 引擎 ${(vendor.length / 1e3).toFixed(0)}K，模型 ${(total / 1e3).toFixed(0)}K）`); if (process.argv[2]) console.log(M.map(m => m[0] + ' ' + Math.round(m[1].length / 1e3) + 'K').join(', '));
console.log(`三角形總數：原始 ${tris[0]} → 畫面用 ${tris[1]}、影子用 ${tris[2]}`);
})();
