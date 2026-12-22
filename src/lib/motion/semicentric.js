function wing(stamp, side, rear, beat) {
  const root = rear ? 0.08 : -0.07;
  const sweep = (rear ? 0.9 : 0.25) + beat * 0.09;
  const span = (rear ? 0.64 : 0.87) * (0.81 + 0.19 * beat);
  const length = Math.hypot(sweep, span);
  for (let row = 1; row <= 17; row++) {
    const y = row / 17 - 0.08;
    for (let col = 10; col < 42; col++) {
      const x = (col - 15) / 25 - root;
      const u = (x * sweep + y * span) / (length * length);
      if (u <= 0 || u >= 1) continue;
      const width =
        (rear ? 0.14 : 0.118) * Math.sqrt(Math.sin(u * Math.PI)) * (0.56 + u);
      const v =
        ((x * span - y * sweep) / length + 0.038 * Math.sin(Math.PI * u)) /
        width;
      if (Math.abs(v) >= 1) continue;
      const vein =
        Math.abs(v + 0.35 - u * 0.32) < 0.14 || Math.sin(u * 32 + v * 2) > 0.88;
      const rim = Math.abs(v) > 0.68 || u > 0.85;
      const shade = rim
        ? 0.85
        : vein
          ? 0.53
          : 0.18 + 0.12 * Math.cos(u * 12 + beat);
      stamp(
        col,
        17 + side * row,
        shade,
        (rim ? 0.95 : vein ? 0.76 : 0.52) * Math.min(1, (1 - Math.abs(v)) * 6),
      );
    }
  }
}

export function draw(stamp, time) {
  const phase = time * 0.021 + 1.8 * Math.sin(time * 0.0027);
  for (const side of [-1, 1]) {
    wing(stamp, side, true, Math.sin(phase + 1.25));
    wing(stamp, side, false, Math.sin(phase));
  }
  for (let col = 3; col < 49; col++) {
    const x = (col - 15) / 25;
    const t = Math.max(0, x / 1.34);
    for (let row = 12; row <= 22; row++) {
      const y = (row - 17) / 17;
      const eye = Math.hypot(x + 0.313, Math.abs(y) - 0.085);
      if (eye < 0.118) {
        if (col !== 6 || Math.abs(row - 17) !== 2)
          stamp(col, row, 0.75 + 0.2 * Math.sin(x * 21), 1);
        continue;
      }
      const thorax = Math.hypot(x * 0.68, y);
      if (thorax < 0.158) {
        stamp(col, row, 0.66 + 0.23 * Math.cos(24 * x) + y, 0.98);
        continue;
      }
      if (x < 0.18) continue;
      const edge = 0.093 - t * 0.057 - Math.abs(y);
      if (edge > -0.023) {
        const band = col % 4 === 0;
        stamp(
          col,
          row,
          band ? 0.24 : 0.88,
          (band ? 0.7 : 1) * Math.min(1, (edge + 0.023) * 22),
        );
      }
    }
  }
}
