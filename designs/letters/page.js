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
  .replace("photos", '<a href="https://peril.lol/photos" data-act="shutter">photos</a>');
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
const spare = document.createElement("canvas"), sx = spare.getContext("2d");
const L = LETTERS.map(() => ({ heat: 0, light: 0, want: 0, on: false, age: 0 }));
let X = [0, 0, 0, 0, 0, 0], span = 1511; // where each letter starts
let k = 1, raf = 0, last = 0, ink = "";
let cover = null, coverOn = 0, coverWant = 0, act = null, actT = 0;

function size() {
  const r = trigger.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2);
  if (!r.width) return;
  k = r.height / H; span = r.width / k;
  const gap = wide.matches ? 90 : 28;
  let at = 0; X = ADV.map((w) => { const x = at; at += w + gap; return x; });
  svg.setAttribute("viewBox", `0 -98 ${r.width / k} ${H}`);
  [...svg.children].forEach((g, i) => g.setAttribute("transform", `translate(${X[i]} 0)`));
  canvas.width = Math.round(r.width * d); canvas.height = Math.round(r.height * d); k *= d;
  wake();
}
function wake() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }

// One letter, `heat` 0 to 1 through its blast, `light` how much of it shows.
function burn(i, now) {
  const { heat, light, age } = L[i], f = FILM[i];
  if (light < .004 || !f.img.complete || !f.img.naturalWidth) return;
  const S = Math.max(8, Math.ceil(230 * k)), T = Math.ceil(H * k);
  if (spare.width !== S || spare.height !== T) { spare.width = S; spare.height = T; }
  sx.globalCompositeOperation = "source-over"; sx.clearRect(0, 0, S, T);
  const churn = Math.sin(age * .9) * .06, at = clamp(heat * .94 + churn * heat) * (f.n - 1), a = Math.floor(at), b = Math.min(f.n - 1, a + 1);
  const cx = i === 1 ? 38 * k : S * .44, cy = T * (i === 1 || i === 4 || i === 5 ? .47 : .56);
  const e = smooth(heat), px = T * (.42 + e * .42 + Math.min(age, 12) * .008) * (f.zoom || 1);
  const x = cx - px / 2, y = cy - px * f.y;
  sx.drawImage(f.img, a * 360, 0, 360, 360, x, y, px, px);
  sx.globalAlpha = at - a; sx.drawImage(f.img, b * 360, 0, 360, 360, x, y, px, px); sx.globalAlpha = 1;
  // The fire ends inside the ink until it has filled the letter.
  sx.globalCompositeOperation = "destination-in";
  const R = T * (.14 + e * .75), g = sx.createRadialGradient(cx, cy, R * .35, cx, cy, R);
  g.addColorStop(0, "#000"); g.addColorStop(1, "#0000"); sx.fillStyle = g; sx.fillRect(0, 0, S, T);
  ctx.save(); ctx.globalCompositeOperation = "source-atop"; ctx.globalAlpha = light; ctx.drawImage(spare, Math.round(X[i] * k) - 2, 0); ctx.restore();
}

// Draws in one letter's own units, onto its ink ("source-atop") or out of it ("destination-out").
function inside(i, draw, mode = "source-atop") {
  ctx.save(); ctx.setTransform(k, 0, 0, k, X[i] * k, 98 * k); ctx.globalCompositeOperation = mode; draw(); ctx.restore();
}
const OUT = "destination-out";
// char: the ink burns away from the feet up, holds as a coal line, then heals
const noise = Array.from({ length: 64 }, (_, i) => Math.sin(i * 1.7) * .5 + Math.sin(i * 3.1 + 2) * .3 + Math.sin(i * 7.3) * .2);
function charred(t) {
  L.forEach((_, i) => {
    const p = smooth((t - i * .07) / 1.1) * .54; if (p <= 0) return;
    const line = (off) => { ctx.beginPath(); ctx.moveTo(-10, 310);
      for (let n = 0; n <= 32; n++) ctx.lineTo(-10 + n * 7.4, 310 - p * 420 + (noise[(n + i * 9) % 64] * 13 + Math.sin(n * 1.9 + t * 2.2 + i) * 3) * Math.min(1, p * 5) + off);
      ctx.lineTo(230, 310); ctx.closePath(); };
    inside(i, () => {
      ctx.globalAlpha = actT;
      ctx.fillStyle = "#6d1f0b"; line(-13); ctx.fill();
      ctx.fillStyle = "#e2601c"; line(-6); ctx.fill();
      ctx.fillStyle = "#ffd9a0"; line(-1.5); ctx.fill();
      ctx.globalCompositeOperation = OUT; line(1.5); ctx.fill();
    });
  });
}
// semicentric: half circles leave the middle of the name and sweep out through it
function rings(t) {
  const mid = X[2] + 300, gap = 74;
  L.forEach((_, i) => inside(i, () => {
    ctx.globalAlpha = actT;
    const reach = smooth(t / 1.3) * span * .7;
    for (let r = (t * 46) % gap; r < reach; r += gap) { ctx.lineWidth = 15; ctx.beginPath(); ctx.arc(mid - X[i], 196, r, Math.PI, 0); ctx.stroke(); }
  }, OUT));
}
// photos: one shutter curtain crosses the whole name
function shutter(t) {
  const p = t / .62; if (p > 1.2) return;
  const x = -260 + p * (span + 300);
  L.forEach((_, i) => inside(i, () => ctx.fillRect(x - X[i], -100, 240, 400), OUT));
}
const ACTS = { char: charred, semi: rings, shutter };

