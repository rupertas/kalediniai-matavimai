'use strict';
/**
 * The Christmas scene behind the sign-in page: a 3D tree with a measuring tape, a forest, Santa,
 * and a bear on a scale. Every point is rotated and projected, then drawn on a 2D canvas. No libraries.
 * It is decoration only: signing in works without it. With reduced motion it is a still picture.
 */
function createLoginScene() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const g = canvas.getContext('2d'), TAU = Math.PI * 2, still = matchMedia('(prefers-reduced-motion: reduce)');
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const small = innerWidth < 760, H = 2.3, TOP = 2.32;
  const radius = y => Math.max(.02, 1.02 * Math.pow(1 - (y - .22) / (TOP - .2), .92));

  // ---- Tree: branches with needles ----
  const needles = [], bulbs = [], balls = [], LEVELS = small ? 17 : 21;
  for (let l = 0; l < LEVELS; l++) {
    const y0 = .3 + (TOP - .36) * l / LEVELS, r = radius(y0), count = Math.round(8 + 15 * r);
    for (let b = 0; b < count; b++) {
      const a = (b + rnd() * .5) / count * TAU + l * 2.4, len = r * (.86 + rnd() * .2), ca = Math.cos(a), sa = Math.sin(a), steps = Math.max(3, Math.round(len * (small ? 13 : 17)));
      const at = u => [ca * len * u, y0 + .08 * u - .2 * r * u * u, sa * len * u];
      for (let i = 1; i <= steps; i++) {
        const u = i / steps, p = at(u), n = .055 + .05 * (1 - u * .5);
        for (const side of [-1, 1, 0]) {
          const out = .55, sx = -sa * side, sz = ca * side;
          needles.push({ a: p, b: [p[0] + (ca * out + sx) * n, p[1] + (side ? -.012 : .045) + rnd() * .02, p[2] + (sa * out + sz) * n], tone: !side && u > .72 ? 3 : u > .75 ? 2 : u > .4 ? 1 : 0 });
        }
      }
      const tip = at(1);
      if (rnd() < .34) bulbs.push({ p: [tip[0] * 1.02, tip[1] + .03, tip[2] * 1.02], phase: rnd() * TAU, speed: .8 + rnd() * 1.6 });
      else if (rnd() < .17 && l < LEVELS - 3) balls.push({ p: [tip[0], tip[1] - .075, tip[2]], r: .042 + rnd() * .022, c: Math.floor(rnd() * 3) });
    }
  }
  // ---- Measuring tape wound round the tree ----
  const tape = [], TURNS = 4.25, PARTS = 260;
  for (let i = 0; i <= PARTS; i++) {
    const t = i / PARTS, y = .5 + 1.5 * t, a = t * TURNS * TAU, r = radius(y) * .97 + .035;
    tape.push([Math.cos(a) * r, y, Math.sin(a) * r]);
  }
  const boxes = [
    { a: 4.9, d: 1.02, s: [.34, .26, .34], c: [178, 38, 48], tie: '#f0d48a' }, { a: 5.75, d: 1.12, s: [.26, .36, .26], c: [232, 236, 244], tie: '#b22630' },
    { a: 4.15, d: 1.15, s: [.28, .2, .36], c: [30, 104, 82], tie: '#f0d48a' }, { a: 1.2, d: 1.08, s: [.36, .24, .3], c: [214, 170, 82], tie: '#7a1c24' }, { a: 2.5, d: 1.1, s: [.28, .3, .28], c: [38, 72, 130], tie: '#e8ecf4' }];
  const flakes = Array.from({ length: small ? 130 : 260 }, () => ({ x: (rnd() - .5) * 8, y: rnd() * 4.4 - .4, z: (rnd() - .5) * 6, v: .12 + rnd() * .2, w: rnd() * TAU, s: .006 + rnd() * .011 }));

  // ---- Prerendered glow and ornaments ----
  const sprite = (size, paint) => { const c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size); return c; };
  const glow = sprite(64, (q, s) => { const r = q.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,248,222,1)'); r.addColorStop(.12, 'rgba(255,220,140,.95)'); r.addColorStop(.35, 'rgba(255,180,80,.28)'); r.addColorStop(1, 'rgba(255,160,60,0)'); q.fillStyle = r; q.fillRect(0, 0, s, s); });
  const flake = sprite(32, (q, s) => { const r = q.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.4, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = r; q.fillRect(0, 0, s, s); });
  const ball = [['#ff8b84', '#c0202c', '#4d060d'], ['#fff0be', '#d9a53c', '#5d3d08'], ['#ffffff', '#b9c6da', '#4a5870']].map(([hi, mid, lo]) => sprite(96, (q, s) => {
    const r = q.createRadialGradient(34, 30, 2, 48, 48, 46); r.addColorStop(0, '#fff'); r.addColorStop(.12, hi); r.addColorStop(.5, mid); r.addColorStop(1, lo);
    q.fillStyle = r; q.beginPath(); q.arc(48, 48, 45, 0, TAU); q.fill();
    const rim = q.createRadialGradient(48, 48, 34, 48, 48, 46); rim.addColorStop(0, 'rgba(150,190,255,0)'); rim.addColorStop(1, 'rgba(150,190,255,.35)'); q.fillStyle = rim; q.beginPath(); q.arc(48, 48, 45, 0, TAU); q.fill();
  }));

  let area = 1, layers = [], economy = 0;
  let W = 0, HH = 0, cx = 0, cy = 0, F = 0, yaw = 0, spin = 0, tilt = .16, aimX = 0, aimY = 0, aimSmooth = 0, sway = 0, dragging = null;
  const D = 6.2;
  function resize() {
    const dpr = economy ? 1 : Math.min(2, devicePixelRatio || 1), box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    W = box.width; HH = box.height;
    canvas.width = W * dpr; canvas.height = HH * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const narrow = W < 760; area = narrow ? innerHeight * .52 : innerHeight;
    cx = narrow ? W / 2 : W * .31; cy = narrow ? area * .5 : HH * .475;
    F = Math.min(area * (narrow ? .295 : .278), (narrow ? W * .9 : W * .56) / 2.9) * D;
    layers = makeLandscape(dpr);
  }

  // ---- Landscape: painted once per size, then moved a little for depth ----
  function fir(q, x, y, h, dark, lit, frost) {
    const w = h * (.4 + rnd() * .08), tiers = 7;
    q.fillStyle = '#20160f'; q.fillRect(x - h * .018, y - h * .1, h * .036, h * .12);
    for (let i = 0; i < tiers; i++) {
      const top = y - h * (.2 + .8 * (i + 1) / tiers) + (i === tiers - 1 ? 0 : -h * .05), base = y - h * (.06 + .8 * i / tiers), half = w / 2 * Math.pow(1 - i / tiers, .85), N = 9;
      const edge = []; for (let j = 0; j <= N; j++) { const u = j / N * 2 - 1; edge.push([x + half * u, base - h * .035 * (1 - u * u) * -1 - (j % 2 ? h * .028 : 0) + (rnd() - .5) * h * .012 - Math.abs(u) * h * .012]); }
      const shape = () => { q.beginPath(); q.moveTo(x, top); edge.forEach(p => q.lineTo(p[0], p[1])); q.closePath(); };
      const grad = q.createLinearGradient(x - half, 0, x + half, 0); grad.addColorStop(0, lit); grad.addColorStop(.55, dark); grad.addColorStop(1, dark);
      q.fillStyle = grad; shape(); q.fill();
      q.save(); shape(); q.clip(); q.fillStyle = frost; q.beginPath(); q.moveTo(x, top); q.lineTo(x - half * 1.05, base); q.quadraticCurveTo(x - half * .55, base - h * .075, x - half * .2, base - h * .02); q.quadraticCurveTo(x - half * .1, base - h * .1, x + half * .22, base - h * .05); q.closePath(); q.fill(); q.restore();
    }
  }
  function makeLandscape(dpr) {
    seed = 42;
    const extra = 60, full = W + extra * 2, narrow = W < 760, unit = area;
    const spec = [
      { y: .40, amp: .030, wave: 1.7, trees: 70, h: [.09, .15], colors: ['#142c52', '#1f3f6d', 'rgba(150,180,225,.22)'], snow: ['#2d4a7c', '#2d4a7c'], move: 8 },
      { y: .455, amp: .022, wave: 2.6, trees: 40, h: [.15, .24], colors: ['#0e2740', '#1d4a5c', 'rgba(178,204,238,.36)'], snow: ['#4666a0', '#3f5d95'], move: 16 },
      { y: .53, amp: .016, wave: 1.3, trees: 0, h: [.28, .42], colors: ['#0a2230', '#1b5350', 'rgba(205,224,248,.55)'], snow: ['#7d9aca', '#24406f'], move: 28 }];
    return spec.map((l, n) => {
      const c2 = document.createElement('canvas'), q = c2.getContext('2d');
      c2.width = Math.round(full * dpr); c2.height = Math.round(HH * dpr); q.scale(dpr, dpr);
      const line = x => unit * (l.y + l.amp * Math.sin(x / unit * l.wave * 2 + n * 2) + l.amp * .4 * Math.sin(x / unit * l.wave * 5 + n));
      const spots = Array.from({ length: Math.round(l.trees * Math.max(.5, full / unit / 1.7)) }, () => rnd() * full);
      // The nearest firs only frame the picture, so the decorated tree stays clear.
      if (n === 2) (narrow ? [.02, .13, .9, 1] : [.0, .055, .1, .565, .62, .93, .985]).forEach(v => spots.push(extra + v * W));
      const fillHill = () => {
        const grad = q.createLinearGradient(0, unit * l.y, 0, Math.max(unit, n === 2 ? HH : unit)); grad.addColorStop(0, l.snow[0]); grad.addColorStop(1, l.snow[1]);
        q.fillStyle = grad; q.beginPath(); q.moveTo(0, HH); for (let x = 0; x <= full; x += 8) q.lineTo(x, line(x)); q.lineTo(full, HH); q.closePath(); q.fill();
      };
      if (n < 2) { spots.sort(() => rnd() - .5).forEach(x => fir(q, x, line(x) + unit * .012, unit * (l.h[0] + rnd() * (l.h[1] - l.h[0])), ...l.colors)); fillHill(); }
      else {
        fillHill();
        q.lineCap = 'round';
        for (let i = 0; i < 26; i++) { const x = rnd() * full, y = unit * (.6 + rnd() * .42), w = unit * (.1 + rnd() * .25); const d = q.createRadialGradient(0, 0, 0, 0, 0, w); d.addColorStop(0, i % 2 ? 'rgba(210,226,250,.16)' : 'rgba(20,40,84,.1)'); d.addColorStop(1, 'rgba(0,0,0,0)'); q.save(); q.translate(x, y); q.scale(1, .16); q.fillStyle = d; q.beginPath(); q.arc(0, 0, w, 0, TAU); q.fill(); q.restore(); }
        spots.forEach(x => {
          const h = unit * (l.h[0] + rnd() * (l.h[1] - l.h[0])) * (narrow ? .75 : 1), y = line(x) + unit * (.03 + rnd() * .05);
          q.save(); q.translate(x + h * .12, y); q.scale(1, .16); const d = q.createRadialGradient(0, 0, 0, 0, 0, h * .34); d.addColorStop(0, 'rgba(8,20,46,.6)'); d.addColorStop(1, 'rgba(8,20,46,0)'); q.fillStyle = d; q.beginPath(); q.arc(0, 0, h * .34, 0, TAU); q.fill(); q.restore();
          fir(q, x, y, h, ...l.colors);
        });
      }
      return { image: c2, move: l.move, extra, full };
    });
  }
  const stars = Array.from({ length: 90 }, () => [rnd(), rnd() * .36, .5 + rnd() * 1.1, rnd() * TAU]);
  function drawSky(time) {
    g.fillStyle = '#fff';
    for (const [x, y, size, w] of stars) { g.globalAlpha = .35 + .3 * Math.sin(time * 1.3 + w); g.beginPath(); g.arc(x * W, y * area, size, 0, TAU); g.fill(); }
    g.globalAlpha = 1;
    const narrow = W < 760, mr = area * (narrow ? .072 : .082), ring = mr * 1.5, mx = narrow ? W - ring - 12 : Math.min(W * .53, W - ring - 12), my = area * (narrow ? .145 : .155);
    const halo = g.createRadialGradient(mx, my, mr * .9, mx, my, mr * 3.6);
    halo.addColorStop(0, 'rgba(214,228,255,.36)'); halo.addColorStop(1, 'rgba(214,228,255,0)'); g.fillStyle = halo; g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    moonText(time, mx, my, ring, false);
    const face = g.createRadialGradient(mx - mr * .35, my - mr * .4, mr * .1, mx, my, mr); face.addColorStop(0, '#fffdf2'); face.addColorStop(.65, '#ebebec'); face.addColorStop(1, '#aebbd4'); g.fillStyle = face; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
    for (const [x, y, size] of [[-.38, -.42, .2], [.3, -.55, .13], [.45, .5, .2], [-.5, .48, .15], [.02, .72, .1], [.62, -.12, .1], [-.05, -.12, .09]]) {
      g.fillStyle = 'rgba(150,163,190,.34)'; g.beginPath(); g.arc(mx + x * mr, my + y * mr, size * mr, 0, TAU); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = mr * .018; g.beginPath(); g.arc(mx + x * mr, my + y * mr, size * mr, .3, 2); g.stroke();
    }
    moonText(time, mx, my, ring, true);
  }
  /** Letters stand on a tilted ring round the moon and turn with it: the far half passes behind the moon. */
  const RING = 'Valgom daugiau ★ Valgom daugiau ★ ';
  function moonText(time, mx, my, ring, front) {
    const turn = time * .42;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    // The size is chosen so that the text, with a little air between letters, fills the ring exactly.
    const font = size => `800 ${size}px system-ui, sans-serif`; g.font = font(100);
    const widths = [...RING].map(ch => g.measureText(ch).width + 9), total = widths.reduce((a, b) => a + b, 0), size = ring * TAU / total * 100;
    g.font = font(size); let along = 0;
    [...RING].forEach((letter, i) => {
      const a = (along + widths[i] / 2) / total * TAU - turn; along += widths[i]; const deep = Math.cos(a), side = Math.sin(a);
      if (letter === ' ' || (deep >= 0) !== front) return;
      const zoom = 1 + deep * .16;
      g.save(); g.translate(mx + side * ring * zoom, my + deep * ring * .2 - side * ring * .1);
      g.transform(Math.max(.06, Math.abs(deep)) * zoom, (-.1 * Math.abs(deep) - side * .2 * Math.sign(deep)) * zoom, 0, zoom, 0, 0);
      if (!front) g.scale(-1, 1); // seen from behind
      g.globalAlpha = front ? 1 : .5;
      if (front) { g.strokeStyle = 'rgba(70,16,22,.85)'; g.lineWidth = size * .2; g.strokeText(letter, 0, 0); }
      g.fillStyle = front ? (letter === '★' ? '#ff5a55' : '#ffd766') : '#a58a4a'; g.fillText(letter, 0, 0); g.restore();
    });
    g.restore();
  }

  // ---- Santa ----
  const FLIGHT = 12, ROUND = 16, LIVES = 9, COLORS = [[190, 36, 46], [36, 120, 84], [226, 178, 74], [52, 98, 176], [232, 236, 244]];
  let gifts = [], nextGift = 0;
  const santaScale = () => Math.max(.62, Math.min(1.25, W / 1000));
  function santaAt(time) {
    const p = (time % ROUND) / FLIGHT, k = santaScale(), y = area * (.185 - .075 * Math.sin(Math.PI * p)) + Math.sin(time * 2.2) * 3;
    return { p, k, x: -190 * k + (W + 260 * k) * p, y, angle: -.16 * Math.cos(Math.PI * p) };
  }
  function drawDeer(x, y, time, lead) {
    g.save(); g.translate(x, y); g.lineCap = g.lineJoin = 'round';
    const gait = time * 9;
    const leg = (lx, phase, far) => { const a = Math.sin(gait + phase) * .75, kx = lx + Math.sin(a) * 9, ky = 4 + Math.cos(a) * 8, b = a - .5 - .4 * Math.cos(gait + phase); g.strokeStyle = far ? '#4a2f1d' : '#7b5030'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(lx, 3); g.lineTo(kx, ky); g.lineTo(kx + Math.sin(b) * 9, ky + Math.cos(b) * 8); g.stroke(); };
    leg(-9, .6, true); leg(11, 2.4, true);
    const body = g.createLinearGradient(0, -9, 0, 9); body.addColorStop(0, '#b98455'); body.addColorStop(.6, '#8a5c37'); body.addColorStop(1, '#553620');
    g.fillStyle = body; g.beginPath(); g.moveTo(-16, -4); g.quadraticCurveTo(-4, -9, 9, -7); g.quadraticCurveTo(15, -14, 18, -22); g.lineTo(25, -20); g.quadraticCurveTo(23, -6, 16, 3); g.quadraticCurveTo(8, 8, -6, 5); g.quadraticCurveTo(-18, 7, -16, -4); g.fill();
    g.fillStyle = '#e9d8c2'; g.beginPath(); g.ellipse(-17, -4, 4, 2.4, -.7, 0, TAU); g.fill();
    g.fillStyle = body; g.beginPath(); g.ellipse(25, -22, 8.500, 4.300, .32, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(17, -26, 4, 1.8, -.5, 0, TAU); g.fill();
    g.strokeStyle = '#d9c19a'; g.lineWidth = 1.5; for (const o of [0, 4]) { g.beginPath(); g.moveTo(19 + o, -25); g.quadraticCurveTo(13 + o, -34, 17 + o, -42); g.moveTo(16 + o, -33); g.lineTo(10 + o, -37); g.moveTo(16 + o, -36); g.lineTo(22 + o, -40); g.stroke(); }
    g.fillStyle = '#160d08'; g.beginPath(); g.arc(25, -23.500, 1, 0, TAU); g.fill();
    g.fillStyle = lead ? '#ff3b30' : '#2a1a10'; g.beginPath(); g.arc(33, -19.500, lead ? 2.4 : 1.6, 0, TAU); g.fill();
    if (lead) { g.globalCompositeOperation = 'lighter'; g.globalAlpha = .7; g.drawImage(glow, 21, -31.500, 24, 24); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; }
    g.strokeStyle = '#c4242f'; g.lineWidth = 2; g.beginPath(); g.moveTo(5, -7.500); g.quadraticCurveTo(8, 0, 4, 6); g.stroke();
    leg(-12, 0, false); leg(13, 3, false);
    g.restore();
  }
  function drawSanta(time) {
    const { p, k, x, y, angle } = santaAt(time);
    if (p > 1) return;
    g.save(); g.translate(x, y); g.rotate(angle); g.scale(k, k); g.lineCap = g.lineJoin = 'round';
    // Sparkling trail
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) { const u = i / 26, d = 13 * (1 - u) + 2; g.globalAlpha = (1 - u) * (.45 + .4 * Math.sin(time * 8 + i * 2.1)) * .8; g.drawImage(glow, -40 - u * 150 - d / 2, 4 + Math.sin(i * 1.9 + time * 2) * (4 + u * 13) + u * 12 - d / 2, d, d); }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    const deer = [0, 1, 2].map(i => [72 + i * 46, -4 + Math.sin(time * 4 - i * .9) * 2.500]);
    g.strokeStyle = '#a8842f'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(34, -10); deer.forEach(d => g.lineTo(d[0] + 6, d[1] - 3)); g.stroke();
    deer.forEach((d, i) => drawDeer(d[0], d[1], time + i * .13, i === 2));
    // Sack
    const sack = g.createRadialGradient(-28, -34, 2, -24, -26, 20); sack.addColorStop(0, '#c89a63'); sack.addColorStop(1, '#64421f'); g.fillStyle = sack; g.beginPath(); g.moveTo(-38, -12); g.quadraticCurveTo(-46, -40, -25, -43); g.quadraticCurveTo(-8, -42, -9, -12); g.fill();
    poly([[-33, -48], [-23, -50], [-21, -40], [-31, -38]], '#24785a'); poly([[-29, -49], [-26.500, -49.500], [-24.500, -39.500], [-27, -39]], '#f0d48a');
    // Santa: the arm swings up just after a present is thrown
    const coat = g.createRadialGradient(1, -32, 1, 4, -24, 20); coat.addColorStop(0, '#f0525a'); coat.addColorStop(.55, '#c4242f'); coat.addColorStop(1, '#6d0d16');
    g.fillStyle = coat; g.beginPath(); g.ellipse(4, -21, 11, 14, .08, 0, TAU); g.fill();
    g.strokeStyle = '#1c1210'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(-6, -17); g.quadraticCurveTo(4, -13, 14, -18); g.stroke();
    g.fillStyle = '#f1c7a4'; g.beginPath(); g.arc(7, -39, 6, 0, TAU); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(1, -40); g.quadraticCurveTo(1, -26, 10, -27); g.quadraticCurveTo(16, -31, 13, -38); g.quadraticCurveTo(7, -34, 1, -40); g.fill();
    g.fillStyle = '#e59a86'; g.beginPath(); g.arc(13, -39, 1.6, 0, TAU); g.fill(); g.fillStyle = '#20140f'; g.beginPath(); g.arc(9.500, -41, .9, 0, TAU); g.fill();
    g.fillStyle = coat; g.beginPath(); g.moveTo(0, -43); g.quadraticCurveTo(2, -56, -11, -52 + Math.sin(time * 7) * 1.500); g.quadraticCurveTo(-2, -50, 13, -44); g.fill(); g.fillStyle = '#c4242f'; g.beginPath(); g.moveTo(0, -43); g.quadraticCurveTo(5, -55, 13, -44); g.fill();
    g.strokeStyle = '#fff'; g.lineWidth = 3.4; g.beginPath(); g.moveTo(0, -43); g.lineTo(13, -43.500); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-12, -51.500 + Math.sin(time * 7) * 1.500, 2.7, 0, TAU); g.fill();
    g.strokeStyle = '#a8842f'; g.lineWidth = 1; g.beginPath(); g.moveTo(20, -23); g.quadraticCurveTo(44, -14, deer[0][0] + 14, deer[0][1] - 12); g.stroke();
    g.strokeStyle = '#d5323d'; g.lineWidth = 6; g.beginPath(); g.moveTo(8, -28); g.lineTo(18, -23); g.stroke();
    const since = Math.min(1, Math.max(0, 1 - (nextGift - time) / 1.15)), arm = -2.5 + 1.5 * Math.sin(Math.PI * Math.min(1, since * 1.6));
    const hx = -2 + Math.cos(arm) * 15, hy = -28 + Math.sin(arm) * 15; g.beginPath(); g.moveTo(-2, -28); g.lineTo(hx, hy); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(hx, hy, 1.6, 0, TAU); g.stroke();
    // Sleigh
    const wood = g.createLinearGradient(0, -26, 0, 4); wood.addColorStop(0, '#e0454f'); wood.addColorStop(.5, '#b01f2b'); wood.addColorStop(1, '#5a0a12');
    g.fillStyle = wood; g.beginPath(); g.moveTo(-46, -28); g.quadraticCurveTo(-40, -27, -37, -18); g.quadraticCurveTo(-30, -14, 0, -13); g.quadraticCurveTo(22, -12, 27, -22); g.quadraticCurveTo(31, -31, 40, -26); g.quadraticCurveTo(34, -24, 34, -15); g.quadraticCurveTo(32, 3, 12, 3); g.lineTo(-24, 3); g.quadraticCurveTo(-42, 2, -46, -28); g.fill();
    g.strokeStyle = '#f0cd78'; g.lineWidth = 1.7; g.beginPath(); g.moveTo(-46, -28); g.quadraticCurveTo(-40, -27, -37, -18); g.quadraticCurveTo(-30, -14, 0, -13); g.quadraticCurveTo(22, -12, 27, -22); g.quadraticCurveTo(31, -31, 40, -26); g.stroke();
    g.beginPath(); g.moveTo(-32, -7); g.quadraticCurveTo(-4, -1, 24, -6); g.stroke();
    g.lineWidth = 2.3; g.beginPath(); g.moveTo(-42, 11); g.lineTo(30, 11); g.quadraticCurveTo(47, 11, 45, -2); g.moveTo(-22, 3); g.lineTo(-25, 11); g.moveTo(14, 3); g.lineTo(17, 11); g.stroke();
    g.restore();
  }
  function cube(x, y, size, turn, tip, col, tie) {
    const a = Math.cos(turn), b = Math.sin(turn), u = Math.cos(tip), v = Math.sin(tip), h = size / 2;
    const at = (X, Y, Z) => { const x1 = X * a - Z * b, z1 = X * b + Z * a; return [x + x1 * h, y - (Y * u - z1 * v) * h, Y * v + z1 * u]; };
    const sides = [[(i, j) => at(i, 1, j), 1.15], [(i, j) => at(i, -1, j), .45], [(i, j) => at(i, j, -1), .85], [(i, j) => at(i, j, 1), .85], [(i, j) => at(1, j, i), .62], [(i, j) => at(-1, j, i), 1]];
    sides.map(([f2, l]) => [f2, l, f2(0, 0)[2]]).filter(q => q[2] > .02).forEach(([f2, l]) => {
      poly([f2(-1, -1), f2(1, -1), f2(1, 1), f2(-1, 1)], rgb(col, l));
      poly([f2(-.17, -1), f2(.17, -1), f2(.17, 1), f2(-.17, 1)], tie); poly([f2(-1, -.17), f2(1, -.17), f2(1, .17), f2(-1, .17)], tie);
    });
  }
  function throwGifts(time) {
    const a = santaAt(time);
    if (a.p < .06 || a.p > .97) nextGift = Math.max(nextGift, time + .3);
    else if (time >= nextGift) {
      const narrow = W < 760, land = narrow ? .95 + Math.random() * .1 : .6 + Math.random() * .3, fall = 2.5 + Math.random() * .7, n = Math.floor(Math.random() * COLORS.length);
      const from = a.x - 14 * a.k; let to = from + (Math.random() * 90 - 25) * a.k * fall;
      // Land in open snow, not on the presents under the tree. On phones that is in front of it.
      const keep = 1.55 * F / D; if (!narrow && Math.abs(to - cx) < keep) to = cx + (to < cx ? -1 : 1) * keep * (1 + Math.random() * .2);
      gifts.push({ t: time, x: from, y: a.y - 42 * a.k, vx: (to - from) / fall, land: area * land, near: land, n, w: Math.random() * TAU, fall });
      nextGift = time + 1.15;
    }
    gifts = gifts.filter(q => time - q.t < LIVES);
  }
  function drawGifts(time, front, treeBase) {
    for (const q of gifts) {
      if (q.land > treeBase !== front) continue;
      const age = time - q.t, u = Math.min(1, age / q.fall), size = area * (.017 + (.03 + .05 * (Math.min(.9, q.near) - .55)) * u) , up = area * .05;
      let y = q.y - up * 4 * u * (1 - u) + (q.land - size * .45 - q.y) * u * u; const x = q.x + q.vx * u * q.fall, rest = age - q.fall;
      if (rest > 0 && rest < .4) y -= Math.sin(rest / .4 * Math.PI) * size * .35;
      g.globalAlpha = Math.min(1, (LIVES - age) / 1.2);
      if (u > .5) { g.save(); g.translate(x, q.land); g.scale(1, .28); g.fillStyle = `rgba(8,20,46,${.45 * (u - .5) * 2})`; g.beginPath(); g.arc(0, 0, size * .75, 0, TAU); g.fill(); g.restore(); }
      if (rest > 0 && rest < .7) for (let i = 0; i < 9; i++) { const e = i / 9 * Math.PI, d = size * (.3 + rest * 1.7), z = size * .3 * (1 - rest / .7); g.drawImage(flake, x + Math.cos(e) * d - z / 2, q.land - Math.sin(e) * d * .5 - z / 2, z, z); }
      const spinning = q.w + 5 * Math.min(age, q.fall), tip = rest > 0 ? .42 : .42 + (q.fall - age) * 2.6;
      cube(x, y, size, spinning, tip, COLORS[q.n], q.n === 2 || q.n === 4 ? '#b22630' : '#f0d48a');
    }
    g.globalAlpha = 1;
  }


  // ---- A bear steps on the scale, the pointer hits the maximum, takes fright and runs away ----
  const ease = u => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  const part = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));
  const PACE = 66, MAX = 2.3;
  const STRIDE = 13; // a foot on the ground moves back exactly as fast as the bear moves forward: 4 strides per cycle
  /** walked is the distance covered so far; walk (0 to 1) fades the steps in and out. */
  function drawBear(x, y, look, walk, walked, time, lift, puzzled) {
    const cycle = walked / (STRIDE * 4), step = Math.sin(cycle * TAU) * walk;
    const foot = shift => { const q = ((cycle + shift) % 1 + 1) % 1; return q < .5 ? [(1 - q * 4) * STRIDE * walk, 0] : [(q * 4 - 3) * STRIDE * walk, Math.sin((q - .5) * TAU) * 8 * walk]; };
    const [farX, farUp] = foot(.5), [nearX, nearUp] = foot(0);
    g.save(); g.translate(x, y - Math.abs(step) * 1.8); g.scale(look, 1); g.rotate(step * .045); g.lineCap = g.lineJoin = 'round';
    const fur = (cx2, cy2, rad) => { const q = g.createRadialGradient(cx2 + rad * .35, cy2 - rad * .45, rad * .1, cx2, cy2, rad * 1.15); q.addColorStop(0, '#b67a4a'); q.addColorStop(.5, '#7f4e2b'); q.addColorStop(1, '#3f2413'); return q; };
    const limb = (x1, y1, x2, y2, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
    // It faces right here and is mirrored for walking left.
    limb(-5, -20, -3 + farX, -7 - farUp, 15, '#4c2d18'); g.fillStyle = '#3a2010'; g.beginPath(); g.ellipse(1 + farX, -4 - farUp, 11, 5, -farUp * .03, 0, TAU); g.fill();
    limb(12, -60, 23 + step * 5, -42 - lift * 26, 11, '#55331c');
    g.fillStyle = fur(-14, -34, 7); g.beginPath(); g.arc(-28, -32, 6, 0, TAU); g.fill();
    g.fillStyle = fur(0, -44, 34); g.beginPath(); g.ellipse(0, -43, 28, 33, 0, 0, TAU); g.fill();
    g.fillStyle = 'rgba(222,178,128,.55)'; g.beginPath(); g.ellipse(9, -38, 16, 23, -.08, 0, TAU); g.fill();
    limb(4, -19, 3 + nearX, -7 - nearUp, 16, '#74462a'); g.fillStyle = '#573320'; g.beginPath(); g.ellipse(7 + nearX, -4 - nearUp, 12, 5.500, -nearUp * .03, 0, TAU); g.fill();
    // Head
    g.save(); g.translate(5, -82); g.rotate(puzzled * .2 * (1 + .2 * Math.sin(time * 3)));
    for (const e of [-13, 10]) { g.fillStyle = fur(e, -15, 8); g.beginPath(); g.arc(e, -15, 7.500, 0, TAU); g.fill(); g.fillStyle = '#d39c74'; g.beginPath(); g.arc(e + .8, -14, 3.900, 0, TAU); g.fill(); }
    g.fillStyle = fur(0, 0, 21); g.beginPath(); g.ellipse(0, 0, 20.500, 19, 0, 0, TAU); g.fill();
    const muzzle = g.createRadialGradient(14, 1, 1, 12, 5, 13); muzzle.addColorStop(0, '#f3d5b0'); muzzle.addColorStop(1, '#b98a5e'); g.fillStyle = muzzle; g.beginPath(); g.ellipse(13, 6, 12, 9, 0, 0, TAU); g.fill();
    g.fillStyle = '#1c100a'; g.beginPath(); g.ellipse(20, 1, 4.600, 3.400, .1, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.ellipse(21, -.4, 1.4, .8, 0, 0, TAU); g.fill();
    g.strokeStyle = '#3a2010'; g.lineWidth = 1.5; g.beginPath(); if (puzzled > .5) g.arc(15, 11, 2, 0, TAU); else { g.moveTo(19, 5); g.quadraticCurveTo(17, 11, 10, 9.500); } g.stroke();
    for (const e of [1, 13]) { const blink = Math.sin(time * 1.7) > .985 ? .15 : 1; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(e, -5, 3.200, 3.700 * blink, 0, 0, TAU); g.fill(); g.fillStyle = '#1c100a'; g.beginPath(); g.ellipse(e + 1, -4.500, 1.900, 2.300 * blink, 0, 0, TAU); g.fill(); }
    g.strokeStyle = '#3a2010'; g.lineWidth = 2; g.beginPath(); g.moveTo(-3, -11 - puzzled * 2.500); g.lineTo(3, -12 + puzzled); g.moveTo(11, -12 - puzzled); g.lineTo(16, -10.500 - puzzled * 2.500); g.stroke();
    g.restore();
    // Scarf
    g.strokeStyle = '#c4242f'; g.lineWidth = 8; g.beginPath(); g.moveTo(-13, -65); g.quadraticCurveTo(3, -57, 19, -65); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(-8, -62); g.quadraticCurveTo(-13, -53, -10 + Math.sin(time * 3) * 1.500, -43); g.stroke();
    g.strokeStyle = '#f6ead2'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(-14, -48); g.lineTo(-6, -48); g.moveTo(-6, -65); g.lineTo(-4, -57.500); g.moveTo(8, -64); g.lineTo(7, -57); g.stroke();
    limb(-10, -58, -16 - step * 6 + lift * 1, -36 - lift * 24, 12.500, '#87552f');
    g.restore();
  }
  /** The scale's pointer. (x, y) is its tail; limbs and fear go from 0 to 1. */
  function drawArrow(x, y, size, turn, limbs, fear, time, face) {
    g.save(); g.translate(x, y); g.rotate(turn); g.scale(size * face, size); g.lineCap = g.lineJoin = 'round';
    const run = Math.sin(time * 24);
    if (limbs > 0) {
      g.strokeStyle = '#fff'; g.lineWidth = 1.5;
      for (const q of [run, -run]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(q * 3.4 * limbs, 3.2 * limbs); g.lineTo((q * 5 + 1.6) * limbs, (6 - Math.max(0, q) * 2) * limbs); g.stroke(); }
      for (const side of [-1, 1]) { g.beginPath(); g.moveTo(side, -8); g.lineTo(side * 4.5 * limbs, (-11 + run * side)); g.lineTo(side * 6 * limbs, -15 - run * side); g.stroke(); }
    }
    const red = g.createLinearGradient(-5, 0, 5, 0); red.addColorStop(0, '#ff6a63'); red.addColorStop(.5, '#e02430'); red.addColorStop(1, '#8d0f1a');
    g.fillStyle = red; g.beginPath(); const w = 1 + limbs * 1.1, head = 3 + limbs * 3.2; g.moveTo(-w, 0); g.lineTo(-w * .85, -11); g.lineTo(-head, -11); g.lineTo(0, -20); g.lineTo(head, -11); g.lineTo(w * .85, -11); g.lineTo(w, 0); g.closePath(); if (limbs > 0) { g.strokeStyle = `rgba(255,255,255,${limbs})`; g.lineWidth = 1.7; g.stroke(); } g.fill();
    if (fear > 0) {
      for (const e of [-1.7, 1.7]) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(e, -13, 1.650 * fear, 2.200 * fear, 0, 0, TAU); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(e + .3, -12.800, .65 * fear, 0, TAU); g.fill(); }
      g.fillStyle = '#4b0610'; g.beginPath(); g.ellipse(0, -8.800, .9 * fear, 1.300 * fear, 0, 0, TAU); g.fill();
      if (limbs > .8) for (let i = 0; i < 3; i++) { const u = (time * 2.2 + i / 3) % 1; g.globalAlpha = 1 - u; g.fillStyle = '#a9dcff'; g.beginPath(); g.ellipse(-5 - u * 8, -17 - Math.sin(u * 3) * 4 + i, .8, 1.300, .8, 0, TAU); g.fill(); g.globalAlpha = 1; }
    }
    g.restore();
  }
  function drawBearShow(time) {
    const narrow = W < 760, k = Math.max(.72, Math.min(1.5, area * .00185)), unit = F / D;
    const panel = (canvas.parentElement?.querySelector('.panel')?.offsetLeft ?? W * .62), treeEdge = cx + unit * 1.05;
    const X = narrow ? W * .76 : Math.max(treeEdge + 40 * k, (treeEdge + panel) / 2 + 22 * k), Y = narrow ? area * 1.055 : area * .9;
    // The bear walks the whole way from outside the picture, behind the sign-in panel, at a steady pace.
    const enter = (W - X) / k + 45, walkIn = (enter - 34) / PACE, back = Math.max(16, 11.8 + walkIn * .75) - 16, before = walkIn - 3.2;
    const t = still.matches ? 6 : time % (before + 27 + back) - before, r2 = t - back; // r2 is the clock for the pointer's return
    const shadow = (x, w, a = .5) => { g.save(); g.translate(x, 1); g.scale(1, .22); g.fillStyle = `rgba(8,20,46,${a})`; g.beginPath(); g.arc(0, 0, w, 0, TAU); g.fill(); g.restore(); };
    const word = (txt, x, y, size, col, u) => { if (u <= 0) return; g.save(); g.translate(x, y); g.scale(u, u); g.font = `800 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.lineWidth = 3.5; g.strokeStyle = 'rgba(8,18,40,.75)'; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); };
    // Where everybody is at this moment
    const on = t >= 3.8 && t < 11.2, stepUp = ease(part(t, 3.2, 3.8)) - ease(part(t, 11.2, 11.8));
    const away = part(t, 11.8, 11.8 + walkIn), bearX = t < 3.2 ? enter + (34 - enter) * part(t, 3.2 - walkIn, 3.2) : t < 11.2 ? 34 - 30 * ease(part(t, 3.2, 3.8)) : t < 11.8 ? 4 + 30 * ease(part(t, 11.2, 11.8)) : 34 + (enter - 34) * away;
    const bearY = -9 * stepUp - 12 * Math.sin(Math.PI * part(t, 3.2, 3.8)) - 10 * Math.sin(Math.PI * part(t, 11.2, 11.8));
    const swing = ease(part(t, 3.9, 4.7)), atMax = swing >= 1 && t < 7.3, shake = atMax ? Math.sin(time * 55) : 0;
    const home = t < 6.6 || r2 > 20.6, gait = t < 7 ? ease(part(t, 3.2, 2.9)) : ease(part(t, 11.8, 12.1));
    g.save(); g.translate(X, Y); g.scale(k, k); g.lineCap = g.lineJoin = 'round';

    // Scale
    shadow(-12, 52, .45);
    const metal = g.createLinearGradient(-58, 0, -46, 0); metal.addColorStop(0, '#f1f5fb'); metal.addColorStop(.5, '#a9b6ca'); metal.addColorStop(1, '#5f6e87');
    g.fillStyle = metal; g.fillRect(-55, -72, 7, 66);
    const plate = g.createLinearGradient(0, -10, 0, 0); plate.addColorStop(0, '#e9eef6'); plate.addColorStop(.35, '#b4c0d2'); plate.addColorStop(1, '#53617a');
    const press = on ? 1.5 : 0; g.fillStyle = '#3a465c'; g.fillRect(-58, -4, 92, 4); g.fillStyle = plate; g.beginPath(); g.moveTo(-54, -11 + press); g.lineTo(30, -11 + press); g.lineTo(36, -4 + press); g.lineTo(-60, -4 + press); g.closePath(); g.fill(); g.fillStyle = '#2c3648'; g.beginPath(); g.moveTo(-34, -10 + press); g.lineTo(26, -10 + press); g.lineTo(30, -6 + press); g.lineTo(-37, -6 + press); g.closePath(); g.fill();
    g.save(); g.translate(-51.500 + shake * .9, -88); g.rotate(shake * .02);
    const rim = g.createLinearGradient(-20, -24, 20, 24); rim.addColorStop(0, '#ff7d78'); rim.addColorStop(.45, '#c4242f'); rim.addColorStop(1, '#5d0b14'); g.fillStyle = rim; g.beginPath(); g.arc(0, 0, 27, 0, TAU); g.fill();
    const dial = g.createRadialGradient(-7, -8, 2, 0, 0, 23); dial.addColorStop(0, '#fff'); dial.addColorStop(1, '#d9e0ea'); g.fillStyle = dial; g.beginPath(); g.arc(0, 0, 22.500, 0, TAU); g.fill();
    g.strokeStyle = '#d5222e'; g.lineWidth = 3.2; g.beginPath(); g.arc(0, 0, 19.500, MAX - .55 - Math.PI / 2, MAX - Math.PI / 2); g.stroke();
    g.strokeStyle = '#2b3547'; for (let i = 0; i <= 20; i++) { const a = -MAX + i / 20 * MAX * 2 - Math.PI / 2, l = i % 5 ? 2.6 : 5; g.lineWidth = i % 5 ? .7 : 1.4; g.beginPath(); g.moveTo(Math.cos(a) * 21.500, Math.sin(a) * 21.500); g.lineTo(Math.cos(a) * (21.500 - l), Math.sin(a) * (21.500 - l)); g.stroke(); }
    const flash = swing >= 1 && t < 11.2 && Math.sin(time * 14) > -.2; g.fillStyle = flash ? '#e01624' : '#6b7486'; g.font = '800 7px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('MAX', 0, 16);
    if (home) {
      const angle = r2 > 20.6 ? -MAX * ease(part(r2, 20.6, 21.4)) : -MAX + swing * 2 * MAX + (swing >= 1 ? Math.sin(time * 48) * .045 - Math.abs(Math.sin((t - 4.7) * 9)) * .22 * Math.exp(-(t - 4.7) * 4) : 0);
      drawArrow(0, 0, .88, angle, 0, t < 20 ? ease(part(t, 5.4, 5.7)) : 0, time, 1);
    }
    g.fillStyle = '#39445a'; g.beginPath(); g.arc(0, 0, 2.6, 0, TAU); g.fill();
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(-8, -10, 9, 5, -.7, 0, TAU); g.fill(); g.restore();
    word('!', -51, -121, 20, '#ffd54a', ease(part(t, 5.4, 5.7)) - ease(part(t, 6.9, 7.1)));

    // Bear
    if (t < 11.8 + walkIn) {
      shadow(bearX, 30, on ? 0 : .45);
      const puzzled = ease(part(t, 7.4, 7.8)) - ease(part(t, 11, 11.3));
      drawBear(bearX, bearY + press, t < 11.2 ? -1 : 1, gait, t < 7 ? enter - bearX : bearX - 34, time, puzzled, puzzled);
      word('?', bearX - 20, -124, 22, '#fff', puzzled);
    }
    // The pointer on the run, and later on its way back
    const S = 2.3, ground = -7 * S * .9, start = -100, edge = -(X / k) - 25;
    if (t >= 6.6 && t < 7.3) {
      const u = part(t, 6.6, 7.3); drawArrow(-51.500 + (start + 51.500) * u, -88 + (ground + 88) * u * u - 34 * 4 * u * (1 - u) * .7, .88 + (S - .88) * u, MAX - (MAX + TAU) * ease(u), u, 1, time, 1);
    } else if (t >= 7.3 && t < 11.3) {
      const u = part(t, 7.3, 11.3), x = start + (edge - start) * (u * .7 + u * u * .3); shadow(x, 9);
      for (let i = 1; i < 6; i++) { const d = 9 - i; g.globalAlpha = .5 - i * .08; g.drawImage(flake, x + i * 8 - d / 2, -4 - Math.abs(Math.sin(time * 12 + i)) * 5 - d / 2, d, d); } g.globalAlpha = 1;
      drawArrow(x, ground - Math.abs(Math.sin(time * 12)) * 3, S, -.22, 1, 1, time, -1);
    } else if (r2 >= 16 && r2 < 19.9) {
      const u = part(r2, 16, 19.9), x = edge + (start - edge) * u; shadow(x, 9); drawArrow(x, ground - Math.abs(Math.sin(time * 6)) * 2, S, .08, 1, .8, time * .35, 1);
    } else if (r2 >= 19.9 && r2 < 20.6) {
      const u = part(r2, 19.9, 20.6); drawArrow(start + (-51.500 - start) * u, ground + (-88 - ground) * u - 26 * 4 * u * (1 - u), S + (.88 - S) * u, TAU * ease(u), 1 - u, .8 * (1 - u), time, 1);
    }
    g.restore();
  }

  let c = 1, s = 0, ct = 1, st = 0;
  function project([x, y, z]) {
    const x1 = x * c - z * s, z1 = x * s + z * c, y1 = y - H / 2, y2 = y1 * ct + z1 * st, z2 = z1 * ct - y1 * st, k = F / (z2 + D);
    return [cx + x1 * k, cy - y2 * k, z2, k];
  }
  const poly = (pts, fill) => { g.fillStyle = fill; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
  const rgb = (col, m) => `rgb(${col.map(v => Math.min(255, Math.round(v * m))).join(',')})`;
  const facing = q => (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) < 0;

  function drawBox(b) {
    const px = Math.cos(b.a) * b.d, pz = Math.sin(b.a) * b.d, [w, h, d] = b.s.map(v => v / 2), t = b.a * 1.7, ck = Math.cos(t), sk = Math.sin(t);
    const v = (x, y, z) => project([px + x * w * ck - z * d * sk, h + y * h, pz + x * w * sk + z * d * ck]);
    const faces = [[(a, e) => v(a, 1, e), 1.12], [(a, e) => v(a, -e, -1), .82], [(a, e) => v(-a, -e, 1), .82], [(a, e) => v(1, -e, a), .6], [(a, e) => v(-1, -e, -a), .95]];
    for (const [at, light] of faces) {
      const quad = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], up = at === faces[0][0];
      if (facing(quad) !== up) continue;
      poly(quad, rgb(b.c, light));
      poly([at(-.16, -1), at(.16, -1), at(.16, 1), at(-.16, 1)], b.tie);
      if (up) poly([at(-1, -.16), at(1, -.16), at(1, .16), at(-1, .16)], b.tie);
    }
  }
  function drawStar(time) {
    const y = TOP + .13, turn = time * .5, depth = .05, pts = [];
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, r = i % 2 ? .07 : .17; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    const at = (x, yy, z) => project([x * Math.cos(turn) - z * Math.sin(turn), y + yy, x * Math.sin(turn) + z * Math.cos(turn)]);
    const mid = project([0, y, 0]), size = .75 * mid[3];
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = .55; g.drawImage(glow, mid[0] - size / 2, mid[1] - size / 2, size, size); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    for (const side of [-1, 1]) for (let i = 0; i < 10; i++) {
      const a = pts[i], b = pts[(i + 1) % 10], tri = [at(0, 0, side * depth), at(a[0], a[1], 0), at(b[0], b[1], 0)];
      if (facing(tri) === side < 0) poly(tri, rgb([246, 200, 98], i % 2 ? .72 : 1.08));
    }
  }

  const SLICES = 30, TONES = [[8, 40, 34], [16, 74, 56], [34, 112, 80], [138, 180, 178]];
  const slices = Array.from({ length: SLICES }, () => ({ lines: [[], [], [], []], items: [] }));
  const sliceOf = z => slices[Math.max(0, Math.min(SLICES - 1, Math.floor((1.45 - z) / 2.9 * SLICES)))];

  function draw(time) {
    c = Math.cos(yaw); s = Math.sin(yaw); ct = Math.cos(tilt); st = Math.sin(tilt);
    g.clearRect(0, 0, W, HH);
    for (const q of slices) { q.lines.forEach(l => { l.length = 0; }); q.items.length = 0; }

    drawSky(time);
    drawSanta(time);
    for (const l of layers) g.drawImage(l.image, -l.extra - aimSmooth * l.move, 0, l.full, HH);
    // Snowy ground with the warm light of the tree on it
    const o = project([0, 0, 0]), k = o[3];
    g.save(); g.translate(o[0], o[1]); g.scale(1, Math.sin(tilt) + .07);
    const ground = g.createRadialGradient(0, 0, 0, 0, 0, 2.5 * k);
    ground.addColorStop(0, 'rgba(255,222,160,.8)'); ground.addColorStop(.35, 'rgba(255,226,180,.42)'); ground.addColorStop(.7, 'rgba(230,226,232,.13)'); ground.addColorStop(1, 'rgba(200,215,245,0)');
    g.fillStyle = ground; g.beginPath(); g.arc(0, 0, 2.5 * k, 0, TAU); g.fill();
    const shade = g.createRadialGradient(0, 0, 0, 0, 0, 1.15 * k); shade.addColorStop(0, 'rgba(6,16,36,.75)'); shade.addColorStop(1, 'rgba(6,16,36,0)');
    g.fillStyle = shade; g.beginPath(); g.arc(0, 0, 1.15 * k, 0, TAU); g.fill(); g.restore();

    const snow = near => {
      for (const f of flakes) {
        const y = still.matches ? f.y : ((f.y - time * f.v + .4) % 4.4 + 4.4) % 4.4 - .4, x = f.x + Math.sin(time * .5 + f.w) * .12, z2 = f.z, kk = F / (z2 + D);
        if ((z2 < 0) !== near) continue;
        const d = Math.max(1.2, f.s * kk * 2.2);
        g.globalAlpha = near ? .75 : .4; g.drawImage(flake, (W < 760 ? cx : W / 2) + x * kk * 1.5 + aimX * -12 * (near ? 1.6 : .6), cy - (y - H / 2) * kk - d / 2, d, d);
      }
      g.globalAlpha = 1;
    };
    snow(false);
    drawGifts(time, false, o[1]);

    for (let i = 0; i < needles.length; i += economy > 1 ? 2 : 1) { const n = needles[i], a = project(n.a), b = project(n.b); sliceOf(a[2]).lines[n.tone].push(a[0], a[1], b[0], b[1]); }
    for (let i = 0; i < PARTS; i++) { const m = tape[i], r = Math.hypot(m[0], m[2]); sliceOf(project(m)[2] - .05).items.push(() => drawTape(i, r)); }
    for (const b of balls) { const p = project(b.p), d = b.r * 2 * p[3]; sliceOf(p[2]).items.push(() => g.drawImage(ball[b.c], p[0] - d / 2, p[1] - d / 2, d, d)); }
    for (const b of bulbs) {
      const p = project(b.p), on = still.matches ? .8 : .62 + .38 * Math.sin(time * b.speed + b.phase), d = .23 * p[3] * (.75 + .3 * on);
      sliceOf(p[2] - .06).items.push(() => { g.globalCompositeOperation = 'lighter'; g.globalAlpha = on; g.drawImage(glow, p[0] - d / 2, p[1] - d / 2, d, d); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; });
    }
    for (const b of boxes) sliceOf(project([Math.cos(b.a) * b.d, .1, Math.sin(b.a) * b.d])[2] - .1).items.push(() => drawBox(b));
    slices[SLICES / 2].items.push(() => { const a = project([0, 0, 0]), b = project([0, .5, 0]), w = .075 * a[3]; const t = g.createLinearGradient(a[0] - w, 0, a[0] + w, 0); t.addColorStop(0, '#5a3a26'); t.addColorStop(1, '#1f120b'); g.fillStyle = t; g.fillRect(a[0] - w, b[1], w * 2, a[1] - b[1]); });

    g.lineCap = 'round';
    slices.forEach((q, i) => {
      const light = .42 + .75 * i / SLICES;
      q.lines.forEach((l, tone) => {
        if (!l.length) return;
        g.strokeStyle = rgb(TONES[tone], light); g.lineWidth = Math.max(.7, (tone === 3 ? .008 : .0105) * k * (economy > 1 ? 1.5 : 1)); g.beginPath();
        for (let j = 0; j < l.length; j += 4) { g.moveTo(l[j], l[j + 1]); g.lineTo(l[j + 2], l[j + 3]); }
        g.stroke();
      });
      q.items.forEach(paint => paint());
    });
    drawStar(time);
    drawGifts(time, true, o[1]);
    drawBearShow(time);
    snow(true);
  }
  function drawTape(i) {
    const w = .052, a = tape[i], b = tape[i + 1], up = p => [p[0] * .985, p[1] + w, p[2] * .985], dn = p => [p[0] * 1.015, p[1] - w, p[2] * 1.015];
    const q = [project(up(a)), project(up(b)), project(dn(b)), project(dn(a))], front = -project(a)[2] / (Math.hypot(a[0], a[2]) || 1), side = (q[0][0] - cx) / F * D;
    const light = front > 0 ? .72 + .34 * front - side * .12 : .5;
    // Slightly wider than the segment, so no gaps show between neighbours.
    const grow = .35, dx = q[1][0] - q[0][0], L = Math.abs(dx) || 1; [1, 2].forEach(j => { q[j][0] += dx / L * grow; });
    poly(q, rgb(front > 0 ? [247, 205, 84] : [150, 118, 52], light));
    if (front < .05) return;
    const long = i % 5 === 0, mix = (p, r, t) => [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t];
    const e = mix(q[0], q[3], long ? .5 : .28); g.strokeStyle = 'rgba(50,32,4,.85)'; g.lineWidth = Math.max(.6, .006 * q[0][3]);
    g.beginPath(); g.moveTo(q[0][0], q[0][1]); g.lineTo(e[0], e[1]); g.stroke();
    if (i % 10 === 5 && front > .45) {
      const m = mix(q[0], q[3], .74), ux = q[1][0] - q[0][0], uy = q[1][1] - q[0][1], len = Math.hypot(ux, uy) || 1, dir = ux < 0 ? -1 : 1;
      labels.push([m, Math.atan2(uy * dir, ux * dir), .062 * q[0][3], String((i + 5) / 10 * 10), Math.min(1, front)]);
      const [pt, ang, size, text, squash] = labels.pop();
      g.save(); g.translate(pt[0], pt[1]); g.rotate(ang); g.scale(squash, 1); g.fillStyle = '#7d1720'; g.font = `700 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 0); g.restore();
    }
  }
  const labels = [];

  // ---- Running it ----
  let last = 0, clock = 0, running = false, slow = 0, frames = 0, resizeTimer;
  function frame(now) {
    if (!canvas.isConnected || !W) { running = false; return; }
    const passed = (now - last) / 1000 || 0;
    if (passed < .014 && !still.matches) return requestAnimationFrame(frame); // 60 frames a second is enough on fast screens
    last = now;
    // On a slow device, first lower the resolution and then the number of needles.
    if (passed < .25 && economy < 2 && !still.matches) {
      frames++; slow += passed;
      if (frames === 50) { if (slow / frames > .03) { economy++; resize(); } frames = slow = 0; }
    }
    const dt = Math.min(.05, passed);
    clock += still.matches ? 0 : dt;
    aimSmooth += (aimX - aimSmooth) * .05; throwGifts(clock);
    if (dragging === null) spin += dt * .16;
    sway += (aimX * .22 - sway) * .05; yaw = spin + sway; tilt += (.16 + aimY * .07 - tilt) * .05;
    draw(clock);
    if (still.matches) running = false; else requestAnimationFrame(frame);
  }
  /** Call after the canvas has been put on the page. Safe to call again. */
  function start() {
    if (!W) resize();
    if (!running) { running = true; last = performance.now() - 16; requestAnimationFrame(frame); }
  }
  const listeners = new AbortController(), listen = (target, type, run) => target.addEventListener(type, run, { signal: listeners.signal });
  listen(window, 'pointermove', e => {
    if (still.matches && dragging === null) return;
    aimX = e.clientX / innerWidth * 2 - 1; aimY = e.clientY / innerHeight * 2 - 1;
    if (dragging !== null) { spin += (e.clientX - dragging) * .008; dragging = e.clientX; start(); }
  });
  listen(canvas, 'pointerdown', e => { dragging = e.clientX; canvas.setPointerCapture(e.pointerId); });
  for (const end of ['pointerup', 'pointercancel']) listen(canvas, end, () => { dragging = null; });
  const watcher = new ResizeObserver(() => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const box = canvas.getBoundingClientRect();
      if (canvas.isConnected && (box.width !== W || box.height !== HH)) { resize(); if (still.matches) draw(clock); else start(); }
    }, 120);
  });
  watcher.observe(canvas);
  if (still.matches) { W = innerWidth; HH = area = innerHeight; for (; clock < 6; clock += .05) throwGifts(clock); W = 0; } // a still picture with Santa in it
  return { canvas, start, stop() { listeners.abort(); watcher.disconnect(); clearTimeout(resizeTimer); canvas.remove(); } };
}
