// 產生主畫面圖示。執行：node tools/make-icons.js（需要 playwright）
const {chromium} = require('playwright'), path = require('path');
const cx = 512, hy = 730; // 光芒中心與地平線
let rays = '', grid = '';
for (let a = 0; a < 360; a += 20) {
  const p = d => `${cx + 1300*Math.cos(d*Math.PI/180)} ${hy + 1300*Math.sin(d*Math.PI/180)}`;
  rays += `M${cx} ${hy}L${p(a+5)}L${p(a+15)}Z`;
}
for (let k = -9; k <= 9; k++) grid += `M${cx + k*40} ${hy}L${cx + k*260} 1024`;
for (const y of [752, 790, 852, 945]) grid += `M0 ${y}H1024`;
// 建築：[x, 寬, 高]，左邊古城、右邊現代大樓；每棟右側有受光面
const block = (x, w, h, c = '#14233f', lit = '#c8552b') =>
  `<path d="M${x} ${hy+40}V${hy+40-h}H${x+w}V${hy+40}Z" fill="${c}"/><path d="M${x+w-14} ${hy+40}V${hy+40-h}H${x+w}V${hy+40}Z" fill="${lit}"/>`;
const win = (x, y, cols, rows, dx, dy, w, h) => Array.from({length: cols*rows}, (_, i) =>
  (i*7 % 5 === 3) ? '' : `<rect x="${x + (i%cols)*dx}" y="${y + (i/cols|0)*dy}" width="${w}" height="${h}" fill="#ffc53d"/>`).join('');
const flame = (r, len, fill) => `<path d="M${-r} 0C${-r} ${-len*.45} ${-r*.35} ${-len*.62} ${-r*.1} ${-len}C${r*.25} ${-len*.7} ${r} ${-len*.5} ${r} 0A${r} ${r} 0 0 1 ${-r} 0Z" fill="${fill}"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
<defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#0c1b3a"/><stop offset=".5" stop-color="#1f4a72"/><stop offset="1" stop-color="#ff8a4a"/></linearGradient>
<linearGradient id="ground" x2="0" y2="1"><stop stop-color="#2b4468"/><stop offset="1" stop-color="#0a152c"/></linearGradient>
<linearGradient id="ray" x2="0" y2="1"><stop stop-color="#8fd0e8" stop-opacity=".16"/><stop offset="1" stop-color="#ffd58a" stop-opacity=".5"/></linearGradient>
<radialGradient id="rock" cx=".36" cy=".66" r=".75"><stop stop-color="#b5623a"/><stop offset=".55" stop-color="#6d3230"/><stop offset="1" stop-color="#3a1a2a"/></radialGradient>
</defs>
<rect width="1024" height="${hy}" fill="url(#sky)"/><path d="${rays}" fill="url(#ray)"/>
<circle cx="${cx}" cy="${hy}" r="370" fill="#ffc25a"/>
<rect y="${hy}" width="1024" height="${1024-hy}" fill="url(#ground)"/>
<path d="${grid}" stroke="#ffb35a" stroke-width="7" opacity=".6" fill="none"/>
${block(20, 330, 70)}${block(70, 230, 140)}${block(120, 130, 210)}${block(-40, 90, 120)}
<path d="M163 770V718A22 22 0 0 1 207 718V770Z" fill="#ffc53d"/>
${block(700, 120, 300)}${win(720, 495, 3, 6, 28, 40, 16, 22)}
${block(836, 150, 210)}${win(858, 585, 3, 4, 36, 42, 20, 22)}
${block(972, 90, 330)}${win(986, 468, 1, 6, 30, 42, 18, 22)}
${block(620, 74, 130)}${win(634, 668, 2, 2, 22, 38, 13, 20)}
<ellipse cx="470" cy="826" rx="190" ry="30" fill="#060d1e" opacity=".7"/>
<g transform="translate(455 545) rotate(38)">
${flame(205, 760, '#ff5a3c')}${flame(172, 590, '#ff9a3c')}${flame(142, 430, '#ffe08a')}
<circle r="132" fill="url(#rock)"/>
</g>
<g fill="#3a1a2a" opacity=".6"><circle cx="425" cy="500" r="30"/><circle cx="512" cy="560" r="38"/><circle cx="432" cy="604" r="22"/></g>
<path d="M190 110Q200 180 270 190Q200 200 190 270Q180 200 110 190Q180 180 190 110Z" fill="#fff3d2"/>
</svg>`;
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage();
  for (const n of [512, 192, 180, 32]) {
    await page.setViewportSize({width: n, height: n});
    await page.setContent(`<style>body{margin:0}svg{display:block;width:${n}px;height:${n}px}</style>${svg}`);
    await page.screenshot({path: path.join(__dirname, '../icons', `icon-${n}.png`)});
  }
  await browser.close();
})();