function tick(now) {
  raf = 0; const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
  let busy = false;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
  // While anything moves the canvas owns the ink; at rest it is plain SVG.
  ink = getComputedStyle(svg).color;
  L.forEach((_, i) => inside(i, () => { ctx.fillStyle = ink; ctx.fill(shapes[i], "evenodd"); }, "source-over"));
  L.forEach((l, i) => {
    if (l.on) { l.heat += (l.want - l.heat) * (1 - Math.exp(-dt * 9)); l.light += (1 - l.light) * (1 - Math.exp(-dt * 16)); l.age += dt; busy = true; }
    else if (l.light > .004) { l.light *= Math.exp(-dt * 3.4); l.heat *= Math.exp(-dt * .9); l.age += dt; busy = true; }
    else { l.light = l.heat = l.age = 0; }
    burn(i, now);
  });
  coverOn += (coverWant - coverOn) * (1 - Math.exp(-dt * (coverWant ? 5 : 9)));
  if (cover && coverOn > .004) {
    busy = true; const w = 860, slot = w / 6, h = w * cover.naturalHeight / cover.naturalWidth;
    coverY += dt * 9; const room = Math.max(1, h - 392), y = -98 - room * (.5 + .42 * Math.sin(coverY / 60));
    L.forEach((_, i) => { const a = smooth(coverOn * 2.2 - Math.abs(i - 3) * .3);
      if (a > 0) inside(i, () => { ctx.globalAlpha = a; ctx.drawImage(cover, -i * slot, y, w, h); }); });
  }
  if (act) { act.t += dt; actT += ((act.off ? 0 : 1) - actT) * (1 - Math.exp(-dt * 12)); busy = true;
    if (act.off && actT < .01) act = null; else ACTS[act.name](act.t); }
  svg.style.visibility = busy ? "hidden" : ""; canvas.style.visibility = busy ? "" : "hidden";
  if (busy && !document.hidden) raf = requestAnimationFrame(tick); else last = 0;
}
let coverY = 0;
document.addEventListener("visibilitychange", () => document.hidden || wake());

const under = (x) => { const u = (x - trigger.getBoundingClientRect().left) / trigger.clientWidth * span; return Math.max(0, X.findLastIndex((v) => v - 14 <= u)); };

/* ---------- touching a column moves its blast ---------- */
let chain = 0;
const hot = (want) => { if (chain || bout) return; L.forEach((l, i) => { l.on = want[i] > 0; if (l.on) l.want = want[i]; }); wake(); };
const one = (i, v) => hot(L.map((_, n) => n === i ? v : 0));
// A list has two letters: the first goes off at the top of it, the second joins further down.
const pair = (n, q) => hot(L.map((_, i) => i === n * 2 ? clamp(.26 + q * 1.1) : i === n * 2 + 1 && q > .3 ? clamp(.2 + (q - .3) * 1.15) : 0));
const cool = () => { if (!chain) L.forEach((l) => l.on = false); };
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
trigger.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return;
  const r = trigger.getBoundingClientRect(), i = under(e.clientX);
  one(i, .24 + .76 * clamp((e.clientY - r.top) / r.height));
});
trigger.addEventListener("pointerleave", cool);

/* the companies, the shutter */
const on = (el, enter, leave) => {
  let wait;
  el.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") wait = setTimeout(enter, 90); });
  el.addEventListener("pointerleave", () => { clearTimeout(wait); leave(); });
  el.addEventListener("focus", () => el.matches(":focus-visible") && enter()); el.addEventListener("blur", leave);
};
const play = (name) => () => { if (calm.matches) return; act = { name, t: 0 }; actT = name === "shutter" ? 1 : 0; wake(); };
const stop = () => { if (act) act.off = true; };
for (const a of document.querySelectorAll("#bio a")) {
  if (a.hostname === "ghost.ai") on(a, () => { cool(); L.forEach((l) => l.light = 0); trigger.classList.add("ghost"); }, () => trigger.classList.remove("ghost"));
  if (a.hostname === "char.com") on(a, play("char"), stop);
  if (a.hostname === "semicentric.co") on(a, play("semi"), stop);
}
on($("[data-act=shutter]"), play("shutter"), () => {});

