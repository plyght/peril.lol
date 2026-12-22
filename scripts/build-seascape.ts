import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const dir = "public/motion/seascape";
const width = 1728;
const height = 640;
const horizon = 322;
const sun = 608;
let seed = 8103;
const random = () =>
  (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const values = Float32Array.from({ length: 65536 }, random);
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const smooth = (n: number) => n * n * (3 - 2 * n);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function noise(x: number, y: number) {
  const i = Math.floor(x),
    j = Math.floor(y);
  const u = smooth(x - i),
    v = smooth(y - j);
  const n = (i + j * 353) & 65535;
  return mix(
    mix(values[n], values[(n + 1) & 65535], u),
    mix(values[(n + 353) & 65535], values[(n + 354) & 65535], u),
    v,
  );
}
function clouds(x: number, y: number) {
  let total = 0;
  for (let k = 1; k <= 32; k *= 2) total += (noise(x * k, y * k) - 0.5) / k;
  return total;
}
type Color = [number, number, number];
function blend(a: Color, b: Color, t: number): Color {
  t = clamp(t);
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
}
const light: Color = [255, 245, 200];
const ink: Color = [14, 38, 53];
const shore: Color = [28, 62, 75];
const image = Buffer.alloc(width * height * 3);
const gleam = Buffer.alloc(width * (height - horizon) * 4);
for (let x = 0; x < width; x++) {
  const dx = x - sun;
  const east = clamp((x - 1100) / 660);
  const west = clamp((465 - x) / 465);
  const far = horizon - 18 - 65 * east - 45 * west + 42 * clouds(x / 250, 30);
  const mid = horizon + 22 - 130 * east - 120 * west + 38 * clouds(x / 155, 15);
  const near =
    horizon +
    35 -
    205 * west * west -
    105 * east ** 4 +
    29 * clouds(x / 66, 20);
  for (let y = 0; y < height; y++) {
    let color: Color;
    if (y < horizon) {
      const t = y / horizon;
      const d = Math.hypot(dx, y - 221);
      const glow = Math.exp(-d / 365);
      const mist = clouds(x / 250, y / 46 + 1.2);
      color = blend([48, 93, 118], [245, 199, 159], t ** 0.88);
      color = blend(color, [255, 191, 120], glow * 0.97);
      color = blend(color, [255, 230, 171], glow ** 4);
      color = blend(
        color,
        [255, 233, 194],
        smooth(clamp((mist - 0.05) * 2.6)) * (0.5 + 0.2 * t),
      );
      color = blend(
        color,
        [122, 120, 136],
        clamp((-mist - 0.1) * 1.45) * (1 - glow) * 0.61,
      );
      color = blend(color, [255, 251, 212], clamp(44 - d));
      if (y > far)
        color = blend(
          [110, 128, 139],
          [244, 179, 134],
          glow * 1.09 + (y - far) / 250,
        );
      if (y > mid)
        color = blend(
          [61, 95, 110],
          [231, 172, 131],
          glow * 0.9 + (y - mid) / 420,
        );
      if (y > near)
        color = blend(
          ink,
          [106, 129, 135],
          (y - near) / 530 +
            noise((x + y * 0.32) / 13, y / 69) * 0.22 +
            glow * 0.8,
        );
    } else {
      const depth = (y - horizon) / (height - horizon);
      const p = Math.sqrt(depth);
      const wave =
        noise(x / 71 + 8, y / (3 + depth * 2)) * 0.5 +
        noise(x / 20, y / 2.5) * 0.35 +
        random() * 0.15;
      const swell = clouds(x / 134, y / 18);
      const shadow = clamp((horizon - near - depth * 510 + wave * 23) / 24);
      const glint = Math.exp(-Math.abs(dx) / (90 + depth * 330));
      color = blend([117, 158, 160], ink, p + 0.23 * swell);
      color = blend(color, shore, shadow * 0.95);
      color = blend(color, [248, 185, 120], glint * (1.05 - p * 0.58));
      color = blend(color, [185, 210, 196], (wave - 0.49) * 0.86);
      color = blend(color, ink, (0.55 - wave) * 1.62);
      const bright = clamp((wave + glint * 0.42 - 0.89) * 6);
      color = blend(color, light, bright * 0.87);
      const i = ((y - horizon) * width + x) * 4;
      const shine = clamp(
        (noise(x / (12 + depth * 10), y / 2.3) +
          random() * 0.16 +
          glint * 0.44 -
          1.04) *
          5,
      );
      gleam[i] = 255;
      gleam[i + 1] = 246;
      gleam[i + 2] = 206;
      gleam[i + 3] = Math.round(255 * shine);
    }
    const grain = (random() + random() - 1) * 22;
    const offset = (y * width + x) * 3;
    for (let c = 0; c < 3; c++)
      image[offset + c] = Math.round(clamp((color[c] + grain) / 255) * 255);
  }
}
await mkdir(dir, { recursive: true });
await Promise.all([
  sharp(image, { raw: { width, height, channels: 3 } })
    .webp({ quality: 74 })
    .toFile(dir + "/coast.webp"),
  sharp(image, { raw: { width, height, channels: 3 } })
    .resize(1080)
    .webp({ quality: 80 })
    .toFile(dir + "/coast-small.webp"),
  sharp(gleam, { raw: { width, height: height - horizon, channels: 4 } })
    .webp({ quality: 75, alphaQuality: 32 })
    .toFile(dir + "/glints.webp"),
]);
