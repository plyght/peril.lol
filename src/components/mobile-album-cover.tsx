"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useCoverImage } from "@/lib/image-loader";
import { AsciiReveal } from "./ascii-reveal";

// Keep one small, decoded sleeve preview for reloads in this tab. The
// original URL is still used for new artwork and desktop palette sampling.
const sleeveKey = "listenbrainz_mobile_sleeve";

function restoreSleeve(src: string): string | null {
  try {
    const saved = JSON.parse(sessionStorage.getItem(sleeveKey) ?? "null");
    if (
      saved?.src === src &&
      typeof saved.preview === "string" &&
      saved.preview.startsWith("data:image/")
    )
      return saved.preview;
  } catch {
    // The normal network path also works without storage.
  }
  return null;
}

function saveSleeve(src: string, image: HTMLImageElement) {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2,
      side,
      side,
      0,
      0,
      192,
      192,
    );
    sessionStorage.setItem(
      sleeveKey,
      JSON.stringify({ src, preview: canvas.toDataURL("image/webp", 0.92) }),
    );
  } catch {
    // Storage limits or cross-origin restrictions can prevent caching.
  }
}

export function MobileAlbumCover({
  src,
  reserved = false,
  ascii = false,
}: {
  src: string;
  reserved?: boolean;
  ascii?: boolean;
}) {
  const cover = useCoverImage();
  const [preview, setPreview] = useState(() => restoreSleeve(src));
  const sleeve = useRef<HTMLSpanElement>(null);
  const ready = !!cover.image || !!preview;
  const visible = ascii ? cover.visible || !!preview : ready;

  useEffect(() => {
    if (cover.image && !cover.fallback && !preview)
      saveSleeve(src, cover.image);
  }, [cover.image, cover.fallback, preview, src]);

  // Until decode, the sleeve is out of flow. Offset the title once by the
  // final sleeve width and gap, then animate only its transform.
  useLayoutEffect(() => {
    const el = sleeve.current;
    const title = el?.nextElementSibling;
    if (
      reserved ||
      !ready ||
      preview ||
      !el ||
      !title ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const distance =
      title.getBoundingClientRect().left - el.getBoundingClientRect().left;
    const slide = title.animate(
      [
        { transform: `translateX(-${distance}px)` },
        { transform: "translateX(0)" },
      ],
      { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
    return () => slide.cancel();
  }, [ready, preview, reserved]);
  if (!src || cover.failed) return null;

  return (
    <span
      ref={sleeve}
      aria-hidden="true"
      data-sleeve={ready ? "ready" : "loading"}
      data-cached={!!preview || undefined}
      className={`relative block aspect-square min-w-[44px] max-w-[64px] flex-[1_0_44px] overflow-hidden rounded-[calc(100%/6.854)] [corner-shape:squircle] [&>canvas]:rounded-none [&>img]:rounded-[inherit] [&>img]:[corner-shape:inherit] supports-[clip-path:border-box]:overflow-visible supports-[clip-path:border-box]:[clip-path:border-box] outline outline-1 -outline-offset-1 ${(ascii ? cover.revealed || preview : ready) ? "outline-white/10" : "outline-transparent"}`}
    >
      <Image
        key={preview ? "cached" : String(cover.fallback)}
        {...cover.imageProps}
        onError={preview ? () => setPreview(null) : cover.imageProps.onError}
        src={preview ?? src}
        alt=""
        width={64}
        height={64}
        loading="eager"
        unoptimized
        className={`block size-full object-cover ${visible ? "opacity-100" : "opacity-0"}`}
      />
      {ascii && !preview && !cover.revealed && (
        <AsciiReveal
          src={cover.image}
          ready={!!cover.image}
          overscan={1}
          onRevealStart={cover.onRevealStart}
          onComplete={cover.onComplete}
        />
      )}
    </span>
  );
}
