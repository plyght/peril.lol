import { draw as ghost } from "./ghost";
import { play as notepad } from "./char";
import { draw as semicentric } from "./semicentric";

const duration = 3150;
const approachTime = 0.44;
const alphabet = ".,:;i+=%8#@";

function atlas(color) {
  const glyphs = document.createElement("canvas");
  glyphs.width = alphabet.length * 12;
  glyphs.height = 18;
  const ctx = glyphs.getContext("2d");
  ctx.font = "700 17px monospace";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  for (let i = 0; i < alphabet.length; i++) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.35 + i * 0.055;
    ctx.fillRect(i * 12, 0, 12, 18);
    ctx.globalAlpha = 1;
    ctx.fillText(alphabet[i], i * 12 + 6, 9);
  }
  return (cells, col, row, density, opacity = 1) => {
    const glyph = Math.min(
      alphabet.length - 1,
      Math.max(0, Math.floor(density * alphabet.length)),
    );
    cells.globalAlpha = opacity;
    cells.drawImage(glyphs, glyph * 12, 0, 12, 18, col * 12, row * 18, 12, 18);
  };
}

function ghostX(index, size, width, margin, travel) {
  return margin <= 210
    ? (margin - width) / 2
    : size * (0.12 + travel * [0.67, 0.02, 1.39][index]);
}

function path(company, index, size, width, margin, height) {
  const lift = Math.min(height * 0.43, size * 3.1) * (1 - index * 0.14);
  return Array.from({ length: 61 }, (_, i) => {
    const t = i / 60;
    const travel = 1 - (1 - t) ** 2.1;
    const sway = Math.sin(t * 11 + index * 1.7);
    let x, y, angle;
    if (company === "ghost") {
      x = ghostX(index, size, width, margin, travel) + width * sway * 0.105;
      y =
        width * 1.2 -
        travel * (lift + width * 1.2) +
        size * 0.059 * Math.sin(t * 16 + index);
      angle = sway * 9 + 6;
    } else {
      const approach = 1 - Math.max(0, 1 - t / approachTime) ** 3;
      x =
        width * 1.25 -
        approach * (0.75 * width + margin / 2) +
        width * 0.09 * sway;
      y =
        height * (0.08 + 0.22 * approach) -
        width * (0.5 + 0.085 * Math.sin(t * 15));
      angle = -24 + approach * 28 + 3 * sway;
    }
    return {
      transform: `translate3d(${x}px,${y}px,0) rotate(${angle}deg)`,
    };
  });
}

export function play(stage, company, finish) {
  const layout = document.querySelector('[data-design="focus"]');
  const margin = (stage.clientWidth - layout.offsetWidth) / 2;
  const height = stage.clientHeight;
  const ink = atlas(getComputedStyle(stage).color);
  if (company === "char") {
    return {
      stop: notepad(stage, margin, duration, finish, ink),
      leave: () =>
        stage.animate(
          { opacity: [1, 0] },
          { duration: 270, easing: "ease-out", fill: "forwards" },
        ),
    };
  }
  const left = company === "ghost";
  const draw = left ? ghost : semicentric;
  const scale = left && margin > 210 ? [1, 0.61, 0.46] : [1];
  const size = Math.min(
    left ? 168 : 188,
    margin * (scale.length > 1 ? 0.46 : 0.74),
    height * 0.39,
  );
  const exitDuration = duration * (left ? 0.5 : approachTime);
  const group = scale.map((factor, index) => {
    const canvas = document.createElement("canvas");
    const width = size * factor;
    canvas.width = (left ? 35 : 51) * 12;
    canvas.height = (left ? 23 : 35) * 18;
    canvas.style.cssText = `position:absolute;${left ? "left" : "right"}:0;${left ? "bottom" : "top"}:0;width:${width}px;height:${width}px`;
    canvas.style.opacity = String(0.78 - index * 0.068);
    stage.append(canvas);
    const ctx = canvas.getContext("2d");
    const stamp = ink.bind(null, ctx);
    const delay = index * 340;
    const flight = canvas.animate(
      path(company, index, size, width, margin, height),
      { duration, delay, fill: "both" },
    );
    const start = delay + duration - exitDuration;
    const exit = left
      ? {
          translate: [
            "0px",
            `-${ghostX(index, size, width, margin, 1) + width * 1.25}px`,
          ],
        }
      : {
          translate: ["0px 0px", `0px -${height * 0.3 + width * 0.85}px`],
          transform: ["rotate(0deg)", "rotate(58deg)", "rotate(78deg)"],
        };
    const departure = canvas.animate(exit, {
      delay: start,
      duration: exitDuration,
      easing: "ease-in",
      composite: "add",
      fill: "both",
    });
    return { ctx, stamp, delay, flight, departure, start };
  });
  group.at(-1).departure.onfinish = finish;
  let frame;
  function render() {
    for (let index = 0; index < group.length; index++) {
      const { ctx, stamp, delay, flight } = group[index];
      const time = flight.currentTime - delay;
      if (time < 0 || time > duration) continue;
      ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      draw(stamp, time, index);
    }
    if (group.some(({ flight }) => flight.playState === "running"))
      frame = requestAnimationFrame(render);
  }
  frame = requestAnimationFrame(render);
  return {
    leave() {
      for (const { flight, delay, departure, start } of group) {
        if (flight.currentTime < delay) flight.pause();
        if (departure.currentTime < start) departure.currentTime = start;
      }
      return group.at(-1).departure;
    },
    stop() {
      cancelAnimationFrame(frame);
      for (const { flight, departure } of group) {
        flight.cancel();
        departure.cancel();
      }
    },
  };
}
