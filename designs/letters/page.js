(() => {
const C = Peril.content, $ = (s, r = document) => r.querySelector(s);
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const wide = matchMedia("(min-width:901px)");
const mouse = matchMedia("(hover:hover) and (pointer:fine)");
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (t) => (t = clamp(t), t * t * (3 - 2 * t));

/* ---------- content ---------- */
$("#bio").innerHTML = C.bio
  .replace("wrestle", '<span id="wrestle">wrestle</span>')
  .replace("photos", '<a href="https://peril.lol/photos" data-act="lens">photos</a>');
const li = (html) => { const e = document.createElement("li"); e.innerHTML = html; return e; };
for (const w of C.work) $("#work ul").append(li(`<a href="${w.href}" target="_blank" rel="noopener noreferrer"><b>${w.name}</b><span class="t">${w.text}</span></a>`));
for (const w of C.writing) $("#writing ul").append(li(`<a href="https://peril.lol/blog/${w.slug}">${w.title}<time>${w.date}</time></a>`));
$("#contact ul").append(li(`<button type="button" aria-label="Copy email address, ${C.email}">${C.email}</button>`));
for (const l of C.links) $("#contact ul").append(li(`<a href="${l.href}" target="_blank" rel="noopener noreferrer">${l.name}</a>`));
Peril.music($("#music"));

const mail = $("#contact button"); let mailTimer;
mail.addEventListener("click", async () => {
  const how = await Peril.copyEmail();
  if (how !== "copied") { $("#status").textContent = "Copying is blocked here. The address is selected."; getSelection().selectAllChildren(mail); return; }
  mail.textContent = "Copied"; $("#status").textContent = "Email copied"; pulse(2);
  clearTimeout(mailTimer);
  mailTimer = setTimeout(() => { mail.textContent = C.email; $("#status").textContent = ""; }, 1600);
});

/* ---------- the letters ----------
   Cut from the shapes of his mark: 70-unit blocks, one 70:196 slope, triangle slits.
   x-height 0 to 196, up to -98, down to 294. */
const LETTERS = [
  "M0 0H126L196 196H70V294H0ZM70 49V147H105Z",
  "M0 -98H70V126L95 196H0Z",
  "M0 0H74L105 87L136 0H210L105 294H31L68 190Z",
  "M70 0H196V224L171 294H21V238H126V196H0ZM126 49V147H91Z",
  "M0 -98H70V0H126L196 196H122L70 50V196H0Z",
  "M49 -70H119V0H168L148 56H119V126L144 196H49V56H20L0 0H49Z",
];
const ADV = [196, 95, 210, 196, 196, 168]; // column width in drawing units
const H = 392, ns = "http://www.w3.org/2000/svg";
const trigger = document.createElement("button");
trigger.id = "trigger"; trigger.type = "button"; trigger.setAttribute("aria-label", "Set off the name");
const svg = document.createElementNS(ns, "svg"); svg.setAttribute("aria-hidden", "true");
const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
trigger.append(svg, canvas); $("#name").append(trigger);
const groups = LETTERS.map((d) => {
  const g = document.createElementNS(ns, "g"), p = document.createElementNS(ns, "path");
  p.setAttribute("d", d); p.setAttribute("fill-rule", "evenodd"); p.setAttribute("vector-effect", "non-scaling-stroke");
  g.append(p); const outer = document.createElementNS(ns, "g"); outer.append(g); svg.append(outer); return g;
});
const shapes = LETTERS.map((d) => new Path2D(d));

/* ---------- the six blasts ---------- */
// frames, centre of the fire in the frame, how long the letter takes to cool
const FILM = [{ n: 14, y: .47 }, { n: 9, y: .55, zoom: .46 }, { n: 5, y: .5, zoom: .8 }, { n: 7, y: .52 }, { n: 7, y: .55 }, { n: 6, y: .5 }]
  .map((f, i) => { const img = new Image(); img.src = `blast${i}.webp`; return { ...f, img }; });
// The fire that sits under the pointer.
const SUN = new Image(); SUN.src = "sun.webp";
const pad = document.createElement("canvas"), px = pad.getContext("2d"); // one letter being painted
const spare = document.createElement("canvas"), sx = spare.getContext("2d"); // the film going into it
const L = LETTERS.map(() => ({ heat: 0, light: 0, want: 0, on: false, age: 0, x: 0, y: 0, a: 0, vx: 0, vy: 0, va: 0, up: false, hit: true }));
let X = [0, 0, 0, 0, 0, 0], span = 1511; // where each letter starts
let k = 1, edge = 0, raf = 0, last = 0, ink = "", dark = false;
let cover = null, coverOn = 0, coverWant = 0, coverY = 0, act = null, actT = 0;

function size() {
  const r = trigger.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2);
  if (!r.width) return;
  const u = r.height / H; span = r.width / u;
  const gap = wide.matches ? 90 : 28;
  let at = 0; X = ADV.map((w) => { const x = at; at += w + gap; return x; });
  svg.setAttribute("viewBox", `0 -98 ${span} ${H}`);
  [...svg.children].forEach((g, i) => g.setAttribute("transform", `translate(${X[i]} 0)`));
  // The canvas is larger than the name, so letters can leave their place.
  const e = Math.round(130 * u), w = Math.ceil(r.width) + 2 * e, h = Math.ceil(r.height) + 2 * e;
  Object.assign(canvas.style, { left: -e + "px", top: -e + "px", width: w + "px", height: h + "px" });
  canvas.width = w * d; canvas.height = h * d; k = u * d; edge = e * d;
  for (const c of [pad, spare]) { c.width = Math.ceil(214 * k) + 2; c.height = Math.ceil(H * k) + 2; }
  wake();
}
function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }

