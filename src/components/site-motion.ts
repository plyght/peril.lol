import { useEffect, useRef } from "react";

export const defaultScene = "darkroom";

export function useSiteMotion(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const stage = ref.current;
    if (!enabled || !stage) return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    void import("@/lib/motion/darkroom")
      .then(({ mount }) => {
        if (!cancelled) dispose = mount(stage);
      })
      .catch(() => {
        if (!cancelled) stage.dataset.scene = "off";
      });
    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [enabled]);
  return ref;
}
