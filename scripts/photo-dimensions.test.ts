import { describe, expect, test } from "bun:test";
import sharp from "sharp";
import { displayDimensions, blurredPreview } from "./photo-dimensions";

describe("displayDimensions", () => {
  test("uses the stored dimensions for an unrotated image", () => {
    expect(displayDimensions({ width: 3968, height: 2232 })).toEqual({
      w: 3968,
      h: 2232,
    });
  });

  test("uses the display dimensions for an EXIF-rotated image", () => {
    expect(
      displayDimensions({
        width: 3968,
        height: 2232,
        autoOrient: { width: 2232, height: 3968 },
      }),
    ).toEqual({ w: 2232, h: 3968 });
  });
});

test("the loading preview is capped at 48 pixels and respects camera rotation", async () => {
  const image = await sharp({
    create: { width: 640, height: 480, channels: 3, background: "#924139" },
  })
    .withMetadata({ orientation: 6 })
    .jpeg()
    .toBuffer();
  const preview = await blurredPreview(image);
  expect(preview).toStartWith("data:image/webp;base64,");
  const metadata = await sharp(
    Buffer.from(preview.split(",")[1], "base64"),
  ).metadata();
  expect(metadata.width).toBe(36);
  expect(metadata.height).toBe(48);
});

test("the loading preview softens sharp edges before it reaches the browser", async () => {
  const pixels = Buffer.alloc(48 * 24);
  for (let i = 0; i < pixels.length; i++) pixels[i] = i % 48 < 24 ? 0 : 255;
  const image = await sharp(pixels, {
    raw: { width: 48, height: 24, channels: 1 },
  })
    .png()
    .toBuffer();
  const preview = await blurredPreview(image);
  const row = await sharp(Buffer.from(preview.split(",")[1], "base64"))
    .greyscale()
    .raw()
    .toBuffer();
  expect(row[22]).toBeGreaterThan(12);
  expect(row[25]).toBeLessThan(243);
  expect(row[0]).toBeLessThan(8);
  expect(row[47]).toBeGreaterThan(247);
});
