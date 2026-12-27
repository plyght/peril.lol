(() => {
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const page = $(".page"), layer = $("#act"), air = $("#air"), root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)"), fine = matchMedia("(hover: hover) and (pointer: fine)");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const make = (cls, parent = layer, tag = "div") => { const e = document.createElement(tag); e.className = cls; parent.append(e); return e; };

  // ---- every word becomes something that can be moved; the links underneath never move ----
  for (const el of $$(".ln")) {
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
    while (walk.nextNode()) if (walk.currentNode.data.trim() && !walk.currentNode.parentElement.closest(".note")) nodes.push(walk.currentNode);
    for (const n of nodes) {
      const f = document.createDocumentFragment();
      for (const part of n.data.split(/(\s+)/)) {
        if (!part) continue;
        if (!part.trim()) { f.append(" "); continue; }
        const w = document.createElement("span"); w.className = "w"; w.textContent = part; f.append(w);
      }
      n.replaceWith(f);
    }
  }
  const words = $$(".txt .w", page).map((el) => ({ el, ln: el.closest(".ln") }));
  let rows = [], P;
  function measure() {
    if (act) return; page.classList.add("flat"); P = page.getBoundingClientRect(); rows = [];
    for (const w of words) {
      const b = w.el.getBoundingClientRect();
      w.x = b.left - P.left; w.y = b.top - P.top; w.w = b.width; w.h = b.height; w.size = parseFloat(getComputedStyle(w.el).fontSize);
      let r = rows.at(-1); if (!r || r.ln !== w.ln || Math.abs(r.y + r.h / 2 - w.y - w.h / 2) > 9) rows.push(r = { ln: w.ln, y: w.y, h: w.h, x: w.x, words: [] });
      r.words.push(w); r.end = w.x + w.w; r.y = Math.min(r.y, w.y); r.h = Math.max(r.h, w.h);
    }
    page.classList.remove("flat");
  }

  // ---- the visit: what moved and when (Nora), and what the page looked like (Superdetermine) ----
  const born = performance.now(), activity = []; let px = innerWidth / 2, py = innerHeight * .7, seen = false;
  const moved = (d) => { const s = Math.floor((performance.now() - born) / 1000); activity[s] = (activity[s] || 0) + d; };
  const snaps = [];
  function snapshot() {
    const copy = page.cloneNode(true), from = $$("canvas", page), to = $$("canvas", copy);
    to.forEach((c, i) => { c.width = from[i].width; c.height = from[i].height; if (c.width && c.height) c.getContext("2d").drawImage(from[i], 0, 0); });
    $$("[id]", copy).forEach((e) => { if (e.id !== "act" && e.id !== "music") e.removeAttribute("id"); });
    $$("a,i", copy).forEach((e) => { for (const a of ["href", "data-do", "data-toy"]) e.removeAttribute(a); });
    copy.inert = true;
    if (act?.name !== "superdetermine") for (let i = snaps.length; i--;) if (i && snaps[i].name === $("b", act?.link || page).textContent.trim()) snaps.splice(i, 1);
    if (snaps.at(-1)?.name === "now") snaps.pop();
    snaps.push({ copy, name: act ? act.name === "superdetermine" ? "now" : $("b", act.link).textContent.trim() : "opened", night: act?.name === "nora" }); if (snaps.length > 6) snaps.splice(1, 1);
  }

  // ---- the acts. each gets the row it belongs to, and hands back { move, leave } ----
  const acts = {
    spine(row) {
      if (still.matches) return {};
      const run = () => {
        layer.replaceChildren();
        for (const r of rows) {
          if (r.ln === row) continue;
          const len = r.end - r.x, time = 420 + len * 1.25, bar = make("bar");
          bar.style.cssText = `left:${r.x}px;top:${r.y + r.h - 2}px;width:${len}px`;
          bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: time, easing: "linear", fill: "backwards" });
          bar.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: time + 90, fill: "forwards" });
          for (const w of r.words) w.el.animate([
            { transform: "none", opacity: 1, easing: "cubic-bezier(.4,0,1,1)" }, { transform: "translateY(-.62em)", opacity: 0, offset: .4 },
            { transform: "translateY(.62em)", opacity: 0, offset: .401, easing: "cubic-bezier(.23,1,.32,1)" }, { transform: "none", opacity: 1 },
          ], { duration: 400, delay: (w.x + w.w * .5 - r.x) / len * time - 120, id: "act" });
        }
      };
      run(); const again = setInterval(run, 2500);
      return { leave: () => clearInterval(again) };
    },

    superdetermine(row, x) {
      snapshot();
      const stack = make("stack", air), list = [...snaps].reverse(), n = list.length, W = page.offsetWidth, H = Math.min(page.offsetHeight, innerHeight), LIP = 30;
      const k = Math.min((W / 2 - 60 - n * 8) / W, (H / 2 - 24 - n * LIP) / H, .42), left = W / 2 + 20, foot = H - 40 - H * k;
      const at = (i, front) => i < front ? `translate(${left}px,${foot + 50}px) scale(${k})` : `translate(${left + (i - front) * 10}px,${foot - (i - front) * LIP}px) scale(${k * (1 - (i - front) * .012)})`;
      const cards = list.map((s, i) => {
        const c = make("snap", stack); c.style.width = W + "px"; c.style.height = H + "px"; c.style.zIndex = 20 - i;
        if (s.night) c.classList.add("asleep");
        c.append(s.copy); make("when", c).textContent = s.name; c.style.opacity = 0; c.style.transform = `translate(${left}px,${foot + 24}px) scale(${k})`; c.style.transitionDelay = i * 35 + "ms"; return c;
      });
      stack.offsetWidth; let front = -1;
      const show = (f) => { if (f === front) return; if (front >= 0) cards.forEach((c) => { c.style.transitionDelay = "0s"; }); front = f; cards.forEach((c, i) => { c.style.opacity = i < f ? 0 : 1; c.style.transform = at(i, f); }); };
      // along the line is back in time
      const b = row.getBoundingClientRect(), move = (cx) => show(clamp(Math.floor((cx - b.left - 150) / (b.width - 170) * n), 0, n - 1));
      if (k < .12) stack.hidden = true; show(0); setTimeout(() => act?.name === "superdetermine" && move(px), 520);
      return { move, leave() { cards.forEach((c) => { c.style.transitionDelay = "0s"; c.style.opacity = 0; }); setTimeout(() => stack.remove(), 260); } };
    },

    wax(row) {
      const PAD = 10, mine = row.closest(".txt");
      const pack = (list, back, W) => {
        const out = [], all = list.reduce((a, w) => a + w.w, 0), n = Math.max(1, Math.round(all / (W * 1.05))), full = all / n; let line = [], sum = 0;
        for (const w of back ? [...list].reverse() : list) { if (sum + w.w / 2 > full && line.length && out.length < n - 1) { out.push(line); line = []; sum = 0; } line.push(w); sum += w.w; }
        if (line.length) out.push(line); return out.map((l) => back ? l.reverse() : l);
      };
      const slab = (list, edge, dir, x0, W) => { // edge: the side it is pressed against
        if (!list.length) return; let y = edge + dir * PAD;
        for (const l of pack(list, dir < 0, W - PAD * 2)) {
          const sum = l.reduce((a, w) => a + w.w, 0), k = Math.min((W - PAD * 2) / sum, 2.6), h = Math.max(...l.map((w) => w.size)) * k * 1.04; let x = x0 + PAD;
          if (dir < 0) y -= h;
          for (const w of l) { w.el.style.setProperty("--d", Math.min(160, Math.abs(w.y - edge) * .3) + "ms"); w.el.style.transform = `translate(${x - w.x}px,${y + h / 2 - w.h * k / 2 - w.y}px) scale(${k})`; x += w.w * k; }
          if (dir > 0) y += h;
        }
        y += dir * PAD; const s = make("slab"); s.style.cssText = `left:${x0}px;width:${W}px;top:${Math.min(y, edge)}px;height:${Math.abs(y - edge)}px;transform-origin:50% ${dir < 0 ? 100 : 0}%`;
        s.animate([{ transform: "scaleY(0)" }, { transform: "none" }], { duration: still.matches ? 0 : 520, easing: "cubic-bezier(.77,0,.175,1)", fill: "backwards" });
      };
      for (const t of $$(".txt", page)) {
        const b = t.getBoundingClientRect(), x0 = b.left - P.left, own = rows.filter((r) => r.ln.closest(".txt") === t);
        if (t !== mine) { slab(own.flatMap((r) => r.words), b.bottom - P.top, -1, x0, b.width); continue; }
        const i = own.findIndex((r) => r.ln === row), me = own[i];
        slab(own.slice(0, i).flatMap((r) => r.words), me.y - 4, -1, x0, b.width); slab(own.slice(i + 1).flatMap((r) => r.words), me.y + me.h + 4, 1, x0, b.width);
      }
      return {};
    },

    satsuma(row, x) {
      layer.classList.add("over");
      const md = make("md"), cut = make("cut");
      for (const ln of $$(".txt .ln, .name", page)) {
        const s = make("", md, "span"), b = ln.getBoundingClientRect(), box = ln.closest(".txt").getBoundingClientRect(); s.textContent = ln.dataset.md;
        s.style.cssText = `top:${b.top - P.top + 2}px;left:${box.left - P.left}px;width:${box.width}px;${ln.matches("li") ? "white-space:pre" : ""}`;
      }
      const r = $(".eye.r").getBoundingClientRect(), pic = make("", md, "span"); pic.textContent = "![eye](eye.webp)"; pic.style.cssText = `top:${r.top - P.top + r.height * .6}px;left:${r.left - P.left + r.width * .4}px`;
      const move = (cx) => { const v = clamp(cx - P.left, 0, P.width); md.style.clipPath = `inset(0 0 0 ${v}px)`; cut.style.transform = `translateX(${v}px)`; };
      move(x); return { move };
    },

    nora(row) {
      root.classList.add("asleep");
      Eyes.sleep(true);
      const chart = make("night", air), tick = () => { // how much the pointer has moved, second by second
        const total = Math.floor((performance.now() - born) / 1000) + 1, n = 90, from = total - n, v = Array.from({ length: n }, (_, i) => activity[from + i] || 0), max = Math.max(600, ...v);
        while (chart.children.length < n) make("", chart, "u");
        v.forEach((a, i) => { chart.children[i].style.transform = `scaleY(${Math.max(.006, Math.sqrt(a / max))})`; });
      };
      tick(); const t = setInterval(tick, 250); chart.offsetWidth; chart.classList.add("in");
      return { leave() { clearInterval(t); root.classList.remove("asleep"); Eyes.sleep(false); chart.classList.remove("in"); setTimeout(() => chart.remove(), 600); } };
    },

    shape(row) {
      const me = rows.find((r) => r.ln === row);
      for (const w of words) w.el.style.setProperty("--d", Math.min(380, Math.hypot(w.y - me.y, (w.x - px + P.left) * .35) * .8) + "ms");
      return {};
    },

    school(row) {
      const timers = [];
      rows.filter((r) => r.ln !== row).forEach((r, i) => {
        const b = make("box"); b.style.cssText = `left:${r.x - 26}px;top:${r.y + r.h / 2 - 7.5}px`;
        timers.push(setTimeout(() => {
          b.innerHTML = '<svg viewBox="0 0 21 19"><path d="M4 11l4 4.5L19 2" pathLength="1" stroke-dasharray="1"/></svg>';
          const segs = []; for (const w of r.words) { const g = segs.at(-1); if (g && w.x - g[1] < 14) g[1] = w.x + w.w; else segs.push([w.x, w.x + w.w]); }
          const lines = segs.map(([p, q]) => { const s = make("strike"); s.style.cssText = `left:${p - 3}px;top:${r.y + r.h / 2 + 1}px;width:${q - p + 6}px`; return s; });
          if (still.matches) return;
          b.firstChild.firstChild.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 160, easing: "ease-out" });
          for (const s of lines) s.animate([{ transform: "scaleX(0)" }, { transform: "none" }], { duration: 240, easing: "cubic-bezier(.23,1,.32,1)" });
        }, still.matches ? 0 : 160 + i * 85));
      });
      return { leave: () => timers.forEach(clearTimeout) };
    },

    god(row, x, y) {
      Eyes.mood(1);
      if (still.matches) return { leave: () => Eyes.mood(0) };
      let queued = 0;
      const turn = (cx, cy) => {
        cancelAnimationFrame(queued); queued = requestAnimationFrame(() => {
          const b = page.getBoundingClientRect();
          for (const w of words) { if (w.ln === row) continue;
            let a = Math.atan2(cy - b.top - w.y - w.h / 2, cx - b.left - w.x - w.w / 2) * 180 / Math.PI; if (a > 90) a -= 180; if (a < -90) a += 180;
            w.el.style.transform = `rotate(${a.toFixed(1)}deg)`; }
        });
      };
      turn(x, y); return { move: turn, leave() { cancelAnimationFrame(queued); Eyes.mood(0); } };
    },

    agency(row, x, y) {
      const ARROW = '<svg viewBox="0 0 22 22"><path d="M21 11 3 3.4l4.2 7.6L3 18.6z" fill="var(--color-text)"/></svg>', from = performance.now();
      const all = []; let cx = x, cy = y, ox = x, oy = y, frame = 0, spin = 0, last = from;
      const loop = (now) => {
        const dt = Math.min(.05, (now - last) / 1000), s = (now - from) / 1000; last = now; spin += dt * .32; ox += (cx - ox) * (1 - Math.exp(-dt * 13)); oy += (cy - oy) * (1 - Math.exp(-dt * 13));
        const want = still.matches ? 8 : Math.min(26, 1 + Math.floor(s * 3.2));
        while (all.length < want) { const e = make("ptr", air); e.innerHTML = ARROW; e.a = all.length * 2.399963; e.r = 150; all.push(e); }
        all.forEach((e, i) => { const to = i * Math.PI * 2 / all.length; e.a += (to - e.a) * (1 - Math.exp(-dt * 5)); e.r += (92 - e.r) * (1 - Math.exp(-dt * 6)); const a = e.a + spin; e.style.transform = `translate(${ox + Math.cos(a) * e.r - 11}px,${oy + Math.sin(a) * e.r - 11}px) rotate(${a + Math.PI}rad)`; });
        if (!still.matches) frame = requestAnimationFrame(loop);
      };
      frame = requestAnimationFrame(loop);
      return { move(a, b) { cx = a; cy = b; }, leave() { cancelAnimationFrame(frame); all.forEach((e) => { e.firstChild.style.opacity = 0; }); setTimeout(() => all.forEach((e) => e.remove()), 250); } };
    },
  };

  // ---- starting and stopping ----
  let act = null, wait = 0, save = 0;
  function stop() {
    clearTimeout(wait); clearTimeout(save); wait = 0; if (!act) return;
    const a = act; act = null; a.go.leave?.(); a.row.classList.remove("on"); delete page.dataset.act; layer.classList.remove("over"); layer.replaceChildren();
    for (const w of words) { w.el.style.transform = ""; w.el.style.removeProperty("--d"); w.el.getAnimations().forEach((n) => { if (n.id === "act") n.cancel(); }); }
  }
  function start(a, x, y) {
    if (act?.link === a) return; stop(); P = page.getBoundingClientRect();
    const row = a.closest(".ln"), name = a.dataset.do; act = { name, link: a, row, go: {} };
    row.classList.add("on"); page.dataset.act = name; act.go = acts[name](row, x, y) || {};
    if (name !== "superdetermine") save = setTimeout(snapshot, 1100);
  }
  for (const a of $$("[data-do]")) {
    a.addEventListener("pointerenter", (e) => { if (e.pointerType !== "mouse" || !fine.matches) return; clearTimeout(wait); if (act) stop(); wait = setTimeout(() => start(a, px, py), 110); });
    a.addEventListener("pointerleave", () => stop());
    a.addEventListener("focus", () => { if (!a.matches(":focus-visible")) return; const b = $("b", a).getBoundingClientRect(); Eyes.look(b.left + 60, b.top); start(a, b.right + 130, b.top + b.height / 2); });
    a.addEventListener("blur", stop);
  }
  addEventListener("pointermove", (e) => {
    if (seen) moved(Math.hypot(e.clientX - px, e.clientY - py)); seen = true; px = e.clientX; py = e.clientY; Eyes.look(px, py); act?.go.move?.(px, py); awake();
  }, { passive: true });
  addEventListener("pointerdown", (e) => { px = e.clientX; py = e.clientY; Eyes.look(px, py); awake(); }, { passive: true });
  addEventListener("scroll", () => { moved(40); awake(); }, { passive: true });
  addEventListener("focusin", (e) => { const b = e.target.getBoundingClientRect(); if (e.target.matches(":focus-visible")) Eyes.look(b.left + b.width / 2, b.top); });
  addEventListener("keydown", (e) => { awake(); if (e.key === "Escape") stop(); });
  addEventListener("blur", stop); addEventListener("pagehide", stop);

  // left alone for a while, the eyes close
  let nap = 0, napping = false;
  function awake() { if (napping) { napping = false; Eyes.sleep(false); } clearTimeout(nap); nap = setTimeout(() => { if (!act) { napping = true; Eyes.sleep(true); } }, 40000); }
  awake();

  // ---- the last sentence ----
  const finder = make("finder", air), toy = (n) => $(`[data-toy=${n}]`), aim = (x, y) => { finder.style.transform = `translate(${clamp(x, 205, innerWidth - 205)}px,${clamp(y, 140, innerHeight - 146)}px)`; };
  const shoot = toy("photos"); let framing = false;
  const frameOn = (x, y) => { framing = true; aim(x, y); finder.classList.add("in"); }, frameOff = () => { framing = false; finder.classList.remove("in"); };
  shoot.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") frameOn(e.clientX, e.clientY); });
  shoot.addEventListener("pointerleave", frameOff); shoot.addEventListener("blur", frameOff);
  shoot.addEventListener("focus", () => { if (shoot.matches(":focus-visible")) { const b = shoot.getBoundingClientRect(); frameOn(b.left + b.width / 2, b.top + b.height / 2); } });
  addEventListener("pointermove", (e) => { if (framing) aim(e.clientX, e.clientY); }, { passive: true });

  const mat = toy("wrestle"), foe = $(".w", toy("read")), arm = $(".w", mat); let pin = [];
  mat.addEventListener("pointerenter", () => {
    if (still.matches || act) return; pin.forEach((a) => a.cancel());
    const d = foe.getBoundingClientRect(), a = mat.getBoundingClientRect(), gap = d.left - a.right;
    pin = [ // shoots in, lifts, turns it over, and stays on top
      arm.animate([{ transform: "none" }, { transform: `translate(${gap + 8}px,2px) rotate(5deg)`, offset: .22 }, { transform: `translate(${gap + 14}px,-10px) rotate(-10deg)`, offset: .5 }, { transform: `translate(${(d.left + d.width / 2) - (a.left + a.width / 2)}px,-13px) rotate(3deg)` }], { duration: 720, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" }),
      foe.animate([{ transform: "none" }, { transform: "none", offset: .22 }, { transform: "translate(16px,-26px) rotate(-100deg)", offset: .55 }, { transform: "translate(0,5px) rotate(-180deg)" }], { duration: 720, easing: "cubic-bezier(.5,0,.2,1)", fill: "forwards" }),
    ];
  });
  mat.addEventListener("pointerleave", () => pin.forEach((a) => { a.updatePlaybackRate(-1.8); a.play(); }));

  let reading = 0;
  const reader = toy("read");
  reader.addEventListener("pointerenter", () => {
    if (still.matches || act) return; const list = rows; let i = 0, n = 0; page.classList.add("reading");
    reading = setInterval(() => {
      const r = list[i]; if (!r) return clearInterval(reading); const w = r.words[n], b = page.getBoundingClientRect();
      Eyes.look(b.left + w.x + w.w / 2, b.top + r.y); w.el.classList.add("read"); if (++n >= r.words.length) { n = 0; i++; }
    }, 55);
  });
  reader.addEventListener("pointerleave", () => { clearInterval(reading); page.classList.remove("reading"); words.forEach((w) => w.el.classList.remove("read")); });

  // ---- contact and music ----
  const mail = $("#mail"), mw = $(".w", mail), said = mw.textContent;
  mail.addEventListener("click", async (e) => {
    if (e.metaKey || e.ctrlKey) return; e.preventDefault(); const how = await Peril.copyEmail(); mail.style.minWidth = mail.offsetWidth + "px";
    if (how === "copied") { mw.textContent = "Copied"; $("#say").textContent = "Email address copied"; setTimeout(() => { mw.textContent = said; $("#say").textContent = ""; }, 1400); } else location.href = mail.href;
  });
  // the player writes the sleeve's palette on <html>; keep its hue, at a strength that stays clean on this paper
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  function song() {
    const on = root.classList.contains("themed-by-cover"), dark = matchMedia("(prefers-color-scheme: dark)").matches;
    let ink = "";
    if (on) {
      probe.fillStyle = root.style.getPropertyValue("--color-accent"); probe.fillRect(0, 0, 1, 1);
      const [r, g, b] = [...probe.getImageData(0, 0, 1, 1).data].map((v) => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
      const l = Math.cbrt(.4122 * r + .5363 * g + .0815 * b), m = Math.cbrt(.2119 * r + .6807 * g + .1074 * b), s = Math.cbrt(.0883 * r + .2817 * g + .63 * b);
      const A = 1.978 * l - 2.4286 * m + .4506 * s, B = .0259 * l + .7828 * m - .8087 * s, c = Math.hypot(A, B); let h = (Math.atan2(B, A) * 180 / Math.PI + 360) % 360;
      if (h > 36 && h < 95) h = 36; else if (h >= 95 && h < 148) h = 148; // ochre and olive are where it turns to mud
      if (c > .035) ink = `oklch(${dark ? .67 : .5} .18 ${h.toFixed()})`; // full ink or none: half strength is brown on white, pastel on black
    }
    if (ink) root.style.setProperty("--song", ink); root.toggleAttribute("data-song", !!ink);
  }
  let theme = getComputedStyle(root).colorScheme + matchMedia("(prefers-color-scheme: dark)").matches;
  const themed = () => { const now = getComputedStyle(root).colorScheme + matchMedia("(prefers-color-scheme: dark)").matches; if (now === theme) return; theme = now; stop(); snaps.length = 0; setTimeout(() => { if (!act && !snaps.length) snapshot(); }, 1000); };
  new MutationObserver(() => { song(); themed(); }).observe(root, { attributes: true, attributeFilter: ["class", "data-theme"] });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { song(); themed(); });

  // they arrive as a face, closed, then go to their corners
  if (page.classList.contains("parting")) {
    const [l, r] = Eyes.pair.map((e) => e.canvas), bl = l.getBoundingClientRect(), br = r.getBoundingClientRect(), y = innerHeight / 2, gap = bl.width * .09;
    const from = [[l, innerWidth / 2 - gap - bl.right, y - bl.top - bl.height / 2], [r, innerWidth / 2 + gap - br.left, y - br.top - br.height / 2]];
    setTimeout(() => page.classList.remove("parting"), 1250);
    for (const [e, dx, dy] of from) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 950, delay: 850, easing: "cubic-bezier(.77,0,.175,1)", fill: "backwards" });
  }
  Peril.music($("#music")); Peril.bio($("#bio"));

  addEventListener("resize", () => { stop(); requestAnimationFrame(measure); });
  (document.fonts?.ready || Promise.resolve()).then(() => { measure(); setTimeout(() => { if (!act) snapshot(); }, 1400); });
})();
