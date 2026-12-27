// His drawing's open eye, in three ink layers (brow, upper lid, lower lid). The lids are moved in thin
// upright strips, so every stroke he drew bends with them. Units are pixels of the sheet, one cell is 680 x 620.
window.Eyes = (() => {
  const pair = [...document.querySelectorAll(".page .eye")].map((canvas, i) => ({ canvas, ctx: canvas.getContext("2d"), side: i ? "r" : "l", x: i ? "rx" : "lx", y: i ? "ry" : "ly", scale: 1 }));
  let ctx;
  const sheet = new Image(), still = matchMedia("(prefers-reduced-motion: reduce)");
  const CW = 680, CH = 620, Q = 2, // the sheet is drawn at twice the unit
     WIDE = 700, TALL = 590, BROW = 126, EASE = .12;
  let ink = null, inkColor = "", key = "", night = false, frame = 0, last = 0;
  // value, velocity, target
  const s = {}; for (const k of ["l", "r", "lx", "ly", "rx", "ry", "b"]) s[k] = { v: 0, u: 0, t: 0 };
  s.l.v = s.r.v = -1; s.ly.v = s.ly.t = s.ry.v = s.ry.t = .7;
  let mood = 0, shut = false, wink = null, blinkTimer = 0, blinking = false;

  const lerp = (p, x) => { let i = 1; while (i < p.length - 1 && p[i][0] < x) i++; const [a, b] = [p[i - 1], p[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))); };
  const under = [[60, 520], [135, 512], [165, 502], [210, 492], [300, 492], [400, 491], [480, 486], [560, 474], [610, 464], [650, 458]];
  const over = [[60, 520], [85, 514], [130, 512], [200, 536], [260, 541], [330, 537], [392, 528], [500, 518], [560, 500], [602, 490], [650, 502]];
  const bell = (x) => Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 88) / 572))) ** .85;
  const lift = (o, x) => (o > 0 ? -o * 118 : -o * 44) * bell(x);

  const dab = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const light = (c) => { dab.fillStyle = c; dab.fillRect(0, 0, 1, 1); const [r, g, b] = dab.getImageData(0, 0, 1, 1).data; return r * .3 + g * .59 + b * .11; };
  const colours = () => getComputedStyle(document.body).color + getComputedStyle(document.documentElement).backgroundColor;
  function tint() {
    inkColor = getComputedStyle(document.body).color; key = colours(); night = light(inkColor) > light(getComputedStyle(document.documentElement).backgroundColor);
    ink ||= document.createElement("canvas"); ink.width = CW * Q; ink.height = CH * 3 * Q;
    const c = ink.getContext("2d"); c.drawImage(sheet, 0, 0);
    c.globalCompositeOperation = "source-in"; c.fillStyle = inkColor; c.fillRect(0, 0, ink.width, ink.height);
  }

  // each strip leans to meet the next, so the edges stay clean
  function upper(o, dy) {
    for (let x = 0; x < CW; x += 8) {
      const y = lift(o, x), lean = (lift(o, x + 8) - y) / 8;
      ctx.save(); ctx.transform(1, lean, 0, 1, 0, y - lean * x + dy);
      ctx.drawImage(ink, x * Q, (CH + 300) * Q, 10 * Q, 225 * Q, x, 300, 10, 225); ctx.restore();
    }
  }
  const lower = (open, dy) => ctx.drawImage(ink, 0, CH * 2 * Q, CW * Q, CH * Q, 0, open * 7 + dy, CW, CH);

  function eye(o, gx, gy, brow) {
    const open = Math.max(0, o);
    // his brow, relaxed: the inner end lifted a little from where he drew it
    ctx.save(); ctx.translate(628, 123 + BROW - brow * 12); ctx.rotate(EASE + brow * .05); ctx.drawImage(ink, 0, 0, CW * Q, 360 * Q, -628, -123, CW, 360); ctx.restore();
    // the ball, seen only between the lids
    ctx.save(); ctx.beginPath();
    for (let x = 100; x <= 648; x += 12) ctx.lineTo(x, lerp(under, x) + lift(o, x) - 6);
    for (let x = 648; x >= 100; x -= 12) ctx.lineTo(x, Math.max(lerp(over, x) + 5, lerp(under, x) + lift(o, x) - 6));
    ctx.clip();
    const r = 126 - open * 30, cx = 350 + gx * (gx < 0 ? 86 : 124), cy = 478 - open * 22 + gy * (10 + open * 20);
    ctx.fillStyle = inkColor;
    // light ink on a dark page: the white of the eye is what gets inked, and the iris is left dark
    if (night) { ctx.globalAlpha = Math.min(1, Math.max(0, (o + 1) * 2.5)); ctx.fillRect(60, 260, 620, 340); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "destination-out"; }
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    if (open > .08) {
      ctx.globalCompositeOperation = night ? "source-over" : "destination-out"; ctx.globalAlpha = Math.min(1, open * 2.4);
      // scratches in the iris, cut from the ink the way the brow's are
      for (let i = 0; i < 17; i++) {
        const a = .1 + i * .185 + Math.sin(i * 7.3) * .05, from = r * (.56 + .06 * Math.sin(i * 3.1)), to = r * (.8 + .09 * Math.sin(i * 5.7)), w = 2.4 + 1.3 * Math.sin(i * 2.3);
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * from, cy + Math.sin(a) * from);
        ctx.quadraticCurveTo(cx + Math.cos(a + .03) * (from + to) / 2 + w, cy + Math.sin(a + .03) * (from + to) / 2 + w * .4, cx + Math.cos(a) * to, cy + Math.sin(a) * to);
        ctx.quadraticCurveTo(cx + Math.cos(a - .03) * (from + to) / 2 - w, cy + Math.sin(a - .03) * (from + to) / 2 - w * .4, cx + Math.cos(a) * from, cy + Math.sin(a) * from); ctx.fill();
      }
      ctx.beginPath(); ctx.ellipse(cx + r * .32, cy - r * .3, r * .17, r * .13, -.5, 0, 7); ctx.fill();
    }
    // and a dark line is kept between it and the lids
    const gap = night ? 11 * Math.min(1, Math.max(0, o + .75)) : 0;
    if (gap) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = "destination-out"; for (const g of [gap / 2, gap]) { upper(o, g); lower(open, -g * .8); } }
    ctx.restore();
    upper(o, 0); lower(open, 0);
  }

  function draw() {
    if (!ink) return;
    for (const e of pair) {
      if (!e.canvas.width) continue; ctx = e.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, e.canvas.width, e.canvas.height);
      ctx.setTransform(e.scale, 0, 0, e.scale, 0, 0); ctx.translate(e.side === "l" ? 690 : 10, -54);
      if (e.side === "l") ctx.scale(-1, 1); // mirrored
      eye(s[e.side].v, e.side === "l" ? -s.lx.v : s.rx.v, s[e.y].v, s.b.v);
    }
  }

  function step(now) {
    const dt = Math.min(.033, (now - last) / 1000 || .016); last = now;
    let moving = false;
    for (const k in s) {
      const p = s[k], lid = k === "l" || k === "r", K = lid ? 420 : 210, D = lid ? 36 : 27;
      if (still.matches) { p.v = p.t; continue; }
      for (let n = 0; n < 2; n++) { p.u += ((p.t - p.v) * K - p.u * D) * dt / 2; p.v += p.u * dt / 2; }
      if (Math.abs(p.t - p.v) + Math.abs(p.u) * .02 > .002) moving = true; else { p.v = p.t; p.u = 0; }
    }
    draw(); frame = moving && !document.hidden ? requestAnimationFrame(step) : 0;
  }
  const wake = () => { if (!frame) { last = performance.now(); frame = requestAnimationFrame(step); } };
  const raise = (y) => mood + (1 - mood) * ((night ? .34 : .1) + Math.max(0, .3 - s[y].t) * .3); // looking up opens them, as it does for anyone
  function pose() { s.l.t = shut || wink === "l" ? -1 : raise("ly"); s.r.t = shut || wink === "r" ? -1 : raise("ry"); s.b.t = shut ? -.35 : wink ? -.2 : mood * .9; wake(); }
  function blink() {
    clearTimeout(blinkTimer);
    blinkTimer = setTimeout(() => {
      if (!shut && !wink && !document.hidden && !still.matches) { blinking = true; s.l.t = s.r.t = -1; wake(); setTimeout(() => { blinking = false; pose(); }, 105); }
      blink();
    }, 2600 + Math.random() * 4600);
  }
  function size() {
    const d = Math.min(2, devicePixelRatio || 1);
    for (const e of pair) { const w = e.canvas.clientWidth; e.canvas.width = Math.round(w * d); e.canvas.height = Math.round(w * d * TALL / WIDE); e.scale = e.canvas.width / WIDE; }
    draw();
  }
  // each eye aims from where it is, so the two really meet at the point
  function look(px, py) {
    for (const e of pair) {
      const b = e.canvas.getBoundingClientRect(), dx = px - (b.left + b.width / 2), dy = py - (b.top + b.height * .735), far = Math.hypot(dx, dy * 1.2), k = Math.min(1, far / 300) / (far || 1);
      s[e.x].t = dx * k; s[e.y].t = dy * 1.2 * k;
    }
    if (!blinking) pose();
  }
  for (const e of pair) e.canvas.addEventListener("pointerdown", () => { wink = e.side; pose(); });
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => { if (wink) { setTimeout(() => { wink = null; pose(); }, 90); } });
  document.addEventListener("visibilitychange", () => document.hidden || wake());
  sheet.onload = () => { tint(); size(); setTimeout(() => { pose(); blink(); }, still.matches ? 0 : 450); };
  sheet.src = "eye.webp";
  new ResizeObserver(size).observe(pair[0].canvas);
  // colour follows the page (night, and the player's album colours)
  let tinting = 0; const follow = () => { cancelAnimationFrame(tinting); const until = performance.now() + 900; const go = (n) => { if (ink && colours() !== key) { const was = night; tint(); if (was !== night) pose(); draw(); } if (n < until) tinting = requestAnimationFrame(go); }; tinting = requestAnimationFrame(go); };
  new MutationObserver(follow).observe(document.documentElement, { attributes: true, attributeFilter: ["style", "class", "data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", follow);
  return { look, mood(m) { mood = m; pose(); }, sleep(v) { shut = v; pose(); }, pair };
})();
