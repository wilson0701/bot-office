// FireflyMoon: a cozy incremental about refilling the Moon with fireflies. All art is drawn in code.
(() => {
'use strict';
const Q = new URLSearchParams(location.search); const MANUAL = Q.has('manual');
const $ = id => document.getElementById(id);
const cv = $('c'), cx = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, PW = 370;
// ---------- number formatting ----------
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td'];
function fmt(n, dec) {
  if (!isFinite(n)) return '∞'; if (n < 0) return '-' + fmt(-n, dec);
  if (n < 1000) return n < 10 && dec !== 0 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  if (S && S.set.sci || n >= 1e45) { const e = Math.floor(Math.log10(n)); return (n / Math.pow(10, e)).toFixed(2) + 'e' + e; }
  const e = Math.floor(Math.log10(n) / 3); return (n / Math.pow(1000, e)).toFixed(n / Math.pow(1000, e) < 100 ? 2 : 1) + SUF[e];
}
function ftime(s) { s = Math.floor(s); const h = s / 3600 | 0, m = (s % 3600) / 60 | 0, x = s % 60; return (h ? h + 'h ' : '') + (h || m ? m + 'm ' : '') + x + 's'; }
const rnd = (a, b) => a + Math.random() * (b - a);
// ---------- data ----------
const HELPERS = [
  { id: 'moth', name: 'Moth Friends', ds: 'Soft-winged pals who nudge fireflies into your jar.', base: 15, rate: 0.25, ph: 0, col: '#d9d2c0' },
  { id: 'worm', name: 'Glowworm Burrow', ds: 'A burrow of glowworms, humming with green light.', base: 110, rate: 1.8, ph: 1, col: '#9dff7a' },
  { id: 'lant', name: 'Paper Lantern', ds: 'Warm lanterns that fireflies just can\'t resist.', base: 1200, rate: 14, ph: 2, col: '#ffb45a' },
  { id: 'cap', name: 'Glowcap Grove', ds: 'Mushrooms that drink the dew and breathe out light.', base: 13000, rate: 110, ph: 3, col: '#5af0ff' },
  { id: 'owl', name: 'Owl Courier', ds: 'Owls fly whole sacks of light up to the sky.', base: 150000, rate: 950, ph: 4, col: '#e8c9a0' },
  { id: 'pond', name: 'Starlit Pond', ds: 'A still pond that catches starlight and keeps it.', base: 1.8e6, rate: 9000, ph: 5, col: '#7aa8ff' },
  { id: 'comet', name: 'Comet Tap', ds: 'Tap a passing comet like a maple tree.', base: 2.4e7, rate: 1e5, ph: 6, col: '#ffffff' },
  { id: 'aur', name: 'Aurora Loom', ds: 'Weaves the northern lights into pure moonlight.', base: 3.6e8, rate: 1.2e6, ph: 7, col: '#a6ff9e' },
];
const KIN = [5, 25, 75, 150]; const KINC = [20, 400, 12000, 6e5]; const MILE = [10, 25, 50, 100, 150, 200, 300];
const UPG = [
  { id: 'net', name: 'Wider Net', ds: 'Bigger net, more fireflies per sweep.', cost: l => 20 * Math.pow(2.6, l), max: 12, ph: 0 },
  { id: 'glass', name: 'Clearer Glass', ds: 'Each firefly is worth twice as much.', cost: l => 50 * Math.pow(6.5, l), max: 30, ph: 0 },
  { id: 'lure', name: 'Honey Lure', ds: 'More fireflies drift into the meadow, and faster.', cost: l => 40 * Math.pow(3.4, l), max: 10, ph: 0 },
  { id: 'lit', name: 'Moonlit Jar', ds: 'Each firefly also adds 2% of your glow per second.', cost: l => 3000 * Math.pow(9, l), max: 15, ph: 3 },
  { id: 'gold', name: 'Golden Honey', ds: 'Golden fireflies show up more often.', cost: l => 8000 * Math.pow(12, l), max: 5, ph: 2 },
];
const PHASES = ['Faint Sliver', 'Crescent', 'Bright Crescent', 'First Quarter', 'Young Gibbous', 'Waxing Gibbous', 'Swollen Gibbous', 'Full Moon'];
const PCOST = [30, 650, 14000, 3e5, 6e6, 1.2e8, 3e9, 8e10];
const NGM = n => Math.pow(25, n); // New Moon+ cost multiplier
const CONS = [
  { id: 'net', name: 'The Net', ds: 'Net radius +30%.', c: 2, pts: [[.08, .42], [.12, .36], [.17, .40], [.13, .47]] },
  { id: 'kettle', name: 'The Kettle', ds: 'Offline nights pay 100% instead of 50%.', c: 3, pts: [[.22, .30], [.26, .27], [.30, .31], [.27, .35], [.23, .34]] },
  { id: 'hare', name: 'The Hare', ds: 'Golden fireflies appear twice as often.', c: 4, pts: [[.34, .12], [.38, .17], [.42, .14], [.45, .19], [.40, .22]] },
  { id: 'heron', name: 'The Heron', ds: 'Start every Wish with 10 Moth Friends and 5 Glowworm Burrows.', c: 5, pts: [[.05, .15], [.09, .10], [.12, .16], [.10, .24], [.14, .27]] },
  { id: 'lamp', name: 'The Lamp', ds: 'Helpers cost 10% less.', c: 6, pts: [[.50, .08], [.53, .12], [.50, .16], [.47, .12]] },
  { id: 'whale', name: 'The Whale', ds: 'Each firefly adds another 5% of glow per second.', c: 8, pts: [[.16, .06], [.21, .09], [.26, .08], [.30, .12], [.24, .14], [.19, .13]] },
  { id: 'twin', name: 'The Twins', ds: 'Golden effects last twice as long.', c: 10, pts: [[.58, .30], [.61, .26], [.64, .31], [.62, .36], [.66, .40]] },
  { id: 'crown', name: 'The Crown', ds: 'All glow production ×2.', c: 14, pts: [[.36, .38], [.39, .33], [.42, .37], [.45, .32], [.48, .37], [.42, .41]] },
  { id: 'seed', name: 'The Seed', ds: 'Keep your Jar upgrades when you Wish.', c: 20, pts: [[.04, .30], [.06, .35], [.03, .39]] },
  { id: 'spiral', name: 'The Spiral', ds: 'Helper milestones give ×3 instead of ×2.', c: 30, pts: [[.28, .44], [.31, .41], [.34, .45], [.31, .49], [.27, .48], [.25, .43]] },
];
const FEATS = [
  ['c1', '✧', 'First Light', 'Catch a firefly', s => s.st.caught >= 1], ['c100', '✦', 'Jar Half Full', 'Catch 500 fireflies', s => s.st.caught >= 500],
  ['c5k', '❂', 'Meadow Keeper', 'Catch 5,000 fireflies', s => s.st.caught >= 5000], ['c25k', '✺', 'Lightkeeper', 'Catch 25,000 fireflies', s => s.st.caught >= 25000],
  ['g1k', '☼', 'Warm Glow', 'Earn 1K glow in total', s => s.st.total >= 1e3], ['g1m', '☀', 'Bonfire', 'Earn 1M glow in total', s => s.st.total >= 1e6],
  ['g1b', '✹', 'Lighthouse', 'Earn 1B glow in total', s => s.st.total >= 1e9], ['g1t', '✷', 'Small Sun', 'Earn 1T glow in total', s => s.st.total >= 1e12],
  ['m50', '❦', 'Moth Mother', 'Have 50 Moth Friends', s => s.h.moth >= 50], ['h100', '❀', 'Grand Grove', 'Have 100 of any helper', s => Math.max(...Object.values(s.h)) >= 100],
  ['all', '❖', 'Full Meadow', 'Have at least one of every helper', s => HELPERS.every(h => s.h[h.id] > 0)],
  ['gold1', '✪', 'Lucky Spark', 'Catch a golden firefly', s => s.st.golden >= 1], ['gold20', '✫', 'Gold Rush', 'Catch 20 golden fireflies', s => s.st.golden >= 20],
  ['p4', '◐', 'Half Bright', 'Reach First Quarter', s => s.phase >= 4], ['w1', '✶', 'Make a Wish', 'Make your first Wish', s => s.st.wishes >= 1],
  ['w5', '✴', 'Wishful', 'Make 5 Wishes', s => s.st.wishes >= 5], ['cons5', '☄', 'Stargazer', 'Draw 5 constellations', s => s.cons.length >= 5],
  ['full', '●', 'Full Moon', 'Refill the Moon', s => s.st.ends >= 1], ['fast', '⧗', 'Before Dawn', 'Refill the Moon in under 2 hours of play', s => s.best > 0 && s.best < 7200],
  ['ng1', '◉', 'Another Night', 'Finish a New Moon+ night', s => s.st.ends >= 2], ['frenzy', '⚡', 'Firestorm', 'Catch 60 fireflies during one golden frenzy', s => s.st.bestFrenzy >= 60],
];
// ---------- state ----------
const KEY = 'fireflymoon.save.v1';
function fresh() { return { v: 1, glow: 0, run: 0, h: Object.fromEntries(HELPERS.map(h => [h.id, 0])), kin: Object.fromEntries(HELPERS.map(h => [h.id, 0])), u: Object.fromEntries(UPG.map(u => [u.id, 0])), phase: 0, stars: 0, starsEarned: 0, cons: [], feats: [], ng: 0, ended: false, endless: 0, play: 0, nightPlay: 0, best: 0, last: Date.now(),
  st: { caught: 0, total: 0, golden: 0, wishes: 0, ends: 0, bestFrenzy: 0 }, set: { master: 0.8, music: 0.6, sfx: 0.8, muted: false, quality: 'high', motion: true, sci: false, nums: true } }; }
let S = fresh();
function save() { S.last = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
function load() { try { const r = localStorage.getItem(KEY); if (!r) return false; const o = JSON.parse(r); const f = fresh(); S = Object.assign(f, o); for (const k of ['h', 'kin', 'u', 'st', 'set']) S[k] = Object.assign(f[k], o[k] || {}); return true; } catch (e) { return false; } }
const has = c => S.cons.includes(c);
// ---------- economy ----------
const nightMult = () => 1 + S.ng * 0.5;
function globalMult() { return (1 + 0.05 * S.starsEarned) * (1 + 0.01 * S.feats.length) * (1 + 0.1 * S.phase) * (has('crown') ? 2 : 1) * nightMult() * (1 + 0.25 * S.endless) * (buff.frenzy > 0 ? 7 : 1); }
function hMult(h) { const n = S.h[h.id]; let m = Math.pow(2, S.kin[h.id]); const mb = has('spiral') ? 3 : 2; for (const x of MILE) if (n >= x) m *= mb; return m; }
function hRate(h) { return h.rate * S.h[h.id] * hMult(h); }
function lps() { let s = 0; for (const h of HELPERS) s += hRate(h); return s * globalMult(); }
function catchVal() { return (Math.pow(2, S.u.glass) * (1 + 0.5 * S.phase)) * globalMult() + lps() * (0.02 * S.u.lit + (has('whale') ? 0.05 : 0)); }
function hCost(h, n = S.h[h.id]) { return h.base * Math.pow(1.15, n) * (has('lamp') ? 0.9 : 1); }
function hCostN(h, k) { const r = 1.15, c0 = hCost(h); return c0 * (Math.pow(r, k) - 1) / (r - 1); }
function hMaxN(h) { const c0 = hCost(h), r = 1.15; return Math.max(0, Math.floor(Math.log(S.glow * (r - 1) / c0 + 1) / Math.log(r))); }
function kinCost(h) { return h.base * KINC[S.kin[h.id]] * 10; }
function kinReady(h) { const k = S.kin[h.id]; return k < KIN.length && S.h[h.id] >= KIN[k]; }
function offerCost() { if (S.phase < 8) return PCOST[S.phase] * NGM(S.ng); return PCOST[7] * NGM(S.ng) * Math.pow(30, S.endless + 1); }
function netR() { return (44 + 9 * S.u.net) * (has('net') ? 1.3 : 1) * (buff.swarm > 0 ? 1.5 : 1) * Math.min(1.2, Math.max(.75, Math.min(W - PW, H) / 800)); }
function starsGain() { return Math.floor(Math.cbrt(S.run / 1e6)); }
function wishOK() { return S.phase >= 4; }
function earn(v) { S.glow += v; S.run += v; S.st.total += v; }
// ---------- world ----------
const flies = [], parts = [], texts = [], streaks = [], comets = []; let golden = null, goldT = 40, combo = 0, comboT = 0, frenzyCatch = 0;
const buff = { frenzy: 0, swarm: 0 };
const mouse = { x: -999, y: -999, on: false, px: 0, py: 0 };
let stars = [], hills = [], grass = [], trees = [], tNow = 0, screen = 'title', moonGlow = 0, shake = 0, endT = 0;
function layout() {
  DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * DPR; cv.height = H * DPR;
  PW = W < 760 ? 0 : Math.min(370, Math.max(300, W * 0.3)); document.documentElement.style.setProperty('--pw', PW + 'px');
  stars = []; for (let i = 0; i < 260; i++) stars.push({ x: Math.random(), y: Math.pow(Math.random(), 1.4) * 0.7, r: Math.random() * 1.3 + .2, p: Math.random() * 6, s: rnd(.5, 2) });
  hills = [0, 1, 2].map(k => { const pts = []; const ph = Math.random() * 9; for (let x = 0; x <= 60; x++) pts.push(Math.sin(x * .21 + ph) * 18 + Math.sin(x * .07 + ph * 2) * 30 + Math.sin(x * .5 + ph) * 5); return pts; });
  trees = []; for (let i = 0; i < 26; i++) trees.push({ x: Math.random(), s: rnd(.6, 1.3), l: Math.random() < .5 ? 0 : 1 });
  grass = []; const n = Math.floor(W / 5); for (let i = 0; i < n; i++) grass.push({ x: i * 5 + rnd(-2, 2), h: rnd(10, 30), p: Math.random() * 6 });
}
const SW = () => (screen === 'title' || screen === 'end') ? W : W - PW; const SH = () => W < 760 && screen !== 'title' && screen !== 'end' ? H * 0.58 : H;
const ground = x => SH() - 70 - (hills[2] ? hills[2][Math.max(0, Math.min(60, Math.round(x / W * 60)))] * 0.4 : 0);
function moonPos() { if (screen === 'title' && Q.has('cover')) return { x: W * 0.5, y: SH() * 0.6, r: Math.min(W, SH()) * 0.15 }; if (screen === 'title') return { x: W * 0.8, y: SH() * 0.24, r: Math.max(40, Math.min(W, SH()) * 0.12) }; return { x: SW() * 0.5, y: SH() * 0.3, r: Math.max(40, Math.min(SW(), SH()) * 0.13) }; }
function jarPos() { return { x: SW() * 0.5, y: SH() - 64 }; }
function spawnFly(gold) {
  const f = { x: rnd(30, SW() - 30), y: rnd(SH() * 0.42, SH() - 90), vx: rnd(-20, 20), vy: rnd(-12, 12), p: Math.random() * 6, a: 0, gold: !!gold, t: 0 };
  if (gold) { f.x = Math.random() < .5 ? -10 : SW() + 10; f.y = rnd(SH() * .4, SH() * .75); f.vx = f.x < 0 ? 55 : -55; } flies.push(f); return f;
}
function maxFlies() { return 12 + 5 * S.u.lure + (buff.swarm > 0 ? 25 : 0); }
function spawnRate() { return 1.3 + 0.55 * S.u.lure; }
let spawnAcc = 0;
function catchFly(f) {
  const i = flies.indexOf(f); if (i < 0) return; flies.splice(i, 1);
  if (f.gold) return catchGolden(f);
  const v = catchVal(); earn(v); S.st.caught++; combo++; comboT = 0.9; if (buff.frenzy > 0) frenzyCatch++;
  const j = jarPos(); streaks.push({ x: f.x, y: f.y, sx: f.x, sy: f.y, t: 0, c: '#ffe68a' });
  if (S.set.nums) texts.push({ x: f.x, y: f.y - 8, t: 0, s: '+' + fmt(v), c: '#fff2b8' });
  for (let k = 0; k < (S.set.quality === 'high' ? 6 : 2); k++) parts.push({ x: f.x, y: f.y, vx: rnd(-60, 60), vy: rnd(-60, 30), t: 0, l: rnd(.4, .9), c: '#ffe68a', r: rnd(1, 2.4) });
  AU.catchN(combo - 1);
}
function catchGolden(f) {
  S.st.golden++; AU.golden(); shake = 0.3; const dur = has('twin') ? 2 : 1; const r = Math.random();
  let msg;
  if (r < 0.45) { buff.frenzy = 20 * dur; frenzyCatch = 0; msg = 'Firefly Frenzy! All glow ×7 for ' + (20 * dur) + 's'; }
  else if (r < 0.8) { const v = Math.max(catchVal() * 30, Math.min(S.glow * 0.2, lps() * 600)) + 10; earn(v); msg = 'Windfall! +' + fmt(v) + ' glow'; }
  else { buff.swarm = 15 * dur; for (let k = 0; k < 30; k++) spawnFly(); msg = 'Swarm! A cloud of fireflies and a bigger net'; }
  toast('✪ ' + msg); for (let k = 0; k < 40; k++) parts.push({ x: f.x, y: f.y, vx: rnd(-160, 160), vy: rnd(-160, 160), t: 0, l: rnd(.6, 1.4), c: '#ffd34a', r: rnd(1.5, 3.5) });
}
function update(dt) {
  tNow += dt; if (screen !== 'game' && screen !== 'end') { ambient(dt); return; }
  if (screen === 'end') { endT += dt; ambient(dt); return; }
  S.play += dt; S.nightPlay += dt;
  const l = lps(); earn(l * dt);
  if (buff.frenzy > 0) { buff.frenzy -= dt; if (buff.frenzy <= 0) { S.st.bestFrenzy = Math.max(S.st.bestFrenzy, frenzyCatch); } }
  if (buff.swarm > 0) buff.swarm -= dt;
  comboT -= dt; if (comboT <= 0) combo = 0;
  spawnAcc += dt * spawnRate(); while (spawnAcc > 1) { spawnAcc--; if (flies.filter(f => !f.gold).length < maxFlies()) spawnFly(); }
  if (S.phase >= 2) { goldT -= dt * (has('hare') ? 2 : 1) * (1 + 0.35 * S.u.gold); if (goldT <= 0 && !flies.some(f => f.gold)) { spawnFly(true); goldT = rnd(55, 110); } }
  const R = netR();
  for (let i = flies.length - 1; i >= 0; i--) { const f = flies[i]; f.t += dt; f.p += dt * 3;
    if (f.gold) { f.y += Math.sin(f.t * 2) * 30 * dt; f.x += f.vx * dt; if (f.x < -40 || f.x > SW() + 40) { flies.splice(i, 1); continue; } }
    else { f.vx += rnd(-60, 60) * dt; f.vy += rnd(-50, 50) * dt; f.vx *= 0.985; f.vy *= 0.985; const sp = Math.hypot(f.vx, f.vy); if (sp > 40) { f.vx *= 40 / sp; f.vy *= 40 / sp; }
      f.x += f.vx * dt; f.y += f.vy * dt; if (f.x < 20) f.vx += 30 * dt * 4; if (f.x > SW() - 20) f.vx -= 30 * dt * 4; if (f.y < SH() * .35) f.vy += 80 * dt; if (f.y > SH() - 80) f.vy -= 80 * dt; f.a = Math.min(1, f.a + dt * 2); }
    if (mouse.on && Math.hypot(f.x - mouse.x, f.y - mouse.y) < R + (f.gold ? 10 : 0)) catchFly(f);
  }
  // helper visuals: moths ferry lights
  if (S.h.moth && Math.random() < dt * Math.min(6, S.h.moth * 0.3)) { const j = jarPos(); streaks.push({ x: rnd(0, SW()), y: rnd(SH() * .5, SH() - 60), t: 0, c: '#fff' }); }
  if (S.h.comet && Math.random() < dt * Math.min(0.5, 0.04 + S.h.comet * 0.01)) comets.push({ x: rnd(0, SW()), y: rnd(0, SH() * .2), t: 0, a: rnd(.4, .7) });
  ambient(dt); checkFeats(dt);
}
function ambient(dt) {
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 40 * dt; p.vx *= .97; if (p.t > p.l) parts.splice(i, 1); }
  for (let i = texts.length - 1; i >= 0; i--) { const t = texts[i]; t.t += dt; t.y -= 30 * dt; if (t.t > 1.1) texts.splice(i, 1); }
  const j = jarPos(); for (let i = streaks.length - 1; i >= 0; i--) { const s = streaks[i]; s.t += dt * 1.8; if (s.t >= 1) { streaks.splice(i, 1); moonGlow = Math.min(1, moonGlow + .02); } }
  for (let i = comets.length - 1; i >= 0; i--) { comets[i].t += dt; if (comets[i].t > 1.6) comets.splice(i, 1); }
  if (screen !== 'game') { if (flies.length < 26 && Math.random() < dt * 4) spawnFly(); for (const f of flies) { f.vx += rnd(-60, 60) * dt; f.vy += rnd(-50, 50) * dt; f.vx *= .985; f.vy *= .985; f.x += f.vx * dt; f.y += f.vy * dt; f.p += dt * 3; f.a = Math.min(1, f.a + dt); if (f.x < 20 || f.x > SW() - 20) f.vx *= -1; if (f.y < SH() * .35 || f.y > SH() - 70) f.vy *= -1; } }
  moonGlow *= Math.pow(0.6, dt); shake = Math.max(0, shake - dt);
}
// ---------- feats ----------
let featAcc = 0;
function checkFeats(dt) { featAcc += dt; if (featAcc < 0.5) return; featAcc = 0; for (const f of FEATS) if (!S.feats.includes(f[0]) && f[4](S)) { S.feats.push(f[0]); toast(f[1] + ' Feat unlocked: ' + f[2]); AU.feat(); dirty = true; } }
// ---------- actions ----------
function buyHelper(id, n) {
  const h = HELPERS.find(x => x.id === id); if (!h || S.phase < h.ph) return false;
  let k = n === 'max' ? hMaxN(h) : n; if (k < 1) { AU.deny(); return false; }
  const c = hCostN(h, k); if (c > S.glow + 1e-9) { AU.deny(); return false; }
  S.glow -= c; S.h[id] += k; AU.buy(); dirty = true; return true;
}
function buyKin(id) { const h = HELPERS.find(x => x.id === id); if (!kinReady(h)) return false; const c = kinCost(h); if (c > S.glow) { AU.deny(); return false; } S.glow -= c; S.kin[id]++; AU.buy(); dirty = true; return true; }
function buyUpg(id) { const u = UPG.find(x => x.id === id); const l = S.u[id]; if (!u || l >= u.max || S.phase < u.ph) return false; const c = u.cost(l); if (c > S.glow) { AU.deny(); return false; } S.glow -= c; S.u[id]++; AU.buy(); dirty = true; return true; }
function offer() {
  const c = offerCost(); if (S.glow < c) { AU.deny(); return false; }
  S.glow -= c; AU.offer(); moonGlow = 1; shake = .4;
  const mp = moonPos(); for (let k = 0; k < 80; k++) parts.push({ x: mp.x, y: mp.y, vx: rnd(-220, 220), vy: rnd(-220, 220), t: 0, l: rnd(.8, 2), c: '#fff4c8', r: rnd(1, 3) });
  if (S.phase < 8) { S.phase++; AU.setLayer(S.phase); if (S.phase === 8) { finish(); return true; }
    const nh = HELPERS.find(h => h.ph === S.phase); toast('◐ The Moon grows: ' + PHASES[S.phase - 1] + (nh ? ' • New helper: ' + nh.name : ''));
    if (S.phase === 2) toast('✪ Golden fireflies now visit the meadow'); if (S.phase === 4) toast('✶ You can now Make a Wish (Stars tab)');
  } else { S.endless++; toast('● Moonbeyond ' + S.endless + ': all glow +25%'); }
  dirty = true; save(); return true;
}
function wish() {
  if (!wishOK()) return false; const g = starsGain(); if (g < 1) return false;
  S.stars += g; S.starsEarned += g; S.st.wishes++; S.glow = 0; S.run = 0;
  for (const h of HELPERS) { S.h[h.id] = 0; S.kin[h.id] = 0; } if (!has('seed')) for (const u of UPG) S.u[u.id] = 0;
  if (has('heron')) { S.h.moth = 10; S.h.worm = 5; }
  flies.length = 0; AU.wish(); toast('✶ You wished on the stars: +' + g + ' stardust'); dirty = true; save(); return true;
}
function buyCons(id) { const c = CONS.find(x => x.id === id); if (!c || has(id) || S.stars < c.c) { AU.deny(); return false; } S.stars -= c.c; S.cons.push(id); AU.feat(); toast('☄ Constellation drawn: ' + c.name); dirty = true; save(); return true; }
function finish() {
  S.st.ends++; S.ended = true; const t = S.nightPlay; if (!S.best || t < S.best) S.best = t; checkFeats(1); save();
  screen = 'end'; endT = 0; showEnd(t);
}
// ---------- render ----------
const hex6 = c => c.length === 4 ? '#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c;
const glowSpr = {}; function spr(col, r) { col = hex6(col); const k = col + r; if (glowSpr[k]) return glowSpr[k]; const c = document.createElement('canvas'); c.width = c.height = r * 2; const g = c.getContext('2d'); const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.12, col); gr.addColorStop(0.4, col + '55'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return glowSpr[k] = c; }
function moonFrac() { if (screen === 'title') return 0.5 + 0.08 * Math.sin(tNow * .2); return Math.min(1, S.phase / 8 + (S.phase < 8 ? Math.min(1, S.glow / offerCost()) / 8 * 0.35 : 0)); }
function drawMoon() {
  const { x, y, r } = moonPos(); const f = moonFrac(); const lit = Math.min(1, f + moonGlow * .1);
  const halo = r * (2.2 + lit * 2.5 + moonGlow); const hg = cx.createRadialGradient(x, y, r * .8, x, y, halo); hg.addColorStop(0, `rgba(255,240,200,${.12 + lit * .3 + moonGlow * .3})`); hg.addColorStop(1, 'rgba(255,240,200,0)'); cx.fillStyle = hg; cx.fillRect(x - halo, y - halo, halo * 2, halo * 2);
  cx.fillStyle = '#1a1d33'; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill();
  cx.save(); cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.clip();
  const mg = cx.createRadialGradient(x - r * .3, y - r * .3, r * .1, x, y, r); mg.addColorStop(0, '#fffbe8'); mg.addColorStop(1, '#e8d9a8');
  cx.fillStyle = mg; cx.beginPath();
  if (lit >= 0.999) cx.arc(x, y, r, 0, 7); else if (lit > 0.001) { cx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, false); cx.ellipse(x, y, Math.abs(r * (1 - 2 * lit)), r, 0, Math.PI / 2, Math.PI * 1.5, lit < .5); }
  cx.fill();
  cx.fillStyle = 'rgba(120,110,90,.18)'; [[-.3, -.2, .22], [.25, .3, .16], [.1, -.45, .1], [-.35, .4, .12], [.45, -.1, .09]].forEach(c => { cx.beginPath(); cx.arc(x + c[0] * r, y + c[1] * r, c[2] * r, 0, 7); cx.fill(); });
  cx.restore();
}
function drawSky() {
  const f = moonFrac(); const g = cx.createLinearGradient(0, 0, 0, SH());
  g.addColorStop(0, `rgb(${5 + f * 8},${8 + f * 14},${23 + f * 30})`); g.addColorStop(0.75, `rgb(${18 + f * 20},${28 + f * 30},${70 + f * 40})`); g.addColorStop(1, `rgb(${30 + f * 20},${30 + f * 24},${70 + f * 30})`);
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  for (const s of stars) { const a = .35 + .65 * (0.5 + 0.5 * Math.sin(tNow * s.s + s.p)); cx.globalAlpha = a; cx.fillStyle = '#fff'; cx.fillRect(s.x * SW(), s.y * SH(), s.r, s.r); } cx.globalAlpha = 1;
  // constellations drawn into the sky
  for (const c of CONS) { if (!has(c.id) && !(screen === 'title' && c.id === 'crown')) continue; const pts = c.pts.map(p => [p[0] * SW() * 1.5 % SW(), p[1] * SH()]);
    cx.strokeStyle = 'rgba(190,210,255,.35)'; cx.lineWidth = 1; cx.beginPath(); pts.forEach((p, i) => i ? cx.lineTo(p[0], p[1]) : cx.moveTo(p[0], p[1])); cx.stroke();
    for (const p of pts) cx.drawImage(spr('#bcd2ff', 8), p[0] - 8, p[1] - 8); }
  if (S.h.aur) { const n = Math.min(4, 1 + (S.h.aur / 10 | 0)); for (let k = 0; k < n; k++) { cx.beginPath(); for (let x = 0; x <= SW(); x += 20) { const yy = SH() * (.12 + k * .05) + Math.sin(x * .006 + tNow * .4 + k) * 30; x ? cx.lineTo(x, yy) : cx.moveTo(x, yy); }
    cx.strokeStyle = k % 2 ? 'rgba(160,120,255,.12)' : 'rgba(120,255,170,.13)'; cx.lineWidth = 26; cx.stroke(); } }
  for (const c of comets) { const px = c.x + c.t * 300, py = c.y + c.t * 140; const a = Math.sin(c.t / 1.6 * Math.PI); const g2 = cx.createLinearGradient(px, py, px - 120, py - 56); g2.addColorStop(0, `rgba(255,255,255,${a})`); g2.addColorStop(1, 'rgba(255,255,255,0)'); cx.strokeStyle = g2; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px - 120, py - 56); cx.stroke(); }
}
function drawLand() {
  const cols = ['#101634', '#0b1028', '#070b1d']; const f = moonFrac();
  hills.forEach((pts, k) => { const base = SH() - 160 + k * 55; cx.fillStyle = cols[k]; cx.beginPath(); cx.moveTo(0, SH()); for (let i = 0; i <= 60; i++) cx.lineTo(i / 60 * W, base + pts[i] * (1 - k * .3)); cx.lineTo(W, SH()); cx.closePath(); cx.fill();
    if (k < 2) for (const t of trees) if (t.l === k) { const tx = t.x * W, ty = base + pts[Math.round(t.x * 60)] * (1 - k * .3) + 4, s = t.s * (k ? 26 : 18); cx.fillStyle = cols[k]; cx.beginPath(); cx.moveTo(tx, ty - s * 2.2); cx.lineTo(tx - s * .6, ty); cx.lineTo(tx + s * .6, ty); cx.fill(); }
    if (k === 0) { cx.strokeStyle = `rgba(255,240,200,${.05 + f * .12})`; cx.lineWidth = 1.5; cx.beginPath(); for (let i = 0; i <= 60; i++) cx.lineTo(i / 60 * W, base + pts[i]); cx.stroke(); } });
  if (S.h.pond) { const px = SW() * .82, py = SH() - 50; cx.fillStyle = '#0d1a3e'; cx.beginPath(); cx.ellipse(px, py, 90, 18, 0, 0, 7); cx.fill(); cx.drawImage(spr('#9fc0ff', 40), px - 40 + Math.sin(tNow) * 4, py - 40); }
  if (S.h.owl) { const tx = SW() * .1; cx.strokeStyle = '#05081a'; cx.lineWidth = 16; cx.beginPath(); cx.moveTo(tx, SH()); cx.quadraticCurveTo(tx + 10, SH() * .6, tx - 10, SH() * .42); cx.stroke(); cx.lineWidth = 6; cx.beginPath(); cx.moveTo(tx, SH() * .55); cx.lineTo(tx + 120, SH() * .5); cx.stroke();
    const n = Math.min(5, S.h.owl); for (let i = 0; i < n; i++) { const ox = tx + 25 + i * 22, oy = SH() * .5 - 14 + i * -.9; cx.fillStyle = '#2a2236'; cx.beginPath(); cx.ellipse(ox, oy, 8, 11, 0, 0, 7); cx.fill(); const bl = (tNow + i) % 4 < .15 ? 0.3 : 2; cx.fillStyle = '#ffd36a'; cx.fillRect(ox - 4, oy - 5, 2.5, bl); cx.fillRect(ox + 1.5, oy - 5, 2.5, bl); } }
  if (S.h.lant) { const n = Math.min(9, S.h.lant); for (let i = 0; i < n; i++) { const lx = SW() * (.12 + i * .095), ly = SH() * .4 + Math.sin(i * 1.7) * 18 + Math.sin(tNow * .8 + i) * 4; cx.drawImage(spr('#ffb45a', 28), lx - 28, ly - 28); cx.fillStyle = '#ffcf8a'; cx.fillRect(lx - 5, ly - 7, 10, 14); cx.fillStyle = '#7a3a1a'; cx.fillRect(lx - 6, ly - 8, 12, 2); cx.fillRect(lx - 6, ly + 6, 12, 2); } }
  if (S.h.cap) { const n = Math.min(14, S.h.cap); for (let i = 0; i < n; i++) { const mx = SW() * (.05 + ((i * .37) % 1) * .9), my = SH() - 30 - (i % 3) * 6; const pu = .7 + .3 * Math.sin(tNow * 2 + i); cx.globalAlpha = pu; cx.drawImage(spr('#5af0ff', 20), mx - 20, my - 26); cx.globalAlpha = 1; cx.fillStyle = '#cdeff5'; cx.fillRect(mx - 1.5, my - 8, 3, 9); cx.fillStyle = '#5af0ff'; cx.beginPath(); cx.ellipse(mx, my - 8, 7, 4, 0, Math.PI, 0); cx.fill(); } }
  if (S.h.worm) { const n = Math.min(30, S.h.worm * 2); for (let i = 0; i < n; i++) { const wx = (i * 97.3) % SW(), wy = SH() - 18 - (i * 13 % 20); cx.globalAlpha = .5 + .5 * Math.sin(tNow * 3 + i); cx.drawImage(spr('#9dff7a', 6), wx - 6, wy - 6); } cx.globalAlpha = 1; }
  // grass
  cx.strokeStyle = '#04071a'; cx.lineWidth = 2; cx.beginPath(); const sway = S.set.motion ? 1 : 0;
  for (const g of grass) { if (g.x > SW() + 10) break; const b = SH(); cx.moveTo(g.x, b); cx.quadraticCurveTo(g.x, b - g.h * .6, g.x + Math.sin(tNow * 1.3 + g.p) * 5 * sway, b - g.h); } cx.stroke();
}
function drawJar() {
  const { x, y } = jarPos(); const fill = screen === 'title' ? .4 : Math.min(1, S.glow / offerCost()); const w = 46, h = 60;
  const ready = fill >= 1 && screen === 'game'; const gl = .5 + fill * 1.2 + (ready ? .4 * Math.sin(tNow * 5) : 0);
  cx.globalAlpha = Math.min(1, gl * .8); cx.drawImage(spr('#ffe68a', 90), x - 90, y - 90 - 5); cx.globalAlpha = 1;
  cx.save(); cx.beginPath(); cx.roundRect(x - w / 2, y - h / 2, w, h, 12); cx.clip();
  const fy = y + h / 2 - h * fill; const g = cx.createLinearGradient(0, fy, 0, y + h / 2); g.addColorStop(0, '#fff6c0'); g.addColorStop(1, '#ffb53a'); cx.fillStyle = g; cx.fillRect(x - w / 2, fy, w, h);
  for (let i = 0; i < 6; i++) { const px = x + Math.sin(tNow * 1.3 + i * 2) * 14, py = y + h / 2 - ((tNow * 10 + i * 13) % (h * Math.max(.2, fill))); cx.drawImage(spr('#fff3a0', 6), px - 6, py - 6); }
  cx.restore();
  cx.strokeStyle = 'rgba(220,235,255,.75)'; cx.lineWidth = 2.5; cx.beginPath(); cx.roundRect(x - w / 2, y - h / 2, w, h, 12); cx.stroke();
  cx.fillStyle = 'rgba(255,255,255,.25)'; cx.fillRect(x - w / 2 + 7, y - h / 2 + 8, 4, h - 20);
  cx.fillStyle = '#8a5a34'; cx.fillRect(x - w / 2 - 3, y - h / 2 - 9, w + 6, 10); cx.fillStyle = '#b07a48'; cx.fillRect(x - w / 2 - 3, y - h / 2 - 9, w + 6, 3);
}
function drawFlies() {
  for (const f of flies) { const b = .55 + .45 * Math.sin(f.p); if (f.gold) { const s = 26 + 6 * Math.sin(tNow * 8); cx.drawImage(spr('#ffc21a', 34), f.x - s, f.y - s, s * 2, s * 2); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(f.x, f.y, 3, 0, 7); cx.fill(); continue; }
    cx.globalAlpha = f.a * b; cx.drawImage(spr('#d8ff5a', 20), f.x - 20, f.y - 20); cx.fillStyle = '#fbffd8'; cx.fillRect(f.x - 1, f.y - 1, 2.2, 2.2); cx.globalAlpha = 1; }
  const j = jarPos(); for (const s of streaks) { const t = s.t, e = t * t * (3 - 2 * t); const mx = (s.x + j.x) / 2, my = Math.min(s.y, j.y) - 80;
    const px = (1 - e) * (1 - e) * s.x + 2 * (1 - e) * e * mx + e * e * j.x, py = (1 - e) * (1 - e) * s.y + 2 * (1 - e) * e * my + e * e * (j.y - 20); cx.globalAlpha = 1 - t * .5; cx.drawImage(spr(s.c === '#fff' ? '#e8e2ff' : '#ffe68a', 9), px - 9, py - 9); }
  cx.globalAlpha = 1;
  if (S.h.moth) { const n = Math.min(10, S.h.moth); for (let i = 0; i < n; i++) { const a = tNow * (.4 + i * .05) + i * 2.1; const mx = SW() * .5 + Math.cos(a) * SW() * (.15 + (i % 4) * .08), my = SH() * .62 + Math.sin(a * 1.7) * 60; const fl = Math.abs(Math.sin(tNow * 18 + i)) * 6 + 1;
    cx.fillStyle = 'rgba(230,222,200,.85)'; cx.beginPath(); cx.ellipse(mx - 3, my, 4, fl, -.4, 0, 7); cx.ellipse(mx + 3, my, 4, fl, .4, 0, 7); cx.fill(); } }
  for (const p of parts) { cx.globalAlpha = Math.max(0, 1 - p.t / p.l); cx.fillStyle = p.c; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 7); cx.fill(); } cx.globalAlpha = 1;
  cx.font = 'bold 15px Trebuchet MS, sans-serif'; cx.textAlign = 'center'; for (const t of texts) { cx.globalAlpha = Math.max(0, 1 - t.t); cx.fillStyle = t.c; cx.fillText(t.s, t.x, t.y); } cx.globalAlpha = 1;
}
function drawNet() {
  if (screen !== 'game' || mouse.x < 0 || mouse.x > SW()) return; const R = netR(); const x = mouse.x, y = mouse.y;
  cx.strokeStyle = buff.swarm > 0 ? 'rgba(255,215,100,.8)' : 'rgba(230,236,255,.55)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(x, y, R, 0, 7); cx.stroke();
  cx.save(); cx.beginPath(); cx.arc(x, y, R, 0, 7); cx.clip(); cx.strokeStyle = 'rgba(230,236,255,.12)'; cx.lineWidth = 1; cx.beginPath(); for (let k = -R; k <= R; k += 9) { cx.moveTo(x + k, y - R); cx.lineTo(x + k + R * .3, y + R); cx.moveTo(x - R, y + k); cx.lineTo(x + R, y + k + R * .3); } cx.stroke(); cx.restore();
  cx.strokeStyle = '#a07040'; cx.lineWidth = 4; cx.beginPath(); cx.moveTo(x + R * .7, y + R * .7); cx.lineTo(x + R * 1.5, y + R * 1.6); cx.stroke();
}
function drawEnd() {
  if (screen !== 'end') return; const a = Math.min(1, endT / 3); const mp = moonPos(); const g = cx.createRadialGradient(mp.x, mp.y, 0, mp.x, mp.y, Math.max(W, H)); g.addColorStop(0, `rgba(255,248,220,${.5 * a})`); g.addColorStop(1, 'rgba(255,248,220,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  if (Math.random() < .6) parts.push({ x: rnd(0, W), y: H + 5, vx: rnd(-10, 10), vy: rnd(-140, -60), t: 0, l: rnd(3, 6), c: Math.random() < .2 ? '#ffd34a' : '#e6ff8a', r: rnd(1, 2.6) });
}
function render() {
  cx.setTransform(DPR, 0, 0, DPR, 0, 0); const sk = shake > 0 && S.set.motion ? shake * 6 : 0; if (sk) cx.translate(rnd(-sk, sk), rnd(-sk, sk));
  drawSky(); drawMoon(); drawLand(); drawJar(); drawFlies(); drawEnd(); drawNet();
}
// ---------- UI ----------
let tab = 'helpers', amt = 1, dirty = true; const list = $('list');
function toast(s) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = s; $('toasts').appendChild(d); setTimeout(() => d.remove(), 4100); while ($('toasts').children.length > 4) $('toasts').firstChild.remove(); }
const icons = {};
function icon(kind, id) { const k = kind + id; if (icons[k]) return icons[k]; const c = document.createElement('canvas'); c.width = c.height = 92; const g = c.getContext('2d'); g.scale(2, 2); g.fillStyle = '#060920'; g.fillRect(0, 0, 46, 46);
  const glow = (x, y, col, r) => { col = hex6(col); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, '#fff'); gr.addColorStop(.2, col); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  if (kind === 'h') { const h = HELPERS.find(x => x.id === id); glow(23, 23, h.col, 20); g.fillStyle = h.col; g.strokeStyle = h.col;
    if (id === 'moth') { g.fillStyle = '#efe6d0'; g.beginPath(); g.ellipse(17, 22, 8, 11, -.5, 0, 7); g.ellipse(29, 22, 8, 11, .5, 0, 7); g.fill(); g.fillStyle = '#5a4a3a'; g.fillRect(22, 14, 2, 18); }
    if (id === 'worm') { g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, 30); g.bezierCurveTo(16, 18, 26, 38, 36, 24); g.stroke(); }
    if (id === 'lant') { g.fillStyle = '#ffcf8a'; g.beginPath(); g.ellipse(23, 24, 10, 13, 0, 0, 7); g.fill(); g.fillStyle = '#7a3a1a'; g.fillRect(17, 10, 12, 3); g.fillRect(17, 36, 12, 3); }
    if (id === 'cap') { g.fillStyle = '#cdeff5'; g.fillRect(21, 22, 5, 14); g.fillStyle = '#5af0ff'; g.beginPath(); g.ellipse(23, 22, 14, 9, 0, Math.PI, 0); g.fill(); }
    if (id === 'owl') { g.fillStyle = '#5a4a5a'; g.beginPath(); g.ellipse(23, 25, 11, 14, 0, 0, 7); g.fill(); g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(19, 21, 3.5, 0, 7); g.arc(27, 21, 3.5, 0, 7); g.fill(); }
    if (id === 'pond') { g.fillStyle = '#1a3a7a'; g.beginPath(); g.ellipse(23, 30, 17, 7, 0, 0, 7); g.fill(); glow(23, 30, '#cfe0ff', 6); }
    if (id === 'comet') { g.lineWidth = 3; const lg = g.createLinearGradient(8, 8, 32, 32); lg.addColorStop(0, '#fff0'); lg.addColorStop(1, '#fff'); g.strokeStyle = lg; g.beginPath(); g.moveTo(8, 8); g.lineTo(32, 32); g.stroke(); glow(32, 32, '#fff', 7); }
    if (id === 'aur') { g.lineWidth = 6; g.strokeStyle = '#a6ff9e88'; g.beginPath(); g.moveTo(4, 26); g.bezierCurveTo(16, 10, 28, 36, 42, 16); g.stroke(); g.strokeStyle = '#b78aff88'; g.beginPath(); g.moveTo(4, 32); g.bezierCurveTo(18, 18, 30, 40, 42, 24); g.stroke(); } }
  else if (kind === 'u') { glow(23, 23, '#ffe68a', 18); g.strokeStyle = '#dfe8ff'; g.lineWidth = 2;
    if (id === 'net') { g.beginPath(); g.arc(20, 20, 11, 0, 7); g.stroke(); g.strokeStyle = '#a07040'; g.lineWidth = 3; g.beginPath(); g.moveTo(28, 28); g.lineTo(40, 40); g.stroke(); }
    else if (id === 'lure') { g.fillStyle = '#ffb53a'; g.beginPath(); g.moveTo(23, 10); g.bezierCurveTo(36, 26, 32, 36, 23, 36); g.bezierCurveTo(14, 36, 10, 26, 23, 10); g.fill(); }
    else if (id === 'gold') { glow(23, 23, '#ffc21a', 16); } else { g.beginPath(); g.roundRect(15, 13, 16, 22, 5); g.stroke(); g.fillStyle = id === 'lit' ? '#e8e2ff' : '#ffe68a'; g.fillRect(16, 24, 14, 10); } }
  else if (kind === 'c') { const cc = CONS.find(x => x.id === id); const xs = cc.pts.map(p => p[0]), ys = cc.pts.map(p => p[1]); const mnx = Math.min(...xs), mxx = Math.max(...xs), mny = Math.min(...ys), mxy = Math.max(...ys); const sc = 30 / Math.max(mxx - mnx, mxy - mny);
    const P = cc.pts.map(p => [8 + (p[0] - mnx) * sc + (30 - (mxx - mnx) * sc) / 2, 8 + (p[1] - mny) * sc + (30 - (mxy - mny) * sc) / 2]); g.strokeStyle = '#bcd2ff88'; g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); P.forEach(p => glow(p[0], p[1], '#bcd2ff', 4)); }
  return icons[k] = c; }