// On light paper the film shows through a soft round hole in black ink.
// On black paper white is the hottest colour: the whole letter cools from white through orange to a coal, with the film in it, and heats back up.
const COAL = [[241, 241, 239], [255, 196, 138], [214, 78, 22], [130, 34, 8], [94, 21, 4]];
function coal(l) { const p = clamp(l) * 4, a = Math.min(3, Math.floor(p)); return `rgb(${COAL[a].map((v, n) => Math.round(v + (COAL[a + 1][n] - v) * (p - a)))})`; }
function lay(light, cx, cy, R, hard) {
  if (dark) {
    px.fillStyle = coal(light); px.fillRect(0, 0, pad.width, pad.height); px.globalCompositeOperation = "lighten";
  } else {
    sx.globalCompositeOperation = "destination-in";
    const g = sx.createRadialGradient(cx, cy, R * hard, cx, cy, R);
    g.addColorStop(0, "#000"); g.addColorStop(1, "#0000"); sx.fillStyle = g; sx.fillRect(0, 0, spare.width, spare.height);
  }
  px.globalAlpha = light; px.drawImage(spare, 0, 0); px.globalAlpha = 1; px.globalCompositeOperation = "source-over";
}
const fresh = () => { sx.globalCompositeOperation = "source-over"; sx.globalAlpha = 1; sx.clearRect(0, 0, spare.width, spare.height); };

// One letter, `heat` 0 to 1 through its blast, `light` how much of it shows.
function burn(i) {
  const { heat, light, age } = L[i], f = FILM[i];
  if (light < .004 || !f.img.complete || !f.img.naturalWidth) return;
  fresh();
  const T = H * k, churn = Math.sin(age * .9) * .06, at = clamp(heat * .94 + churn * heat) * (f.n - 1), a = Math.floor(at), b = Math.min(f.n - 1, a + 1);
  const cx = i === 1 ? 38 * k : 101 * k, cy = T * (i === 1 || i === 4 || i === 5 ? .47 : .56);
  const e = smooth(heat), s = T * (.42 + e * .42 + Math.min(age, 12) * .008) * (f.zoom || 1), x = cx - s / 2, y = cy - s * f.y;
  sx.drawImage(f.img, a * 360, 0, 360, 360, x, y, s, s);
  sx.globalAlpha = at - a; sx.drawImage(f.img, b * 360, 0, 360, 360, x, y, s, s); sx.globalAlpha = 1;
  lay(light, cx, cy, T * (.14 + e * .75), .35);
}

