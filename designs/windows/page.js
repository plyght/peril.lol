(() => {
const C = Peril.content, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => (t = clamp(t), t * t * (3 - 2 * t)), out = (t) => 1 - (1 - clamp(t)) ** 4;
const dpr = () => Math.min(2, devicePixelRatio || 1);

/* ---------- springs, and one clock for everything ---------- */
class Spring {
  constructor(v, k = 210, d = 27) { this.v = this.t = v; this.u = 0; this.k = k; this.d = d; }
  step(dt) {
    if (calm.matches) { this.v = this.t; this.u = 0; return false; }
    for (let n = 0; n < 2; n++) { this.u += ((this.t - this.v) * this.k - this.u * this.d) * dt / 2; this.v += this.u * dt / 2; }
    if (Math.abs(this.t - this.v) + Math.abs(this.u) * .02 < .0015 * Math.max(1, Math.abs(this.t))) { this.v = this.t; this.u = 0; return false; }
    return true;
  }
}
const live = new Set(); let raf = 0, last = 0;
const wake = (x) => { x.awake = true; if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); } };
function tick(now) {
  const dt = Math.min(.033, (now - last) / 1000 || .016); last = now; let any = false;
  for (const x of live) if (x.awake && (x.seen || x.fresh)) { x.fresh = false; x.awake = x.step(dt, now / 1000); any ||= x.awake; }
  raf = any && !document.hidden ? requestAnimationFrame(tick) : 0;
}
document.addEventListener("visibilitychange", () => document.hidden || live.forEach(wake));
const watch = new IntersectionObserver((es) => es.forEach((e) => { const x = e.target.actor; x.seen = e.isIntersecting; if (x.seen) wake(x); }), { rootMargin: "80px" });
const enlist = (el, x) => { el.actor = x; x.seen = true; live.add(x); watch.observe(el); wake(x); };

/* ---------- his eye ----------
   Three ink layers from his own drawing (brow, upper lid, lower lid), one cell 680 x 620. The lids move
   in thin upright strips, so every stroke he drew bends with them. */
const CW = 680, CH = 620, sheet = new Image(); let ink = null, colour = "", night = false;
function tint() {
  colour = getComputedStyle(document.documentElement).color;
  const dot = document.createElement("canvas").getContext("2d", { willReadFrequently: true }); dot.fillStyle = colour; dot.fillRect(0, 0, 1, 1); night = dot.getImageData(0, 0, 1, 1).data[1] > 128;
  ink ||= document.createElement("canvas"); ink.width = CW; ink.height = CH * 3;
  const c = ink.getContext("2d"); c.drawImage(sheet, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = colour; c.fillRect(0, 0, CW, CH * 3);
  sprites.clear();
}
const along = (p, x) => { let i = 1; while (i < p.length - 1 && p[i][0] < x) i++; const [a, b] = [p[i - 1], p[i]]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0])); };
const UNDER = [[60, 520], [135, 512], [165, 502], [210, 492], [300, 492], [400, 491], [480, 486], [560, 474], [610, 464], [650, 458]];
const OVER = [[60, 520], [85, 514], [130, 512], [200, 536], [260, 541], [330, 537], [392, 528], [500, 518], [560, 500], [602, 490], [650, 502]];
const bell = (x) => Math.sin(Math.PI * clamp((x - 45) / 615)) ** .85;
const lift = (o, x) => (o > 0 ? -o * 118 : -o * 44) * bell(x);
// open: -1 shut, 0 as he drew it, 1 wide. gx, gy: where it looks, 1 is towards the ear and down.
function drawEye(c, { open: o, gx, gy, brow, strip = 10 }) {
  if (!ink) return;
  const wide = Math.max(0, o);
  c.save(); c.translate(628, 207 - brow * 40); c.rotate(.12 + brow * .05); c.drawImage(ink, 0, 0, CW, 360, -628, -123, CW, 360); c.restore();
  if (o > -.97) {
    c.save(); c.beginPath();
    for (let x = 100; x <= 648; x += 12) c.lineTo(x, along(UNDER, x) + lift(o, x) - 6);
    for (let x = 648; x >= 100; x -= 12) c.lineTo(x, Math.max(along(OVER, x) + 5, along(UNDER, x) + lift(o, x) - 6));
    c.clip();
    const r = 126 - wide * 30, cx = 350 + gx * (118 + wide * 12), cy = 478 - wide * 22 + gy * (10 + wide * 20);
    c.fillStyle = colour;
    if (night) { // light ink on a dark page: the white of the eye is filled in and the iris left dark, or it would be a negative
      c.beginPath(); for (let x = 112; x <= 640; x += 12) c.lineTo(x, along(UNDER, x) + lift(o, x) + 9);
      for (let x = 640; x >= 112; x -= 12) c.lineTo(x, Math.max(along(OVER, x) - 7 + wide * 7, along(UNDER, x) + lift(o, x) + 9)); c.fill();
      c.globalCompositeOperation = "destination-out"; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.globalCompositeOperation = "source-over";
    } else { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); }
    if (wide > .08) {
      if (!night) c.globalCompositeOperation = "destination-out"; c.globalAlpha *= Math.min(1, wide * 2.4);
      for (let i = 0; i < 17; i++) {
        const a = .1 + i * .185 + Math.sin(i * 7.3) * .05, from = r * (.56 + .06 * Math.sin(i * 3.1)), to = r * (.8 + .09 * Math.sin(i * 5.7)), w = 2.4 + 1.3 * Math.sin(i * 2.3), m = (from + to) / 2;
        c.beginPath(); c.moveTo(cx + Math.cos(a) * from, cy + Math.sin(a) * from);
        c.quadraticCurveTo(cx + Math.cos(a + .03) * m + w, cy + Math.sin(a + .03) * m + w * .4, cx + Math.cos(a) * to, cy + Math.sin(a) * to);
        c.quadraticCurveTo(cx + Math.cos(a - .03) * m - w, cy + Math.sin(a - .03) * m - w * .4, cx + Math.cos(a) * from, cy + Math.sin(a) * from); c.fill();
      }
      c.beginPath(); c.ellipse(cx + r * .32, cy - r * .3, r * .17, r * .13, -.5, 0, 7); c.fill();
    }
    c.restore();
  }
  // each strip leans to meet the next, so the edge of the lid stays a curve
  const m = c.getTransform(), more = Math.max(2, 2.5 / Math.hypot(m.a, m.b));
  for (let x = 0; x < CW; x += strip) { const a = lift(o, x), k = (lift(o, x + strip) - a) / strip; c.save(); c.transform(1, k, 0, 1, x, 300 + a); const n = Math.min(strip + more, CW - x); c.drawImage(ink, x, CH + 300, n, 225, 0, 0, n, 225); c.restore(); }
  c.drawImage(ink, 0, CH * 2, CW, CH, 0, wide * 7, CW, CH);
}
// Small copies for the crowd, kept by pose.
const sprites = new Map();
function sprite(o, gx, gy, px) {
  o = Math.round(o * 8) / 8; gx = Math.round(gx * 6) / 6; gy = Math.round(gy * 3) / 3;
  const key = `${o},${gx},${gy},${px}`; let s = sprites.get(key);
  if (!s) { s = document.createElement("canvas"); s.width = px; s.height = Math.ceil(px * CH / CW); const c = s.getContext("2d"); c.scale(px / CW, px / CW); drawEye(c, { open: o, gx, gy, brow: 0, strip: 10 }); sprites.set(key, s); }
  return s;
}

