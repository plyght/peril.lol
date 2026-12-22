const columns = 35;
const rows = 23;

export function draw(stamp, time, index) {
  const phase = time * 0.005 + index * 2;
  const blink = Math.min(1, Math.abs(time - 1130 - index * 118) / 122);
  const lid = 0.045 + 0.14 * blink * blink * (3 - 2 * blink);
  const glance = 0.12 + 0.046 * Math.sin(phase * 0.61);
  for (let row = 0; row < rows; row++) {
    const y = (row - 11) / 11;
    const billow = Math.max(y + 0.14, 0);
    const center = 0.12 * billow * Math.sin(phase - 3 * y) - 0.11 * billow;
    const radius = 0.69 + billow * 0.082;
    const eyeRow = (y + 0.27) / lid;
    for (let col = 0; col < columns; col++) {
      const x = (col - 17) / 16.5 - center;
      const fringe =
        0.73 +
        0.094 * Math.cos(13 * x - phase) +
        0.043 * Math.sin(7 * x + phase);
      const reach = Math.abs(x);
      const dome = Math.hypot(x, Math.min(0, y + 0.23));
      const arm = Math.hypot(
        (reach - 0.67) * 0.8,
        y - 0.21 + 0.14 * Math.sin(phase + 1.35 + x),
      );
      const distance = Math.min(
        Math.max(radius - dome, 0.167 - arm),
        fringe - y,
      );
      if (distance <= 0) continue;
      const eye = Math.hypot((Math.abs(x - glance) - 0.236) / 0.11, eyeRow);
      const gaze = x - 0.12;
      const mouth =
        index === 1
          ? Math.hypot(gaze / 0.086, (y - 0.09) / 0.09)
          : Math.abs(gaze) < 0.13
            ? Math.abs(y - 0.101 + 4 * gaze * gaze) / 0.055
            : 2;
      if (eye < 0.8 || mouth < 1) continue;
      const ripple = Math.cos(13 * x - phase + 0.5 * y);
      const grain = Math.sin(col * 31 + row * 17 + index) * 0.093;
      const shade = 0.58 - 0.29 * x - 0.16 * y + 0.27 * ripple * billow + grain;
      stamp(
        col,
        row,
        distance < 0.047 ? 0.16 : shade,
        Math.min(1, distance * 16, (eye - 0.8) * 2.5) *
          (0.78 + 0.21 * ripple * billow),
      );
    }
  }
}
