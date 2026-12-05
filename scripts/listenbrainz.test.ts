import { afterEach, expect, spyOn, test, type Mock } from "bun:test";
import { fetchListenBrainzTrack } from "../src/lib/listenbrainz";

let fetchMock: Mock<typeof fetch> | undefined;

afterEach(() => fetchMock?.mockRestore());

function payload(...tracks: object[]) {
  return Response.json({
    payload: {
      listens: tracks.map((track_metadata) => ({ track_metadata })),
    },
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

test("uses ListenBrainz's saved cover for the same live track and release", async () => {
  const wido = {
    track_name: "Who Was",
    artist_name: "Wido",
    release_name: "Field Day",
  };
  const mapping = {
    caa_id: 44056516030,
    caa_release_mbid: "a3aa52ea-4f72-4929-a6ba-357a375ab743",
  };
  fetchMock = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(payload(wido))
    .mockResolvedValueOnce(
      payload(
        {
          ...wido,
          release_name: "Who Was - Single",
          mbid_mapping: { ...mapping, caa_id: 123 },
        },
        { ...wido, mbid_mapping: mapping },
      ),
    );

  expect(await fetchListenBrainzTrack()).toEqual({
    track: "Who Was",
    artist: "Wido",
    live: true,
    art: "https://archive.org/download/mbid-a3aa52ea-4f72-4929-a6ba-357a375ab743/mbid-a3aa52ea-4f72-4929-a6ba-357a375ab743-44056516030_thumb250.jpg",
  });
  expect(fetchMock.mock.calls[1]?.[0]).toBe(
    "https://api.listenbrainz.org/1/user/pliiight/listens?count=10",
  );
});

test("keeps showing the live track when its cover lookup fails", async () => {
  fetchMock = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(
      payload({
        track_name: "Who Was",
        artist_name: "Wido",
        release_name: "Field Day",
      }),
    )
    .mockResolvedValueOnce(new Response(null, { status: 429 }));

  expect(await fetchListenBrainzTrack()).toEqual({
    track: "Who Was",
    artist: "Wido",
    live: true,
    art: "",
  });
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