function item(o) { const d = document.createElement('div'); d.className = 'it' + (o.cls ? ' ' + o.cls : ''); const ic = icon(o.k, o.id).cloneNode(); ic.getContext('2d').drawImage(icon(o.k, o.id), 0, 0); d.appendChild(ic);
  const tx = document.createElement('div'); tx.className = 'tx'; tx.innerHTML = `<div class="nm">${o.nm}</div><div class="ds">${o.ds}</div><div class="ct">${o.ct || ''}</div>`; d.appendChild(tx);
  if (o.ow != null) { const w = document.createElement('div'); w.className = 'ow'; w.textContent = o.ow; d.appendChild(w); } if (o.on) d.onclick = () => { o.on(); }; d.dataset.key = o.key || ''; list.appendChild(d); return d; }
function buildList() {
  list.innerHTML = ''; $('amt').classList.toggle('hidden', tab !== 'helpers'); const L = lps();
  if (tab === 'helpers') {
    for (const h of HELPERS) { if (S.phase < h.ph) { item({ k: 'h', id: h.id, nm: '???', ds: 'Unlocks when the Moon reaches ' + (PHASES[h.ph - 1] || '') + '.', cls: 'locked', key: 'h:' + h.id }); break; }
      const k = amt === 'max' ? Math.max(1, hMaxN(h)) : amt; const c = hCostN(h, k); const each = h.rate * hMult(h) * globalMult();
      item({ k: 'h', id: h.id, nm: h.name + (k > 1 ? ' ×' + k : ''), ds: h.ds + `<br>Each: ${fmt(each)}/s • Total: ${fmt(hRate(h) * globalMult())}/s`, ct: '✦ ' + fmt(c), ow: S.h[h.id], key: 'h:' + h.id, cost: c, on: () => buyHelper(h.id, amt) }); }
    const kins = HELPERS.filter(h => S.phase >= h.ph && kinReady(h)); if (kins.length) { const s = document.createElement('div'); s.className = 'sec'; s.textContent = 'Kindred upgrades'; list.appendChild(s);
      for (const h of kins) item({ k: 'h', id: h.id, nm: 'Kindred ' + h.name + ' ' + 'I II III IV'.split(' ')[S.kin[h.id]], ds: h.name + ' produce twice as much.', ct: '✦ ' + fmt(kinCost(h)), key: 'k:' + h.id, cost: kinCost(h), on: () => buyKin(h.id) }); }
  } else if (tab === 'jar') {
    for (const u of UPG) { if (S.phase < u.ph) { item({ k: 'u', id: u.id, nm: '???', ds: 'Unlocks at ' + PHASES[u.ph - 1] + '.', cls: 'locked' }); continue; } const l = S.u[u.id], mx = l >= u.max;
      item({ k: 'u', id: u.id, nm: u.name + ' ' + (l ? 'Lv ' + l : ''), ds: u.ds, ct: mx ? 'MAX' : '✦ ' + fmt(u.cost(l)), cls: mx ? 'done' : '', key: 'u:' + u.id, cost: mx ? Infinity : u.cost(l), on: () => buyUpg(u.id) }); }
  } else if (tab === 'stars') {
    if (!wishOK()) { item({ k: 'c', id: 'crown', nm: 'Locked', ds: 'Reach First Quarter to start wishing on stars.', cls: 'locked' }); return; }
    const g = starsGain(); const s = document.createElement('div'); s.innerHTML = `<p style="font-size:13px;color:#cdd3f5;line-height:1.5;margin:8px 2px">Stardust: <b style="color:#ffe7a8">${S.stars}</b> (earned ${S.starsEarned}, each gives +5% glow forever).<br>Make a Wish to trade this run's helpers, glow${has('seed') ? '' : ' and jar upgrades'} for stardust. The Moon keeps its light.</p>`; list.appendChild(s);
    const b = document.createElement('button'); b.className = 'btn' + (g >= 1 ? ' ready' : ''); b.style.width = '100%'; b.textContent = g >= 1 ? `✶ Make a Wish (+${g} stardust)` : `Need more glow this run for a Wish (${fmt(S.run)} / ${fmt(1e6 * Math.pow(Math.max(1, g + 1), 3))})`; b.disabled = g < 1; b.id = 'wishbtn'; b.onclick = () => confirmWish(); list.appendChild(b);
    const s2 = document.createElement('div'); s2.className = 'sec'; s2.textContent = 'Constellations'; list.appendChild(s2);
    for (const c of CONS) item({ k: 'c', id: c.id, nm: c.name, ds: c.ds, ct: has(c.id) ? 'Drawn in the sky' : '✶ ' + c.c + ' stardust', cls: has(c.id) ? 'done' : '', key: 'c:' + c.id, cost: has(c.id) ? Infinity : -c.c, on: () => buyCons(c.id) });
  } else if (tab === 'feats') {
    const s = document.createElement('div'); s.innerHTML = `<p style="font-size:13px;color:#cdd3f5;margin:8px 2px">${S.feats.length} / ${FEATS.length} feats • each gives +1% glow</p>`; list.appendChild(s);
    for (const f of FEATS) { const d = document.createElement('div'); d.className = 'feat' + (S.feats.includes(f[0]) ? ' got' : ''); d.innerHTML = `<b>${S.feats.includes(f[0]) ? f[1] : '?'}</b>${f[2]}<br><span style="opacity:.7">${f[3]}</span>`; list.appendChild(d); }
  } else if (tab === 'stats') {
    const rows = [['Glow per second', fmt(L)], ['Glow per firefly', fmt(catchVal())], ['Total glow earned', fmt(S.st.total)], ['Glow this run', fmt(S.run)], ['Fireflies caught', fmt(S.st.caught)], ['Golden fireflies', S.st.golden], ['Wishes made', S.st.wishes], ['Stardust earned', S.starsEarned], ['Moon phase', S.phase + ' / 8'], ['Night', S.ng ? 'New Moon+ ' + S.ng : 'First night'], ['Time this night', ftime(S.nightPlay)], ['Total play time', ftime(S.play)], ['Best full-moon time', S.best ? ftime(S.best) : '—'], ['Global bonus', '×' + fmt(globalMult() / (buff.frenzy > 0 ? 7 : 1))]];
    for (const r of rows) { const d = document.createElement('div'); d.className = 'st'; d.innerHTML = `<span>${r[0]}</span><span>${r[1]}</span>`; list.appendChild(d); } }
}
function refresh() {
  $('glow').textContent = fmt(S.glow); $('lps').textContent = '+' + fmt(lps()) + ' /s'; $('cv').textContent = fmt(catchVal()) + ' per firefly';
  const c = offerCost(); $('phasename').textContent = S.phase < 8 ? 'Moon: ' + (S.phase ? PHASES[S.phase - 1] : 'Dark') + ' → ' + PHASES[S.phase] : 'Moonbeyond ' + S.endless + ' → ' + (S.endless + 1);
  $('barfill').style.width = Math.min(100, S.glow / c * 100) + '%'; $('bartext').textContent = fmt(Math.min(S.glow, c)) + ' / ' + fmt(c);
  const ob = $('offer'); ob.classList.toggle('ready', S.glow >= c); ob.disabled = S.glow < c; ob.textContent = S.phase === 7 ? '● Fill the Moon' : 'Offer to the Moon';
  let bf = ''; if (buff.frenzy > 0) bf += `<div>⚡ Frenzy ×7 · ${Math.ceil(buff.frenzy)}s</div>`; if (buff.swarm > 0) bf += `<div>✪ Swarm · ${Math.ceil(buff.swarm)}s</div>`; $('buffs').innerHTML = bf;
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('lock', t.dataset.t === 'stars' && !wishOK()));
  if (dirty) { dirty = false; const sc = list.scrollTop; buildList(); list.scrollTop = sc; }
  for (const d of list.children) { if (!d.dataset || !d.dataset.key) continue; const k = d.dataset.key; let cost = Infinity;
    const [t, id] = k.split(':'); if (t === 'h') { const h = HELPERS.find(x => x.id === id); cost = S.phase >= h.ph ? hCostN(h, amt === 'max' ? Math.max(1, hMaxN(h)) : amt) : Infinity; } else if (t === 'k') cost = kinCost(HELPERS.find(x => x.id === id)); else if (t === 'u') { const u = UPG.find(x => x.id === id); cost = S.u[id] >= u.max ? Infinity : u.cost(S.u[id]); } else if (t === 'c') { const cc = CONS.find(x => x.id === id); d.classList.toggle('cant', !has(id) && S.stars < cc.c); continue; }
    if (!d.classList.contains('done') && !d.classList.contains('locked')) d.classList.toggle('cant', cost > S.glow); }
  const wb = $('wishbtn'); if (wb && (starsGain() >= 1) === wb.disabled) dirty = true;
}
function modal(html, cls) { const m = $('modal'); $('mbox').className = 'mbox' + (cls ? ' ' + cls : ''); $('mbox').innerHTML = html; m.classList.remove('hidden'); }
function closeModal() { $('modal').classList.add('hidden'); if (screen === 'pause') screen = 'game'; }
function settings() {
  const s = S.set; if (screen === 'game') screen = 'pause';
  modal(`<h2>Settings</h2>
  <div class="row">Master volume<input type="range" id="s-master" min="0" max="1" step=".05" value="${s.master}"></div>
  <div class="row">Music<input type="range" id="s-music" min="0" max="1" step=".05" value="${s.music}"></div>
  <div class="row">Sound effects<input type="range" id="s-sfx" min="0" max="1" step=".05" value="${s.sfx}"></div>
  <div class="row">Mute all<input type="checkbox" id="s-muted" ${s.muted ? 'checked' : ''}></div>
  <div class="row">Effects quality<select id="s-quality"><option value="high">High</option><option value="low">Low</option></select></div>
  <div class="row">Screen shake &amp; motion<input type="checkbox" id="s-motion" ${s.motion ? 'checked' : ''}></div>
  <div class="row">Floating numbers<input type="checkbox" id="s-nums" ${s.nums ? 'checked' : ''}></div>
  <div class="row">Scientific notation<input type="checkbox" id="s-sci" ${s.sci ? 'checked' : ''}></div>
  <div class="row"><span>Sound check</span><button class="btn" id="s-test">Play test sound</button></div>
  <p style="font-size:12px">The game saves itself every 10 seconds and when you close it.</p>
  <div class="btns"><button class="btn" id="s-exp">Export save</button><button class="btn" id="s-imp">Import save</button><button class="btn" id="s-reset">Erase save</button>${screen === 'pause' ? '<button class="btn" id="s-title">Title screen</button>' : ''}<button class="btn" id="s-close">Close</button></div><div id="s-io"></div>`);
  $('s-quality').value = s.quality;
  for (const k of ['master', 'music', 'sfx']) $('s-' + k).oninput = e => { s[k] = +e.target.value; syncAudio(); };
  for (const k of ['muted', 'motion', 'nums', 'sci']) $('s-' + k).onchange = e => { s[k] = e.target.checked; syncAudio(); dirty = true; };
  $('s-quality').onchange = e => s.quality = e.target.value; $('s-test').onclick = () => AU.test();
  $('s-close').onclick = () => { save(); closeModal(); };
  if ($('s-title')) $('s-title').onclick = () => { save(); closeModal(); toTitle(); };
  $('s-exp').onclick = () => { save(); $('s-io').innerHTML = '<p>Copy this text somewhere safe:</p><textarea readonly>' + btoa(unescape(encodeURIComponent(JSON.stringify(S)))) + '</textarea>'; };
  $('s-imp').onclick = () => { $('s-io').innerHTML = '<p>Paste a save:</p><textarea id="s-in"></textarea><div class="btns"><button class="btn" id="s-do">Load it</button></div>'; $('s-do').onclick = () => { try { const o = JSON.parse(decodeURIComponent(escape(atob($('s-in').value.trim())))); localStorage.setItem(KEY, JSON.stringify(o)); load(); syncAudio(); dirty = true; closeModal(); toast('Save loaded'); } catch (e) { toast('That save could not be read'); } }; };
  $('s-reset').onclick = () => { $('s-io').innerHTML = '<p>Erase everything? This cannot be undone.</p><div class="btns"><button class="btn" id="s-yes">Yes, erase</button></div>'; $('s-yes').onclick = () => { localStorage.removeItem(KEY); S = fresh(); syncAudio(); closeModal(); toTitle(); }; };
}
function syncAudio() { const s = S.set; Object.assign(AU.vol, { master: s.master, music: s.music, sfx: s.sfx, muted: s.muted }); AU.apply(); $('b-mute').classList.toggle('off', s.muted); }
function confirmWish() { const g = starsGain(); modal(`<h2>Make a Wish?</h2><p>You'll gain <b style="color:#ffe7a8">${g} stardust</b> (+${g * 5}% glow forever).</p><p>Your glow, helpers${has('seed') ? '' : ' and jar upgrades'} go back to zero. The Moon keeps every phase you've filled.</p><div class="btns"><button class="btn" id="w-no">Not yet</button><button class="btn ready" id="w-yes">✶ Wish</button></div>`);
  $('w-no').onclick = closeModal; $('w-yes').onclick = () => { closeModal(); wish(); tab = 'stars'; dirty = true; }; }
