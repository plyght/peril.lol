import { afterEach, expect, spyOn, test, type Mock } from "bun:test";
import {
  fetchListenBrainzTrack,
  listenBrainzProfile,
} from "../src/lib/listenbrainz";

const userApi = `https://api.listenbrainz.org/1${new URL(listenBrainzProfile).pathname}`;
const sampleTrack = {
  track_name: "Test track",
  artist_name: "Test artist",
  release_name: "Test album",
};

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
  expect(fetchMock.mock.calls[0]?.[0]).toBe(`${userApi}/playing-now`);
});

test("uses ListenBrainz's saved cover for the same live track and release", async () => {
  const mapping = {
    caa_id: 456,
    caa_release_mbid: crypto.randomUUID(),
  };
  const archiveKey = `mbid-${mapping.caa_release_mbid}`;
  fetchMock = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(payload(sampleTrack))
    .mockResolvedValueOnce(
      payload(
        {
          ...sampleTrack,
          release_name: "Test single",
          mbid_mapping: { ...mapping, caa_id: 123 },
        },
        { ...sampleTrack, mbid_mapping: mapping },
      ),
    );

  expect(await fetchListenBrainzTrack()).toEqual({
    track: sampleTrack.track_name,
    artist: sampleTrack.artist_name,
    live: true,
    art: `https://archive.org/download/${archiveKey}/${archiveKey}-${mapping.caa_id}_thumb250.jpg`,
  });
  expect(fetchMock.mock.calls[1]?.[0]).toBe(`${userApi}/listens?count=10`);
});

test("keeps showing the live track when its cover lookup fails", async () => {
  fetchMock = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(payload(sampleTrack))
    .mockResolvedValueOnce(new Response(null, { status: 429 }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }));

  expect(await fetchListenBrainzTrack()).toEqual({
    track: sampleTrack.track_name,
    artist: sampleTrack.artist_name,
    live: true,
    art: "",
  });
});

test("finds album art for a live track without a saved cover match", async () => {
  const group = {
    id: crypto.randomUUID(),
    title: sampleTrack.release_name,
    "artist-credit": [{ name: sampleTrack.artist_name }],
  };
  const thumbnail = `https://coverartarchive.org/release/${crypto.randomUUID()}/456-250.jpg`;
  fetchMock = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(payload(sampleTrack))
    .mockResolvedValueOnce(payload(sampleTrack))
    .mockResolvedValueOnce(
      Response.json({
        "release-groups": [
          {
            ...group,
            id: crypto.randomUUID(),
            "artist-credit": [{ name: "Another artist" }],
          },
          group,
        ],
      }),
    )
    .mockResolvedValueOnce(
      Response.json({
        images: [
          { front: false },
          {
            front: true,
            thumbnails: { 250: thumbnail.replace("https:", "http:") },
          },
        ],
      }),
    );

  expect(await fetchListenBrainzTrack()).toEqual({
    track: sampleTrack.track_name,
    artist: sampleTrack.artist_name,
    live: true,
    art: thumbnail,
  });
  expect(
    new URL(String(fetchMock.mock.calls[2]?.[0])).searchParams.get("query"),
  ).toBe(
    `releasegroup:"${sampleTrack.release_name}" AND artist:"${sampleTrack.artist_name}"`,
  );
  expect(fetchMock.mock.calls[3]?.[0]).toBe(
    `https://coverartarchive.org/release-group/${group.id}/`,
  );
});

test("uses the latest saved listen and its cover when there is no live track", async () => {
  const releaseId = crypto.randomUUID();
  fetchMock = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(payload())
    .mockResolvedValueOnce(
      payload({
        track_name: "Last track",
        artist_name: "Artist",
        mbid_mapping: {
          caa_release_mbid: releaseId,
        },
      }),
    );

  expect(await fetchListenBrainzTrack()).toEqual({
    track: "Last track",
    artist: "Artist",
    live: false,
    art: `https://coverartarchive.org/release/${releaseId}/front-250`,
  });
  expect(fetchMock.mock.calls[1]?.[0]).toBe(`${userApi}/listens?count=1`);
});

test("distinguishes a rate limit from an empty live response", async () => {
  fetchMock = spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(null, { status: 429 }),
  );

  await expect(fetchListenBrainzTrack()).rejects.toThrow("HTTP 429");
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("reports a live track before looking up its sleeve", async () => {
  const events: string[] = [];
  fetchMock = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(payload(sampleTrack))
    .mockImplementationOnce(async () => {
      events.push("history");
      return payload({
        ...sampleTrack,
        mbid_mapping: { caa_release_mbid: "release" },
      });
    });
  const result = await fetchListenBrainzTrack(undefined, (track) =>
    events.push(track.track),
  );
  expect(events).toEqual([sampleTrack.track_name, "history"]);
  expect(result?.art).toContain("/release/release/front-250");
});

test("reports the latest saved track before a slow album search", async () => {
  const events: string[] = [];
  fetchMock = spyOn(globalThis, "fetch")
    .mockResolvedValueOnce(payload())
    .mockResolvedValueOnce(payload(sampleTrack))
    .mockImplementationOnce(async () => {
      events.push("search");
      return new Response(null, { status: 503 });
    });
  await fetchListenBrainzTrack(undefined, (track) => events.push(track.track));
  expect(events).toEqual([sampleTrack.track_name, "search"]);
});
