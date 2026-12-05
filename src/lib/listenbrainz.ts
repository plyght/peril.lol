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
  mbid_mapping?: { caa_release_mbid?: string | null };
};

function coverFrom(metadata: TrackMetadata) {
  const release = metadata.mbid_mapping?.caa_release_mbid;
  return release
    ? `https://coverartarchive.org/release/${encodeURIComponent(release)}/front-250`
    : "";
}

async function getTrack(
  endpoint: "playing-now" | "listens?count=1",
  signal?: AbortSignal,
): Promise<ListenBrainzTrack | null> {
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
  const metadata = data.payload?.listens?.[0]?.track_metadata;
  if (!metadata?.track_name || !metadata.artist_name) return null;

  return {
    track: metadata.track_name,
    artist: metadata.artist_name,
    live: endpoint === "playing-now",
    art: coverFrom(metadata),
  };
}

export async function fetchListenBrainzTrack(signal?: AbortSignal) {
  const start = performance.now();
  const live = await getTrack("playing-now", signal);
  if (live) return live;

  const wait = 1000 - (performance.now() - start);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  signal?.throwIfAborted();

  return getTrack("listens?count=1", signal);
}
