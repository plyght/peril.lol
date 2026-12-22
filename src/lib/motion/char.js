const columns = 46;
const rows = 34;
const lines = [
  "##### ### ###### ####",
  "### ##### ######",
  "###### ### #### ###",
];

function paper(stamp) {
  for (let y = 3; y <= 32; y++) {
    for (let x = 2; x <= 40; x++) {
      const grain = Math.sin(x * 127 + y * 23) * 0.08;
      const edge = 38 - x + (30 - y) * 1.5;
      if (x > 38 || y > 30 || edge < 6) {
        if (x > 2 && y > 3)
          stamp(x, y, (y === 32 || x === 40 ? 0.88 : 0.45) + grain, 0.95);
        continue;
      }
      if (x >= 32 && y >= 26) {
        stamp(x, y, edge < 7 ? 0.85 : 0.12, 0.95);
        continue;
      }
      const brace = [4, 3, 3, 2][Math.abs(y - 9)];
      const distance = Math.abs(x - 20);
      if (brace && distance >= brace && distance <= brace + 1) {
        stamp(x, y, 1);
        continue;
      }
      if (y === 3 && (x === 2 || x === 38)) continue;
      const border = x === 2 || x === 38 || y === 30 || y === 3;
      const shadow = Math.exp(-(x - 2) / 5) + Math.exp(-(y - 3) / 3);
      stamp(
        x,
        y,
        border ? 0.75 : 0.13 + shadow * 0.32 + grain,
        border ? 0.88 : 0.68 + shadow * 0.15,
      );
    }
  }
  for (let x = 4; x <= 34; x += 5) {
    stamp(x + 1, 0, 0.72);
    stamp(x + 2, 0, 0.5);
    for (let y = 1; y <= 4; y++) {
      stamp(x, y, 0.96);
      if (y < 3) stamp(x + 3, y, 0.58);
    }
    stamp(x + 1, 4, 0.85);
  }
  for (let y = 16; y <= 26; y += 5) {
    for (let i = 0; i < 3; i++) {
      stamp(5, y + i - 1, 0.56, 0.54);
      stamp(10, y + i - 1, 0.56, 0.54);
      if (i !== 1) {
        stamp(6, y + i - 1, 0.56, 0.54);
        stamp(9, y + i - 1, 0.56, 0.54);
      }
    }
  }
}

function pencil(stamp) {
  for (let y = 0; y < 14; y++) {
    for (let x = 0; x < 5; x++) {
      if (Math.abs(x - 2) > Math.min(y + 1, 13 - y)) continue;
      const shade = [0.8, 0.18, 0.47, 0.74, 1][x];
      const band = y === 2 || y === 10;
      stamp(x, y, band || y === 13 ? 1 : y === 3 || y > 10 ? 0.09 : shade);
    }
  }
}

export function play(stage, margin, duration, finish, ink) {
  const width = Math.min(158, margin * 0.77, stage.clientHeight * 0.36);
  const dx = width / columns;
  const dy = dx * 1.5;
  const pad = document.createElement("div");
  pad.style.cssText = `position:absolute;right:${(margin - width) / 2}px;top:71%;width:${width}px;height:${rows * dy}px;translate:0 -50%;rotate:-6deg`;
  stage.append(pad);

  function layer(x, y, w, h, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = w * 12;
    canvas.height = h * 18;
    canvas.style.cssText = `position:absolute;left:${x * dx}px;top:${y * dy}px;width:${w * dx}px;height:${h * dy}px`;
    draw(ink.bind(null, canvas.getContext("2d")));
    pad.append(canvas);
    return canvas;
  }

  function reveal(canvas, delay, length) {
    canvas.animate(
      { clipPath: ["inset(0 100% 0 0)", "inset(0)"] },
      { delay, duration: length, fill: "backwards" },
    );
  }

  layer(0, 0, columns, rows, paper);
  const frames = [];
  lines.forEach((line, i) => {
    const y = 16 + i * 5;
    const start = 180 + i * 690;
    const note = layer(13, y, line.length, 1, (stamp) => {
      for (let j = 0; j < line.length; j++) {
        if (line[j] !== " ") stamp(j, 0, 0.82 + Math.sin(j * 7 + i) * 0.18);
      }
    });
    const check = layer(6, y - 3, 7, 5, (stamp) => {
      [3, 4, 4, 3, 2, 1, 0].forEach((row, col) => stamp(col, row, 1));
    });
    reveal(note, start, 390);
    reveal(check, start + 520, 140);
    for (let j = 0; j <= line.length; j++) {
      frames.push([
        start + (390 * j) / line.length,
        13 + j,
        y + 0.5 + 0.3 * (j % 2),
        36 + Math.sin(j) * 3,
      ]);
    }
    frames.push(
      [start + 455, 18, y - 2, 28],
      [start + 520, 6, y + 0.5, 35],
      [start + 570, 8, y + 2, 40],
      [start + 660, 13, y - 3, 34],
    );
  });
  frames.push([2220, 15, 23, 28], [2500, 27, 29, 46]);
  const pen = layer(-2.5, -14, 5, 14, pencil);
  pen.style.transformOrigin = "50% 100%";
  pen.animate(
    frames.map(([time, x, y, angle]) => ({
      offset: time / 2500,
      transform: `translate(${x * dx}px,${y * dy}px) rotate(${angle}deg)`,
    })),
    { duration: 2500, fill: "forwards" },
  );
  const appearance = pad.animate(
    [
      { opacity: 0, transform: "translateY(5px) rotate(-2deg)" },
      { offset: 0.08, opacity: 0.78, transform: "none" },
      { offset: 0.84, opacity: 0.78, transform: "none" },
      { opacity: 0, transform: "none" },
    ],
    { duration, fill: "both" },
  );
  appearance.onfinish = finish;
  return () => {
    for (const animation of pad.getAnimations({ subtree: true }))
      animation.cancel();
  };
}
