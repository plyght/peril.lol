"use client";

import Image from "next/image";
import { useCoverImage } from "@/lib/image-loader";
import { AsciiReveal } from "./ascii-reveal";

export function MobileAlbumCover({ src }: { src: string }) {
  const cover = useCoverImage();
  if (!src || cover.failed) return null;

  return (
    <span
      aria-hidden="true"
      className={`relative block aspect-square min-w-[44px] max-w-[64px] flex-[1_0_44px] overflow-hidden rounded-[calc(100%/6.854)] [corner-shape:squircle] [&>canvas]:rounded-none [&>img]:rounded-[inherit] [&>img]:[corner-shape:inherit] supports-[clip-path:border-box]:overflow-visible supports-[clip-path:border-box]:[clip-path:border-box] outline outline-1 -outline-offset-1 ${cover.revealed ? "outline-white/10" : "outline-transparent"}`}
    >
      <Image
        key={String(cover.fallback)}
        {...cover.imageProps}
        src={src}
        alt=""
        width={64}
        height={64}
        loading="eager"
        unoptimized
        className={`block size-full object-cover ${cover.visible ? "opacity-100" : "opacity-0"}`}
      />
      {!cover.revealed && (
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
