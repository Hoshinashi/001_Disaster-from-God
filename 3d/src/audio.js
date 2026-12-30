/* 音效與背景音樂：和 2D 版相同，全部用程式即時合成，不需要下載音訊檔 */
let AC = null, MG = null, LIM = null, noiseBuf = null, muted = false, lastPop = 0, silentEl = null;
// 取得音訊引擎。第一次建立一定要發生在玩家點擊之後（瀏覽器規定），所以只在點擊時呼叫 unlockAudio 建立
function audio() {
  if (!AC) return null;
  if (AC.state !== 'running') { try { const r = AC.resume(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  return AC;
}
function unlockAudio() {
  if (!AC) {
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      MG = AC.createGain(); MG.gain.value = 1; // 總音量：所有聲音都經過這裡
      LIM = AC.createDynamicsCompressor(); // 限制器：很多聲音疊在一起時（例如連點閃電）避免破音
      LIM.threshold.value = -12; LIM.knee.value = 6; LIM.ratio.value = 20; LIM.attack.value = 0.002; LIM.release.value = 0.2;
      MG.connect(LIM); LIM.connect(AC.destination);
      noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { AC = null; console.warn('無法啟動音效', e); return; }
  }
  audio();
  // 播放一小段無聲訊號，讓 Safari／iPhone 真正開啟聲音
  try { const b = AC.createBuffer(1, 1, 22050), s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(0); } catch (e) {}
  // iPhone：讓靜音開關打開時也能聽到遊戲聲音（較新的 Safari 支援）
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  if (!silentEl && !navigator.audioSession) { // 舊版 iPhone 的替代做法：播一段極短的無聲音檔
    try { silentEl = new Audio(silentWavURL()); silentEl.setAttribute('playsinline', ''); const r = silentEl.play(); if (r && r.catch) r.catch(() => {}); } catch (e) {}
  }
}
function silentWavURL() {
  const n = 800, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf);
  const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true);
  v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
  return URL.createObjectURL(new Blob([buf], { type: 'audio/wav' }));
}
['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
function noise(dur, type, freq, vol, attack) {
  const a = audio(); if (!a) return;
  const t = a.currentTime, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
  src.buffer = noiseBuf; src.loop = true; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + (attack || 0.01));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(MG); src.start(t); src.stop(t + dur + 0.05);
}
function tone(f1, f2, dur, type, vol) {
  const a = audio(); if (!a) return;
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(MG); o.start(t); o.stop(t + dur + 0.05);
}
function sfx(k) {
  if (muted || !G || G.mode === 'demo') return;
  try {
    if (k === 'pop') {
      const now = performance.now(); if (now - lastPop < 45) return; lastPop = now;
      tone(rand(600, 800), rand(1000, 1300), 0.08, 'square', 0.04);
    }
    else if (k === 'crash') { noise(0.35, 'bandpass', 1200, 0.25); }
    else if (k === 'salt') { tone(1800, 2600, 0.35, 'sine', 0.08); tone(2400, 3200, 0.3, 'triangle', 0.05); noise(0.4, 'highpass', 4000, 0.15); }
    else if (k === 'fire') { noise(1.4, 'lowpass', 700, 0.35, 0.3); tone(500, 90, 1.2, 'sawtooth', 0.04); }
    else if (k === 'fboom') {
      const now = performance.now(); if (now - lastFb < 70) return; lastFb = now;
      noise(0.35, 'lowpass', 800, 0.35); tone(160, 50, 0.3, 'sine', 0.25);
    }
    else if (k === 'eye') { tone(110, 55, 1.6, 'sawtooth', 0.07); tone(165, 82, 1.6, 'sine', 0.1); }
    else if (k === 'angel') { [880, 1108.7, 1318.5, 1760].forEach((f, i) => setTimeout(() => tone(f, f * 1.002, 1.2, 'triangle', 0.07), i * 90)); }
    else if (k === 'chime') { tone(1318.5, 1320, 0.8, 'sine', 0.08); tone(1760, 1762, 0.8, 'sine', 0.05); }
    else if (k === 'fail') { tone(400, 180, 0.6, 'triangle', 0.12); }
    else if (k === 'madboom') { noise(0.5, 'lowpass', 900, 0.45); tone(220, 50, 0.4, 'square', 0.08); }
  } catch (e) { console.warn('音效錯誤', k, e); }
}
let lastFb = 0;

/* ---------- 所多瑪背景音樂：低沉持續音＋沙漠風聲＋稀疏的撥弦聲 ---------- */
let bgm = null;
function startBGM() {
  stopBGM();
  if (muted || !G || G.mode === 'demo') return;
  const a = audio(); if (!a) return;
  bgm = sodomBGM(a);
}
function sodomBGM(a) {
  const t0 = a.currentTime, out = a.createGain();
  out.gain.setValueAtTime(0.0001, t0); out.gain.linearRampToValueAtTime(1.1, t0 + 2.5); out.connect(MG);
  const nodes = [];
  [[73.42, 'sawtooth', 0.03], [73.8, 'sawtooth', 0.03], [110, 'triangle', 0.05], [146.83, 'sine', 0.025]].forEach(([f, type, v]) => {
    const o = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain();
    o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 420; g.gain.value = v;
    o.connect(lp); lp.connect(g); g.connect(out); o.start(); nodes.push(o);
  });
  const n = a.createBufferSource(), bp = a.createBiquadFilter(), ng = a.createGain();
  n.buffer = noiseBuf; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = 500; bp.Q.value = 0.7; ng.gain.value = 0.05;
  n.connect(bp); bp.connect(ng); ng.connect(out); n.start(); nodes.push(n);
  const l1 = a.createOscillator(), l1g = a.createGain(); l1.frequency.value = 0.06; l1g.gain.value = 300; l1.connect(l1g); l1g.connect(bp.frequency); l1.start(); nodes.push(l1);
  const l2 = a.createOscillator(), l2g = a.createGain(); l2.frequency.value = 0.09; l2g.gain.value = 0.035; l2.connect(l2g); l2g.connect(ng.gain); l2.start(); nodes.push(l2);
  const scale = [293.66, 311.13, 369.99, 392, 440, 466.16, 523.25, 587.33];
  let next = t0 + 2, idx = 4;
  const timer = setInterval(() => {
    if (!AC) return;
    while (next < AC.currentTime + 0.6) {
      if (Math.random() < 0.65) { idx = clamp(idx + pick([-2, -1, -1, 0, 1, 1, 2]), 0, scale.length - 1); pluck(scale[idx] * (Math.random() < 0.2 ? 0.5 : 1), next, out); }
      if (Math.random() < 0.22) drum(next, out);
      next += pick([0.6, 0.6, 0.9, 1.2, 1.8, 2.4]);
    }
  }, 200);
  return { out, nodes, timer };
}
function pluck(f, t, out) {
  const a = AC, o = a.createOscillator(), o2 = a.createOscillator(), lp = a.createBiquadFilter(), g = a.createGain();
  o.type = 'triangle'; o.frequency.value = f; o2.type = 'sawtooth'; o2.frequency.value = f * 1.003;
  lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, t); lp.frequency.exponentialRampToValueAtTime(500, t + 1.2);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
  o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(out); o.start(t); o2.start(t); o.stop(t + 1.9); o2.stop(t + 1.9);
}
function drum(t, out) {
  const a = AC, o = a.createOscillator(), g = a.createGain();
  o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.35);
  g.gain.setValueAtTime(0.18, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.45);
}
function stopBGM() {
  if (!bgm) return;
  const b = bgm; bgm = null; clearInterval(b.timer);
  try { const now = AC.currentTime; b.out.gain.cancelScheduledValues(now); b.out.gain.setValueAtTime(b.out.gain.value, now); b.out.gain.linearRampToValueAtTime(0.0001, now + 0.6); } catch (e) {}
  setTimeout(() => { b.nodes.forEach(n => { try { n.stop(); } catch (e) {} }); try { b.out.disconnect(); } catch (e) {} }, 700);
}
