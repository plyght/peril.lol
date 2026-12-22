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
  | { type: "metadata"; track: ListenBrainzTrack }
  | { type: "received"; track: ListenBrainzTrack | null }
  | { type: "failed" }
  | { type: "fade-ended" };

function display(track: ListenBrainzTrack | null): Playback {
  return track ? { phase: "showing", track } : { phase: "empty", track: null };
}

export function playback(state: Playback, action: Action): Playback {
  if (action.type === "fade-ended")
    return state.phase === "fading" ? display(state.next) : state;
  const { track } = state;
  if (action.type === "failed")
    return { phase: "error", track: track && { ...track, live: false } };

  const next = action.track;
  if (!track) return display(next);
  if (track.track === next?.track && track.artist === next.artist) {
    // Keep the current sleeve in place during background artwork refreshes.
    if (action.type === "metadata") return display({ ...next, art: track.art });
    return display(next);
  }
  return { phase: "fading", track, next };
}
