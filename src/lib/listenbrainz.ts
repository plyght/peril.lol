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
  additional_info?: { origin_url?: string };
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
    payload?: {
      playing_now?: boolean;
      listens?: { track_metadata?: TrackMetadata }[];
    };
  } = await response.json();
  return {
    listens:
      endpoint === "playing-now" && data.payload?.playing_now === false
        ? []
        : (data.payload?.listens ?? []),
    retryAfter:
      response.headers.get("X-RateLimit-Remaining") === "0"
        ? Number(response.headers.get("X-RateLimit-Reset-In")) || 1
        : 0,
  };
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

function appleSong(metadata?: TrackMetadata) {
  const origin = metadata?.additional_info?.origin_url;
  if (!origin) return;
  try {
    const url = new URL(origin);
    if (url.origin !== "https://music.apple.com") return;
    const [, country, type, ...parts] = url.pathname.split("/");
    if (!country || !/^[a-z]{2}$/.test(country)) return;
    const id =
      type === "song"
        ? parts.filter(Boolean).at(-1)
        : type === "album"
          ? url.searchParams.get("i")
          : null;
    if (id && /^[1-9]\d{0,15}$/.test(id)) return { id, country };
  } catch {
    return;
  }
}

async function appleCover(
  song: { id: string; country: string },
  signal: AbortSignal,
) {
  try {
    const response = await fetch(
      `https://itunes.apple.com/lookup?${new URLSearchParams(song)}`,
      {
        signal: AbortSignal.any([signal, AbortSignal.timeout(1800)]),
        cache: "force-cache",
        credentials: "omit",
        referrerPolicy: "no-referrer",
      },
    );
    if (!response.ok) return;
    const data: {
      results?: { kind: string; trackId: number; artworkUrl100?: string }[];
    } = await response.json();
    const art = data.results?.find(
      (item) => item.kind === "song" && String(item.trackId) === song.id,
    )?.artworkUrl100;
    if (!art) return;
    const url = new URL(art);
    if (url.protocol === "https:" && url.hostname.endsWith(".mzstatic.com"))
      return url.href;
  } catch {
    signal.throwIfAborted();
  }
}

async function withAlbumCover(
  track: ListenBrainzTrack | null,
  metadata: TrackMetadata | undefined,
  signal?: AbortSignal,
) {
  if (!track || track.art) return track;
  const album = metadata?.release_name;
  const song = appleSong(metadata);
  if (!album && !song) return track;

  try {
    const timeout = AbortSignal.timeout(4000);
    const lookupSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
    if (song) {
      const art = await appleCover(song, lookupSignal);
      lookupSignal.throwIfAborted();
      if (art) return { ...track, art };
    }
    if (!album) return track;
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

export async function fetchListenBrainzTrack(
  signal?: AbortSignal,
  onMetadata?: (track: ListenBrainzTrack) => void,
) {
  const {
    listens: [current],
    retryAfter,
  } = await getListens("playing-now", signal);
  signal?.throwIfAborted();
  const metadata = current?.track_metadata;
  const live = toTrack(metadata, true);
  if (live && (live.art || (!metadata?.release_name && !appleSong(metadata))))
    return live;
  if (live) onMetadata?.(live);

  // ListenBrainz exposes its remaining quota to browsers. Wait only when
  // the first request exhausted it, never on the common two-request path.
  if (retryAfter > 0) {
    await new Promise((resolve) => setTimeout(resolve, retryAfter * 1000));
    signal?.throwIfAborted();
  }
  if (!live) {
    const {
      listens: [latest],
    } = await getListens("listens?count=1", signal);
    signal?.throwIfAborted();
    const saved = latest?.track_metadata;
    const track = toTrack(saved, false);
    if (track && !track.art && (saved?.release_name || appleSong(saved)))
      onMetadata?.(track);
    return withAlbumCover(track, saved, signal);
  }

  try {
    const { listens: history } = await getListens("listens?count=10", signal);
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

  return withAlbumCover(live, metadata, signal);
}
