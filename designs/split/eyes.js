// The liked eyes: his drawing's open eye in three ink layers (brow, upper lid, lower lid), lids bent in thin strips.
// Here they are drawn in one flat ink onto any canvas; page.js colours each side of the seam. One cell is 680 x 620.
window.Eyes = (() => {
  const sheet = new Image(), CW = 680, CH = 620, INK = "#000";
  const s = {}; for (const k of ["l", "r", "lx", "rx", "y", "b"]) s[k] = { v: 0, u: 0, t: 0 };
  s.l.v = s.r.v = s.l.t = s.r.t = -1; s.y.v = s.y.t = .5;
  let ready = false; sheet.onload = () => { ready = true; api.onready?.(); }; sheet.src = "eye.webp";
  const lerp = (p, x) => { let i = 1; while (i < p.length - 1 && p[i][0] < x) i++; const [a, b] = [p[i - 1], p[i]]; return a[1] + (b[1] - a[1]) * Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0]))); };
  const under = [[60, 520], [135, 512], [165, 502], [210, 492], [300, 492], [400, 491], [480, 486], [560, 474], [610, 464], [650, 458]];
  const over = [[60, 520], [85, 514], [130, 512], [200, 536], [260, 541], [330, 537], [392, 528], [500, 518], [560, 500], [602, 490], [650, 502]];
  const bell = (x) => Math.sin(Math.PI * Math.min(1, Math.max(0, (x - 45) / 615))) ** .85;
  const lift = (o, x) => (o > 0 ? -o * 118 : -o * 44) * bell(x);
  function eye(c, o, gx, gy, brow) {
    const open = Math.max(0, o);
    c.save(); c.translate(628, 207 - brow * 40); c.rotate(.12 + brow * .05); c.drawImage(sheet, 0, 0, CW, 360, -628, -123, CW, 360); c.restore();
    c.save(); c.beginPath();
    for (let x = 100; x <= 648; x += 12) c.lineTo(x, lerp(under, x) + lift(o, x) - 6);
    for (let x = 648; x >= 100; x -= 12) c.lineTo(x, Math.max(lerp(over, x) + 5, lerp(under, x) + lift(o, x) - 6));
    c.clip();
    const r = 126 - open * 30, cx = 350 + gx * (118 + open * 12), cy = 478 - open * 22 + gy * (10 + open * 20);
    c.fillStyle = INK; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill();
    if (open > .08) {
      c.globalCompositeOperation = "destination-out"; c.globalAlpha = Math.min(1, open * 2.4);
      for (let i = 0; i < 17; i++) { // scratches in the iris, cut the way the brow's are
        const a = .1 + i * .185 + Math.sin(i * 7.3) * .05, f = r * (.56 + .06 * Math.sin(i * 3.1)), t = r * (.8 + .09 * Math.sin(i * 5.7)), w = 2.4 + 1.3 * Math.sin(i * 2.3), m = (f + t) / 2;
        c.beginPath(); c.moveTo(cx + Math.cos(a) * f, cy + Math.sin(a) * f);
        c.quadraticCurveTo(cx + Math.cos(a + .03) * m + w, cy + Math.sin(a + .03) * m + w * .4, cx + Math.cos(a) * t, cy + Math.sin(a) * t);
        c.quadraticCurveTo(cx + Math.cos(a - .03) * m - w, cy + Math.sin(a - .03) * m - w * .4, cx + Math.cos(a) * f, cy + Math.sin(a) * f); c.fill();
      }
      c.beginPath(); c.ellipse(cx + r * .32, cy - r * .3, r * .17, r * .13, -.5, 0, 7); c.fill();
    }
    c.restore();
    for (let x = 0; x < CW; x += 4) c.drawImage(sheet, x, CH + 300, 4, 225, x, 300 + lift(o, x + 2), 4.75, 225);
    c.drawImage(sheet, 0, CH * 2, CW, CH, 0, open * 7, CW, CH);
  }
  const api = {
    s, W: 1640, H: 650, C: 808,
    draw(c) {
      if (!ready) return;
      c.save(); c.translate(964, 0); eye(c, s.r.v, s.rx.v, s.y.v, s.b.v); c.restore();
      c.save(); c.translate(652, 0); c.scale(-.94, 1); eye(c, s.l.v, -s.lx.v, s.y.v, s.b.v); c.restore();
    },
    step(dt, still) {
      let moving = false;
      for (const k in s) {
        const p = s[k], lid = k === "l" || k === "r", K = lid ? 420 : 240, D = lid ? 36 : 28;
        if (still) { p.v = p.t; continue; }
        for (let n = 0; n < 2; n++) { p.u += ((p.t - p.v) * K - p.u * D) * dt / 2; p.v += p.u * dt / 2; }
        if (Math.abs(p.t - p.v) + Math.abs(p.u) * .02 > .002) moving = true; else { p.v = p.t; p.u = 0; }
      }
      return moving;
    },
  };
  return api;
})();
