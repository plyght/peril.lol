import { expect, test } from "bun:test";
import { playback } from "../src/lib/playback";

const track = { track: "one", artist: "artist", live: true, art: "" };
const current = playback(
  { phase: "loading", track: null },
  { type: "received", track },
);

test("a sleeve arriving late updates the current track without a fade", () => {
  const updated = { ...track, art: "cover.jpg" };
  expect(playback(current, { type: "received", track: updated })).toEqual({
    phase: "showing",
    track: updated,
  });
});

test("an interrupted fade never clears a returning track", () => {
  const fading = playback(current, { type: "received", track: null });
  expect(fading.phase).toBe("fading");
  expect(playback(fading, { type: "fade-ended" })).toEqual({
    phase: "empty",
    track: null,
  });
  const restored = playback(fading, { type: "received", track });
  expect(playback(restored, { type: "fade-ended" })).toEqual(current);
});

test("only the latest queued track replaces the current one", () => {
  const next = { ...track, track: "two" };
  const latest = { ...track, track: "three" };
  const fading = playback(current, { type: "received", track: next });
  expect(fading.track).toBe(track);
  const queued = playback(fading, { type: "received", track: latest });
  expect(playback(queued, { type: "fade-ended" }).track).toBe(latest);
});

test("a failed refresh keeps the last track without claiming it is live", () => {
  const failed = playback(current, { type: "failed" });
  expect(failed).toEqual({ phase: "error", track: { ...track, live: false } });
  expect(playback(failed, { type: "received", track })).toEqual(current);
});

test("metadata updates do not blank a sleeve while resolving artwork", () => {
  const previous = { ...track, art: "cover.jpg" };
  const state = playback(current, { type: "received", track: previous });
  expect(playback(state, { type: "received", track }).track).toEqual(previous);
  const next = { ...track, track: "two" };
  const fading = playback(state, { type: "received", track: next });
  expect(playback(fading, { type: "fade-ended" }).track).toEqual(next);
});

test("identical refreshes retain the mounted player and its artwork", () => {
  const saved = playback(current, {
    type: "received",
    track: { ...track, art: "sleeve" },
  });
  expect(playback(saved, { type: "received", track })).toBe(saved);
  expect(
    playback(saved, { type: "received", track: { ...track, art: "sleeve" } }),
  ).toBe(saved);
});

test("stopping and restarting the same track keeps its sleeve without fading", () => {
  const song = { ...track, art: "sleeve.jpg" };
  const playing = playback(current, { type: "received", track: song });
  const stopped = playback(playing, {
    type: "received",
    track: { ...track, live: false },
  });
  expect(stopped).toEqual({
    phase: "showing",
    track: { ...song, live: false },
  });
  expect(playback(stopped, { type: "received", track })).toEqual(playing);
});
