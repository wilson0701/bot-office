// SWEETROT - all audio synthesized at runtime with WebAudio. No samples.
const AudioSys = (() => {
  let ctx = null, master, music, sfx, OUT = null, musicTimer = null, nextT = 0, step = 0, mode = 'title', droneNodes = [];
  const vol = { master: 0.8, music: 0.6, sfx: 0.8 };
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.connect(ctx.destination);
    music = ctx.createGain(); music.connect(master);
    sfx = ctx.createGain(); sfx.connect(master);
    apply();
    musicTimer = setInterval(sched, 50);
  }
  function apply() { if (!ctx) return; master.gain.value = vol.master; music.gain.value = vol.music * 0.5; sfx.gain.value = vol.sfx; }
  function setVol(k, v) { vol[k] = v; apply(); }
  function noiseBuf(len) { const b = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  let nb = null;
  function noise(t, dur, f, q, g, dest, type = 'bandpass') {
    nb = nb || noiseBuf(2);
    const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    const ga = ctx.createGain(); ga.gain.setValueAtTime(0.0001, t); ga.gain.exponentialRampToValueAtTime(g, t + 0.01); ga.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(ga); ga.connect(dest || OUT || sfx); s.start(t, Math.random()); s.stop(t + dur + 0.05);
    return fl;
  }
  function tone(t, f, dur, type, g, dest, f2) {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    const ga = ctx.createGain(); ga.gain.setValueAtTime(0.0001, t); ga.gain.exponentialRampToValueAtTime(g, t + 0.008); ga.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(ga); ga.connect(dest || OUT || sfx); o.start(t); o.stop(t + dur + 0.05);
  }
  // music-box bell (FM) - the "cute" mascot jingle, detuned to sound wrong
  function bell(t, f, dur, g, dest, detune = 0) {
    const c = ctx.createOscillator(), m = ctx.createOscillator(), mg = ctx.createGain(), ga = ctx.createGain();
    c.frequency.value = f * (1 + detune); m.frequency.value = f * 3.5; mg.gain.value = f * 1.2;
    m.connect(mg); mg.connect(c.frequency); c.connect(ga); ga.connect(dest || music);
    ga.gain.setValueAtTime(0.0001, t); ga.gain.exponentialRampToValueAtTime(g, t + 0.005); ga.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    c.start(t); m.start(t); c.stop(t + dur + 0.1); m.stop(t + dur + 0.1);
  }
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  // "Buah Ria" jingle: a cheerful pentatonic melody that slowly falls out of tune
  const JINGLE = [72, 74, 76, 79, 76, 74, 72, -1, 69, 72, 74, 72, 69, 67, -1, -1];
  let tension = 0; // 0 calm .. 1 chase
  function sched() {
    if (!ctx) return;
    const spb = mode === 'chase' ? 0.16 : 0.42;
    if (nextT < ctx.currentTime) nextT = ctx.currentTime + 0.05;
    while (nextT < ctx.currentTime + 0.2) {
      const t = nextT, s = step;
      if (mode === 'title' || mode === 'explore' || mode === 'ending') {
        const n = JINGLE[s % 16];
        const wrong = mode === 'title' ? 0.004 * Math.sin(s * 0.3) : 0.012 * Math.sin(s * 0.17);
        if (n > 0 && (mode !== 'explore' || s % 32 < 16)) bell(t, N(n), 1.2, mode === 'explore' ? 0.05 : 0.09, music, wrong);
        if (s % 8 === 0) tone(t, N(mode === 'ending' ? 45 : 38), 3.2, 'sine', 0.12, music);
        if (s % 16 === 8 && mode !== 'ending') tone(t, N(39), 3, 'sine', 0.06, music); // minor-second rub
        if (mode === 'explore' && s % 24 === 13) noise(t, 1.8, 300 + Math.random() * 400, 8, 0.03, music); // distant creak
      } else if (mode === 'chase') {
        if (s % 2 === 0) tone(t, N(36), 0.25, 'sawtooth', 0.12, music, N(34));
        if (s % 4 === 0) noise(t, 0.12, 120, 1, 0.5, music, 'lowpass');
        if (s % 4 === 2) noise(t, 0.05, 6000, 1, 0.08, music, 'highpass');
        if (s % 8 === 3 || s % 8 === 6) bell(t, N(JINGLE[(s >> 1) % 16] > 0 ? JINGLE[(s >> 1) % 16] + 1 : 73), 0.4, 0.06, music, 0.03);
        tone(t, N(60 + (s % 3)), 0.1, 'square', 0.015, music);
      }
      nextT += spb; step++;
    }
  }
  function setMode(m) { if (m !== mode) { mode = m; step = 0; } }
  // ---- v6: procedural screams (no samples): formant-filtered detuned saw voices + distortion + shriek glissando + reverb ----
  let verb = null, shapeC = {};
  function reverbNode() { if (verb) return verb; verb = ctx.createConvolver(); const n = ctx.sampleRate * 2.6, b = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); } verb.buffer = b; const vg = ctx.createGain(); vg.gain.value = 0.55; verb.connect(vg); vg.connect(sfx); return verb; }
  function shaper(k) { if (shapeC[k]) return shapeC[k]; const c = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; c[i] = Math.tanh(x * k); } return (shapeC[k] = c); }
  function voice(t, dur, f0, peak, g, rough, vowelF, am) {
    const dest = OUT || sfx, out = ctx.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(g, t + 0.035); out.gain.setValueAtTime(g * 0.9, t + dur * 0.75); out.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    out.connect(dest); const send = ctx.createGain(); send.gain.value = 0.5; out.connect(send); send.connect(reverbNode());
    const sh = ctx.createWaveShaper(); sh.curve = shaper(rough); const pre = ctx.createGain(); pre.gain.value = 0.5; pre.connect(sh);
    for (const [f, q, a] of vowelF) { const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; const ga = ctx.createGain(); ga.gain.value = a * 2.2; sh.connect(bp); bp.connect(ga); ga.connect(out); }
    if (am) { const m = ctx.createOscillator(), mg = ctx.createGain(); m.frequency.value = am; mg.gain.value = 0.5; m.connect(mg); mg.connect(pre.gain); m.start(t); m.stop(t + dur + 0.1); }
    for (let k = 0; k < 3; k++) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; const f = f0 * (1 + (k - 1) * 0.014);
      o.frequency.setValueAtTime(f * 0.85, t); o.frequency.linearRampToValueAtTime(f * peak, t + dur * 0.22); o.frequency.exponentialRampToValueAtTime(f * peak * 0.62, t + dur);
      const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 6 + Math.random() * 4; lg.gain.value = f * 0.07; l.connect(lg); lg.connect(o.frequency);
      const j = ctx.createOscillator(), jg = ctx.createGain(); j.type = 'square'; j.frequency.value = 17 + Math.random() * 13; jg.gain.value = f * 0.025; j.connect(jg); jg.connect(o.frequency);
      o.connect(pre); [o, l, j].forEach(x => { x.start(t); x.stop(t + dur + 0.1); });
    }
    noise(t, dur * 0.9, 2600, 0.6, g * 0.35, out);
  }
  function shriekLayer(t, dur, f0, g) { const dest = OUT || sfx; const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * 1.45, t + dur * 0.3); o.frequency.exponentialRampToValueAtTime(f0 * 0.7, t + dur);
    const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = 11; lg.gain.value = f0 * 0.04; l.connect(lg); lg.connect(o.frequency); const ga = ctx.createGain(); ga.gain.setValueAtTime(0.0001, t); ga.gain.exponentialRampToValueAtTime(g, t + 0.05); ga.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(ga); ga.connect(dest); const send = ctx.createGain(); send.gain.value = 0.6; ga.connect(send); send.connect(reverbNode()); [o, l].forEach(x => { x.start(t); x.stop(t + dur + 0.1); }); }
  const AH = [[820, 7, 1], [1220, 9, 0.6], [2850, 11, 0.35], [3500, 12, 0.2]], EE = [[300, 7, 0.7], [2300, 10, 1], [3000, 12, 0.6], [3600, 12, 0.3]], OH = [[480, 7, 1], [820, 8, 0.55], [2830, 11, 0.2]];
  const SCREAM = { twins: [540, 1.7, EE, 3.5, 0, 2900], coconut: [760, 1.4, EE, 4, 31, 3400], prickly: [170, 1.9, OH, 5, 0, 1700], banana: [330, 1.75, AH, 4, 0, 2400], pineapple: [115, 2.0, AH, 6, 0, 1500], plum: [600, 1.5, EE, 3, 0, 3000] };
  let screamCount = 0, lastScream = '';
  function scream(type, dur, g) { const t = ctx.currentTime, [f0, pk, vw, rough, am, sh] = SCREAM[type] || SCREAM.banana; screamCount++; lastScream = type || 'banana';
    voice(t, dur, f0, pk, g, rough, vw, am); voice(t + 0.03, dur * 0.95, f0 * 1.5, pk * 0.95, g * 0.45, rough, vw, am); shriekLayer(t + 0.04, dur * 0.85, sh, g * 0.18);
    if (f0 < 200) { tone(t, 55, dur, 'sawtooth', g * 0.5, null, 38); noise(t, dur, 180, 2, g * 0.6); } }
  const S = {
    scream(type) { scream(type, 1.6, 0.55); },
    shriek(type) { scream(type, 0.75 + Math.random() * 0.35, 0.42); },
    step(surf) { const t = ctx.currentTime, r = Math.random(), g = 0.08 + r * 0.06;
      if (surf === 'grass') { noise(t, 0.09, 2600 + r * 1500, 0.8, g * 0.9); noise(t + 0.02, 0.07, 500, 1, g * 0.5); }
      else if (surf === 'metal') { tone(t, 260 + r * 160, 0.09, 'triangle', g * 0.45); noise(t, 0.05, 3200, 3, g * 0.6); noise(t, 0.06, 250, 2, g); }
      else if (surf === 'wet') { noise(t, 0.12, 700 + r * 400, 4, g); tone(t + 0.03, 300 + r * 200, 0.07, 'sine', g * 0.4, null, 120); }
      else { noise(t, 0.06, 280 + r * 260, 2, g * 1.2); tone(t, 70 + r * 20, 0.06, 'sine', g * 0.8); if (r > 0.6) noise(t + 0.045, 0.04, 600 + r * 300, 3, g * 0.5); }
    },
    run(surf) { S.step(surf); const t = ctx.currentTime; noise(t, 0.07, 500 + Math.random() * 300, 2, 0.14); tone(t, 60 + Math.random() * 20, 0.08, 'sine', 0.12); },
    click() { const t = ctx.currentTime; tone(t, 1800, 0.03, 'square', 0.08); tone(t + 0.04, 1200, 0.03, 'square', 0.06); },
    menu() { const t = ctx.currentTime; bell(t, N(84), 0.25, 0.08, sfx); },
    select() { const t = ctx.currentTime; bell(t, N(79), 0.3, 0.09, sfx); bell(t + 0.07, N(84), 0.4, 0.09, sfx); },
    pickup() { const t = ctx.currentTime, v = [[69, 72, 76], [64, 69, 72], [71, 74, 77], [68, 71, 76]][Math.floor(Math.random() * 4)]; v.forEach((m, i) => bell(t + i * 0.07, N(m), 0.5, 0.08, sfx, (Math.random() - 0.5) * 0.004)); noise(t, 0.05, 2500, 1, 0.08); },
    paper() { const t = ctx.currentTime; noise(t, 0.25, 2500, 0.7, 0.12); noise(t + 0.15, 0.2, 3500, 0.7, 0.08); },
    door() { const t = ctx.currentTime, r = Math.random(), f = 80 + r * 70, d = 0.5 + r * 0.6; noise(t, d, 160 + r * 120, 6, 0.28); tone(t, f, d, 'sawtooth', 0.045, sfx, f * (0.55 + Math.random() * 0.3)); tone(t + 0.1, f * 2.1, d * 0.6, 'triangle', 0.02, sfx, f * 1.6); noise(t + d * 0.9, 0.08, 1400, 2, 0.3); tone(t + d * 0.9, 120, 0.12, 'square', 0.05); },
    locked() { const t = ctx.currentTime; tone(t, 140, 0.08, 'square', 0.12); tone(t + 0.1, 120, 0.1, 'square', 0.12); },
    hide() { const t = ctx.currentTime; noise(t, 0.4, 400, 1, 0.2, sfx, 'lowpass'); },
    heart(rate) { const t = ctx.currentTime; tone(t, 55, 0.12, 'sine', 0.35 * rate, sfx, 40); tone(t + 0.16, 50, 0.14, 'sine', 0.25 * rate, sfx, 38); },
    giggle() { const t = ctx.currentTime; for (let i = 0; i < 5; i++) tone(t + i * 0.09, 700 - i * 40 + Math.random() * 60, 0.08, 'triangle', 0.07, sfx, 500); },
    growl() { const t = ctx.currentTime; tone(t, 70, 1.2, 'sawtooth', 0.12, sfx, 45); noise(t, 1.2, 200, 3, 0.15); },
    skitter() { const t = ctx.currentTime; for (let i = 0; i < 8; i++) noise(t + i * 0.035, 0.03, 3000 + Math.random() * 2000, 4, 0.08); },
    scare() { const t = ctx.currentTime; noise(t, 1.4, 1500, 0.5, 0.9); tone(t, 900, 1.2, 'sawtooth', 0.3, sfx, 120); tone(t, 1340, 1.0, 'square', 0.15, sfx, 200); for (let i = 0; i < 4; i++) bell(t + i * 0.05, N(88 + i), 0.8, 0.12, sfx, 0.06); },
    fuse() { const t = ctx.currentTime; noise(t, 0.3, 4000, 1, 0.2); tone(t, 60, 1.5, 'sawtooth', 0.08, sfx, 120); },
    scrape() { const t = ctx.currentTime; noise(t, 0.6, 2500, 6, 0.25); tone(t, 1800, 0.5, 'sawtooth', 0.05, sfx, 900); },
    swing() { const t = ctx.currentTime; noise(t, 0.18, 1800, 1.5, 0.25); },
    hit(w) { const t = ctx.currentTime, r = Math.random(); tone(t, 150 + r * 40, 0.3, 'square', 0.22, null, 50); tone(t, 55, 0.35, 'sine', 0.5, null, 35); noise(t, 0.2, 900 + r * 400, 1, 0.5);
      if (w === 'machete') { noise(t, 0.25, 4200, 2, 0.35, null, 'highpass'); tone(t, 1900 + r * 300, 0.3, 'triangle', 0.05, null, 1400); }
      else { [520, 1310, 2140].forEach((f, i) => tone(t, f * (1 + r * 0.05), 0.5 - i * 0.1, 'sine', 0.08)); } },
    spray() { const t = ctx.currentTime; noise(t, 0.7, 5000, 0.6, 0.35, null, 'highpass'); },
    squelch() { const t = ctx.currentTime; noise(t, 0.35, 400, 3, 0.4); tone(t, 220, 0.3, 'sine', 0.15, null, 90); },
    hinge() { const t = ctx.currentTime; tone(t, 420, 0.7, 'sawtooth', 0.04, null, 260); noise(t, 0.6, 1200, 9, 0.12); },
    flick() { const t = ctx.currentTime; tone(t, 3000, 0.02, 'square', 0.05); },
    fire() { const t = ctx.currentTime; noise(t, 3, 600, 0.5, 0.5, sfx, 'lowpass'); tone(t, 50, 3, 'sawtooth', 0.15, sfx, 30); },
  };
  function play(n, a) { if (!ctx) return; try { S[n](a); } catch (e) { if (window.SR_AUDIO_DEBUG) console.error('audio ' + n + ': ' + e.message); } }
  // positional: dist in metres, pan -1..1 (left/right of listener)
  function playAt(n, distM, pan, a) {
    if (!ctx) return; const loud = n === 'scream' || n === 'shriek'; const g = ctx.createGain(); g.gain.value = loud ? Math.max(0.35, Math.min(1.3, 10 / (distM + 3))) : Math.max(0, Math.min(1.2, 6 / (distM + 3))); const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.max(loud ? 2500 : 600, 16000 - distM * 700);
    g.connect(lp); lp.connect(p); p.connect(sfx); OUT = g; try { S[n](a); } catch (e) { if (window.SR_AUDIO_DEBUG) console.error('audio ' + n + ': ' + e.message); } OUT = null; setTimeout(() => { try { g.disconnect(); } catch (e) { } }, 4000);
  }
  return { init, setVol, vol, play, playAt, setMode, get ctx() { return ctx; }, get screams() { return screamCount; }, get lastScream() { return lastScream; } };
})();
