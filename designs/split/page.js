(() => {
  const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
  const C = Peril.content, root = document.documentElement, page = $("#page"), base = $("#base"), say = $("#say");
  const still = matchMedia("(prefers-reduced-motion: reduce)"), phone = matchMedia("(max-width:760px)"), fine = matchMedia("(hover: hover) and (pointer: fine)");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), PI = Math.PI;
  const { L, home, rest, W } = Letters, E = Eyes.s;

  /* ---------- words ---------- */
  const acts = { Spine: "spine", Superdetermine: "superdetermine", Wax: "wax", Satsuma: "satsuma", Nora: "nora" };
  const essays = ["feed", "school", "god", "agency"];
  const wk = $("#work"), wr = $("#writing"); wk.className = "wk"; wr.className = "wr";
  // name first for a screen reader, name at the seam for the eye
  wk.innerHTML = C.work.map((w) => `<li><a data-do="${acts[w.name]}" href="${w.href}" target="_blank" rel="noopener noreferrer" aria-label="${w.name}. ${w.text}"><span>${w.text}</span><b>${w.name}</b></a></li>`).join("");
  wr.innerHTML = C.writing.map((w, i) => `<li><a data-do="${essays[i]}" href="https://peril.lol/blog/${w.slug}">${w.title}<time>${w.date}</time></a></li>`).join("");
  $("#mail").textContent = C.email;
  $("#links").insertAdjacentHTML("afterbegin", C.links.map((l) => `<a href="${l.href}" target="_blank" rel="noopener noreferrer">${l.name}</a>`).reverse().join(""));
  Peril.music($("#music"));

  // the same page again in the other ink, seen only past the seam
  const dark = base.cloneNode(true);
  dark.classList.add("dark"); dark.removeAttribute("id"); dark.inert = true; dark.setAttribute("aria-hidden", "true");
  $$("[id]", dark).forEach((e) => e.removeAttribute("id")); base.after(dark);
  const live = $$("a,button,i[data-do]", base), twin = $$("a,button,i[data-do]", dark);
  const both = (el, cls, on) => { const i = live.indexOf(el); if (i < 0) return; el.classList.toggle(cls, on); twin[i].classList.toggle(cls, on); };

  /* ---------- the stage ---------- */
  const canvas = $("#stage"), ctx = canvas.getContext("2d");
  let d = 1, w = 0, h = 0, cx = 0, ek = 0, lk = 0, ex = 0, ey = 0, ly = 0, seam = .5, seamT = .5, seamV = 0, shove = 0, inks = ["", ""];
  function size() {
    const st = $(".stage", base).offsetHeight; w = page.clientWidth; h = Math.ceil(st + (phone.matches ? 8 : 6)); d = Math.min(2, devicePixelRatio || 1); cx = w / 2;
    const pad = phone.matches ? 14 : st * .055, room = st - pad * 1.3;
    // eyes and name make one face: same width, stacked
    const wide = Math.min(room / (.4 + .33), w - (phone.matches ? 36 : 120));
    ek = wide / 1575; lk = wide / 1235; ex = cx - Eyes.C * ek; ey = pad + (room - wide * .73) / 2;
    ly = ey + wide * .4 + 98 * lk;
    canvas.style.height = h + "px"; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
    const lids = $("#lids"); Object.assign(lids.style, { left: cx + "px", top: ey + "px", width: wide + "px", height: 640 * ek + "px" });
    const s = $(".slot", base), p = page.getBoundingClientRect(), b = s.getBoundingClientRect(), padL = parseFloat(getComputedStyle(s).paddingLeft);
    Object.assign($("#music").style, { left: b.left - p.left + padL + "px", top: b.top - p.top + "px" });
    root.style.setProperty("--fold", ($("#ideas").getBoundingClientRect().top - p.top) + "px");
    root.style.setProperty("--foldend", "0px");
    putSeam(); readInks(); draw();
  }
  const readInks = () => { inks = [getComputedStyle(base).color, getComputedStyle(dark).color]; };
  const seamAt = () => clamp(seam * w + shove, 0, w);
  function putSeam() {
    const x = seamAt(); root.style.setProperty("--seam", x + "px");
    const m = $("#music"), over = phone.matches ? true : parseFloat(m.style.left) + 90 > x;
    m.classList.toggle("dark", over);
    $("#seam").setAttribute("aria-valuenow", Math.round(x / w * 100));
  }
  function draw() {
    if (!w) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = ctx.strokeStyle = "#000";
    ctx.setTransform(d * ek, 0, 0, d * ek, d * ex, d * ey); Eyes.draw(ctx);
    ctx.setTransform(d * lk, 0, 0, d * lk, d * cx, d * ly); ctx.fillStyle = ctx.strokeStyle = "#000";
    snaps.forEach((s, n) => s.forEach((q, i) => Letters.shade(ctx, i, q, .06 + .3 * ((n + 1) / (snaps.length + 1)) ** 2)));
    Letters.draw(ctx, lk); if (frame) corners();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = "source-atop";
    const x = phone.matches ? canvas.width : Math.round(seamAt() * d);
    ctx.fillStyle = inks[0]; ctx.fillRect(0, 0, x, canvas.height);
    ctx.fillStyle = inks[1]; ctx.fillRect(x, 0, canvas.width - x, canvas.height);
    ctx.globalCompositeOperation = "source-over";
  }
  let frame = null; // Semicentric: the corners of whatever is being looked over
  function corners() {
    const [x, y, a, b] = frame, k = 34; ctx.lineWidth = 7; ctx.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const px = x + sx * a, py = y + sy * b; ctx.moveTo(px - sx * k, py); ctx.lineTo(px, py); ctx.lineTo(px, py - sy * k); }
    ctx.stroke();
  }

  /* ---------- what the letters do ---------- */
  const set = (i, o) => { const l = L[i]; for (const k in o) if (k === "k") l.k = o.k; else l[k].t = o[k]; };
  const stand = (i, k = "calm") => set(i, { x: 0, air: rest[i], r: Math.round(L[i].r.v / (2 * PI)) * 2 * PI, sx: 1, sy: 1, hollow: 0, k });
  const hop = (l, v = 620) => { l.air.u += v; };
  const noise = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const wave = Math.sin;

  // Nobody is looking. Each letter has its own idea of what to do with that.
  const last = (t, keys) => { let v = keys[0][1]; for (const [at, o] of keys) if (t >= at) v = o; return v; };
  const slack = [
    (t) => last(t, [[0, {}], [1.5, { r: .1 }], [2.7, { r: -PI / 2, x: -96, air: 0 }], [9, { r: -PI / 2, x: -96, air: 0, sy: 1 + .025 * wave(t * 1.9) }]]),
    (t) => last(t, [[0, {}], [.35, { air: 0 }], [2, { air: 0, r: .2, x: 6 }], [4.6, { air: 0, r: -.3, x: -24 }]]),
    (t) => last(t, [[0, {}], [.9, { sx: -1 }], [1.9, { sx: 1 }], [3.1, { air: 150, r: PI, x: 14 }], [3.35, { air: 0, r: PI, x: 14 }], [5, { air: 0, r: PI + .1 * wave(t * 2.4), x: 14 }]]),
    (t) => last(t, [[0, {}], [.7, { sx: -1 }], [2.2, { sx: -1, r: -.13, x: -6 }], [4.4, { r: .16, x: 8 }]]),
    (t) => last(t, [[0, {}], [.3, { air: 0 }], [1.4, { air: 0, sy: .8, sx: 1.06 }], [3.4, { air: 60, x: 18 }], [3.7, { air: 0, x: 18, r: .17 }]]),
    (t) => last(t, [[0, {}], [.55, { air: 0 }], [1.7, { air: 0, r: PI / 2, x: 74 }], [4.8, { air: 0, r: PI, x: 210 }], [6.6, { air: 0, r: PI * 1.5, x: 330 }]]),
  ];
  const ACT = {
    ghost(t) { L.forEach((l, i) => { const a = clamp((t - i * .07) / .3); set(i, { hollow: a > 0 ? 1 : 0, air: rest[i] + 26 + 24 * wave(t * 1.5 + i * 1.1), x: 12 * wave(t * .9 + i * 2), r: .06 * wave(t * 1.2 + i), sx: 1, sy: 1, k: "loose" }); }); return { gx: .9 * wave(t * 1.8), gy: .1 + .5 * wave(t * 1.1), brow: .5, open: .35 }; },
    char(t) { const n = Math.floor(t / .75), who = [2, 4, 1, 5, 0, 3][n % 6], f = (t % .75) / .75; L.forEach((l, i) => { const m = i === who && f < .82 ? Math.abs(wave(f * PI * 4)) : 0; set(i, { x: 0, r: i === who ? 0 : (who > i ? .05 : -.05), air: rest[i], sy: 1 + m * .2, sx: 1 - m * .07, hollow: 0, k: "stiff" }); }); return { look: L[who] }; },
    semicentric(t) { const n = Math.floor(t / .7) % 10, who = n < 6 ? n : 10 - n; L.forEach((l, i) => set(i, { x: 0, r: 0, sx: 1, sy: 1, hollow: i === who ? 0 : 1, air: rest[i], k: "stiff" })); const l = L[who], [x, y] = Letters.at(l), a = l.w / 2 + 26, b = (l.i === 0 || l.i === 2 || l.i === 3 || l.i === 4 || l.i === 1 ? 147 : 133) + 24; frame = frame ? [frame[0] + (x - frame[0]) * .3, frame[1] + (y - frame[1]) * .3, frame[2] + (a - frame[2]) * .3, frame[3] + (b - frame[3]) * .3] : [x, y, a, b]; return { look: l, brow: -.7, open: -.12 }; },
    // one after another is slow; then all at once
    spine(t, once) { const T = t % 4.2; if (T < 1.8) { const n = Math.floor(T / .3); once("a" + Math.floor(t / 4.2) + n, () => { L[n].r.t = 0; hop(L[n], 900); }); return { look: L[n] }; } const n = Math.floor((T - 1.8) / .8); once("b" + Math.floor(t / 4.2) + n, () => L.forEach((l) => { l.k = "mid"; l.r.t += 2 * PI; hop(l, 1500); })); return { gx: 0, gy: .5, open: .5, brow: .6 }; },
    // every change is kept, and letting go takes it all back
    superdetermine(t) { const n = Math.floor(t / .55); if (n > snapN) { snapN = n; snaps.push(L.map(Letters.now)); if (snaps.length > 6) snaps.shift(); L.forEach((l, i) => set(i, { x: (noise(n * 7 + i) - .5) * 130, air: rest[i] * .5 + noise(n * 3 + i * 5) * 70, r: (noise(n + i * 11) - .5) * .8, k: "calm" })); } return {}; },
    wax(t) { const T = t % 2.6, packed = T > .25 && T < 1.9; let x = -458; L.forEach((l, i) => { const sx = .86, half = l.w / 2; set(i, packed ? { x: x + half * sx - (home[i] + half), air: rest[i], sx, sy: 1, r: 0, k: "stiff" } : { x: (i - 2.5) * 16, air: rest[i], sx: 1, sy: 1, r: 0, k: "mid" }); x += l.w * sx; }); return { gx: 0, gy: .7, open: packed ? -.1 : .2, brow: packed ? -.5 : .2 }; },
    satsuma(t) { let who = null; L.forEach((l, i) => { const on = ((t * .8 - i * .12) % 2.4 + 2.4) % 2.4 < 1.3 && t > i * .15 ? 1 : 0; if (l.serif !== on) { l.serif = on; l.sx.v = .02; l.sx.u = 6; who = l; } set(i, { x: 0, r: 0, air: rest[i], sx: 1, sy: 1, k: "mid" }); }); if (who) sat = who; return sat ? { look: sat } : {}; },
    nora(t) { const b = .035 * wave(t * 1.55), p = [{ r: -PI / 2, x: -96, air: 0 }, { air: 0, r: -.3, x: -26 }, { air: 0, r: -.33, x: -16 }, { r: .3, air: 0, x: 14 }, { air: 0, r: .3, x: 34 }, { air: 0, r: PI / 2, x: 116 }]; L.forEach((l, i) => t > .25 + i * .1 && set(i, { sx: 1, sy: 1, ...p[i], [Math.abs(p[i].r) > 1 ? "sx" : "sy"]: 1 + b, k: "loose" })); return { shut: true, brow: .25 + b * 5 }; },
    // receive the shape of an idea, feel the click, move on
    feed(t) { const n = Math.floor(t / .62), order = [0, 1, 2, 3, 4, 5]; L.forEach((l, i) => { const s = order[(((i - n) % 6) + 6) % 6], x = -604 + s * 212 + 106 - l.w / 2 - home[i]; if (s === 5 && l.x.v < x - 600) { l.x.v = x + 190; l.x.u = 0; l.hollow.v = 1; } set(i, { x, r: 0, sx: 1, sy: 1, air: rest[i], hollow: 1, k: "calm" }); }); const f = (t % .62) / .62; return { gx: f < .2 ? .75 : .75 - 1.1 * f, gy: .75, open: -.35, brow: -.1 }; },
    school(t) { const T = t % 3.4, off = T > 1.7 && T < 2.9; L.forEach((l, i) => set(i, off ? { ...{ x: 0, sx: 1, sy: 1, air: 0 }, ...[{ r: -.24 }, { r: -.2, x: -8 }, { r: .22 }, { r: -.16, sy: .88 }, { r: .16, sy: .8, x: 8 }, { r: .42, x: 50 }][i], k: "loose" } : { x: 0, r: 0, sx: .95, sy: 1.07, air: rest[i], k: "stiff" })); return { shut: off, gx: off ? 0 : .8 * wave(T * 2.6), gy: .7, brow: -.8, open: 0 }; },
    god(t) { L.forEach((l, i) => { const s = i < 3 ? 1 : -1, n = i < 3 ? 3 - i : i - 2; set(i, { x: s * n * 4, r: 0, sx: 1.04, sy: t > .2 + n * .08 ? .56 : 1, air: 0, k: "mid" }); }); return { gx: 0, gy: 0, open: 1, brow: .9 }; },
    // "Am I being agentic right now?"
    agency(t) { const p = clamp(t / 2.4); L.forEach((l, i) => { const fell = t > 1.6 + i * .28; set(i, fell ? { air: 0, x: [-60, -30, -12, 14, 30, 70][i], r: [-.5, -.42, .3, -.3, .38, 1.57][i] + .03 * wave(t * 23 + i), sx: 1, sy: 1, k: "loose" } : { x: wave(t * 31 + i * 2) * 9 * p, r: wave(t * 27 + i) * .07 * p, air: rest[i], sx: 1, sy: 1 + .05 * p, k: "stiff" }); }); return { cross: true, gy: .55, open: .15, brow: -.6 }; },
    wrestle(t) { const push = wave(t * 1.7) * .6 + wave(t * 4.3) * .4, g = clamp(t / .5); shoveT = push * 62 * lk / .4 * g; const u = shove / lk; set(2, { x: u + 14, r: .3 * g + push * .1, air: 0, sx: 1, sy: 1 - .05 * Math.abs(push), k: "stiff" }); set(3, { x: u - 14, r: -.3 * g + push * .1, air: 0, sx: 1, sy: 1 - .05 * Math.abs(push), k: "stiff" }); for (const i of [0, 1, 4, 5]) set(i, { x: (i < 3 ? -1 : 1) * 74, r: 0, sx: 1, sy: 1, air: rest[i] + 34 * Math.max(0, wave(t * 7 + i * 1.7)), k: "mid" }); return { gx: push * .6, gy: .7, open: .3, brow: .3 }; },
    read(t) { const T = t % 1.5, n = Math.floor(T / .2); L.forEach((l, i) => set(i, { x: 0, air: rest[i] + (i === n ? 34 : 0), r: 0, sx: 1, sy: 1, k: "mid" })); return n < 6 ? { look: L[n], open: -.2 } : { gx: -.8, gy: .7, open: -.2 }; },
    photos(t) { const T = t % 3.6, posed = T > .3 && T < 3; L.forEach((l, i) => { const s = i < 3 ? 1 : -1, n = i < 3 ? 2 - i : i - 3; if (T > 1.7 && T < 2.2) return; set(i, { x: posed ? s * n * 20 : 0, r: posed ? s * n * .09 : 0, air: rest[i] + (i === 1 && posed ? 50 : 0), sx: 1, sy: 1, k: "mid" }); }); const click = T > 1.75 && T < 1.9; return { shut: click, wink: posed, gx: 0, gy: .5, open: .1, brow: -.2 }; },
    listen(t) { L.forEach((l, i) => set(i, { x: 0, sx: 1, sy: 1 - .07 * Math.abs(wave(t * 4.4)), r: .055 * wave(t * 4.4), air: rest[i], k: "mid" })); return { gx: .25 * wave(t * 2.2), gy: .3, open: -.55, brow: .3 }; },
  };

  let snaps = [], snapN = 0, sat = null, shoveT = 0;
  let act = null, actT = 0, seen = new Set(), want = 0;
  let shut = true, shutBy = "start", mouse = null, side = 0, away = 0, awayT = [0, 0], caught = [0, 0], blinkAt = 0, blinkTo = 0;
  const idle = [true, true]; // is this half standing properly?

  function play(name) {
    if (act === name) return; const was = act; act = name; actT = 0; seen = new Set(); snapN = 0; sat = null; shoveT = 0; frame = null;
    if (was === "satsuma") L.forEach((l) => { if (l.serif) { l.serif = 0; l.sx.v = .02; l.sx.u = 6; } });
    if (was === "superdetermine") { if (!name && !still.matches) return void (undo = .001); snaps = []; }
    undo = 0; L.forEach((l) => { l.r.v %= 2 * PI; if (l.r.v > PI) l.r.v -= 2 * PI; stand(l.i, "mid"); }); awayT = [0, 0]; caught = [0, 0]; wake();
  }
  let undo = 0;

  /* ---------- time ---------- */
  let raf = 0, prev = 0, clock = 0;
  function tick(now) {
    const dt = Math.min(.033, (now - prev) / 1000 || .016); prev = now; clock += dt; raf = 0;
    let e = {}, busy = false;
    if (undo) { undo += dt; busy = true; if (undo > .075) { undo = .001; const q = snaps.pop(); if (q) L.forEach((l, i) => { for (const k in q[i]) { l[k].t = q[i][k]; } l.k = "stiff"; }); else { undo = 0; L.forEach((l) => stand(l.i, "calm")); } } }
    else if (act) { actT += dt; busy = true; e = ACT[act](actT, (k, f) => { if (!seen.has(k)) { seen.add(k); f(); } }) || {}; }
    else for (const s of [0, 1]) { // left half, right half
      const watched = !shut && (side === 0 || side === (s ? 1 : -1)) || shutBy === "start" && !shut && !mouse;
      const mine = s ? [3, 4, 5] : [2, 1, 0];
      if (watched) {
        awayT[s] = 0;
        if (!idle[s]) {
          caught[s] += dt; busy = true;
          if (caught[s] < .2) { for (const i of mine) for (const k of ["x", "r", "sx", "sy", "air"]) { L[i][k].t = L[i][k].v; L[i][k].u = 0; } E.b.t = -.9; }
          else { mine.forEach((i, n) => { if (caught[s] > .2 + n * .055) stand(i, "calm"); }); if (caught[s] > .4) { idle[s] = true; caught[s] = 0; } }
        }
      } else if (!still.matches) {
        awayT[s] += dt; caught[s] = 0; busy = true; const t = awayT[s] - (shut ? .15 : .9);
        if (t > 0) { idle[s] = false; for (const i of mine) { const q = { x: 0, r: 0, sx: 1, sy: 1, air: rest[i], ...slack[i](t), k: "loose" }; if (phone.matches) q.x = clamp(q.x, -14, 26); set(i, q); } }
      }
    }
    gaze(e);
    if (Math.abs(shoveT - shove) > .3) { shove += (shoveT - shove) * Math.min(1, dt * 14); busy = true; putSeam(); } else if (shove !== shoveT) { shove = shoveT; putSeam(); }
    if (!held && Math.abs(seamT - seam) + Math.abs(seamV) > .0004) { seamV += ((seamT - seam) * 260 - seamV * 30) * dt; seam += seamV * dt; busy = true; putSeam(); } else if (!held && seam !== seamT) { seam = seamT; seamV = 0; putSeam(); }
    if (now < tintUntil) { readInks(); busy = true; }
    const a = Eyes.step(dt, still.matches), b = Letters.step(dt, still.matches && !undo); draw();
    if ((a || b || busy) && !document.hidden) wake();
  }
  const wake = () => { if (!raf) { if (performance.now() - prev > 100) prev = performance.now() - 16; raf = requestAnimationFrame(tick); } };

  function gaze(e) {
    let gx = 0, gy = .3, X = null, Y = null;
    if (mouse) { X = mouse[0]; Y = mouse[1] - page.getBoundingClientRect().top; }
    if (e.look) { const [x, y] = Letters.at(e.look); X = cx + x * lk; Y = ly + y * lk; gx = clamp((X - cx) / (1235 * lk * .42), -1, 1); gy = clamp((Y - ey - 500 * ek) / 200, -1, 1); }
    else if (X !== null) { const s = 1575 * ek; gx = clamp((X - cx) / (s * .62), -1, 1); gy = clamp((Y - ey - 500 * ek) / (s * .4), -1, 1); }
    if (e.gx !== undefined) gx = e.gx; if (e.gy !== undefined) gy = e.gy;
    const cross = e.cross ? .95 : 0;
    E.lx.t = e.cross ? cross : gx; E.rx.t = e.cross ? -cross : gx; E.y.t = gy;
    const open = e.open ?? Math.max(0, .35 - gy) * .32, closed = shut || e.shut || clock < blinkTo;
    E.l.t = closed ? -1 : open; E.r.t = closed || e.wink ? -1 : open;
    if (!caught[0] && !caught[1]) E.b.t = e.brow ?? (shut ? -.3 : 0);
  }
  (function blink() { setTimeout(() => { if (!shut && !still.matches && !document.hidden) { blinkTo = clock + .1; wake(); setTimeout(wake, 130); } blink(); }, 2600 + Math.random() * 4600); })();

  /* ---------- the hand ---------- */
  function look(x, y) {
    mouse = [x, y]; if (shutBy === "start" && !shut) shutBy = "";
    // the eyes only ever have half of the name
    const off = x - cx, dead = side ? 24 : 60, s = Math.abs(off) < dead ? side : Math.sign(off);
    side = s; wake();
  }
  addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") look(e.clientX, e.clientY); }, { passive: true });
  document.addEventListener("pointerleave", () => { mouse = null; side = 0; wake(); });
  let intent = 0, focusOn = null, hoverOn = null;
  function choose() {
    const el = hoverOn || focusOn; clearTimeout(intent);
    for (const o of live) both(o, "on", o === el);
    page.classList.toggle("hush", !!el?.closest(".wk,.wr"));
    const name = el?.dataset.do || null; intent = setTimeout(() => { if (name && shut) lids(false); if (still.matches) { stillLook(name); return; } play(name); }, name ? 90 : 60);
  }
  const stillLook = (name) => { shut = name === "nora"; wake(); };
  for (const el of live) {
    el.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") { hoverOn = el; choose(); } });
    el.addEventListener("pointerleave", () => { if (hoverOn === el) { hoverOn = null; choose(); } });
    el.addEventListener("focus", () => { if (!el.matches(":focus-visible")) return; both(el, "focus", true); focusOn = el; const b = el.getBoundingClientRect(); look(b.left + b.width / 2, b.top); choose(); });
    el.addEventListener("blur", () => { both(el, "focus", false); if (focusOn === el) { focusOn = null; choose(); } });
  }
  const tune = $("#music"); let tintUntil = 0;
  tune.addEventListener("pointerenter", () => { play("listen"); }); tune.addEventListener("pointerleave", () => play(null));
  new MutationObserver(() => { tintUntil = performance.now() + 700; wake(); }).observe(root, { attributes: true, attributeFilter: ["style"] });

  const mail = $("#mail"), mail2 = twin[live.indexOf(mail)]; let mailT;
  mail.addEventListener("click", async () => {
    const how = await Peril.copyEmail(); if (how !== "copied") { getSelection().selectAllChildren(mail); say.textContent = C.email; return; }
    const wide = mail.offsetWidth; for (const m of [mail, mail2]) { m.style.width = wide + "px"; m.style.textAlign = phone.matches ? "left" : "right"; m.textContent = "Copied"; }
    say.textContent = "Email copied"; if (!still.matches) L.forEach((l, i) => setTimeout(() => { hop(l, 760); wake(); }, i * 40));
    clearTimeout(mailT); mailT = setTimeout(() => { for (const m of [mail, mail2]) { m.textContent = C.email; m.style.width = ""; } say.textContent = ""; }, 1500);
  });

  // cover the eyes and nobody is being watched
  let lidT; const lidB = $("#lids");
  function lids(v) { shut = v; shutBy = v ? "hand" : ""; clearTimeout(lidT); lidB.setAttribute("aria-pressed", v); lidB.setAttribute("aria-label", v ? "Open the eyes" : "Close the eyes"); if (v) lidT = setTimeout(() => lids(false), 14000); wake(); }
  lidB.addEventListener("click", () => lids(!shut));

  // the seam: all day at one end, all night at the other
  const bar = $("#seam"); let held = false, grab = 0;
  const settle = (v) => { seamT = v < .1 ? 0 : v > .9 ? 1 : Math.abs(v - .5) < .045 ? .5 : v; wake(); };
  bar.addEventListener("pointerdown", (e) => { held = true; grab = e.clientX - seamAt(); bar.setPointerCapture(e.pointerId); bar.classList.add("held"); root.classList.add("dragging"); e.preventDefault(); });
  bar.addEventListener("pointermove", (e) => { if (!held) return; seam = seamT = clamp((e.clientX - grab) / w); putSeam(); wake(); });
  for (const n of ["pointerup", "pointercancel"]) bar.addEventListener(n, () => { if (!held) return; held = false; seamV = 0; bar.classList.remove("held"); root.classList.remove("dragging"); settle(seam); });
  bar.addEventListener("dblclick", () => settle(.5));
  bar.addEventListener("keydown", (e) => { const k = { ArrowLeft: seamT - .1, ArrowRight: seamT + .1, Home: 0, End: 1 }[e.key]; if (k === undefined) return; e.preventDefault(); settle(clamp(Math.round(k * 10) / 10)); });

  /* ---------- start: asleep, then the eyes open and everyone is up ---------- */
  document.addEventListener("visibilitychange", () => document.hidden || wake());
  new ResizeObserver(size).observe(page);
  const begin = () => {
    size(); if (still.matches) { shut = false; shutBy = ""; return wake(); }
    const p = [{ r: -PI / 2, x: -96 }, { r: -.3, x: -24 }, { r: -.33, x: -14 }, { r: .3, x: 14 }, { r: .3, x: 30 }, { r: PI / 2, x: 110 }];
    L.forEach((l, i) => { l.r.v = l.r.t = p[i].r; l.x.v = l.x.t = p[i].x; l.air.v = l.air.t = 0; }); idle[0] = idle[1] = false; awayT = [-9, -9]; draw();
    setTimeout(() => { shut = false; wake(); }, 900);
  };
  Promise.all([document.fonts.load("20px Libertinus"), document.fonts.load("20px Host"), document.fonts.load("20px Plyght"), new Promise((r) => { if (Eyes.s && Eyes.ready) r(); Eyes.onready = r; setTimeout(r, 1500); })]).then(begin, begin);
})();
