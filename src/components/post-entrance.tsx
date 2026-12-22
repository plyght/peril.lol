"use client";

import { useEffect } from "react";

export function PostEntrance() {
  useEffect(() => {
    const article = document.querySelector("article.post-content");
    const fade = article
      ?.getAnimations()
      .find(
        (animation) =>
          animation instanceof CSSAnimation &&
          animation.animationName === "post-fade",
      );
    // Reduced motion or slow hydration may mean there is no fade left.
    if (
      !article ||
      !(fade?.effect instanceof KeyframeEffect) ||
      fade.playState === "finished"
    )
      return;

    const timing = fade.effect.getTiming();
    // CSS stores its timing function on the first keyframe.
    const easing = fade.effect.getKeyframes()[0]?.easing;
    const blurs = new Map<Element, Animation>();
    const observer = new IntersectionObserver((entries) => {
      if (fade.playState !== "running") return;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) {
          blurs.get(target)?.cancel();
          blurs.delete(target);
        } else if (!blurs.has(target)) {
          const blur = target.animate(
            [{ filter: "blur(6px)", easing }, { filter: "none" }],
            timing,
          );
          // A paragraph scrolling into view joins the current frame, even
          // when the reader jumped several screens during startup.
          if (fade.startTime !== null) blur.startTime = fade.startTime;
          else blur.currentTime = fade.currentTime;
          blurs.set(target, blur);
        }
      }
    });
    for (const block of article.children) observer.observe(block);

    const stop = () => {
      observer.disconnect();
      for (const blur of blurs.values()) blur.cancel();
      blurs.clear();
    };
    void fade.finished.then(stop, stop);
    return stop;
  }, []);

  return null;
}
