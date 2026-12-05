import { afterEach, expect, spyOn, test, type Mock } from "bun:test";
import { fetchListenBrainzTrack } from "../src/lib/listenbrainz";

let fetchMock: Mock<typeof fetch> | undefined;

afterEach(() => fetchMock?.mockRestore());

function payload(track_metadata?: object) {
  return Response.json({
    payload: { listens: track_metadata ? [{ track_metadata }] : [] },
  });
}

test("shows unmapped live tracks without cover artwork", async () => {
  fetchMock = spyOn(globalThis, "fetch").mockResolvedValueOnce(
    payload({ track_name: "An unreleased track", artist_name: "Local artist" }),
  );

  expect(await fetchListenBrainzTrack()).toEqual({
    track: "An unreleased track",
    artist: "Local artist",
    live: true,
    art: "",
  });
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock.mock.calls[0]?.[0]).toBe(
    "https://api.listenbrainz.org/1/user/pliiight/playing-now",
  );
});

test("uses the latest saved listen and its cover when there is no live track", async () => {
  fetchMock = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(payload())
    .mockResolvedValueOnce(
      payload({
        track_name: "Last track",
        artist_name: "Artist",
        mbid_mapping: {
          caa_release_mbid: "749f2eb1-4420-4e9a-bfbc-d2abd715c342",
        },
      }),
    );

  expect(await fetchListenBrainzTrack()).toEqual({
    track: "Last track",
    artist: "Artist",
    live: false,
    art: "https://coverartarchive.org/release/749f2eb1-4420-4e9a-bfbc-d2abd715c342/front-250",
  });
  expect(fetchMock.mock.calls[1]?.[0]).toBe(
    "https://api.listenbrainz.org/1/user/pliiight/listens?count=1",
  );
});

test("distinguishes a rate limit from an empty live response", async () => {
  fetchMock = spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(null, { status: 429 }),
  );

  await expect(fetchListenBrainzTrack()).rejects.toThrow("HTTP 429");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});
