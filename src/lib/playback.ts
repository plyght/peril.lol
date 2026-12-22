import type { ListenBrainzTrack } from "./listenbrainz";

type Playback =
  | { phase: "loading" | "empty"; track: null }
  | { phase: "error"; track: ListenBrainzTrack | null }
  | { phase: "showing"; track: ListenBrainzTrack }
  | {
      phase: "fading";
      track: ListenBrainzTrack;
      next: ListenBrainzTrack | null;
    };

type Action =
  | { type: "received"; track: ListenBrainzTrack | null }
  | { type: "failed" }
  | { type: "fade-ended" };

const cacheKey = "listenbrainz_now_playing";
const timeKey = "listenbrainz_now_playing_ts";
const maxAge = 5 * 60_000;

export function readTrack(): ListenBrainzTrack | null {
  try {
    const age = Date.now() - Number(sessionStorage.getItem(timeKey));
    if (age < 0 || age >= maxAge) return null;
    const saved = JSON.parse(sessionStorage.getItem(cacheKey) ?? "null");
    if (
      typeof saved?.track === "string" &&
      typeof saved.artist === "string" &&
      typeof saved.live === "boolean" &&
      typeof saved.art === "string"
    )
      return { ...saved, live: false };
  } catch {
    // Storage is optional, including in private browsing.
  }
  return null;
}

export function saveTrack(track: ListenBrainzTrack | null) {
  try {
    if (track) {
      sessionStorage.setItem(cacheKey, JSON.stringify(track));
      sessionStorage.setItem(timeKey, String(Date.now()));
    } else {
      sessionStorage.removeItem(cacheKey);
      sessionStorage.removeItem(timeKey);
    }
  } catch {
    // A storage failure must not interrupt playback updates.
  }
}

export function withPreviousArt(
  previous: ListenBrainzTrack | null,
  next: ListenBrainzTrack | null,
) {
  if (
    next &&
    !next.art &&
    previous?.art &&
    next.track === previous.track &&
    next.artist === previous.artist
  )
    return { ...next, art: previous.art };
  return next;
}

function display(track: ListenBrainzTrack | null): Playback {
  return track ? { phase: "showing", track } : { phase: "empty", track: null };
}

export function playback(state: Playback, action: Action): Playback {
  if (action.type === "fade-ended")
    return state.phase === "fading" ? display(state.next) : state;
  const { track } = state;
  if (action.type === "failed")
    return { phase: "error", track: track && { ...track, live: false } };

  const next = withPreviousArt(track, action.track);
  if (!track) return display(next);
  if (track.track === next?.track && track.artist === next.artist) {
    if (
      state.phase === "showing" &&
      next.live === track.live &&
      next.art === track.art
    )
      return state;
    return display(next);
  }
  return { phase: "fading", track, next };
}