/* The fire in the name. It sits under the pointer; pressing packs it tight, letting go sets it off. */
const fire = { x: 0, y: 98, tx: 0, ty: 98, r: 0, tr: 0, light: 0, on: false, t: -1, r0: 0, age: 0 };
const out4 = (t) => 1 - (1 - clamp(t)) ** 4;
const reach = () => Math.max(fire.x, span - fire.x) + 260;
function ember(i) {
  const { r, light, age } = fire;
  if (fire.t >= 0 || light < .004 || !SUN.complete || !SUN.naturalWidth) return;
  const near = Math.max(0, fire.x - X[i] - ADV[i], X[i] - fire.x); if (!dark && near > r) return;
  fresh();
  const c = 1.2 + Math.sin(age * 1.7) * .8, a = Math.floor(c), w = r * 6.4, h = w * .5625;
  for (const [n, o] of [[a, 1], [a + 1, c - a]]) { sx.globalAlpha = o; sx.drawImage(SUN, n * 960, 0, 960, 540, (fire.x - X[i] - w / 2) * k, (fire.y + 98 - h / 2) * k, w * k, h * k); }
  sx.globalAlpha = 1;
  lay(light, (fire.x - X[i]) * k, (fire.y + 98) * k, r * k, .3);
}
// The front: white where it is, cooling through orange behind it into each letter's own blast.
function front(i) {
  const t = fire.t; if (t < 0 || t > .62) return;
  const cool = clamp(t / .62), tone = (p) => { const n = clamp(p) * 4, a = Math.min(3, Math.floor(n)); return `rgb(${HOT[a].map((v, m) => Math.round(v + (HOT[a + 1][m] - v) * (n - a)))})`; };
  const cx = (fire.x - X[i]) * k, cy = (fire.y + 98) * k, R = fire.r * k, g = px.createRadialGradient(cx, cy, 0, cx, cy, R), from = dark ? 0 : .3;
  g.addColorStop(0, tone(from + cool)); g.addColorStop(.6, tone(from + cool)); g.addColorStop(.93, tone(cool)); g.addColorStop(1, "#000");
  px.globalCompositeOperation = "lighten"; px.fillStyle = g; px.fillRect(0, 0, pad.width, pad.height); px.globalCompositeOperation = "source-over";
}
const HOT = [[255, 248, 238], [255, 176, 112], [222, 84, 26], [120, 30, 7], [0, 0, 0]];
// Its light on black paper, behind the letters.
function glow() {
  if (!dark || fire.t < 0 || fire.t > 1.4) return;
  const a = Math.min(1, fire.t / .06) * (1 - fire.t / 1.4) ** 2 * .5, x = edge + fire.x * k, y = canvas.height / 2, sy = canvas.height / canvas.width;
  ctx.save(); ctx.setTransform(1, 0, 0, sy, 0, 0); ctx.globalCompositeOperation = "destination-over";
  const R = canvas.width / 2, g = ctx.createRadialGradient(x, y / sy, 0, x, y / sy, R);
  g.addColorStop(0, `rgba(190,62,14,${a})`); g.addColorStop(.45, `rgba(110,28,4,${a * .5})`); g.addColorStop(1, "rgba(60,10,0,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, canvas.width, canvas.width); ctx.restore();
}

const path = (c, i) => c.fill(shapes[i], "evenodd");
// Draws in one letter's own units on the main canvas.
function inside(i, draw, mode = "source-over") {
  const l = L[i], w = ADV[i] / 2;
  ctx.save(); ctx.setTransform(k, 0, 0, k, edge + X[i] * k, edge + 98 * k); ctx.globalCompositeOperation = mode;
  if (l.x || l.y || l.a) { ctx.translate(l.x + w, l.y + 98); ctx.rotate(l.a); ctx.translate(-w, -98); }
  draw(); ctx.restore();
}
const OUT = "destination-out";
// char: the ink burns away from the feet up, holds as a coal line, then heals
const noise = Array.from({ length: 64 }, (_, i) => Math.sin(i * 1.7) * .5 + Math.sin(i * 3.1 + 2) * .3 + Math.sin(i * 7.3) * .2);
function charred(t, i) {
  const p = smooth((t - i * .07) / 1.1) * .54; if (p <= 0) return;
  const line = (off) => { px.beginPath(); px.moveTo(-10, 310);
    for (let n = 0; n <= 32; n++) px.lineTo(-10 + n * 7.4, 310 - p * 420 + (noise[(n + i * 9) % 64] * 13 + Math.sin(n * 1.9 + t * 2.2 + i) * 3) * Math.min(1, p * 5) + off);
    px.lineTo(230, 310); px.closePath(); };
  px.save(); px.setTransform(k, 0, 0, k, 0, 98 * k); px.globalAlpha = actT; px.globalCompositeOperation = "source-atop";
  px.fillStyle = "#6d1f0b"; line(-13); px.fill();
  px.fillStyle = "#e2601c"; line(-6); px.fill();
  px.fillStyle = "#ffd9a0"; line(-1.5); px.fill();
  px.globalCompositeOperation = OUT; line(1.5); px.fill(); px.restore();
}
// semicentric: half circles leave the middle of the name and sweep out through it
function rings(t, i) {
  const mid = X[2] + 300, gap = 74, far = smooth(t / 1.3) * span * .7;
  px.save(); px.setTransform(k, 0, 0, k, 0, 98 * k); px.globalAlpha = actT; px.globalCompositeOperation = OUT; px.lineWidth = 15;
  for (let r = (t * 46) % gap; r < far; r += gap) { px.beginPath(); px.arc(mid - X[i], 196, r, Math.PI, 0); px.stroke(); }
  px.restore();
}
const ACTS = { char: charred, semi: rings };

/* photos: the name is what a lens is pointed at. It hunts, each letter at its own distance, then locks. */
const DEPTH = [.95, .2, .6, 0, .75, .35];
let lens = -1;
function focus(i) {
  if (lens < 0) return 0;
  const t = lens / .95, at = t < .38 ? -.9 + 2.5 * smooth(t / .38) : 1.6 - 1.1 * smooth((t - .38) / .34); // past, then back
  const stop = 1 - smooth((t - .62) / .26); // then it stops down and everything is sharp
  return Math.min(1, t / .1) * stop * Math.abs(at - DEPTH[i]) * 24;
}

const GRAVITY = 3000;
function fall(l, dt) {
  if (!l.up) return;
  l.vy += GRAVITY * dt; l.y += l.vy * dt;
  if (l.y > 0) { l.y = 0; l.vy = l.vy > 160 ? -l.vy * .26 : 0; l.va *= .5; l.vx *= .6; }
  const hold = l.y === 0 ? 1 : .25; // the ground straightens it, the air does not
  l.vx += (-150 * l.x * hold - 15 * l.vx * hold) * dt; l.x += l.vx * dt;
  l.va += (-420 * l.a * hold - 24 * l.va * hold) * dt; l.a += l.va * dt;
  if (l.y === 0 && !l.vy && Math.abs(l.x) + Math.abs(l.vx) * .1 < .15 && Math.abs(l.a) + Math.abs(l.va) * .1 < .001) { l.up = false; l.x = l.y = l.a = l.vx = l.vy = l.va = 0; }
}

function tick(now) {
  raf = 0; const dt = last ? Math.min(.034, (now - last) / 1000) : 0; last = now;
  let busy = false;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  // While anything moves the canvas owns the ink; at rest it is plain SVG.
  ink = getComputedStyle(svg).color;

  const f = fire, ease = 1 - Math.exp(-dt * 13);
  if (f.t >= 0) {
    f.t += dt; f.r = f.r0 + (reach() - f.r0) * out4(f.t / .5); busy = true;
    L.forEach((l, i) => { if (l.hit) return; const c = X[i] + ADV[i] / 2 - f.x; if (f.r < Math.abs(c)) return;
      l.hit = true; l.on = true; l.want = l.heat = l.light = 1; l.age = 0; if (calm.matches) return;
      const s = 1 - Math.min(.45, Math.abs(c) / 2600), way = clamp(c / 160, -1, 1);
      l.up = true; l.vx += way * 250 * s; l.vy -= 620 * s; l.va += (way || .4) * (i % 2 ? 1.9 : 1.5) * s; });
    if (f.t > 1.15) { f.t = -1; f.light = 0; cool(); }
  } else if (f.on || f.light > .004) {
    busy = true; f.age += dt; f.x += (f.tx - f.x) * ease; f.y += (f.ty - f.y) * ease;
    f.r += ((f.on ? f.tr : 60) - f.r) * (1 - Math.exp(-dt * (f.on ? 11 : 4))); f.light += ((f.on ? 1 : 0) - f.light) * (1 - Math.exp(-dt * (f.on ? 14 : 6)));
  } else f.light = 0;

  coverOn += (coverWant - coverOn) * (1 - Math.exp(-dt * (coverWant ? 7 : 10)));
  if (coverOn < .004 && !coverWant) coverOn = 0;
  if (cover && (coverOn || coverWant)) { busy = true; coverY += dt; }
  if (act) { act.t += dt; actT += ((act.off ? 0 : 1) - actT) * (1 - Math.exp(-dt * 12)); busy = true; if (act.off && actT < .01) act = null; }
  if (lens >= 0) { lens += dt; busy = true; if (lens > .95) lens = -1; }

  L.forEach((l, i) => {
    if (l.on) { l.heat += (l.want - l.heat) * (1 - Math.exp(-dt * 9)); l.light += (1 - l.light) * (1 - Math.exp(-dt * 16)); l.age += dt; busy = true; }
    else if (l.light > .004) { l.light *= Math.exp(-dt * 3.4); l.heat *= Math.exp(-dt * .9); l.age += dt; busy = true; }
    else { l.light = l.heat = l.age = 0; }
    fall(l, dt); if (l.up) busy = true;

    const soft = focus(i);
    if (soft > .4) { // only the shadow of the shape lands on the canvas
      inside(i, () => { ctx.shadowColor = ink; ctx.shadowBlur = soft * k; ctx.shadowOffsetX = 9000; ctx.translate(-9000 / k, 0); ctx.fillStyle = "#000"; path(ctx, i); });
      return;
    }
    px.setTransform(1, 0, 0, 1, 0, 0); px.globalCompositeOperation = "source-over"; px.globalAlpha = 1;
    px.fillStyle = ink; px.fillRect(0, 0, pad.width, pad.height);
    burn(i); ember(i); front(i);
    if (cover && coverOn) sleeve(i);
    // Cut the letter out of everything painted, so no ink shows at its edges.
    px.globalCompositeOperation = "destination-in"; px.setTransform(k, 0, 0, k, 0, 98 * k); px.fillStyle = "#000"; path(px, i);
    if (act) ACTS[act.name](act.t, i);
    inside(i, () => ctx.drawImage(pad, 0, -98, pad.width / k, pad.height / k));
  });
  glow();
  svg.style.visibility = busy ? "hidden" : ""; canvas.style.visibility = busy ? "" : "hidden";
  if (busy && !document.hidden) raf = requestAnimationFrame(tick); else last = 0;
}
// The cover runs across the closed-up word. A small one is repeated in each letter instead of being blown up.
function sleeve(i) {
  const a = smooth(coverOn * 2.4 - Math.abs(i - 4) * .28); if (a <= 0) return;
  const big = cover.naturalWidth >= 500, run = ADV.reduce((s, w) => s + w, 0), w = big ? run : 400, h = w * cover.naturalHeight / cover.naturalWidth;
  const from = big ? ADV.slice(0, i).reduce((s, w) => s + w, 0) : (w - ADV[i]) / 2, room = Math.max(0, h - H);
  px.globalAlpha = a; px.drawImage(cover, -from * k, -room * (.5 - .3 * Math.cos(coverY * .22)) * k, w * k, h * k);
  if (!dark) { px.globalCompositeOperation = "multiply"; px.fillStyle = "#c4c4c4"; px.fillRect(0, 0, pad.width, pad.height); px.globalCompositeOperation = "source-over"; } // pale covers still hold on light paper
  px.globalAlpha = 1;
}
document.addEventListener("visibilitychange", () => document.hidden || wake());

/* ---------- touching a column moves its blast ---------- */
const hot = (want) => { if (bout || fire.t >= 0) return; fire.on = false; L.forEach((l, i) => { l.on = want[i] > 0; if (l.on) l.want = want[i]; }); wake(); };
// A list has two letters: the first goes off at the top of it, the second joins further down.
const pair = (n, q) => hot(L.map((_, i) => i === n * 2 ? clamp(.26 + q * 1.1) : i === n * 2 + 1 && q > .3 ? clamp(.2 + (q - .3) * 1.15) : 0));
const cool = () => { if (fire.t < 0) L.forEach((l) => l.on = false); };
const cols = [...document.querySelectorAll(".col")];
let bout = false;

cols.forEach((col, i) => {
  const list = $("ul", col), items = [...list.children];
  list.addEventListener("pointermove", (e) => {
    if (e.pointerType === "touch") return;
    const r = list.getBoundingClientRect(); pair(i, clamp((e.clientY - r.top) / r.height));
  });
  list.addEventListener("pointerleave", cool);
  items.forEach((item, n) => {
    item.addEventListener("focusin", (e) => e.target.matches(":focus-visible") && pair(i, n / (items.length - 1)));
    item.addEventListener("focusout", cool);
  });
});
const put = (e) => { const r = trigger.getBoundingClientRect(), u = r.height / H; fire.tx = (e.clientX - r.left) / u; fire.ty = (e.clientY - r.top) / u - 98; };
let down = false;
trigger.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch" || bout) return; put(e); if (fire.t < 0) cool();
  if (!fire.on && fire.light < .05 && fire.t < 0) { fire.x = fire.tx; fire.y = fire.ty; fire.r = 30; }
  fire.on = true; fire.tr = down ? 52 : 150; wake();
});
trigger.addEventListener("pointerdown", (e) => { put(e); down = true; fire.tr = 52; if (fire.t < 0 && fire.light < .05) { fire.x = fire.tx; fire.y = fire.ty; fire.r = 20; } fire.on = true; wake(); });
addEventListener("pointerup", () => { down = false; fire.tr = 150; });
addEventListener("pointercancel", () => { down = false; fire.on = false; });
trigger.addEventListener("pointerleave", () => { fire.on = false; });
/* the companies, the lens */
const on = (el, enter, leave) => {
  let wait;
  el.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") wait = setTimeout(enter, 90); });
  el.addEventListener("pointerleave", () => { clearTimeout(wait); leave(); });
  el.addEventListener("focus", () => el.matches(":focus-visible") && enter()); el.addEventListener("blur", leave);
};
const play = (name) => () => { if (calm.matches) return; act = { name, t: 0 }; actT = 0; wake(); };
const stop = () => { if (act) act.off = true; };
for (const a of document.querySelectorAll("#bio a")) {
  if (a.hostname === "ghost.ai") on(a, () => { cool(); fire.on = false; L.forEach((l) => l.light = 0); trigger.classList.add("ghost"); }, () => trigger.classList.remove("ghost"));
  if (a.hostname === "char.com") on(a, play("char"), stop);
  if (a.hostname === "semicentric.co") on(a, play("semi"), stop);
}
on($("[data-act=lens]"), () => { if (!calm.matches && lens < 0 && !bout) { cool(); lens = 0; wake(); } }, () => {});