/* ---------- the alphabet ----------
   Built up from the liked six: 70-unit strokes, one slope of 70 across to 196 down, slits for counters.
   A letter with a slit can open it into a window `w` wide, `up` lifts its lid. */
const S = 70 / 196;
const P = (s) => s.split(" ").map((p) => p.split(",").map(Number));
const slot = (w, up, sq) => { const s = clamp(w / 110), top = mix(49, 34, s) - 98 * up, low = mix(147, 160, s), m = (top + low) / 2; return [mix(top, m - 14, sq), mix(low, m + 14, sq)]; };
const bowl = (w, up, sq) => { // stem left, slope right: p. The others are this one turned round.
  const [a, b] = slot(w, up, sq), T = -98 * up;
  return { T, hole: [[70, a], [70 + w + (a - 49) * S, a], [70 + w + (b - 49) * S, b], [70, b]], top: [126 + w + T * S, T], foot: [196 + w, 196] };
};
const flip = (pts, W) => pts.map(([x, y]) => [W - x, y]);
const OPEN = {
  p(w, up, sq) { const b = bowl(w, up, sq); return { adv: 196 + w, out: [[0, b.T], b.top, b.foot, [70, 196], [70, 294], [0, 294]], hole: b.hole }; },
  g(w, up, sq) { const b = bowl(w, up, sq), W = 196 + w; return { adv: W, out: [[W, b.T], ...flip([b.top, b.foot], W), [W - 70, 196], [W - 70, 238], [21, 238], [21, 294], [W - 25, 294], [W, 224]], hole: flip(b.hole, W) }; },
  a(w, up, sq) { const b = bowl(w, up, sq), W = 196 + w; return { adv: W, out: [[W, b.T], ...flip([b.top, b.foot], W), [W, 196]], hole: flip(b.hole, W) }; },
  d(w, up, sq) { const b = bowl(w, 0, sq), W = 196 + w; return { adv: W, out: [[W, -98], [W - 70, -98], [W - 70, 0], ...flip([b.top, b.foot], W), [W, 196]], hole: flip(b.hole, W) }; },
  o(w, up, sq) { const [a, b] = slot(w, 0, sq); return { adv: 190 + w, out: [[0, 0], [140 + w, 0], [190 + w, 140], [190 + w, 196], [50, 196], [0, 56]], hole: [[62 + (a - 49) * S, a], [84 + w + (a - 49) * S, a], [84 + w + (b - 49) * S, b], [62 + (b - 49) * S, b]] }; },
};
const FIXED = {
  l: [95, P("0,-98 70,-98 70,126 95,196 0,196")],
  y: [210, P("0,0 74,0 105,87 136,0 210,0 105,294 31,294 68,190")],
  h: [196, P("0,-98 70,-98 70,0 126,0 196,196 122,196 70,50 70,196 0,196")],
  t: [168, P("49,-70 119,-70 119,0 168,0 148,56 119,56 119,126 144,196 49,196 49,56 20,56 0,0 49,0")],
  s: [178, P("0,0 140,0 160,56 70,56 70,73 134,73 178,196 38,196 18,140 108,140 108,123 0,123")],
  i: [95, P("0,0 70,0 70,126 95,196 0,196"), P("0,-86 49,-86 70,-28 0,-28")],
  n: [196, P("0,0 126,0 196,196 122,196 70,50 70,196 0,196")],
  m: [322, P("0,0 252,0 322,196 248,196 196,50 196,196 122,196 70,50 70,196 0,196")],
  u: [196, P("196,196 70,196 0,0 74,0 126,146 126,0 196,0")],
  r: [146, P("0,0 126,0 146,56 70,56 70,196 0,196")],
  e: [196, P("0,0 126,0 170,123 70,123 70,147 178.5,147 196,196 0,196"), P("70,42 80,42 94,82 70,82")],
  w: [354, P("0,0 74,0 107,92 140,0 214,0 247,92 280,0 354,0 284,196 210,196 177,104 144,196 70,196")],
  x: [184, P("0,0 80,0 92,22 104,0 184,0 132,98 184,196 104,196 92,174 80,196 0,196 52,98")],
};
const trace = (c, pts) => { pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const at = (pts) => pts.reduce((m, p) => [m[0] + p[0] / pts.length, m[1] + p[1] / pts.length], [0, 0]);

/* A word in that alphabet. eyes: { letter index: -1 (her left, mirrored) | 1 } */
class Word {
  constructor(host, text, { eyes = {}, gap = 24, rest = 0, pad = 120, wrapAt = 0 }) {
    Object.assign(this, { host, text, gap, pad, wrapAt, eyes });
    this.canvas = document.createElement("canvas"); this.c = this.canvas.getContext("2d"); this.canvas.setAttribute("aria-hidden", "true"); host.append(this.canvas);
    this.W = {}; for (const i in eyes) this.W[i] = new Spring(rest, 190, 24);
    this.open = { [-1]: new Spring(-1, 420, 36), 1: new Spring(-1, 420, 36) };
    this.gx = new Spring(0); this.gy = new Spring(.4); this.brow = new Spring(0); this.up = new Spring(0, 230, 26); this.sq = new Spring(0, 260, 28); this.ink = new Spring(1, 90, 19);
    this.mood = 0; this.shut = {}; this.act = null; this.t = 0; this.u = 1; this.blink = 0;
  }
  get springs() { return [...Object.values(this.W), this.open[-1], this.open[1], this.gx, this.gy, this.brow, this.up, this.sq, this.ink]; }
  layout() { // positions of the letters, in units
    let x = 0, row = 0, wide = 0;
    this.L = [...this.text].map((ch, i) => {
      if (this.wrapAt && i === this.wrapAt) { wide = x - this.gap; x = 0; row = 1; }
      const f = FIXED[ch], g = f ? { adv: f[0], out: f[1], hole: f[2] } : OPEN[ch](this.W[i]?.v || 0, this.eyes[i] ? this.up.v : 0, this.eyes[i] ? this.sq.v : 0);
      const l = { ch, i, x, y: row * 420, ...g, dx: 0, dy: 0, sx: 1, sy: 1, rot: 0, fill: 1 }; x += g.adv + this.gap; return l;
    });
    return Math.max(wide, x - this.gap);
  }
  size(u, spare = 0) {
    this.u = u; this.k = u * dpr(); const p = this.pad, w = this.layout(), rows = this.wrapAt ? 1 : 0;
    const W = w + spare + p * 2, H = 392 + rows * 420 + p * 2;
    this.canvas.width = Math.ceil(W * this.k); this.canvas.height = Math.ceil(H * this.k);
    Object.assign(this.canvas.style, { width: W * u + "px", height: H * u + "px", left: -p * u + "px", top: -p * u + "px" });
    this.wide = w; this.fresh = true; wake(this);
  }
  look(px, py) { // each word looks from where it stands
    const b = this.host.getBoundingClientRect();
    this.gx.t = clamp((px - b.left - b.width / 2) / (this.reach || 420), -1, 1); this.gy.t = clamp((py - b.top - b.height * .45) / 240, -1, 1);
  }
  play(name) { this.act = name; this.t = 0; wake(this); }
  stop() { this.act = null; this.t = 0; wake(this); }
  step(dt, now) {
    this.t += dt; let busy = false;
    const lids = this.blink > 0; if (lids) { this.blink -= dt; busy = true; }
    const up = (1 - this.mood) * Math.max(0, .3 - this.gy.t) * .3;
    for (const s of [-1, 1]) this.open[s].t = lids || this.shut[s] || this.shut.all ? -1 : this.mood + up;
    this.pre?.(dt, now);
    for (const s of this.springs) busy = s.step(dt) || busy;
    this.layout(); if (this.pose?.(dt, now)) busy = true;
    this.draw(now); this.after?.();
    return busy;
  }
  ground(c, l) { c.beginPath(); trace(c, l.out); if (l.hole) trace(c, l.hole); c.fill("evenodd"); }
  set(c, l) { c.translate(l.x + l.dx, l.y + l.dy); if (l.rot || l.sx !== 1 || l.sy !== 1) { c.translate(l.adv / 2, 196); c.rotate(l.rot); c.scale(l.sx, l.sy); c.translate(-l.adv / 2, -196); } }
  draw(now) {
    const c = this.c; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(this.k, 0, 0, this.k, this.pad * this.k, (this.pad + 98) * this.k); c.fillStyle = colour;
    this.behind?.(c, now);
    for (const l of this.L) {
      c.save(); this.set(c, l); c.globalAlpha = this.ink.v * l.fill;
      if (l.paint) l.paint(c, l); else this.ground(c, l);
      c.restore();
      if (this.W[l.i] && this.W[l.i].v > 6 && l.hole && !l.paint?.blind) {
        c.save(); this.set(c, l);
        const [hx, hy] = at(l.hole), side = this.eyes[l.i], w = this.W[l.i].v;
        if (this.ink.v > .06) { c.beginPath(); trace(c, l.hole); c.clip(); }
        const low = l.hole[2][1], s = (w + 36) / 625;
        c.translate(hx, mix(hy, low - 58, clamp(this.up.v * 1.4)) + (1 - this.ink.v) * 14 * Math.sin(now * 1.7 + side)); c.scale(side * s, s); c.translate(-350, -482 + this.open[side].v * 14);
        drawEye(c, { open: this.open[side].v, gx: this.gx.v * side, gy: this.gy.v, brow: this.brow.v, strip: 10 });
        c.restore();
        if (this.ink.v > .98) { c.save(); this.set(c, l); c.lineWidth = 2.4; c.strokeStyle = colour; c.beginPath(); trace(c, l.hole); c.stroke(); c.restore(); }
      }
    }
    this.over?.(c, now);
  }
}

/* ---------- 1. his name ---------- */
const host = $("#name"), REST = 236, small = matchMedia("(max-width:700px)");
const name = new Word(host, "plyght", { eyes: { 0: -1, 3: 1 }, gap: 26, rest: REST, pad: 60, wrapAt: small.matches ? 3 : 0 });
name.mood = .3; name.on = false; name.lean = 0; let asleep = false, poke = 0;
const noise = Array.from({ length: 64 }, (_, i) => Math.sin(i * 1.7) * .5 + Math.sin(i * 3.1 + 2) * .3 + Math.sin(i * 7.3) * .2);
let burnt = 0;
name.pre = (dt, now) => {
  const a = name.act, t = name.t, over = name.on && !a;
  // what is in the room: calm, looked at, or doing something
  name.up.t = over || a === "ghost" || a === "char" ? 1 : a === "photos" ? .7 : 0;
  name.sq.t = a === "semi" ? .42 : 0;
  name.ink.t = a === "ghost" ? 0 : 1;
  name.mood = asleep ? -1 : a === "ghost" ? .75 : a === "char" || a === "semi" ? 1 : a === "read" ? .45 : a === "wrestle" || a === "photos" ? .9 : over ? .95 : .3;
  name.brow.t = over || a === "char" ? .9 : a === "wrestle" ? -.5 : 0;
  name.shut = a === "photos" ? { [-1]: true } : a === "music" ? { all: true } : poke ? { [poke]: true } : {};
  const lean = a || name.wrapAt ? 0 : name.lean; name.W[0].t = REST - lean * 70; name.W[3].t = REST + lean * 70;
  if (a === "semi") { const p = t * .55 % 2, x = p < 1 ? p : 2 - p; name.gx.t = Math.round((x * 2 - 1) * 5) / 5; name.gy.t = .1; } // it sweeps in steps, like a camera on a wall
  if (a === "read") { const line = t % 1.5 / 1.5; name.gx.t = line < .86 ? Math.round((line / .86 * 2 - 1) * 3.5) / 3.5 * .95 : -.95; name.gy.t = .15 + Math.floor(t / 1.5) % 4 * .28; }
  if (a === "char") { name.gx.t = Math.sin(t * 2.6) * .35; name.gy.t = 1; }
  if (a === "wrestle" && t % 3.4 > 1.7 && t % 3.4 < 2.9) name.shut = { [-1]: true };
  if (a === "photos" && t > .55 && t < .63) name.shut = { all: true };
};
name.pose = (dt, now) => {
  const a = name.act, t = name.t, L = name.L; let busy = !!a;
  if (a === "music") L.forEach((l, i) => { const b = (t * 1.6 - i * .06) % 1; l.dy = -13 * Math.max(0, Math.sin(b * Math.PI)) ** 2 * clamp(t * 3); });
  if (a === "wrestle" && !name.wrapAt && !calm.matches) {
    // p and g lock up over the two in the middle, then one of them goes over
    const T = t % 3.4, close = ease(T / .35) * (1 - ease((T - 2.9) / .45)), fight = ease((T - .3) / .2) * (1 - ease((T - 1.45) / .15));
    const shove = (Math.sin(T * 9) * 20 + Math.sin(T * 23) * 5) * fight, slam = ease((T - 1.5) / .32) * (1 - ease((T - 2.85) / .5));
    const [p, l, y, g] = L, room = l.adv + y.adv + 78, take = 96 * close;
    p.dx = take + shove; g.dx = -take + shove; const k = 1 - 2 * take / room;
    [l, y].forEach((m) => { m.sx = k; const from = p.x + p.adv + 26, mid = m.x + m.adv / 2 - from; m.dx = take + shove + mid * k - mid; });
    p.rot = (Math.sin(T * 9) * .035 + .03) * fight - slam * Math.PI / 2; p.dy = -Math.sin(clamp((T - 1.5) / .32) * Math.PI) * 120 + slam * -100; p.dx += slam * 70;
    g.rot = -.03 * fight + Math.sin(T * 9 + 1) * .03 * fight; g.dx -= slam * 25;
    const jolt = Math.max(0, 1 - Math.abs(T - 1.86) / .16) * 9; L[4].dy = L[5].dy = l.dy = y.dy = -jolt;
  }
  burnt += ((a === "char" ? 1 : 0) - burnt) * (1 - Math.exp(-dt * (a === "char" ? 1.9 : 5)));
  if (burnt < .004) burnt = 0; else busy = true;
  if (name.ink.v < .98) busy = true;
  return busy && !calm.matches;
};
// char: the feet of the letters burn off, and grow back
name.over = (c, now) => {
  if (!burnt) return;
  name.L.forEach((l, i) => {
    const p = ease(burnt * 1.25 - i * .04) * .335, line = (o) => { c.beginPath(); c.moveTo(-12, 312); const steps = Math.round((l.adv + 24) / 9); for (let n = 0; n <= steps; n++) c.lineTo(-12 + n * (l.adv + 24) / steps, 306 - p * 420 + (noise[(n + i * 9) % 64] * 12 + Math.sin(n * 1.9 + now * 2.2 + i) * 3) * Math.min(1, p * 5) + o); c.lineTo(l.adv + 12, 312); c.closePath(); };
    c.save(); c.translate(l.x, l.y); c.globalCompositeOperation = "source-atop";
    c.fillStyle = "#5a2413"; line(-10); c.fill(); c.fillStyle = "#c2592a"; line(-4); c.fill();
    c.globalCompositeOperation = "destination-out"; line(1.5); c.fill(); c.restore();
  });
};
const total = () => { const w = [...Object.values(name.W)].map((s) => s.v); name.W[0].v = name.W[3].v = REST; name.up.v = 0; const n = name.layout(); [name.W[0].v, name.W[3].v] = w; return n; };
function sizeName() {
  name.wrapAt = small.matches ? 3 : 0; const w = total(), u = Math.min(host.clientWidth / w, name.wrapAt ? 1 : innerHeight * .46 / 392);
  host.style.height = (name.wrapAt ? 812 : 392) * u + "px"; name.size(u); name.reach = 480;
}

/* ---------- 2. what he builds ---------- */
// Every word does what the thing itself does.
const ACTS = {
  Spine(w) { // all five at once, none waiting for another
    const SPEED = [.95, .62, 1.05, .74, .86];
    w.pose = () => { if (!w.on || w.t > 1.2) return false; w.L.forEach((l, i) => { const p = ease(w.t / SPEED[i]); if (p < 1) l.paint = (c) => { c.globalAlpha = .14; w.ground(c, l); c.globalAlpha = 1; c.beginPath(); const y = 294 - p * 392; c.moveTo(-20, y); c.lineTo(l.adv + 20, y); c.lineTo(l.adv + 20, 310); c.lineTo(-20, 310); c.clip(); w.ground(c, l); }; }); return true; };
  },
  Superdetermine(w) { // it keeps every state it has been in
    w.keep = Array.from({ length: 5 }, () => new Spring(0, 170, 22));
    w.pose = (dt) => { let b = w.on && w.t < 1.4; w.keep.forEach((s, i) => { s.t = w.on && w.t > .12 + i * .2 ? 1 : 0; b = s.step(dt) || b; }); return b; };
    w.behind = (c) => { for (let i = 4; i >= 0; i--) { const v = w.keep[i].v; if (v < .02) continue; c.save(); const d = w.keep.slice(0, i + 1).reduce((n, s) => n + s.v, 0); c.translate(d * 7, d * 19.6); 
      for (const l of w.L) { c.save(); c.translate(l.x, l.y); c.globalCompositeOperation = "destination-out"; c.lineWidth = 9; c.strokeStyle = "#000"; c.beginPath(); trace(c, l.out); c.stroke(); c.fill(); c.globalCompositeOperation = "source-over"; c.globalAlpha = Math.min(1, v) * (.46 - i * .08); c.beginPath(); trace(c, l.out); c.fill(); c.restore(); } c.restore(); }
      if (w.keep[0].v > .02) for (const l of w.L) { c.save(); c.translate(l.x, l.y); c.globalCompositeOperation = "destination-out"; c.lineWidth = 9; c.beginPath(); trace(c, l.out); c.fill(); c.stroke(); c.restore(); } };
  },
  Wax(w) { // goes soft
    const DRIP = [[[70, 144, .55], [210, 284, 1]], [[0, 60, .8], [-70, 0, .45]], [[0, 80, 1.05], [104, 184, .6]]]; w.melt = 0;
    w.pose = (dt) => { w.melt += ((w.on ? 1 : 0) - w.melt) * (1 - Math.exp(-dt * (w.on ? 1.5 : 7))); if (w.melt < .003) { w.melt = 0; return w.on; } w.L.forEach((l) => { l.sy = 1 - w.melt * .1; l.sx = 1 + w.melt * .02; }); return !calm.matches; };
    w.over = (c) => { if (!w.melt) return; w.L.forEach((l, i) => DRIP[i].forEach(([a, b, d]) => { if (l.ch === "a") { a = a < 0 ? l.adv + a : a; b = b <= 0 ? l.adv + b : b; } const n = w.melt * d * 150, W = b - a, tip = Math.min(n, 40); c.save(); w.set(c, l); c.beginPath(); c.moveTo(a, 194); c.lineTo(b, 194); c.lineTo(b - W * .16 * Math.min(1, n / 60), 196 + n - tip); c.lineTo(a + W * .55, 196 + n); c.lineTo(a + W * .16 * Math.min(1, n / 60), 196 + n - tip * .7); c.closePath(); c.fill(); c.restore(); })); };
  },
  Satsuma(w) { // drag across it and it comes out as something else
    w.con = [...w.text].map(() => new Spring(0, 260, 32));
    w.pose = (dt) => { let b = false; w.L.forEach((l, i) => { const s = w.con[i], x = l.x + l.adv / 2; s.t = w.on && (w.px < 0 ? w.t > .25 + i * .07 : x < w.px) ? 1 : 0; b = s.step(dt) || b; if (s.v < .01) return;
      const v = clamp(s.v); l.paint = (c) => { const R = l.adv + 25, cut = (R + 2) * v; c.save(); c.beginPath(); c.rect(-13, -90, cut, 330); c.clip(); c.beginPath(); c.rect(-13, -82, l.adv + 27, 304); trace(c, l.out); if (l.hole) trace(c, l.hole); c.fill("evenodd"); c.restore(); c.save(); c.beginPath(); c.rect(-13 + cut, -100, 900, 420); c.clip(); w.ground(c, l); c.restore(); }; l.paint.blind = v > .4; });
      return b || (w.on && w.px < 0 && w.t < 1); };
  },
  Nora(w) { // asleep
    w.br = 0; w.pose = (dt) => { w.br += ((w.on ? 1 : 0) - w.br) * (1 - Math.exp(-dt * 4)); if (w.br < .004) { w.br = 0; return w.on; } w.L.forEach((l, i) => { const b = .5 - .5 * Math.cos(Math.max(0, w.t - i * .16) * 1.75); l.sy = 1 - w.br * .17 * b; l.sx = 1 + w.br * .03 * b; }); return !calm.matches; };
  },
};

const words = [], EYES = { Spine: { 1: 1 }, Superdetermine: { 2: -1, 5: 1 }, Wax: { 1: 1 }, Satsuma: { 1: -1, 6: 1 }, Nora: { 1: -1, 3: 1 } };
C.work.forEach((w, n) => {
  const li = document.createElement("li"); li.style.setProperty("--n", n);
  li.innerHTML = `<a href="${w.href}" target="_blank" rel="noopener noreferrer"><span class="word"><span class="sr">${w.name}. </span></span><span class="t">${w.text}</span></a>`;
  $("#work ul").append(li);
  const a = $("a", li), box = $(".word", li), t = $(".t", li), word = new Word(box, w.name.toLowerCase(), { eyes: EYES[w.name], pad: 130 });
  word.mood = -1; word.reach = 260; word.wow = 0; word.name = w.name; word.on = false; word.px = -1;
  word.after = () => { t.style.transform = `translateX(${Math.max(0, (word.L.at(-1).x + word.L.at(-1).adv - word.wide) * word.u).toFixed(1)}px)`; };
  ACTS[w.name](word); words.push({ word, box, a });
  const go = (on) => { if (word.on === on) return; word.on = on; word.t = 0; for (const i in word.W) word.W[i].t = on ? (w.name === "Superdetermine" ? 96 : 190) : 0; word.mood = on && w.name !== "Nora" ? .85 : -1; word.brow.t = 0; wake(word); };
  a.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && go(true));
  a.addEventListener("pointerleave", () => { if (!a.matches(":focus-visible")) go(false); word.px = -1; });
  a.addEventListener("pointermove", (e) => { const b = box.getBoundingClientRect(); word.px = (e.clientX - b.left) / word.u; word.look(e.clientX, e.clientY); wake(word); });
  a.addEventListener("focus", () => a.matches(":focus-visible") && go(true)); a.addEventListener("blur", () => go(false));
});

