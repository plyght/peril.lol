import { expect, test } from "bun:test";
import {
  BLAST,
  DARK,
  END,
  faceAt,
  flightAt,
  LAND,
  lineAt,
  markAt,
  WHITEOUT,
} from "../src/lib/blast";

test("the scenes run in order", () => {
  const cuts = [0, DARK, BLAST, WHITEOUT, LAND, END];
  expect(cuts).toEqual(cuts.toSorted((a, b) => a - b));
});

test("the face snaps closer twice and heats up", () => {
  const before = faceAt(15 / 24);
  const after = faceAt(16 / 24);
  expect(before).toMatchObject({ push: 0, blur: 0, heat: expect.any(Number) });
  expect(after).toMatchObject({ push: 1, blur: 10 });
  expect(after.zoom).toBeGreaterThan(before.zoom * 1.2);
  expect(faceAt(31 / 24)).toMatchObject({ push: 2, blur: 10 });
  expect(faceAt(0)).toMatchObject({ light: 0, heat: 0 });
  expect(faceAt(DARK)).toMatchObject({ light: 1, heat: 1, blur: 0 });
});

test("the line outlasts the face and is gone by the first blast", () => {
  expect(lineAt(0)).toBe(0);
  expect(lineAt(DARK)).toBe(1);
  expect(lineAt(BLAST)).toBe(0);
});

test("the face and line ease in between film frames", () => {
  for (const [sample, start, length] of [
    [(time: number) => faceAt(time).light, 0, 9],
    [lineAt, 4, 6],
  ] as const) {
    const at = (frame: number) => sample((start + frame) / 24);
    expect(at(0)).toBe(0);
    expect(at(0.5)).toBeGreaterThan(0);
    expect(at(0.5)).toBeLessThan(at(1) / 2);
    expect(at(length / 2)).toBeCloseTo(0.5);
    expect(at(length - 0.5)).toBeGreaterThan(1 - 0.5 / length);
    expect(at(length)).toBe(1);
  }
});

test("the mark holds the centre until the page, then lands exactly", () => {
  expect(flightAt(WHITEOUT)).toBe(0);
  expect(flightAt(LAND)).toBe(0);
  expect(flightAt(END)).toBe(1);
});

test("the mark keeps its original bounds when the scrollbar returns", () => {
  const from = { x: 612, y: 342, width: 216, height: 216 };
  const home = { x: 422, y: 250.65625, width: 32, height: 32 };
  expect(markAt(LAND, from, home, 30)).toEqual({ x: 612, y: 342, size: 216 });
  expect(markAt(END, from, home, 30)).toEqual({
    x: 423,
    y: 251.65625,
    size: 30,
  });
});

test("a fractional phone logo follows the current layout through resize", () => {
  const from = { x: 149.34375, y: 378.84375, width: 94.3125, height: 94.3125 };
  const home = { x: 18, y: 160.359375, width: 32, height: 32 };
  const rotated = { ...home, x: 16, y: 85.5 };
  expect(markAt(LAND, from, home, 30).size).toBe(from.width);
  expect(markAt(END, from, rotated, 30)).toEqual({ x: 17, y: 86.5, size: 30 });
});
