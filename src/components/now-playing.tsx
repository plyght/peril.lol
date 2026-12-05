"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { AsciiBars } from "./ascii-bars";

import {
  fetchListenBrainzTrack,
  listenBrainzProfile,
  type ListenBrainzTrack,
} from "@/lib/listenbrainz";

export function NowPlaying() {
  const [track, setTrack] = useState<ListenBrainzTrack | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchTrack() {
      try {
        const result = await fetchListenBrainzTrack(controller.signal);
        if (!controller.signal.aborted) setTrack(result);
      } catch {
        // silently fail
      }
    }

    fetchTrack();
    const interval = setInterval(fetchTrack, 30000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, []);

  if (!track) return null;

  return (
    <a
      href={listenBrainzProfile}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-3"
      style={{ textDecoration: "none" }}
    >
      {track.art && (
        <Image
          src={track.art}
          alt=""
          width={32}
          height={32}
          unoptimized
          className="w-8 h-8 rounded"
          style={{
            border: "1px solid var(--color-border)",
            filter: "grayscale(0.3)",
          }}
        />
      )}
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-2">
          {track.live && <AsciiBars />}
          <span className="text-[12px]" style={{ color: "var(--color-text)" }}>
            {track.track}
          </span>
        </div>
        <span
          className="text-[11px] mono"
          style={{ color: "var(--color-dim)" }}
        >
          {track.artist}
        </span>
      </div>
    </a>
  );
}