function sizeWords() {
  const list = $("#work ul"), u = small.matches ? list.clientWidth / 2960 * .98 : clamp(innerWidth / 1440 * (innerWidth < 1200 ? .27 : .295), .13, .46);
  list.style.setProperty("--wu", u);
  for (const { word, box } of words) { const k = small.matches && word.name !== "Superdetermine" ? Math.max(u, .2) : u; word.size(k, 330); Object.assign(box.style, { width: word.wide * k + "px", height: 294 * k + "px", marginBottom: small.matches ? "" : `${-98 * k}px` }); }
}

/* ---------- 3. what he believes: the essays, between the two eyes ---------- */
for (const w of C.writing) { const li = document.createElement("li"); li.innerHTML = `<a href="https://peril.lol/blog/${w.slug}">${w.title}<time>${w.date}</time></a>`; $(".mid ul").append(li); }
const pair = { el: $("#pair"), c: $("#pair").getContext("2d"), act: null, t: 0, still: 0, near: false, px: innerWidth / 2, py: 0,
  l: new Spring(-1, 420, 36), r: new Spring(-1, 420, 36), xl: new Spring(0), xr: new Spring(0), y: new Spring(.6), b: new Spring(0), many: 0, crowd: [], blink: 0 };
const TITLES = ["feed", "school", "god", "agency"];
pair.size = () => {
  const b = pair.el.getBoundingClientRect(), d = dpr(); pair.w = b.width; pair.h = b.height; pair.k = d; pair.el.width = Math.round(b.width * d); pair.el.height = Math.round(b.height * d);
  const mid = $(".mid ul").getBoundingClientRect(), box = { l: mid.left - b.left, r: mid.right - b.left, t: $(".mid h2").getBoundingClientRect().top - b.top, b: mid.bottom - b.top };
  pair.wide = b.width > 1000;
  pair.s = pair.wide ? Math.min((box.l - 6) / 620, .95) : b.width * .43 / 640;
  pair.cy = pair.wide ? (box.t + box.b) / 2 + 10 : b.width * .27; pair.cx = pair.wide ? box.l - 6 - 340 * pair.s : b.width * .26;
  // a wall of them, wherever there is no text
  const cw = clamp(b.width / 11, 84, 150), ch = b.height / Math.max(1, Math.round(b.height / (cw * .84))); pair.crowd = []; pair.cw = cw;
  for (let y = ch * .5, r = 0; y < b.height; y += ch, r++) for (let x = cw * .5; x < b.width + cw * .4; x += cw)
    if (x + cw * .5 < box.l + 14 || x - cw * .5 > box.r - 14 || y + ch * .5 < box.t - 4 || y - ch * .4 > box.b) pair.crowd.push({ x, y, o: -1, on: 0, lag: Math.random() * .3 });
  sprites.clear(); pair.fresh = true; wake(pair);
};
pair.set = (act) => { if (pair.act === act) return; pair.act = act; pair.t = 0; pair.still = 0; wake(pair); };
pair.step = (dt, now) => {
  const p = pair, a = p.act; if (!p.w) return false; p.t += dt; p.still += dt; let busy = !!a;
  const b = p.el.getBoundingClientRect(), X = p.px - b.left, Y = p.py - b.top;
  const to = (cx) => clamp((X - cx) / 330, -1, 1); p.xl.t = to(p.cx); p.xr.t = to(p.w - p.cx); p.y.t = clamp((Y - p.cy) / 260, -1, 1);
  let o = -1, br = 0;
  if (a === "feed") { // up it goes, and the next, and the next
    const n = p.t % .78; o = .18 + .1 * Math.min(1, p.t); p.xl.t = .25; p.xr.t = -.25; p.y.t = n < .16 ? 1 : 1 - (n - .16) * 3.4; }
  if (a === "school") { // attentive for as long as somebody is checking
    const tired = clamp((p.still - .7) / 1.1); o = tired ? mix(.9, -1, ease(tired)) : .95; br = tired ? -.3 : 1; p.y.t = mix(p.y.t, 1, tired); if (tired >= 1) busy = false; }
  if (a === "god") { o = 1; br = .4; }
  if (a === "agency") { // each one checks what the other is doing
    const look = p.t % 2.6; o = .8; br = -.5; p.xl.t = look > 2 ? 0 : 1; p.xr.t = look > 2 ? 0 : -1; p.y.t = look > 2 ? .9 : 0; }
  if (p.blink > 0) { p.blink -= dt; o = -1; busy = true; }
  p.l.t = p.r.t = o; p.b.t = br;
  for (const s of [p.l, p.r, p.xl, p.xr, p.y, p.b]) busy = s.step(dt) || busy;
  p.many = calm.matches ? +(a === "god") : p.many + ((a === "god" ? 1 : 0) - p.many) * (1 - Math.exp(-dt * (a === "god" ? 7 : 11))); if (p.many < .01) p.many = 0; else busy = true;
  if (calm.matches) busy = false;
  const c = p.c; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, p.el.width, p.el.height); c.scale(p.k, p.k);
  if (p.many < 1) for (const side of [-1, 1]) {
    c.save(); c.globalAlpha = clamp(1 - p.many * 2.5); if (c.globalAlpha > .01) { c.translate(side < 0 ? p.cx : p.w - p.cx, p.cy); c.scale(side * p.s, p.s); c.translate(-350, -330);
      drawEye(c, { open: (side < 0 ? p.l : p.r).v, gx: (side < 0 ? p.xl : p.xr).v * side, gy: p.y.v, brow: p.b.v, strip: 8 }); } c.restore();
  }
  if (p.many) { const px = Math.ceil(p.cw * .92 * p.k); for (const e of p.crowd) {
    const far = Math.hypot(e.x - X, e.y - Y), due = a === "god" && p.t > .12 + e.lag + far / 1500; e.o += ((due ? .85 : -1) - e.o) * (1 - Math.exp(-dt * 13)); if (a !== "god") e.on = 0; else if (p.t > e.lag * .5 + far / 2600) e.on = 1;
    if (!e.on && a === "god" && !calm.matches) continue; if (calm.matches) e.o = .85;
    const side = e.x < X ? -1 : 1, gx = clamp((X - e.x) / 260, -1, 1) * side, gy = clamp((Y - e.y) / 240, -1, 1), s = sprite(e.o, gx, gy, px), w = p.cw * .92, h = w * CH / CW;
    c.save(); c.globalAlpha = clamp(p.many * 1.3); c.translate(e.x, e.y); c.scale(side, 1); c.drawImage(s, -w / 2, -h * .58, w, h); c.restore(); } }
  return busy;
};
$$(".mid li a").forEach((a, i) => {
  a.addEventListener("pointerenter", (e) => e.pointerType !== "touch" && pair.set(TITLES[i]));
  a.addEventListener("focus", () => { if (a.matches(":focus-visible")) { const b = a.getBoundingClientRect(); pair.px = b.left + b.width / 2; pair.py = b.top + b.height / 2; pair.set(TITLES[i]); } });
  a.addEventListener("blur", () => pair.set(null));
});
$(".mid ul").addEventListener("pointerleave", () => pair.set(null));

