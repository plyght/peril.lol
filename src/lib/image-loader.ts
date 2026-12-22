import { useState } from "react";

// The cover components are keyed by artwork URL. Sample the actual decoded
// image instead of downloading and buffering a second copy for the canvas.
type CoverState =
  | { phase: "loading" | "fallback" | "error" }
  | {
      phase: "ready" | "revealing" | "revealed" | "display-only";
      image: HTMLImageElement;
    };

export function useCoverImage() {
  const [state, setState] = useState<CoverState>({ phase: "loading" });
  const image = "image" in state ? state.image : null;
  const fallback = state.phase === "fallback" || state.phase === "display-only";
  const revealed = state.phase === "revealed" || state.phase === "display-only";
  return {
    image,
    failed: state.phase === "error",
    revealed,
    visible: state.phase === "revealing" || revealed,
    fallback,
    imageProps: {
      crossOrigin: fallback ? undefined : ("anonymous" as const),
      onLoad: (event: React.SyntheticEvent<HTMLImageElement>) => {
        // A non-CORS image can be displayed, but cannot be sampled.
        setState({
          phase: fallback ? "display-only" : "ready",
          image: event.currentTarget,
        });
      },
      onError: () => setState({ phase: fallback ? "error" : "fallback" }),
    },
    onRevealStart: () => {
      if (image) setState({ phase: "revealing", image });
    },
    onComplete: () => {
      if (image) setState({ phase: "revealed", image });
    },
  };
}
