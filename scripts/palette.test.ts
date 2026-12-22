import { expect, test } from "bun:test";
import { analyzePixels, paletteFrom } from "../src/lib/palette";

function sleeve(percent: number) {
  const pixels = new Uint8ClampedArray(400);
  for (let i = 0; i < 100; i++)
    pixels.set(i < percent ? [60, 90, 120, 255] : [48, 48, 48, 255], i * 4);
  return analyzePixels(pixels)!;
}

test("muted artwork retains its hue in both color schemes", () => {
  const art = sleeve(30);
  expect(art.energy).toBeLessThan(0.1);
  expect(art.mono).toBe(false);
  for (const dark of [false, true]) {
    const palette = paletteFrom(art, dark);
    expect(palette.bg).toMatch(/^hsl\(210\.0 [1-9]/);
    expect(palette.accent).toMatch(/^hsl\(210\.0 [1-9]/);
  }
});

test("grayscale and isolated colored pixels keep neutral accents", () => {
  for (const percent of [0, 1]) {
    const art = sleeve(percent);
    expect(art.mono).toBe(true);
    for (const dark of [false, true])
      expect(paletteFrom(art, dark).accent).toContain(" 0% ");
  }
});