/* ---------- touching things ---------- */
const act = (el, what) => { let wait;
  el.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") wait = setTimeout(() => name.play(what), 70); });
  el.addEventListener("pointerleave", () => { clearTimeout(wait); if (name.act === what) name.stop(); });
  el.addEventListener("focusin", (e) => e.target.matches(":focus-visible") && name.play(what)); el.addEventListener("focusout", () => name.act === what && name.stop()); };
$$("[data-act]").forEach((el) => act(el, el.dataset.act));
Peril.music($("#music")); act($("#music"), "music");
host.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") { name.on = true; wake(name); } });
host.addEventListener("pointerleave", () => { name.on = false; wake(name); });
// poke one and it shuts
host.addEventListener("pointerdown", (e) => { const b = host.getBoundingClientRect(), x = (e.clientX - b.left) / name.u, y = (e.clientY - b.top) / name.u - 98; for (const l of name.L) if (name.eyes[l.i] && x > l.x && x < l.x + l.adv && y > l.y - 110 && y < l.y + 300) { poke = name.eyes[l.i]; wake(name); } });
for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => { if (poke) setTimeout(() => { poke = 0; wake(name); }, 160); });
let idle; const rest = () => { clearTimeout(idle); if (asleep) { asleep = false; wake(name); } idle = setTimeout(() => { asleep = true; wake(name); }, 24000); };
addEventListener("pointermove", (e) => {
  rest(); if (e.pointerType === "touch") return;
  if (!name.act || !["semi", "read", "char"].includes(name.act)) name.look(e.clientX, e.clientY); name.lean = clamp(e.clientX / innerWidth * 2 - 1, -1, 1); wake(name);
  pair.px = e.clientX; pair.py = e.clientY; pair.still = 0; if (pair.act) wake(pair);
}, { passive: true });
addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") { name.look(e.clientX, e.clientY); rest(); wake(name); } }, { passive: true });
addEventListener("keydown", rest);
(function blink() { setTimeout(() => { if (!calm.matches && !document.hidden) { if (!name.act) { name.blink = .1; wake(name); } if (pair.act === "god" || pair.act === "agency") pair.blink = .1; } blink(); }, 2800 + Math.random() * 4600); })();

