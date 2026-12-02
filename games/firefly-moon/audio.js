// FireflyMoon audio: every sound and the music are synthesized live with WebAudio. No audio files.
const AU = (() => {
  let ctx = null, master, music, sfx, verb, started = false, layer = 0, nextT = 0, step = 0, chordI = 0;
  const vol = { master: 0.8, music: 0.6, sfx: 0.8, muted: false };
  const PENTA = [0, 2, 4, 7, 9]; // major pentatonic
  const BASE = 62; // D4
  const CHORDS = [[50, 57, 62, 66, 69], [47, 54, 59, 62, 66], [43, 50, 55, 59, 62], [45, 52, 57, 61, 64], [50, 57, 62, 64, 69], [42, 49, 54, 57, 61], [43, 50, 55, 62, 66], [45, 52, 57, 59, 64]];
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function impulse(sec) { const n = ctx.sampleRate * sec, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); } return b; }
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC(); master = ctx.createGain(); music = ctx.createGain(); sfx = ctx.createGain();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    verb = ctx.createConvolver(); verb.buffer = impulse(3.2); const wet = ctx.createGain(); wet.gain.value = 0.42;
    music.connect(master); sfx.connect(master); music.connect(verb); sfx.connect(verb); verb.connect(wet); wet.connect(master);
    master.connect(comp); comp.connect(ctx.destination); apply(); nextT = ctx.currentTime + 0.1; started = true;
  }
  function apply() { if (!ctx) return; const t = ctx.currentTime; master.gain.setTargetAtTime(vol.muted ? 0 : vol.master, t, 0.05); music.gain.setTargetAtTime(vol.music * 0.5, t, 0.1); sfx.gain.setTargetAtTime(vol.sfx * 0.7, t, 0.05); }
  function tone(f, t, dur, { type = 'sine', g = 0.2, a = 0.005, out = sfx, det = 0, lp = 0, glide = 0 } = {}) {
    const o = ctx.createOscillator(), e = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + dur); o.detune.value = det;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(g, t + a); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let n = o; if (lp) { const f2 = ctx.createBiquadFilter(); f2.type = 'lowpass'; f2.frequency.value = lp; o.connect(f2); n = f2; }
    n.connect(e); e.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  const ok = () => ctx && ctx.state === 'running';
  // ---- sound effects ----
  function catchN(combo) { if (!ok()) return; const t = ctx.currentTime; const i = Math.min(combo, 19); const m = BASE + 12 + PENTA[i % 5] + 12 * Math.floor(i / 5) * 0.5 | 0;
    const f = mtof(BASE + 12 + PENTA[i % 5] + 12 * Math.floor(i / 5)); tone(f, t, 0.35, { g: 0.12 }); tone(f * 2, t, 0.18, { type: 'triangle', g: 0.04 }); }
  function buy() { if (!ok()) return; const t = ctx.currentTime; tone(mtof(BASE + 7), t, 0.25, { type: 'triangle', g: 0.12 }); tone(mtof(BASE + 14), t + 0.07, 0.4, { type: 'triangle', g: 0.1 }); }
  function deny() { if (!ok()) return; const t = ctx.currentTime; tone(180, t, 0.15, { type: 'sine', g: 0.08, glide: 140 }); }
  function click() { if (!ok()) return; tone(mtof(BASE + 19), ctx.currentTime, 0.08, { type: 'sine', g: 0.05 }); }
  function offer() { if (!ok()) return; const t = ctx.currentTime; [0, 4, 7, 11, 14, 19].forEach((s, k) => { tone(mtof(BASE + s), t + k * 0.09, 2.6, { type: 'triangle', g: 0.08, a: 0.04 }); tone(mtof(BASE + s - 12), t + k * 0.09, 3, { type: 'sine', g: 0.06, a: 0.3 }); }); }
  function golden() { if (!ok()) return; const t = ctx.currentTime; for (let k = 0; k < 10; k++) tone(mtof(BASE + 24 + PENTA[k % 5] + 12 * (k / 5 | 0)), t + k * 0.045, 0.5, { g: 0.06, type: 'triangle' }); }
  function wish() { if (!ok()) return; const t = ctx.currentTime; for (let k = 0; k < 16; k++) tone(mtof(BASE + 36 - PENTA[k % 5] - 12 * (k / 5 | 0)), t + k * 0.07, 1.2, { g: 0.05 }); tone(mtof(38), t, 4, { type: 'sawtooth', g: 0.05, a: 1, lp: 600 }); }
  function feat() { if (!ok()) return; const t = ctx.currentTime; [12, 16, 19, 24].forEach((s, k) => tone(mtof(BASE + s), t + k * 0.08, 0.6, { type: 'triangle', g: 0.07 })); }
  function test() { init(); setTimeout(() => { buy(); setTimeout(() => offer(), 300); }, 60); }
  // ---- generative music: pad always; arp from phase 2, bass from 4, bells from 6 ----
  function pad(ch, t, dur) { ch.slice(1, 5).forEach(m => { [-7, 7].forEach(d => tone(mtof(m), t, dur, { type: 'sawtooth', g: 0.018, a: dur * 0.35, out: music, det: d, lp: 900 + layer * 120 })); }); }
  function tick() {
    if (!ctx || ctx.state !== 'running') return; const spb = 60 / 70 / 2; // eighth notes at 70bpm
    while (nextT < ctx.currentTime + 0.25) {
      const ch = CHORDS[chordI]; const inBar = step % 16;
      if (inBar === 0) pad(ch, nextT, spb * 17);
      if (layer >= 4 && (inBar === 0 || inBar === 6 || inBar === 10)) tone(mtof(ch[0] - 12), nextT, spb * 5, { type: 'triangle', g: 0.09, out: music, lp: 400 });
      if (layer >= 2 && Math.random() < 0.55 + layer * 0.04) tone(mtof(ch[1 + ((step * 3 + (step >> 2)) % 4)] + 12), nextT, spb * 2.2, { type: 'triangle', g: 0.035, out: music, lp: 2600 });
      if (layer >= 6 && inBar % 4 === 2 && Math.random() < 0.5) tone(mtof(BASE + 12 + PENTA[(Math.random() * 5) | 0] + (Math.random() < .4 ? 12 : 0)), nextT, 2.2, { g: 0.04, out: music });
      if (layer >= 1 && inBar === 8 && Math.random() < .6) tone(mtof(ch[4] + 12), nextT, 1.4, { g: 0.03, out: music });
      nextT += spb; step++; if (step % 16 === 0) chordI = (chordI + 1) % CHORDS.length;
    }
  }
  setInterval(tick, 80);
  return { init, apply, vol, setLayer: l => layer = l, catchN, buy, deny, click, offer, golden, wish, feat, test, state: () => ctx ? ctx.state : 'none' };
})();
