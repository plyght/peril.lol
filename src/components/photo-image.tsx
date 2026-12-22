"use client";

import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  X,
} from "@/components/site-icons";
import { useEffect, useRef, useState, type MouseEventHandler } from "react";
import type { Photo } from "@/lib/photos";
import styles from "./photos.module.css";

type Phase = "loading" | "ready" | "error";

const pending = new Set<() => Promise<void>>();
let decoding = false;

function decodeNext() {
  if (decoding) return;
  const next = pending.values().next().value;
  if (!next) return;
  pending.delete(next);
  decoding = true;
  void next().finally(() => {
    decoding = false;
    decodeNext();
  });
}

export function PhotoImage({
  src,
  alt,
  width,
  height,
  preview,
  viewer = false,
  fetchPriority,
  onClick,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  preview?: string;
  viewer?: boolean;
  fetchPriority?: "high" | "low" | "auto";
  onClick?: MouseEventHandler<HTMLAnchorElement>;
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
    let nearby = viewer || typeof IntersectionObserver === "undefined";
    let observer: IntersectionObserver | undefined;
    const decode = async () => {
      observer?.disconnect();
      image.removeEventListener("load", schedule);
      try {
        await image.decode();
        if (!disposed) setPhase("ready");
      } catch {
        fail();
      }
    };
    const schedule = () => {
      if (!nearby || !image.complete || disposed) return;
      if (!image.naturalWidth) return fail();
      if (viewer) {
        void decode();
        return;
      }
      pending.add(decode);
      decodeNext();
    };
    image.addEventListener("error", fail);
    image.addEventListener("load", schedule);
    if (image.complete && !image.naturalWidth) fail();
    else if (nearby) schedule();
    else {
      observer = new IntersectionObserver(
        ([entry]) => {
          nearby = entry.isIntersecting;
          if (nearby) schedule();
          else pending.delete(decode);
        },
        { rootMargin: "96px 0px" },
      );
      observer.observe(image);
    }
    return () => {
      disposed = true;
      pending.delete(decode);
      image.removeEventListener("error", fail);
      image.removeEventListener("load", schedule);
      observer?.disconnect();
    };
  }, [src, attempt, viewer]);

  const failed = phase === "error";
  const image = (
    <>
      {preview && (
        <span
          aria-hidden="true"
          className={styles.miniature}
          data-miniature=""
          style={{ backgroundImage: `url(${preview})` }}
        />
      )}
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
        fetchPriority={viewer || attempt > 0 ? "high" : fetchPriority}
        decoding="async"
        draggable={viewer ? false : undefined}
        aria-busy={viewer ? phase === "loading" : undefined}
        className={
          viewer
            ? styles.original
            : `photo-img${phase === "ready" ? " photo-loaded" : ""}`
        }
      />
    </>
  );
  if (viewer)
    return failed ? (
      <span role="status">Photo unavailable</span>
    ) : (
      <div
        className={styles.fullFrame}
        aria-busy={phase === "loading"}
        style={{
          aspectRatio: `${width} / ${height}`,
          width: `min(100%, ${width}px, ${(100 * width) / height}cqh)`,
        }}
      >
        {image}
      </div>
    );
  return (
    <div className="relative" style={{ aspectRatio: `${width} / ${height}` }}>
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        inert={failed}
        aria-label={alt || "Open original photo"}
        aria-haspopup={onClick ? "dialog" : undefined}
        onClick={onClick}
        aria-busy={phase === "loading"}
        className={`${styles.thumbnail} photo-container block h-full${phase === "ready" ? " photo-container-revealed" : ""}`}
      >
        {image}
      </a>
      {failed && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-[7px] bg-[var(--color-surface)] text-center">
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

type GalleryPhoto = Photo & { alt: string };

export function PhotoGallery({ photos }: { photos: GalleryPhoto[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLAnchorElement>(null);
  const gallery = useRef<HTMLDivElement>(null);
  const touch = useRef<{ clientX: number; clientY: number } | null>(null);
  const [index, setIndex] = useState<number | null>(null);
  const photo = index === null ? null : photos[index];

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("photo");
    if (!requested) return;
    const target = photos.findIndex(
      ({ filename }) =>
        filename.slice(0, filename.lastIndexOf(".")) === requested,
    );
    if (target < 0) return;
    const id = requestAnimationFrame(() => {
      const link =
        gallery.current?.querySelectorAll<HTMLAnchorElement>("a")[target];
      if (!link || !dialog.current?.showModal) return;
      opener.current = link;
      setIndex(target);
    });
    return () => cancelAnimationFrame(id);
  }, [photos]);

  useEffect(() => {
    if (!photo) return;
    if (!dialog.current?.open) dialog.current?.showModal();
    const url = new URL(window.location.href);
    if (url.searchParams.has("photo")) {
      url.searchParams.set(
        "photo",
        photo.filename.slice(0, photo.filename.lastIndexOf(".")),
      );
      history.replaceState(history.state, "", url);
    }
  }, [photo]);

  const move = (step: number) => {
    setIndex((i) =>
      i === null ? null : (i + step + photos.length) % photos.length,
    );
  };

  return (
    <>
      <div className={styles.gallery} ref={gallery}>
        {photos.map((item, i) => {
          const ratio = item.width / item.height;
          return (
            <div
              key={item.filename}
              className={styles.tile}
              style={{
                flexGrow: ratio,
                flexBasis: `calc(var(--row-height) * ${ratio})`,
              }}
            >
              <PhotoImage
                {...item}
                fetchPriority={i < 2 ? "auto" : "low"}
                onClick={(event) => {
                  if (
                    event.button !== 0 ||
                    event.metaKey ||
                    event.ctrlKey ||
                    event.altKey ||
                    event.shiftKey ||
                    !dialog.current?.showModal
                  )
                    return;
                  event.preventDefault();
                  opener.current = event.currentTarget;
                  setIndex(i);
                }}
              />
            </div>
          );
        })}
      </div>
      <dialog
        ref={dialog}
        aria-label="Photo viewer"
        className={styles.viewer}
        onClose={() => {
          const url = new URL(window.location.href);
          if (url.searchParams.has("photo")) {
            url.searchParams.delete("photo");
            history.replaceState(history.state, "", url);
            opener.current?.scrollIntoView({
              block: "center",
              behavior: "instant",
            });
          }
          setIndex(null);
          opener.current?.focus({ preventScroll: true });
        }}
        onKeyDown={(event) => {
          if (event.altKey || event.metaKey || event.ctrlKey) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
        onClick={(event) => {
          if (event.currentTarget === event.target) event.currentTarget.close();
        }}
      >
        {photo && index !== null && (
          <>
            <div
              className={styles.stage}
              onClick={(event) => {
                if (event.currentTarget === event.target)
                  dialog.current?.close();
              }}
              onTouchStart={(event) => {
                touch.current =
                  event.touches.length === 1 ? event.touches[0] : null;
              }}
              onTouchCancel={() => {
                touch.current = null;
              }}
              onTouchEnd={(event) => {
                const start = touch.current;
                touch.current = null;
                if (!start || (window.visualViewport?.scale ?? 1) > 1) return;
                const end = event.changedTouches[0];
                const dx = end.clientX - start.clientX;
                const dy = end.clientY - start.clientY;
                if (Math.abs(dx) > Math.max(44, Math.abs(dy) * 2))
                  move(dx < 0 ? 1 : -1);
              }}
            >
              <PhotoImage key={photo.filename} {...photo} viewer />
            </div>
            <div className={styles.toolbar}>
              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onClick={() => move(-1)}
                  >
                    <ChevronLeft size={16} aria-hidden="true" />
                  </button>
                  <span
                    className={styles.count}
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {index + 1} / {photos.length}
                    <span className="sr-only"> {photo.alt}</span>
                  </span>
                  <button
                    type="button"
                    aria-label="Next photo"
                    onClick={() => move(1)}
                  >
                    <ChevronRight size={16} aria-hidden="true" />
                  </button>
                </>
              )}
              <a
                href={photo.src}
                target="_blank"
                rel="noopener noreferrer"
                title="Open original photo"
                aria-label="Open original photo in a new tab"
              >
                <ArrowUpRight size={16} aria-hidden="true" />
              </a>
              <button
                type="button"
                aria-label="Close viewer"
                onClick={() => dialog.current?.close()}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
