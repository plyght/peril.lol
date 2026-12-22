export function press(ctx, title) {
  const colors = ["#ed603d", "#e7ab32", "#3fb5a1", "#8caaf3", "#ea8ea3"];
  let seed = 1;
  for (const letter of title) seed = (seed * 31 + letter.codePointAt(0)) >>> 0;
  const pigment = colors[seed % colors.length];
  const tau = 2 * Math.PI;
  function circle(r, fill) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.save();
  ctx.translate(66, 66);
  circle(66, "#09090a");
  circle(64.5, "#46464a");
  circle(63, "#0d0d10");
  ctx.lineWidth = 1.15;
  for (let n = 0; n < 16; n++) {
    ctx.beginPath();
    ctx.arc(0, 0, 60 - n * 2, 0, tau);
    ctx.strokeStyle = n % 5 === 0 ? "#49494d" : "#28282b";
    ctx.stroke();
  }
  const reflection = ctx.createConicGradient(-Math.PI / 3, 0, 0);
  for (const start of [0, 0.5]) {
    reflection.addColorStop(start, "#d9efff00");
    reflection.addColorStop(start + 0.045, "#c2dcff3d");
    reflection.addColorStop(start + 0.059, "#fff9");
    reflection.addColorStop(start + 0.078, "#e6f1ff50");
    reflection.addColorStop(start + 0.13, "#d9efff00");
    reflection.addColorStop(start + 0.27, "#e6f1ff00");
    reflection.addColorStop(start + 0.304, "#fff4");
    reflection.addColorStop(start + 0.33, "#d9efff00");
  }
  circle(62, reflection);
  circle(28, "#29292b");
  circle(27, "#09090c");
  circle(25, pigment);
  ctx.save();
  ctx.clip();
  ctx.rotate(-0.55);
  ctx.fillStyle = "#fff3ce";
  ctx.fillRect(-26, -24, 52, 12);
  ctx.fillRect(-25, -10, 50, 2);
  ctx.fillStyle = "#232127";
  ctx.fillRect(-8, -20, 16, 3);
  ctx.fillRect(-11, 10, 22, 2);
  ctx.fillRect(-8, 14, 16, 1);
  ctx.restore();
  circle(6, "#0002");
  circle(4, "#f7f2d9");
  circle(2.75, "#100f12");
  ctx.restore();
}