let coverSrc = "";
/* the cover, seen through all six letters */
on2($("#music"), () => {
  const img = $("[data-sleeve] img", $("#music")); const src = img?.currentSrc || img?.src || (window.PERIL_TRACK?.art && Peril.base + PERIL_TRACK.art);
  if (!src) return;
  if (coverSrc !== src) {
    coverSrc = src; cover = img?.complete && img.naturalWidth ? img : null; // what is on screen now, then a sharper one
    const get = (url) => new Promise((ok) => { const c = new Image(); c.onload = () => ok(c); c.onerror = () => ok(null); c.src = url; });
    const large = src.replace(/_thumb250\.jpg$/, "_thumb1200.jpg").replace(/front-250$/, "front-1200").replace(/\/\d+x\d+bb\.(jpg|png|webp)$/, "/1200x1200bb.$1");
    get(src).then((c) => { if (coverSrc === src && !cover && c) { cover = c; wake(); } });
    if (large !== src) get(large).then((c) => { if (coverSrc === src && c) { cover = c; wake(); } });
  }
  cool(); coverWant = 1; wake();
}, () => { coverWant = 0; wake(); });
function on2(el, enter, leave) {
  el.addEventListener("pointerover", (e) => e.pointerType !== "touch" && e.target.closest("a") && enter());
  el.addEventListener("pointerleave", leave);
  el.addEventListener("focusin", (e) => e.target.matches(":focus-visible") && enter()); el.addEventListener("focusout", leave);
}

