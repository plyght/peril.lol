// The six letters as bodies. Units are his drawing's: x-height 0..196, up to -98, floor at 294.
// Each has x (sideways), air (height over the floor), r, sx, sy, and draws itself resting on its lowest point.
window.Letters = (() => {
  const D = [
    "M0 0H126L196 196H70V294H0ZM70 49V147H105Z", "M0 -98H70V126L95 196H0Z", "M0 0H74L105 87L136 0H210L105 294H31L68 190Z",
    "M70 0H196V224L171 294H21V238H126V196H0ZM126 49V147H91Z", "M0 -98H70V0H126L196 196H122L70 50V196H0Z", "M49 -70H119V0H168L148 56H119V126L144 196H49V56H20L0 0H49Z"];
  const W = [196, 95, 210, 196, 196, 168], FLOOR = 294, SEAM = 40; // y | g stand either side of the seam
  const box = [[0, 294], [-98, 196], [0, 294], [0, 294], [-98, 196], [-70, 196]], TIGHT = [28, 34, 0, 26, 30];
  const home = []; { let x = -SEAM / 2; for (const i of [2, 1, 0]) { home[i] = x - W[i]; x = home[i] - TIGHT[i - 1]; } x = SEAM / 2; for (const i of [3, 4, 5]) { home[i] = x; x += W[i] + (TIGHT[i] || 0); } }
  const rest = box.map((b) => FLOOR - b[1]);
  const L = D.map((d, i) => {
    const pts = []; let x = 0, y = 0;
    for (const [, c, a] of d.matchAll(/([MHVL])([^MHVLZ]*)/g)) { const n = a.trim().split(/[ ]+/).map(Number); if (c === "H") x = n[0]; else if (c === "V") y = n[0]; else [x, y] = n; pts.push([x - W[i] / 2, y - (box[i][0] + box[i][1]) / 2]); }
    const o = { i, w: W[i], cy: (box[i][0] + box[i][1]) / 2, pts, path: new Path2D(d), serif: 0, ink: 1, line: 0 };
    for (const k of ["x", "air", "r", "sx", "sy", "hollow"]) { const v = k[0] === "s" ? 1 : k === "air" ? rest[i] : 0; o[k] = { v, u: 0, t: v }; }
    return o;
  });
  const KS = { calm: [380, 36], loose: [95, 11], stiff: [900, 58], mid: [240, 22] };
  function step(dt, still) {
    let moving = false;
    for (const l of L) for (const k of ["x", "air", "r", "sx", "sy", "hollow"]) {
      const p = l[k], [K, C] = KS[k === "hollow" ? "calm" : l.k || "calm"];
      if (still) { p.v = p.t; continue; }
      for (let n = 0; n < 2; n++) { p.u += ((p.t - p.v) * K - p.u * C) * dt / 2; p.v += p.u * dt / 2; if (k === "air" && p.v < 0) { p.v = 0; p.u *= -.28; } }
      const u = k === "x" || k === "air" ? 100 : 1;
      if (Math.abs(p.t - p.v) + Math.abs(p.u) * .03 > .003 * u) moving = true; else { p.v = p.t; p.u = 0; }
    }
    return moving;
  }
  const low = (l, r, sx, sy) => { const s = Math.sin(r) * sx, c = Math.cos(r) * sy; let m = -1e9; for (const [x, y] of l.pts) m = Math.max(m, x * s + y * c); return m; };
  function place(c, l, q) {
    c.translate(home[l.i] + l.w / 2 + q.x, FLOOR - low(l, q.r, q.sx, q.sy) - q.air); c.rotate(q.r); c.scale(q.sx, q.sy); c.translate(-l.w / 2, -l.cy);
  }
  const now = (l) => ({ x: l.x.v, air: l.air.v, r: l.r.v, sx: l.sx.v, sy: l.sy.v });
  // where the middle of a letter is, for the eyes to look at
  const at = (l) => [home[l.i] + l.w / 2 + l.x.v, FLOOR - l.air.v - (box[l.i][1] - box[l.i][0]) / 2];
  function draw(c, scale) {
    for (const l of L) {
      const q = now(l), h = Math.min(1, Math.max(0, l.hollow.v));
      c.save(); place(c, l, q);
      if (l.serif) { c.font = "438px Libertinus"; c.textAlign = "center"; c.fillText("plyght"[l.i], l.w / 2, 196); }
      else {
        if (h < .98) { c.globalAlpha = 1 - h; c.fill(l.path, "evenodd"); }
        if (h > .02) { c.globalAlpha = Math.min(1, h * 2); c.lineWidth = 2.2 / scale; c.stroke(l.path); }
      }
      c.restore();
    }
  }
  function shade(c, i, q, alpha) { c.save(); place(c, L[i], q); c.globalAlpha = alpha; c.fill(L[i].path, "evenodd"); c.restore(); }
  return { L, home, rest, W, FLOOR, step, draw, now, at, shade };
})();
