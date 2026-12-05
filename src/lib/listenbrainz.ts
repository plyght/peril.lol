const username = "pliiight";
const userPath = `/user/${encodeURIComponent(username)}`;
const apiUrl = `https://api.listenbrainz.org/1${userPath}`;

export const listenBrainzProfile = `https://listenbrainz.org${userPath}`;

export type ListenBrainzTrack = {
  track: string;
  artist: string;
  live: boolean;
  art: string;
};

type TrackMetadata = {
  track_name?: string;
  artist_name?: string;
  release_name?: string;
  mbid_mapping?: {
    caa_id?: number | null;
    caa_release_mbid?: string | null;
  };
};

function coverFrom(metadata: TrackMetadata) {
  const release = metadata.mbid_mapping?.caa_release_mbid;
  if (!release) return "";

  const id = metadata.mbid_mapping?.caa_id;
  const mbid = encodeURIComponent(release);
  return id
    ? `https://archive.org/download/mbid-${mbid}/mbid-${mbid}-${id}_thumb250.jpg`
    : `https://coverartarchive.org/release/${mbid}/front-250`;
}

async function getListens(
  endpoint: "playing-now" | "listens?count=1" | "listens?count=10",
  signal?: AbortSignal,
) {
  const response = await fetch(`${apiUrl}/${endpoint}`, {
    cache: "no-store",
    signal,
  });
  if (!response.ok) {
    throw new Error(`ListenBrainz returned HTTP ${response.status}`);
  }

  const data: {
    payload?: { listens?: { track_metadata?: TrackMetadata }[] };
  } = await response.json();
  return data.payload?.listens ?? [];
}

function toTrack(
  metadata: TrackMetadata | undefined,
  live: boolean,
): ListenBrainzTrack | null {
  if (!metadata?.track_name || !metadata.artist_name) return null;

  return {
    track: metadata.track_name,
    artist: metadata.artist_name,
    live,
    art: coverFrom(metadata),
  };
}

function searchTerm(value: string) {
  return value.replace(/[\\"]/g, "\\$&");
}

async function withAlbumCover(
  track: ListenBrainzTrack | null,
  album: string | undefined,
  signal?: AbortSignal,
) {
  if (!track || track.art || !album) return track;

  try {
    const timeout = AbortSignal.timeout(4000);
    const lookupSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    const params = new URLSearchParams({
      query: `releasegroup:"${searchTerm(album)}" AND artist:"${searchTerm(track.artist)}"`,
      fmt: "json",
      limit: "10",
    });
    const response = await fetch(
      `https://musicbrainz.org/ws/2/release-group/?${params}`,
      {
        cache: "force-cache",
        headers: { "User-Agent": "peril.lol/1.0 (https://peril.lol)" },
        signal: lookupSignal,
      },
    );
    if (!response.ok) return track;

    const data: {
      "release-groups"?: {
        id: string;
        title: string;
        "artist-credit"?: { name: string; joinphrase?: string }[];
      }[];
    } = await response.json();
    const matches = data["release-groups"]?.filter((group) => {
      const credit = group["artist-credit"]
        ?.map(({ name, joinphrase }) => name + (joinphrase ?? ""))
        .join("");
      return (
        group.title.toLowerCase() === album.toLowerCase() &&
        credit?.toLowerCase() === track.artist.toLowerCase()
      );
    });
    if (matches?.length !== 1) return track;

    const id = encodeURIComponent(matches[0].id);
    const archive = `https://coverartarchive.org/release-group/${id}`;
    const covers = await fetch(`${archive}/`, {
      cache: "force-cache",
      signal: lookupSignal,
    });
    if (!covers.ok) return track;

    const {
      images,
    }: {
      images?: { front?: boolean; thumbnails?: { 250?: string } }[];
    } = await covers.json();
    const front = images?.find((image) => image.front);
    if (front) {
      const thumbnail = new URL(
        front.thumbnails?.[250] ?? `${archive}/front-250`,
      );
      if (thumbnail.protocol === "http:") thumbnail.protocol = "https:";
      if (
        thumbnail.protocol === "https:" &&
        thumbnail.hostname === "coverartarchive.org"
      )
        return { ...track, art: thumbnail.href };
    }
  } catch {
    signal?.throwIfAborted();
  }

  return track;
}

export async function fetchListenBrainzTrack(signal?: AbortSignal) {
  const start = performance.now();
  const [current] = await getListens("playing-now", signal);
  const metadata = current?.track_metadata;
  const live = toTrack(metadata, true);
  if (live && (live.art || !metadata?.release_name)) return live;

  const wait = 1000 - (performance.now() - start);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  signal?.throwIfAborted();

  if (!live) {
    const [latest] = await getListens("listens?count=1", signal);
    const saved = latest?.track_metadata;
    return withAlbumCover(toTrack(saved, false), saved?.release_name, signal);
  }

  try {
    const history = await getListens("listens?count=10", signal);
    for (const { track_metadata: previous } of history) {
      if (
        previous?.track_name === live.track &&
        previous.artist_name === live.artist &&
        previous.release_name === metadata?.release_name
      ) {
        const art = coverFrom(previous);
        if (art) return { ...live, art };
      }
    }
  } catch {
    signal?.throwIfAborted();
  }

  return withAlbumCover(live, metadata?.release_name, signal);
}
