// Second batch: wrong (Doppler colour), bat (physics), zoo (anatomy signs).
Object.assign(ACC, { wrong: '#0EA5E9', bat: '#17A673', zoo: '#7C3AED' });
const FR = '#DC2626', FB = '#2563EB', NIGHT = '#111B3A';
const ttl = (v, h, at = .05) => rise(at, () => V ? txt(v, 540, 290, 92, { w: 900, a: 'center', ls: -.045 }) : txt(h, 110, 380, 118, { w: 900, ls: -.045 }));
const xmark = (x, y, r, at) => pop(at, x, y, () => { path([[x - r, y - r], [x + r, y + r]], RED, 26); path([[x + r, y - r], [x - r, y + r]], RED, 26) });
const arrow = (x1, y1, x2, y2, c, lw = 14) => { const a = Math.atan2(y2 - y1, x2 - x1), h = lw * 2.6; path([[x1, y1], [x2, y2]], c, lw); path([[x2 - Math.cos(a - .6) * h, y2 - Math.sin(a - .6) * h], [x2, y2], [x2 - Math.cos(a + .6) * h, y2 - Math.sin(a + .6) * h]], c, lw) };
function cells(x, y, w, h, c, sp = 160, dir = 1, a = 1) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalAlpha *= a; const R = rnd(911); for (let i = 0; i < 26; i++) { const px = ((R() * w + dir * T * sp * (.8 + R() * .3)) % w + w) % w, py = h * (.16 + R() * .68); ell(x + px, y + py, 13, 9, c) } g.restore() }
// ── wrong: a horizontal vessel, flow left to right. rot > 0 points the beam back
// against the flow (toward the probe, red); rot < 0 points it with the flow (blue).
function doppler(rot, o = {}) {
  screen(40, 196, 820, 584);
  const px = 450, py = 196, vy = 500, vh = 130, k = clamp(Math.abs(rot) / .22), col = rot > 0 ? FR : FB;
  g.save(); g.beginPath(); g.roundRect(40, 196, 820, 584, 24); g.clip();
  rr(40, vy - vh / 2 - 12, 820, vh + 24, 0, '#2A3038'); rr(40, vy - vh / 2, 820, vh, 0, '#07090C');
  const dx = -Math.tan(rot), at = y => px + dx * (y - py), bw = 150;
  const y1 = vy - vh / 2 - 60, y2 = vy + vh / 2 + 60, box = [[at(y1) - bw, y1], [at(y1) + bw, y1], [at(y2) + bw, y2], [at(y2) - bw, y2]];
  g.save(); g.beginPath(); box.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.clip(); al(k, () => { rr(40, vy - vh / 2, 820, vh, 0, col); cells(40, vy - vh / 2, 820, vh, 'rgba(255,255,255,.35)', 170) }); g.restore();
  al(.85, () => cells(40, vy - vh / 2, 820, vh, k > .5 ? 'rgba(0,0,0,0)' : '#4B5563', 170));
  path(box, '#E2E8F0', 4, true); g.setLineDash([8, 16]); path([[px, py], [at(vy), vy]], '#FDE68A', 7); g.setLineDash([]);
  arrow(80, vy + 150, 230, vy + 150, '#94A3B8', 9); txt('flow', 250, vy + 163, 38, { w: 800, c: '#94A3B8' });
  if (o.right) al(o.right, () => { path([[px, vy - 48], [px + 48, vy - 48], [px + 48, vy]], '#FDE68A', 6) });
  g.restore(); probe(px, py - 6, .52, rot);
  // colour bar
  const gr = g.createLinearGradient(0, 220, 0, 640); gr.addColorStop(0, '#FCA5A5'); gr.addColorStop(.42, FR); gr.addColorStop(.5, '#050505'); gr.addColorStop(.58, FB); gr.addColorStop(1, '#93C5FD'); rr(890, 220, 44, 420, 10, gr);
  txt('to', 912, 200, 32, { w: 800, a: 'center', c: FR }); txt('away', 912, 684, 32, { w: 800, a: 'center', c: FB });
}
// Colour map with wrap-around: v is velocity as a fraction of the scale.
function cmap(v) { if (v > 1) v -= 2; const m = (a, b, q) => a.map((s, i) => lerp(s, b[i], clamp(q)) | 0); const c = v >= 0 ? (v < .5 ? m([60, 0, 0], [220, 38, 38], v * 2) : m([220, 38, 38], [253, 224, 71], v * 2 - 1)) : (v > -.5 ? m([0, 0, 60], [37, 99, 235], -v * 2) : m([37, 99, 235], [103, 232, 249], -v * 2 - 1)); return `rgb(${c})` }
function alias(scale) {
  screen(40, 120, 820, 440); const cy = 340, R0 = 92, W1 = 760; const rad = u => R0 * (1 - .5 * Math.exp(-Math.pow((u - .45) / .13, 2)));
  g.save(); g.beginPath(); g.roundRect(40, 120, 820, 440, 24); g.clip(); rr(40, cy - R0 - 14, 820, 2 * R0 + 28, 0, '#3A4049');
  const n = 95, m = 15; for (let i = 0; i < n; i++) { const u = i / (n - 1), r = rad(u), jet = Math.max(1, Math.pow(R0 / rad(clamp(u - .06)), 2)) * (u > .45 ? 1 : 1); for (let j = 0; j < m; j++) { const q = (j + .5) / m * 2 - 1; const v = .52 * jet * (1 - q * q * .85) * (1 + .05 * Math.sin(T * 7 - u * 12)) / scale; g.fillStyle = cmap(Math.min(v, 1.98)); g.fillRect(40 + u * 820 - 5, cy + q * r - r / m, 10, 2 * r / m + 1) } } g.restore();
  const gr = g.createLinearGradient(0, 130, 0, 550);[[0, 1], [.25, .5], [.499, 0], [.501, -.001], [.75, -.5], [1, -1]].forEach(([p, v]) => gr.addColorStop(p, cmap(v))); rr(890, 130, 44, 420, 10, gr);
}
E.wrong = {
  hook() {
    const c = cue('Wrong'); pre([['Red = artery', -1], ['Blue = vein', cue('and blue')]], c); big('wrong.', c - .05, 'What Doppler color really means', c + .5);
    art(() => { [[FR, 'artery?', 200, -1], [FB, 'vein?', 560, cue('and blue') - .1]].forEach(([k, s, y, at]) => rise(at, () => { rr(V ? 60 : 240, y - 90, V ? 880 : 740, 180, 90, k); cells(V ? 90 : 270, y - 80, V ? 820 : 680, 160, 'rgba(255,255,255,.3)', 210, k === FR ? 1 : -1); txt(s, V ? 500 : 610, y + 32, 92, { w: 900, a: 'center', c: '#fff' }) })); xmark(V ? 500 : 610, 380, 190, c + .05) }, V ? 90 : 20);
  },
  intro() {
    const o = cue('oxygen'), d = cue('direction'); ttl('Color is\n*direction*', 'Color is\n*direction*');
    art(() => { probe(500, 330, .8); al(1 - on(d - .2, .3), () => rise(.4, () => { pill('oxygen?', 500, 560, { sz: 76, fill: '#E2E8F0', c: INK }); if (T > o) path(partial([[330, 560], [670, 560]], (T - o) / .35), RED, 16) })); rise(d, () => { const m = Math.sin(T * 4) * 10; arrow(290, 730 + m, 290, 440 + m, FR, 34); arrow(710, 440 - m, 710, 730 - m, FB, 34); pill('toward', 290, 800, { sz: 48, fill: FR }); pill('away', 710, 800, { sz: 48, fill: FB }) }) });
  },
  one() {
    head('1', 'Toward\nor *away*', [cue('On most'), 'On most color settings']); const r = cue('red flows'), b = cue('and blue'), t = cue('Tilt'), z = cue('turns blue');
    art(() => { doppler(lerp(.42, -.42, io((T - t) / 1.5))); rise(r, () => al(1 - on(t, .3), () => pill('toward = red', 600, 720, { sz: 44, fill: FR }))); rise(z - .2, () => pill('same artery, now blue', 580, 720, { sz: 42, fill: FB })) });
  },
  two() {
    head('2', 'Empty isn’t\n*no flow*', [cue('ninety'), '90° to the flow']); const n = cue('ninety'), e = cue('look empty'), c = cue('Change your'); const p = io((T - c) / 1);
    art(() => { doppler(.36 * p, { right: on(n) * (1 - p) }); rise(n, () => al(1 - p, () => pill('90°', 560, 380, { sz: 44, fill: '#FDE68A', c: INK }))); rise(e, () => al(1 - on(c), () => pill('looks empty', 600, 720, { sz: 44, fill: '#fff', c: INK }))); rise(c + .7, () => pill('flow!', 640, 720, { sz: 52, fill: FR })) });
  },
  three() {
    head('3', 'Too fast?\n*It wraps*', [cue("That's aliasing"), 'Aliasing']); const w = cue('wraps'), a = cue("That's aliasing"), n = cue('a narrowing'), s = cue('a scale');
    art(() => { alias(lerp(lerp(3.2, 1.15, io((T - w + .3) / .9)), 3.2, io((T - s - .5) / 1.1))); if (V) rise(a, () => al(1 - on(n - .2, .2), () => pill('aliasing', 450, 650, { sz: 56, fill: A }))); else rise(a, () => al(1 - on(n - .2, .2), () => pill('red straight into blue', 450, 650, { sz: 48, fill: A }))); rise(n, () => al(1 - on(s - .1, .2), () => { path([[410, 610], [410, 480]], INK, 10); pill('narrowing?', 410, 650, { sz: 52 }) })); rise(s, () => { pill('or raise the scale', 450, 650, { sz: 52, fill: A }); arrow(970, 420, 970, 250, A, 14) }) });
  },
  pay() {
    ttl('Before you trust it,\n*check 3 things*', 'Before you\ntrust it,\n*check 3 things*'.replace('*check 3 things*', '*check 3*'));
    art(() => [['the color bar', 'Color bar', 'Which way is red?'], ['the angle', 'Angle', 'Is it near 90°?'], ['and the scale', 'Scale', 'Is it set too low?']].forEach(([q, s, n], i) => { const at = cue(q), y = 130 + i * 240; rise(.15 + i * .12, () => rr(60, y - 100, 880, 200, 34, '#fff', LINE, 4)); pop(at, 500, y, () => { circ(170, y, 56, A); path([[146, y + 2], [164, y + 20], [198, y - 18]], '#fff', 12); txt(s, 270, y + 4, 68, { w: 900, ls: -.04 }); txt(n, 272, y + 60, 40, { w: 700, c: GRAY }) }) }));
  },
  app() { app('SONOBUDDY', 'Then check\n*the number*', [['Normal velocities', cue('normal velocities')], ['Step-by-step protocols', cue('step-by-step')], ['Right in your pocket', cue('right in')]], ['c1', 'c0'], [0, cue('step-by-step') - .1]) },
  outro() { outro('SonoBuddy', '*', 'Free on iPhone and Android') },
};
// ── bat ──
function bat(x, y, s = 1, c = INK, eye = '#fff', sp = 11) { const f = Math.sin(T * sp); g.save(); g.translate(x, y + f * 5 * s); g.scale(s, s); for (const d of [-1, 1]) { g.save(); g.scale(d, 1); g.rotate(-.12 - f * .22); g.beginPath(); g.moveTo(18, -18); g.quadraticCurveTo(80, -92, 190, -74); g.quadraticCurveTo(168, -30, 176, 22); g.quadraticCurveTo(142, -8, 120, 34); g.quadraticCurveTo(92, 0, 66, 44); g.quadraticCurveTo(46, 14, 14, 36); g.closePath(); g.fillStyle = c; g.fill(); g.restore() } ell(0, 14, 34, 50, c); circ(0, -38, 34, c); path([[-32, -46], [-30, -104], [-4, -66]], null, 1, true, c); path([[32, -46], [30, -104], [4, -66]], null, 1, true, c); circ(-12, -40, 6, eye); circ(12, -40, 6, eye); g.restore() }
function moth(x, y, s = 1, sp = 24) { const f = .45 + .55 * Math.abs(Math.sin(T * sp / 2)); g.save(); g.translate(x, y); g.scale(s, s); for (const d of [-1, 1]) { g.save(); g.scale(d * f, 1); ell(34, -16, 34, 24, '#FDE68A', null, 1, -.4); ell(26, 18, 24, 18, '#FBBF24', null, 1, .4); g.restore() } ell(0, 0, 8, 28, '#92400E'); g.restore() }
function night(x = 0, y = 20, w = 1000, h = 780) { rr(x, y, w, h, 32, NIGHT); g.save(); g.beginPath(); g.roundRect(x, y, w, h, 32); g.clip(); const R = rnd(55); for (let i = 0; i < 40; i++) al(.3 + .5 * Math.abs(Math.sin(T * 1.2 + i)), () => circ(x + R() * w, y + R() * h, 2 + R() * 3, '#C7D2FE')); g.restore() }
const wv = (x, y, d, ph, c, o = {}) => waves(x, y, d, { phase: ph, c, lw: 9, ...o });
E.bat = {
  hook() {
    const c = cue("It's a bat"); pre([['The world’s best\nsonographer', -1]], c); big('bat.', c - .05, 'It knows your SPI physics', c + .5);
    art(() => { rr(190, 60, 620, 720, 44, '#fff', LINE, 5); rr(190, 60, 620, 110, [44, 44, 0, 0], A); txt('WORLD’S BEST', 500, 134, 50, { w: 900, a: 'center', c: '#fff', ls: .06 }); rr(270, 210, 460, 320, 28, NIGHT); if (T < c) txt('?', 500, 460, 260, { w: 900, a: 'center', c: '#64748B' }); else pop(c - .02, 500, 380, () => bat(500, 390, 1.05, '#E2E8F0', INK)); txt('Certified by nature', 500, 600, 40, { w: 700, a: 'center', c: GRAY }); txt(T < c ? 'Chief Sonographer' : 'Chief Moth Finder', 500, 656, 52, { w: 900, a: 'center' }); rise(cue('never took'), () => { g.save(); g.translate(500, 722); g.rotate(-.03); pill('SPI: never took it', 0, 0, { sz: 40, fill: RED }); g.restore() }) }, V ? 105 : 0);
  },
  intro() {
    const s = cue('with sound'), p = cue('same physics'); ttl('Bats scan\n*in the dark*', 'Bats scan\n*in the\ndark*'.replace('*in the\ndark*', '*in the dark*'));
    art(() => { night(); bat(230, 330, 1.05, '#E2E8F0', INK); moth(810, 480, 1.1); if (T > s) { const u = (T - s) % 2.2; if (u < 1.1) wv(300, 350, .22, u, '#6EE7B7', { max: 520, speed: 520, span: .4 }); else wv(770, 465, .22 + Math.PI, u - 1.1, '#FDE68A', { max: 480, speed: 520, span: .4 }) } rise(p, () => pill('same physics as your exam', 500, 690, { sz: 52, fill: A })) });
  },
  one() {
    head('1', 'Time is\n*distance*', [cue('Thirteen'), '13 µs per cm of depth']); const w = cue('waits'), l = cue('A longer'), m = cue('Your machine'), th = cue('Thirteen'), p = io((T - m) / .5);
    art(() => {
      al(1 - p, () => { night(); [[230, 430, 'short wait', .6], [570, 850, 'long wait', l]].forEach(([y, mx, s, at], i) => rise(at, () => { bat(150, y, .6, '#E2E8F0', INK); moth(mx, y, .9); const cyc = 2.6, u = (T - at) % cyc, D = mx - 250, tt = D / 420; const q = u / tt; if (q < 1) circ(230 + D * q, y, 15, '#6EE7B7'); else if (q < 2) circ(230 + D * (2 - q), y, 15, '#FDE68A'); const f = clamp(q / 2); rr(230, y + 92, 620, 18, 9, '#334155'); rr(230, y + 92, Math.max(18, 620 * (D * 2 / 1200) * f), 18, 9, i ? '#FDE68A' : '#6EE7B7'); txt(s, 230, y + 158, 42, { w: 800, c: '#fff' }) })) });
      al(p, () => { screen(250, 150, 330, 640); probe(415, 160, .5); const u = ((T - m) * .55) % 2, y = u < 1 ? 180 + u * 540 : 720 - (u - 1) * 540; g.save(); g.shadowColor = '#fff'; g.shadowBlur = 20; circ(415, y, 15, u < 1 ? '#6EE7B7' : '#FDE68A'); g.restore(); path([[300, 730], [530, 730]], '#F8FAFC', 14); for (let i = 1; i <= 4; i++) { const yy = 180 + i * 136; path([[600, yy], [640, yy]], INK, 8); rise(th + (i - 1) * .35, () => { txt(i + ' cm', 665, yy + 16, 46, { w: 800 }); txt('*' + i * 13 + ' µs*', 815, yy + 16, 46, { w: 900 }) }) } rise(th + 1.2, () => txt('there and back', 665, 210, 38, { w: 700, c: GRAY })) });
    });
  },
  two() {
    head('2', 'High pitch\nsees *small*', [cue('sharp'), 'Sharp, but shallow']); const t = cue('tiny moth'), b = cue('But high'), l = cue('your linear'), sh = cue('sharp'), p = io((T - b + .1) / .5);
    art(() => {
      al(1 - p, () => { night(); [[230, 150, 'low pitch', '#94A3B8', .5], [560, 34, 'high pitch', '#6EE7B7', .9]].forEach(([y, L, s, c, at], i) => rise(at, () => { g.beginPath(); for (let x = 60; x <= (i ? 640 : 940); x += 4) { const v = y + Math.sin((x - T * 200) / L * 6.283) * 56; x > 60 ? g.lineTo(x, v) : g.moveTo(x, v) } g.strokeStyle = c; g.lineWidth = 9; g.lineJoin = 'round'; g.stroke(); moth(780, y, .9); txt(s, 60, y + 130, 44, { w: 800, c: '#fff' }); if (i) rise(t, () => { circ(780, y, 74 + 3 * Math.sin(T * 7), null, '#6EE7B7', 8); pill('found it', 780, y + 122, { sz: 38, fill: A }) }); else pill('washes past', 780, y + 122, { sz: 38, fill: '#334155' }) })) });
      al(p, () => { [[250, 'High frequency', 'linear probe', 1], [750, 'Low frequency', 'curved probe', 0]].forEach(([x, s, n, hi]) => rise(hi ? b : l + .4, () => { screen(x - 190, 150, 380, 520); probe(x, 158, .5); g.save(); g.beginPath(); g.roundRect(x - 190, 150, 380, 520, 24); g.clip(); for (let r = 0; r < 6; r++) for (let q = -1; q <= 1; q++) { const y = 215 + r * 82, f = hi ? clamp(1.25 - r * .36) : clamp(1 - r * .07); al(f, () => { if (hi) { circ(x + q * 100 - 11, y, 8, '#fff'); circ(x + q * 100 + 11, y, 8, '#fff') } else { g.save(); g.shadowColor = '#fff'; g.shadowBlur = 24; ell(x + q * 100, y, 30, 12, 'rgba(255,255,255,.6)'); g.restore() } }) } g.restore(); txt(s, x, 726, 46, { w: 900, a: 'center' }); txt(n, x, 776, 38, { w: 700, a: 'center', c: GRAY }) })); rise(sh, () => pill('sharp', 250, 300, { sz: 42, fill: A })); rise(cue('but shallow'), () => pill('but shallow', 250, 560, { sz: 42, fill: '#fff', c: INK })) });
    });
  },
  three() {
    head('3', 'Motion\nchanges *pitch*', [cue("That's Doppler"), 'The Doppler effect']); const w = cue('wings'), s = cue('tiny shifts'), d = cue("That's Doppler"), m = cue("It's how"), p = io((T - m) / .5);
    art(() => {
      al(1 - p, () => { night(); bat(170, 300, .85, '#E2E8F0', INK); moth(830, 300, 1.7, T > w ? 16 : 8); const wave = (y, mod, c, a) => al(a, () => { g.beginPath(); for (let x = 90; x <= 910; x += 3) { const u = (x + T * 160) / 26, v = y + Math.sin(u + mod * Math.sin((x + T * 160) / 120) * 3.4) * 44; x > 90 ? g.lineTo(x, v) : g.moveTo(x, v) } g.strokeStyle = c; g.lineWidth = 8; g.lineJoin = 'round'; g.stroke() }); wave(560, on(s - .2, .8), '#FDE68A', on(.6)); wv(760, 300, Math.PI, T % 1.4, '#FDE68A', { max: 430, speed: 420, span: .4 }); rise(s, () => al(1 - on(d - .1, .2), () => txt('squeezed, stretched, squeezed', 500, 690, 46, { w: 800, a: 'center', c: '#fff' }))); rise(d, () => pill('Doppler', 500, 690, { sz: 60, fill: A })) });
      al(p, () => { probe(250, 250, .62, .5); rr(40, 330, 460, 150, 75, FR); cells(60, 340, 420, 130, 'rgba(255,255,255,.4)', 200); txt('moving blood', 270, 556, 44, { w: 800, a: 'center', c: GRAY }); screen(540, 180, 440, 440); g.save(); g.beginPath(); g.roundRect(540, 180, 440, 440, 24); g.clip(); path([[540, 540], [980, 540]], '#64748B', 4); const vis = 440 * clamp((T - m) / 1.4); g.beginPath(); g.moveTo(540, 540); for (let x = 0; x <= vis; x += 4) { const u = ((x + 20) / 150) % 1, v = u < .12 ? u / .12 : .3 + .7 * Math.exp(-(u - .12) * 7) - .12 * u; g.lineTo(540 + x, 540 - v * 270) } g.lineTo(540 + vis, 540); g.closePath(); g.fillStyle = 'rgba(248,250,252,.85)'; g.fill(); g.restore(); txt('speed', 760, 690, 44, { w: 800, a: 'center', c: GRAY }) });
    });
  },
  pay() {
    const o = cue('Millions'); ttl('Millions of years old.\n*Still on the test.*', 'Ancient.\n*Still on\nthe test.*'.replace('*Still on\nthe test.*', '*Still tested.*'));
    art(() => { [['Range', 'Range', 'How deep is it?'], ['resolution', 'Resolution', 'How small can I see?'], ['and Doppler', 'Doppler', 'Which way, how fast?']].forEach(([q, s, n], i) => { const y = 110 + i * 200; pop(cue(q) - .05, 500, y, () => { rr(60, y - 86, 880, 172, 34, '#fff', LINE, 4); txt(String(i + 1), 120, y + 32, 92, { w: 900, c: A }); txt(s, 230, y + 4, 64, { w: 900, ls: -.04 }); txt(n, 232, y + 56, 38, { w: 700, c: GRAY }) }) }); rise(o, () => bat(500, 710, .8)) });
  },
  app() { app('SONOBUDDY REGISTRY PREP', 'Same physics.\n*Your exam.*', [['SPI practice questions', cue('Practice')], ['Answers that explain why', cue('with answers')], ['Timed mock exams', cue('with answers') + .7]], ['prep'], [0]) },
  outro() { outro('SonoBuddy', 'Registry Prep', 'Free to start on iPhone and Android') },
};
// ── zoo: simulated views, in fan pixels ──
const segD = (x, y, a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], q = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy)); return [Math.hypot(x - a[0] - q * vx, y - a[1] - q * vy), q] };
const qb = (a, c, b, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]] });
const tube = (x, y, pts, w0, w1) => { let m = 9; for (let i = 1; i < pts.length; i++) { const [d, q] = segD(x, y, pts[i - 1], pts[i]); const w = lerp(w0, w1, (i - 1 + q) / (pts.length - 1)); m = Math.min(m, d / w) } return m };
const vess = (q, x, y, wall = .85, th = 1.18) => q < 1 ? .012 : q < th ? wall : null;
const MO = { f: [232, 310, 56], l: [180, 238, 26], r: [286, 240, 24] };
const GW = [[[230, 392], [230, 300]], qb([230, 304], [205, 225], [112, 262]), qb([230, 304], [255, 225], [348, 262])];
const BE = [qb([222, 392], [214, 300], [172, 178]), qb([252, 390], [268, 300], [312, 186])];
Object.assign(I, {
  mouse: (x, y) => { for (const [a, b, r] of Object.values(MO)) { const q = Math.hypot(x - a, y - b) / r, v = vess(q, x, y, .9, r > 40 ? 1.09 : 1.2); if (v !== null) return v } return base(x, y) },
  gull: (x, y) => { const q = Math.min(Math.hypot(x - 230, y - 430) / 46, tube(x, y, GW[0], 15, 14), tube(x, y, GW[1], 14, 11), tube(x, y, GW[2], 14, 11)); if (q < 1) return .012; if (q < 1.22) return .8; if (y > 500 && y < 516 && Math.abs(x - 230) < 90) return 1.5; if (y >= 516 && Math.abs(x - 230) < 90) return .06; return base(x, y) * .95 },
  bunny: (x, y) => { const q = Math.min(cyst(x, y, 237, 416, 52, 38), tube(x, y, BE[0], 17, 8), tube(x, y, BE[1], 17, 8)); if (q < 1) return .012; if (q < 1.1) return .5; const dd = Math.hypot(x - 230, y - 110); if (dd > 372 && dd < 384 && y > 380) return 1.5; if (dd >= 384 && y > 380) return .13; return base(x, y) },
});
const CH = '#C4B5FD';
// Animal drawings in fan pixels, so they line up with the anatomy.
const face = (x, y, r) => { circ(x - r * .32, y - r * .1, r * .12, '#fff'); circ(x + r * .32, y - r * .1, r * .12, '#fff'); circ(x, y + r * .28, r * .14, '#F9A8D4'); [-1, 1].forEach(d => [-.05, .16].forEach(k => path([[x + d * r * .32, y + r * (.32 + k * .4)], [x + d * r * .88, y + r * (.22 + k)]], '#fff', r * .045))) };
const AN = {
  mouse() { Object.values(MO).forEach(([x, y, r]) => circ(x, y, r * 1.05, null, CH, 6)); face(...MO.f) },
  gull() { GW.slice(1).forEach(p => path(p, CH, 9)); circ(230, 300, 17, CH); path([[224, 312], [236, 312], [230, 330]], null, 1, true, '#FBBF24'); circ(224, 297, 3.4, INK); circ(236, 297, 3.4, INK) },
  bunny() { BE.forEach(p => { path(p, CH, 30); path(p, INK, 20) }); ell(237, 416, 56, 42, INK, CH, 6); face(237, 412, 42) },
};
function animal(k, x, y, w, a = 1) { const s = w / FW; al(a, () => { g.save(); g.translate(x, y); g.scale(s, s); AN[k](); g.restore() }) }
// Icon version, centred on (x, y).
function icon(k, x, y, s, dim) { const c = { mouse: [232, 285], gull: [230, 275], bunny: [240, 320] }[k]; g.save(); g.translate(x, y); g.scale(s, s); g.translate(-c[0], -c[1]); if (dim) g.filter = 'brightness(.35)'; if (k === 'mouse') Object.values(MO).forEach(([a, b, r]) => circ(a, b, r, INK)); AN[k](); g.restore(); g.filter = 'none' }
function view(k, at, labels) { solo(k, 0, (P) => { const h = 780, w = h * FW / FH; animal(k, 500 - w / 2, 20, w, on(at, .6)); labels.forEach(([s, a, b, t, f, c]) => pop(t, ...P(a, b), () => pill(s, ...P(a, b), { sz: 36, fill: f || A, c: c || '#fff' }))) }) }
E.zoo = {
  hook() {
    const c = cue('zoo'), l = cue('look for'); pre([['Hiding in your\nabdomen…', -1]], c); big('zoo.', c - .05, V ? '3 animals sonographers look for' : '3 animals\nsonographers look for', c + .6);
    art(() => { const w = 600, h = w * FH / FW, x = 500 - w / 2, y = V ? 50 : 20; rr(x - 14, y - 14, w + 28, h + 28, 36, INK); img('liver', x, y, w); [['mouse', 400, 480, 1.15, .4], ['gull', 520, 250, 1.15, .7], ['bunny', 640, 560, .8, 1]].forEach(([k, a, b, s, d]) => { const look = .35 + .65 * on(l, .5); al(T < c + d ? 0 : look, () => pop(c + d, a, b, () => icon(k, a, b, s))) }) }, V ? 70 : 0);
  },
  intro() {
    const l = cue('look for'), h = cue('Here are'); ttl('Can’t find it? Look\nfor *the animal*', 'Can’t find it?\nLook for\n*the animal*');
    art(() => [['mouse', 'The mouse'], ['gull', 'The seagull'], ['bunny', 'The bunny']].forEach(([k, s], i) => { const y = 140 + i * 250, r = h + i * .25; rise(.3 + i * .2, () => { rr(60, y - 108, 880, 216, 34, '#fff', LINE, 4); rr(90, y - 84, 220, 168, 24, SCR); if (T < r) { txt('?', 200, y + 42, 120, { w: 900, a: 'center', c: '#64748B' }); rr(360, y - 20, 330, 40, 20, '#E2E8F0') } }); pop(r, 200, y, () => { icon(k, 200, y, k === 'bunny' ? .52 : .72); txt(s, 360, y + 24, 72, { w: 900, ls: -.04 }) }) }));
  },
  one() { head('1', 'The\n*mouse*', [cue('Near the liver'), 'The portal triad']); art(() => { view('mouse', cue('makes the face') - .1, [['portal vein', 232, 408, cue('portal vein'), '#fff', INK], ['bile duct', 108, 180, cue('bile duct')], ['hepatic artery', 356, 180, cue('hepatic artery')]]); const f = cue("you've found"); if (T > f) solo('mouse', 0, (P) => { }, 0), (() => { const s = 780 / FH, w = 780 * FW / FH, x = 500 - w / 2 + MO.l[0] * s, y = 20 + MO.l[1] * s; circ(x, y, 52 + 4 * Math.sin(T * 8), null, '#FACC15', 9) })() }) },
  two() { head('2', 'The\n*seagull*', [cue('celiac'), 'The celiac artery']); art(() => view('gull', cue('like a bird') - .1, [['aorta', 230, 432, cue('the aorta'), '#fff', INK], ['celiac', 312, 340, cue('celiac')], ['to the liver', 116, 210, cue('One wing')], ['to the spleen', 344, 210, cue('The other')]])) },
  three() { head('3', 'The\n*bunny*', [cue('hepatic veins'), 'Hepatic veins and IVC']); art(() => view('bunny', cue('look like') - .1, [['hepatic veins', 242, 140, cue('two hepatic')], ['IVC', 340, 420, cue('drain into'), '#fff', INK]])) },
  pay() {
    const p = cue('Pictures'); ttl('Labels fade.\n*Pictures stick.*', 'Labels fade.\n*Pictures\nstick.*'.replace('*Pictures\nstick.*', '*Pictures*\n*stick.*'));
    art(() => [['mouse', 'Mouse', 'Mouse', 'bile duct'], ['gull', 'seagull', 'Seagull', 'celiac artery'], ['bunny', 'bunny', 'Bunny', 'hepatic veins']].forEach(([k, q, s, n], i) => { const y = 140 + i * 250; pop(cue(q) - .05, 500, y, () => { rr(60, y - 108, 880, 216, 34, '#fff', T > p ? A : LINE, T > p ? 7 : 4); rr(90, y - 84, 220, 168, 24, SCR); icon(k, 200, y, k === 'bunny' ? .52 : .72); txt(s, 360, y + 6, 68, { w: 900, ls: -.04 }); txt(n, 362, y + 62, 42, { w: 700, c: GRAY }) }) }));
  },
  app() { app('SONOBUDDY AI', 'See *what’s what*\non the image', [['Structures labeled', cue('labels the')], ['Learn the view', cue('on an ultrasound')], ['A study tool, not a diagnosis', cue("It's a study")]], ['ai'], [0]) },
  outro() { outro('SonoBuddy', 'AI', 'Free to try on iPhone, Android and web') },
};
