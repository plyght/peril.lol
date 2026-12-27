import { expect, test } from "bun:test";
import {
  BLAST,
  DARK,
  END,
  faceAt,
  flightAt,
  LAND,
  lineAt,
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

test("the mark holds the centre until the page, then lands exactly", () => {
  expect(flightAt(WHITEOUT)).toBe(0);
  expect(flightAt(LAND)).toBe(0);
  expect(flightAt(END)).toBe(1);
});
