import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { analyzePixels } from "../src/lib/palette";
import { descriptions } from "../src/lib/photo-descriptions";

const source = path.resolve("public/photos");
const destination = path.resolve("public/motion/frames");
const crops: Record<string, [number, number]> = {
  "6A1F5DAA-2FA7-4080-9D21-C33AB167CF52": [0.6, 0.62],
  DSCN2637: [0.57, 0.55],
  DSCN2852: [0.49, 0.655],
  IMG_0534: [0.61, 0.48],
  IMG_1383: [0.36, 0.445],
  IMG_1484: [0.38, 0.56],
  IMG_1842: [0.42, 0.63],
  IMG_2370: [0.51, 0.41],
  IMG_2376: [0.49, 0.465],
  IMG_2519: [0.55, 0.46],
  IMG_3564: [0.54, 0.49],
  "classicu 2024-07-07 175641.448": [0.47, 0.6],
};

async function develop(filename: string, index: number) {
  const { name: id } = path.parse(filename);
  const [focus, center] = crops[id] ?? [0.5, 0.5];
  const { data, info } = await sharp(path.join(source, filename))
    .rotate()
    .resize(1512, 560, { fit: "outside" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  function crop(width: number, height: number) {
    const scale = Math.min(info.width / width, info.height / height);
    const w = Math.round(width * scale);
    const h = Math.round(height * scale);
    return sharp(data, { raw: info })
      .extract({
        left: Math.round(
          Math.min(info.width - w, Math.max(0, focus * info.width - w / 2)),
        ),
        top: Math.round(
          Math.min(info.height - h, Math.max(0, center * info.height - h / 2)),
        ),
        width: w,
        height: h,
      })
      .resize(width, height);
  }
  const full = filename + ".webp";
  const [, preview] = await Promise.all([
    crop(1512, 560).webp({ quality: 76 }).toFile(path.join(destination, full)),
    crop(81, 30).webp({ quality: 48 }).toBuffer(),
  ]);
  const pixels = await sharp(preview).ensureAlpha().raw().toBuffer();
  const palette = analyzePixels(new Uint8ClampedArray(pixels));
  const hue =
    palette && !palette.mono ? Math.round(palette.primary.h) % 360 : 208;
  const secondary = palette?.secondary
    ? Math.round(palette.secondary.h) % 360
    : (hue + 24) % 360;
  return {
    id,
    hue,
    secondary,
    src: "/motion/frames/" + encodeURIComponent(full),
    preview: "data:image/webp;base64," + preview.toString("base64"),
    alt: descriptions[filename] ?? `Photo ${index + 1}`,
    focus,
  };
}
await mkdir(destination, { recursive: true });
const photos = (await readdir(source, { withFileTypes: true }))
  .filter(
    (f) =>
      f.isFile() &&
      !f.name.startsWith(".") &&
      /\.(jpe?g|png|webp|avif)$/i.test(f.name),
  )
  .map((f) => f.name)
  .sort(
    (a, b) =>
      Number(b === "IMG_1383.jpeg") - Number(a === "IMG_1383.jpeg") ||
      a.localeCompare(b, "en"),
  );
const frames = [];
for (const photo of photos) frames.push(await develop(photo, frames.length));
await writeFile(
  path.join(destination, "index.json"),
  JSON.stringify(frames) + "\n",
);