/* the cover, seen through all six letters */
on2($("#music"), () => {
  const img = $("[data-sleeve] img", $("#music")); const src = img?.currentSrc || img?.src || (window.PERIL_TRACK?.art && Peril.base + PERIL_TRACK.art);
  if (!src) return;
  if (cover?.src !== src) { const c = new Image(); c.onload = () => { cover = c; wake(); }; c.src = src; }
  cool(); coverWant = 1; wake();
}, () => { coverWant = 0; wake(); });
function on2(el, enter, leave) {
  el.addEventListener("pointerover", (e) => e.pointerType !== "touch" && e.target.closest("a") && enter());
  el.addEventListener("pointerleave", leave);
  el.addEventListener("focusin", (e) => e.target.matches(":focus-visible") && enter()); el.addEventListener("focusout", leave);
}

/* ---------- wrestle: h and t lock up, t ends on its back ---------- */
on($("#wrestle"), () => {
  if (bout || chain || calm.matches) return; bout = true; cool(); L.forEach((l) => l.light = 0);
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

/* ---------- click the name: a chain reaction, and the text feels each one ---------- */
const words = [];
for (const el of document.querySelectorAll("#bio,.col h2,.col li b,.col li .t,.col li time,#writing li a,#contact li a")) {
  for (const node of [...el.childNodes]) {
    if (node.nodeType === 1 && node.matches("a,#wrestle") && el.id === "bio") { const w = node; w.classList.add("w"); words.push(w); continue; }
    if (node.nodeType !== 3 || !node.data.trim()) continue;
    const bits = node.data.split(/(\s+)/).filter(Boolean).map((s) => {
      if (/^\s+$/.test(s)) return " ";
      const w = document.createElement("span"); w.className = "w"; w.textContent = s; words.push(w); return w;
    });
    node.replaceWith(...bits);
  }
}
words.push(mail, $("#music"));
const GAP = 380; // under three a second
function shock(x, y) {
  if (calm.matches) return;
  const boxes = words.map((w) => w.getBoundingClientRect());
  words.forEach((w, n) => {
    const b = boxes[n], dx = b.x + b.width / 2 - x, dy = b.y + b.height / 2 - y, d = Math.hypot(dx, dy) || 1;
    const push = 15 * Math.exp(-d / 230); if (push < .35) return;
    const ux = dx / d * push, uy = dy / d * push;
    // Out with the front, back past rest with the air rushing in, then still.
    w.animate([{ transform: "none", easing: "cubic-bezier(.1,.8,.2,1)" }, { transform: `translate(${ux}px,${uy}px) rotate(${ux * .5}deg)`, offset: .16, easing: "cubic-bezier(.45,0,.55,1)" },
      { transform: `translate(${-ux * .38}px,${-uy * .38}px) rotate(${-ux * .15}deg)`, offset: .5, easing: "cubic-bezier(.45,0,.4,1)" }, { transform: "none" }],
      { duration: 900, delay: d * .85, composite: "add" });
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function detonate(from) {
  if (chain || bout) return; chain = 1; L.forEach((l) => l.on = false);
  const r = trigger.getBoundingClientRect();
  const fire = (i) => { const l = L[i]; l.on = true; l.heat = calm.matches ? 1 : 0; l.want = 1; l.age = 0;
    shock(r.left + (X[i] + ADV[i] / 2) * r.width / span, r.top + r.height * .5); wake(); };
  const order = [...L.keys()].sort((a, b) => Math.abs(a - from) - Math.abs(b - from) || b - a);
  for (const i of order) { fire(i); await wait(GAP); }
  await wait(900); chain = 0; cool();
}
trigger.addEventListener("click", (e) => {
  detonate(e.detail ? under(e.clientX) : 0);
});
async function pulse(i) { if (chain) return; pair(i, 1); await wait(700); cool(); }

/* ---------- phone: the letter of the part on screen is lit ---------- */
function reading() {
  if (wide.matches || mouse.matches || chain || calm.matches) return;
  const line = innerHeight * .5;
  let i = cols.findLastIndex((c) => c.getBoundingClientRect().top < line);
  if (scrollY + innerHeight > document.documentElement.scrollHeight - 8) i = 2;
  if (i < 0 || scrollY < 8) return cool();
  const c = cols[i].getBoundingClientRect(); pair(i, clamp((line - c.top) / c.height));
}
addEventListener("scroll", reading, { passive: true });

new ResizeObserver(size).observe(trigger); size();
// Arrive with the last of the fire still in the letters; it cools to ink.
if (!calm.matches) Promise.all(FILM.map((f) => f.img.decode().catch(() => {}))).then(() => {
  if (performance.now() > 2500) return;
  L.forEach((l, i) => { l.light = .95 - Math.abs(i - 2.5) * .04; l.heat = 1; }); wake();
});
})();