/* ---------- wrestle: h and t lock up, t ends on its back ---------- */
on($("#wrestle"), () => {
  if (bout || calm.matches) return; bout = true; cool(); L.forEach((l) => l.light = 0);
  const [h, t] = [groups[4], groups[5]], o = { duration: 2600, easing: "linear" };
  h.style.transformOrigin = "60% 100%"; t.style.transformOrigin = "100% 100%";
  const io = "cubic-bezier(.65,0,.35,1)", out = "cubic-bezier(.22,1,.36,1)", drop = "cubic-bezier(.5,0,.9,.6)";
  h.animate([
    { transform: "none", easing: io }, { transform: "translate(26px,0) rotate(9deg)", offset: .16, easing: io },
    { transform: "translate(18px,0) rotate(5deg)", offset: .27, easing: io }, { transform: "translate(34px,0) rotate(12deg)", offset: .38, easing: io },
    { transform: "translate(40px,0) rotate(15deg)", offset: .5, easing: out }, { transform: "none", offset: .72 }, { transform: "none" }], o);
  t.animate([
    { transform: "none", easing: io }, { transform: "translate(-22px,0) rotate(-9deg)", offset: .16, easing: io },
    { transform: "translate(-30px,0) rotate(-13deg)", offset: .27, easing: io }, { transform: "translate(-14px,0) rotate(4deg)", offset: .4, easing: drop },
    { transform: "translate(18px,24px) rotate(83deg)", offset: .52, easing: out }, { transform: "translate(18px,14px) rotate(78deg)", offset: .56, easing: drop },
    { transform: "translate(18px,24px) rotate(83deg)", offset: .6, easing: "linear" }, { transform: "translate(18px,24px) rotate(83deg)", offset: .8, easing: io }, { transform: "none" }], o)
    .onfinish = () => bout = false;
}, () => {});