$$(".mail").forEach((b) => { const was = b.textContent; let timer; b.addEventListener("click", async () => {
  const how = await Peril.copyEmail(); b.style.minWidth = b.offsetWidth + "px"; b.textContent = how === "copied" ? "Copied" : C.email; $("#status").textContent = how === "copied" ? "Email copied" : C.email; if (how === "copied") { name.blink = .22; wake(name); }
  clearTimeout(timer); timer = setTimeout(() => { b.textContent = was; b.style.minWidth = ""; $("#status").textContent = ""; }, how === "copied" ? 1500 : 8000); }); });

/* ---------- size, colour ---------- */
const size = () => { sizeName(); sizeWords(); requestAnimationFrame(pair.size); };
let seen = 0; new ResizeObserver(() => { const w = innerWidth + "x" + $("#writing").offsetHeight; if (w !== seen) { seen = w; size(); } }).observe(document.body);
document.fonts.ready.then(size);
// the page takes the album's colours while the player is touched; the ink follows
let fading = 0; const follow = () => { const until = performance.now() + 900; cancelAnimationFrame(fading); const go = (n) => { if (ink && getComputedStyle(document.documentElement).color !== colour) { tint(); live.forEach(wake); } if (n < until) fading = requestAnimationFrame(go); }; fading = requestAnimationFrame(go); };
const root = document.documentElement, probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
function hue() { // the strongest hue the player offers, as oklch
  let best = [0, 0];
  for (const v of ["accent", "bg", "secondary"]) { const x = root.style.getPropertyValue("--color-" + v); if (!x) continue;
    probe.fillStyle = "#808080"; probe.fillStyle = x; probe.fillRect(0, 0, 1, 1);
    const [R, G, B] = [...probe.getImageData(0, 0, 1, 1).data].map((n) => (n /= 255, n > .04045 ? ((n + .055) / 1.055) ** 2.4 : n / 12.92));
    const l = Math.cbrt(.4122 * R + .5363 * G + .0515 * B), m = Math.cbrt(.2119 * R + .6807 * G + .1074 * B), s = Math.cbrt(.0883 * R + .2817 * G + .63 * B);
    const a = 1.978 * l - 2.4286 * m + .4506 * s, b = .0259 * l + .7828 * m - .8087 * s, C = Math.hypot(a, b); if (C > best[0]) best = [C, (Math.atan2(b, a) * 180 / Math.PI + 360) % 360]; }
  const c = String(+clamp((best[0] - .008) / .06).toFixed(3)), h = String(Math.round(best[1]));
  if (root.style.getPropertyValue("--c") !== c) root.style.setProperty("--c", c); if (root.style.getPropertyValue("--h") !== h) root.style.setProperty("--h", h);
}
new MutationObserver(() => { if (root.classList.contains("themed-by-cover")) hue(); follow(); }).observe(root, { attributes: true, attributeFilter: ["style", "class", "data-theme"] });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", follow);
sheet.onload = () => { tint(); size(); enlist(host, name); words.forEach(({ word, a }) => enlist(a, word)); enlist($("#writing"), pair); rest(); };
sheet.src = "eye.webp";
})();
