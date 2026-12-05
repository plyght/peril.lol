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
    .mockResolvedValueOnce(new Response(null, { status: 429 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }));

  expect(await fetchListenBrainzTrack()).toEqual({
    track: "Who Was",
    artist: "Wido",
    live: true,
    art: "",
  });
});

test("finds album art for a live track without a saved cover match", async () => {
  const wolves = {
    track_name: "Wolves",
    artist_name: "Kanye West",
    release_name: "The Life of Pablo",
  };
  const group = {
    id: "8c18657a-6338-490d-a952-897663596b96",
    title: "The Life of Pablo",
    "artist-credit": [{ name: "Kanye West" }],
  };
  fetchMock = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(payload(wolves))
    .mockResolvedValueOnce(payload(wolves))
    .mockResolvedValueOnce(
      Response.json({
        "release-groups": [
          {
            ...group,
            id: "wrong-artist",
            "artist-credit": [{ name: "Pablo" }],
          },
          group,
        ],
      }),
    )
    .mockResolvedValueOnce(Response.json({ images: [{ front: true }] }));

  expect(await fetchListenBrainzTrack()).toEqual({
    track: "Wolves",
    artist: "Kanye West",
    live: true,
    art: "https://coverartarchive.org/release-group/8c18657a-6338-490d-a952-897663596b96/front-250",
  });
  expect(
    new URL(String(fetchMock.mock.calls[2]?.[0])).searchParams.get("query"),
  ).toBe('releasegroup:"The Life of Pablo" AND artist:"Kanye West"');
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