/* ---------- click the name: one blast, from where you hit it ---------- */
trigger.addEventListener("click", (e) => {
  if (bout || fire.t >= 0) return; // never more than one flash a second
  if (e.detail) { put(e); fire.x = fire.tx; fire.y = fire.ty; } else { fire.x = span / 2; fire.y = 98; }
  cool(); L.forEach((l) => l.hit = false);
  fire.r0 = calm.matches ? reach() : 40; fire.t = calm.matches ? .62 : 0;
  if (e.pointerType === "touch") fire.on = false;
  wake();
});
async function pulse(i) { pair(i, 1); await wait(700); cool(); }

/* ---------- phone: the letter of the part on screen is lit ---------- */
function reading() {
  if (wide.matches || mouse.matches || calm.matches) return;
  const line = innerHeight * .5;
  let i = cols.findLastIndex((c) => c.getBoundingClientRect().top < line);
  if (scrollY + innerHeight > document.documentElement.scrollHeight - 8) i = 2;
  if (i < 0 || scrollY < 8) return cool();
  const c = cols[i].getBoundingClientRect(); pair(i, clamp((line - c.top) / c.height));
}
addEventListener("scroll", reading, { passive: true });

const night = matchMedia("(prefers-color-scheme: dark)"), root = document.documentElement;
const theme = () => { dark = root.dataset.theme ? root.dataset.theme === "dark" : night.matches; };
theme(); night.addEventListener("change", theme); new MutationObserver(theme).observe(root, { attributeFilter: ["data-theme"] });
new ResizeObserver(size).observe(trigger); size();
// Arrive with the last of the fire still in the letters; it cools to ink.
if (!calm.matches) Promise.all(FILM.map((f) => f.img.decode().catch(() => {}))).then(() => {
  if (performance.now() > 2500) return;
  L.forEach((l, i) => { l.light = .95 - Math.abs(i - 2.5) * .04; l.heat = 1; }); wake();
});
})();
