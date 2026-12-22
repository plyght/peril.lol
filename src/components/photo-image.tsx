"use client";

import { useEffect, useRef, useState } from "react";
import { AsciiReveal } from "./ascii-reveal";

type Phase = "loading" | "ready" | "revealing" | "revealed" | "error";

export function PhotoImage({
  src,
  alt,
  width,
  height,
  placeholder,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  placeholder: string;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const image = imageRef.current;
    if (!image) return;
    let disposed = false;
    const fail = () => {
      if (!disposed) setPhase("error");
    };
    // The parser starts every original immediately. Only force a full bitmap
    // decode near the viewport, especially on memory-constrained phones.
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || disposed) return;
        observer.disconnect();
        image.decode().then(() => {
          if (!disposed) setPhase("ready");
        }, fail);
      },
      { rootMargin: "400px 0px" },
    );
    image.addEventListener("error", fail);
    if (image.complete && !image.naturalWidth) fail();
    else observer.observe(image);
    return () => {
      disposed = true;
      image.removeEventListener("error", fail);
      observer.disconnect();
    };
  }, [src, attempt]);

  const revealed = phase === "revealed";
  const failed = phase === "error";
  return (
    <div className="relative" style={{ aspectRatio: `${width} / ${height}` }}>
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        inert={failed}
        aria-label={alt || "Open original photo"}
        aria-busy={phase === "loading"}
        className={`photo-container block h-full${revealed ? " photo-container-revealed" : ""}`}
      >
        {/* A native image lets us defer decode() independently of download. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={attempt}
          ref={imageRef}
          src={src}
          alt={alt}
          width={width}
          height={height}
          loading="eager"
          decoding="async"
          className={`photo-img${phase === "revealing" || revealed ? " photo-loaded" : ""}`}
        />
        {!failed && !revealed && (
          <AsciiReveal
            src={placeholder || src}
            ready={phase !== "loading"}
            onRevealStart={() => setPhase("revealing")}
            onComplete={() => setPhase("revealed")}
          />
        )}
      </a>
      {failed && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 serif bg-[var(--color-surface)]">
          <span role="status">Photo unavailable</span>
          <button
            type="button"
            className="underline-link cursor-pointer"
            onClick={() => {
              setPhase("loading");
              setAttempt((n) => n + 1);
            }}
          >
            Try again
          </button>
        </div>
      )}
    </div>
  );
}
