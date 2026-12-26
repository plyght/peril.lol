import { expect, test } from "bun:test";
import {
  agoAt,
  BLAST,
  BURN,
  END,
  FILM_END,
  flashAt,
  SHOTS,
  shotAt,
  WHITEOUT,
} from "../src/lib/blast";

test("only the bomb and the end go white", () => {
  expect(flashAt(BLAST - 0.01)).toBe(0);
  expect(flashAt(BLAST)).toBe(1);
  expect(flashAt(WHITEOUT)).toBe(0);
  expect(flashAt(FILM_END)).toBe(1);
  expect(flashAt(BURN)).toBe(1);
  expect(END).toBeGreaterThan(BURN);
});

test("each era is held for less time than the one before", () => {
  const cuts = SHOTS.slice(0, 5).map((shot) => shot.start);
  const lengths = cuts.slice(1).map((cut, index) => cut - cuts[index]);
  for (let index = 1; index < lengths.length; index++)
    expect(lengths[index]).toBeLessThan(lengths[index - 1]);
});

test("captions count the years from today", () => {
  expect(agoAt(0, 2026)).toBe("1,000,000 years ago");
  expect(agoAt(BLAST, 2026)).toBe("81 years ago");
  expect(agoAt(BLAST, 2045)).toBe("100 years ago");
  expect(shotAt(BURN).name).toBe("Now");
  expect(agoAt(BURN, 2026)).toBe("");
});