function credits() { modal(`<h2>Credits</h2><p><b>FIREFLY MOON</b> was designed and built by Alexandra.</p><p>Every picture is drawn live in code, and every sound and note of music is synthesized as you play. No outside art, sound or music was used.</p><p>Thank you for helping the Moon shine again.</p><div class="btns"><button class="btn" id="c-x">Close</button></div>`); $('c-x').onclick = closeModal; }
function showEnd(t) {
  setUI(false); $('panel').classList.add('hidden');
  setTimeout(() => { if (screen !== 'end') return; modal(`<h2>The Moon is full.</h2><p>Every firefly you caught is up there now, glowing over the meadow.</p><p>Night ${S.ng + 1} finished in <b style="color:#ffe7a8">${ftime(t)}</b>${S.best === t ? ' (your best)' : ''} • ${fmt(S.st.caught)} fireflies caught in all</p>
  <p style="font-size:14px">Keep going in <b>Moonbeyond</b> (endless offerings, +25% glow each) or start <b>New Moon+</b>: a fresh night with prices ×25, +50% glow, and your stardust, constellations and feats carried over.</p>
  <div class="btns" style="justify-content:center"><button class="btn big" id="e-on">Keep the night going</button><button class="btn big" id="e-ng">New Moon+ ${S.ng + 1}</button></div><p style="font-size:12px;opacity:.7">Thank you for playing. Made by Alexandra.</p>`, 'end');
  $('e-on').onclick = () => { closeModal(); screen = 'game'; setUI(true); dirty = true; save(); };
  $('e-ng').onclick = () => { closeModal(); newMoonPlus(); }; }, MANUAL ? 0 : 3500);
}
function newMoonPlus() { S.ng++; S.phase = 0; S.endless = 0; S.glow = 0; S.run = 0; S.nightPlay = 0; S.ended = false; for (const h of HELPERS) { S.h[h.id] = 0; S.kin[h.id] = 0; } for (const u of UPG) S.u[u.id] = 0; if (has('heron')) { S.h.moth = 10; S.h.worm = 5; } AU.setLayer(0); screen = 'game'; setUI(true); dirty = true; save(); toast('◌ New Moon+ ' + S.ng + ' begins'); }
function setUI(on) { $('hud').classList.toggle('hidden', !on); $('panel').classList.toggle('hidden', !on || PW === 0 && false); }
function toTitle() { screen = 'title'; setUI(false); $('title').classList.remove('hidden'); $('t-cont').classList.toggle('hidden', !localStorage.getItem(KEY)); }
function startGame(isNew) {
  AU.init(); if (isNew) { const keep = S.set; S = fresh(); S.set = keep; } else load(); syncAudio();
  $('title').classList.add('hidden'); screen = 'game'; setUI(true); flies.length = 0; AU.setLayer(S.phase); dirty = true;
  const away = Math.min(8 * 3600, (Date.now() - S.last) / 1000); if (!isNew && away > 60) { const g = lps() * away * (has('kettle') ? 1 : .5); if (g > 0) { earn(g); modal(`<h2>Welcome back</h2><p>While you were away (${ftime(away)}), your helpers gathered <b style="color:#ffe7a8">${fmt(g)} glow</b>.</p><div class="btns"><button class="btn" id="o-x">Lovely</button></div>`); $('o-x').onclick = closeModal; } }
  if (isNew) setTimeout(() => toast('Move your net over the fireflies to catch them ✧'), 400);
  if (S.ended && S.phase >= 8 && !S.endless) {} save();
}
// ---------- input ----------
function pt(e) { const t = e.touches ? e.touches[0] : e; if (!t) return; mouse.x = t.clientX; mouse.y = t.clientY; mouse.on = mouse.x < SW() && mouse.y < SH(); }
cv.addEventListener('mousemove', pt); cv.addEventListener('mousedown', e => { pt(e); AU.init(); const j = jarPos(); if (screen === 'game' && Math.hypot(mouse.x - j.x, mouse.y - j.y) < 40 && S.glow >= offerCost()) offer(); });
cv.addEventListener('mouseleave', () => mouse.on = false); cv.addEventListener('touchstart', e => { pt(e); AU.init(); }, { passive: true }); cv.addEventListener('touchmove', e => { pt(e); e.preventDefault(); }, { passive: false }); cv.addEventListener('touchend', () => mouse.on = false);
document.querySelectorAll('.tab').forEach(b => b.onclick = () => { AU.click(); if (b.dataset.t === 'stars' && !wishOK()) { toast('Reach First Quarter to unlock wishes'); } tab = b.dataset.t; document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === b)); dirty = true; });
document.querySelectorAll('.am').forEach(b => b.onclick = () => { AU.click(); amt = b.dataset.a === 'max' ? 'max' : +b.dataset.a; document.querySelectorAll('.am').forEach(x => x.classList.toggle('on', x === b)); dirty = true; });
$('offer').onclick = () => offer(); $('b-set').onclick = () => { AU.click(); settings(); }; $('b-mute').onclick = () => { S.set.muted = !S.set.muted; syncAudio(); save(); };
$('b-full').onclick = () => fullscreen();
function fullscreen() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); }
$('t-cont').onclick = () => { AU.init(); startGame(false); }; $('t-new').onclick = () => { AU.init(); if (localStorage.getItem(KEY)) { modal(`<h2>Start a new night?</h2><p>This replaces your saved game.</p><div class="btns"><button class="btn" id="n-no">Cancel</button><button class="btn" id="n-yes">Start fresh</button></div>`); $('n-no').onclick = closeModal; $('n-yes').onclick = () => { closeModal(); startGame(true); }; } else startGame(true); };
$('t-set').onclick = () => { AU.init(); settings(); }; $('t-cred').onclick = () => { AU.init(); credits(); };
$('t-quit').onclick = () => { save(); window.close(); setTimeout(() => toast('Close this tab to quit. Your night is saved.'), 200); };
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('modal').classList.contains('hidden')) closeModal(); else if (screen === 'game') settings(); } if (e.key === 'm' || e.key === 'M') { S.set.muted = !S.set.muted; syncAudio(); } if (e.key === 'f' || e.key === 'F') fullscreen(); if (e.key === ' ' && screen === 'game') offer(); });
addEventListener('resize', () => { layout(); dirty = true; }); addEventListener('beforeunload', () => { if (screen !== 'title') save(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && screen !== 'title') save(); });
// ---------- loop ----------
let last = performance.now(), uiAcc = 0, saveAcc = 0;
function frame(now) { const dt = Math.min(0.1, (now - last) / 1000); last = now; if (!MANUAL) tick(dt); render(); requestAnimationFrame(frame); }
function tick(dt) { if (screen !== 'pause') update(dt); uiAcc += dt; saveAcc += dt; if (uiAcc > 0.15 && screen === 'game') { uiAcc = 0; refresh(); } if (saveAcc > 10 && screen === 'game') { saveAcc = 0; save(); } }
layout(); load(); syncAudio(); toTitle(); requestAnimationFrame(frame);
// test / automation hooks
window.MJ = { get S() { return S; }, set S(v) { S = v; }, HELPERS, UPG, PCOST, CONS, FEATS, step(n = 1, dt = 1 / 30) { for (let i = 0; i < n; i++) tick(dt); render(); }, buyHelper, buyKin, buyUpg, offer, wish, buyCons, lps, catchVal, offerCost, starsGain, startGame, settings, closeModal, toTitle, newMoonPlus, refresh: () => { dirty = true; refresh(); },
  get screen() { return screen; }, flies, buff, mouse, netR, sweep(x, y) { mouse.x = x; mouse.y = y; mouse.on = true; }, tab(t) { document.querySelector(`.tab[data-t="${t}"]`).click(); }, spawnGolden: () => spawnFly(true), catchFly, save, load, fresh, au: () => AU.state(), jarPos, SW, SH, moonPos };
})();
