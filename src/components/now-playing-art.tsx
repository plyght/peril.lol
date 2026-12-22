"use client";

import Image from "next/image";
import { createPortal } from "react-dom";
import { useEffect, useRef, useState, type RefObject } from "react";
import { useCoverImage } from "@/lib/image-loader";
import {
  analyzeImage,
  neutralCover,
  paletteFrom,
  type CoverAnalysis,
  type Palette,
} from "@/lib/palette";

import { AsciiReveal } from "./ascii-reveal";

// How far outside the text and the cover still counts as "on them", and how
// long the pointer has to cross the gap between the two.
const PAD = 16;
const GRACE_MS = 700;

const THEME_VARS: [keyof Palette, string][] = [
  ["bg", "--color-bg"],
  ["surface", "--color-surface"],
  ["border", "--color-border"],
  ["text", "--color-text"],
  ["secondary", "--color-secondary"],
  ["dim", "--color-dim"],
  ["accent", "--color-accent"],
  ["accentWash", "--color-accent-wash"],
];

function isDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function wearPalette(palette: Palette): void {
  const root = document.documentElement;
  for (const [key, prop] of THEME_VARS)
    root.style.setProperty(prop, palette[key]);
  root.classList.add("themed-by-cover");
}

function shedPalette(): void {
  const root = document.documentElement;
  for (const [, prop] of THEME_VARS) root.style.removeProperty(prop);
  root.classList.remove("themed-by-cover");
}

export function useCoverPalette(
  anchor: RefObject<HTMLAnchorElement | null>,
  src: string | undefined,
  track: string | undefined,
) {
  useEffect(() => {
    const player = anchor.current;
    if (src === undefined || !player) return;
    const abort = new AbortController();
    const { signal } = abort;
    let pointer = false;
    let focused = false;
    let analysis: CoverAnalysis | null = null;
    function sync() {
      if (!pointer && !focused) {
        shedPalette();
        return;
      }
      const image =
        player?.querySelector<HTMLImageElement>("[data-sleeve] img");
      if (image?.naturalWidth) analysis ??= analyzeImage(image);
      const record = player?.querySelector<HTMLCanvasElement>(
        "[data-vinyl] canvas",
      );
      const colors =
        analysis ?? (record && analyzeImage(record)) ?? neutralCover;
      wearPalette(paletteFrom(colors, isDark()));
    }
    player.addEventListener(
      "load",
      () => {
        if (pointer || focused) sync();
      },
      { capture: true, signal },
    );
    player.addEventListener(
      "pointerenter",
      (event) => {
        pointer = event.pointerType !== "touch";
        if (pointer) sync();
      },
      { signal },
    );
    const leave = () => {
      if (pointer) {
        pointer = false;
        sync();
      }
    };
    player.addEventListener("pointerleave", leave, { signal });
    player.addEventListener("pointercancel", leave, { signal });
    player.addEventListener(
      "focus",
      () => {
        focused = player.matches(":focus-visible");
        if (focused) sync();
      },
      { signal },
    );
    player.addEventListener(
      "blur",
      () => {
        focused = false;
        sync();
      },
      { signal },
    );
    player.addEventListener(
      "keydown",
      (event) => {
        if (event.key === "Escape") {
          focused = pointer = false;
          sync();
        }
      },
      { signal },
    );
    pointer = matchMedia("(hover: hover)").matches && player.matches(":hover");
    focused = player.matches(":focus-visible");
    if (pointer || focused) sync();
    return () => {
      abort.abort();
      shedPalette();
    };
  }, [anchor, src, track]);
}

interface Point {
  x: number;
  y: number;
}

function inRect(rect: DOMRect, p: Point, pad: number): boolean {
  return (
    p.x >= rect.left - pad &&
    p.x <= rect.right + pad &&
    p.y >= rect.top - pad &&
    p.y <= rect.bottom + pad
  );
}

function cross(o: Point, a: Point, b: Point): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
}

/* Andrew's monotone chain — the hull of the exit point and the cover's corners. */
function hull(points: Point[]): Point[] {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  const build = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (
        out.length >= 2 &&
        cross(out[out.length - 2], out[out.length - 1], p) <= 0
      )
        out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return [...build(pts), ...build([...pts].reverse())];
}

function insideHull(poly: Point[], p: Point): boolean {
  if (poly.length < 3) return false;
  let sign = 0;
  for (let i = 0; i < poly.length; i += 1) {
    const c = cross(poly[i], poly[(i + 1) % poly.length], p);
    if (c === 0) continue;
    const s = c > 0 ? 1 : -1;
    if (sign === 0) sign = s;
    else if (s !== sign) return false;
  }
  return true;
}

export function artPosition(
  rect: Pick<DOMRect, "right" | "top" | "bottom" | "height">,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
  overflowing: boolean,
  belowLeft?: number,
) {
  const margin = viewportWidth * 0.04;
  const beside = rect.right + rect.height * 0.618;
  const fits = !overflowing && beside + width <= viewportWidth - margin;
  const left = belowLeft ?? (fits ? beside : rect.right - width);
  const top =
    belowLeft !== undefined
      ? rect.bottom + 8
      : fits
        ? rect.top
        : rect.bottom + rect.height * 0.382;

  return {
    left: Math.round(
      Math.max(margin, Math.min(left, viewportWidth - width - margin)),
    ),
    top: Math.round(
      Math.max(margin, Math.min(top, viewportHeight - height - margin)),
    ),
  };
}

export function NowPlayingArt({
  src,
  anchorRef,
  originRef,
  hidden,
  overflowing,
  variant = "cover",
  placementRef,
}: {
  src: string;
  anchorRef: RefObject<HTMLAnchorElement | null>;
  originRef: RefObject<HTMLSpanElement | null>;
  hidden: boolean;
  overflowing: boolean;
  variant?: "cover" | "business-card";
  placementRef?: RefObject<HTMLElement | null>;
}) {
  const businessCard = variant === "business-card";
  const containerRef = useRef<HTMLSpanElement>(null);
  const cover = useCoverImage();
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [origin, setOrigin] = useState<{ left: number; top: number } | null>(
    null,
  );
  const analysisRef = useRef<CoverAnalysis | null>(null);
  const colorStartedRef = useRef(false);
  const hoveringRef = useRef(false);
  const pinnedRef = useRef(false);

  /*
    The art is portalled to the body and placed off the track line's own rect,
    since the bio column clips its overflow and the line rides its bottom edge.
    It sits off the right end of the text, its top flush with the text's own top
    so it never rises over the line. A track long enough to run to the fade edge
    leaves no room out there, so then it drops under the text instead, hung off
    the same right edge. Offsets are fractions of the line box, so they hold at
    any type size, and it never lands past the viewport.
  */
  useEffect(() => {
    const el = anchorRef.current;
    if (!el) return;

    const place = () => {
      const placement = placementRef?.current;
      const line = placement ?? originRef.current ?? el;
      const rect = line.getBoundingClientRect();
      setOrigin(
        artPosition(
          rect,
          containerRef.current?.offsetWidth ?? 0,
          containerRef.current?.offsetHeight ?? 0,
          window.innerWidth,
          window.innerHeight,
          overflowing,
          placement ? rect.left : undefined,
        ),
      );
    };

    place();

    /*
      The cover sits diagonally off the end of the text, so a straight line to it
      leaves both. While the pointer is heading that way it stays inside the hull
      of where it left and the cover's own corners — a generous safe area, on a
      grace timer, so a slow or slightly wandering approach still arrives.
    */
    let focused = false;
    let bridge: Point[] | null = null;
    let graceTimer: ReturnType<typeof setTimeout> | null = null;

    const clearGrace = () => {
      if (graceTimer) clearTimeout(graceTimer);
      graceTimer = null;
    };

    const show = () => {
      hoveringRef.current = true;
      setOpen(true);
      if (!businessCard && colorStartedRef.current && analysisRef.current)
        wearPalette(paletteFrom(analysisRef.current, isDark()));
    };

    const hide = () => {
      bridge = null;
      clearGrace();
      if (pinnedRef.current || focused) return;
      hoveringRef.current = false;
      setOpen(false);
      if (!businessCard) shedPalette();
    };

    const enter = () => {
      bridge = null;
      clearGrace();
      place();
      show();
    };

    const move = (event: PointerEvent) => {
      if (!hoveringRef.current || focused) return;
      const p = { x: event.clientX, y: event.clientY };
      const line = (originRef.current ?? el).getBoundingClientRect();
      const cover = containerRef.current?.getBoundingClientRect();

      if (inRect(line, p, PAD) || (cover && inRect(cover, p, PAD))) {
        bridge = null;
        clearGrace();
        return;
      }

      if (!cover) {
        hide();
        return;
      }

      if (!bridge) {
        bridge = hull([
          p,
          { x: cover.left, y: cover.top },
          { x: cover.right, y: cover.top },
          { x: cover.right, y: cover.bottom },
          { x: cover.left, y: cover.bottom },
        ]);
        clearGrace();
        graceTimer = setTimeout(hide, GRACE_MS);
        return;
      }

      if (!insideHull(bridge, p)) hide();
    };

    const focus = () => {
      focused = true;
      enter();
    };
    const blur = () => {
      focused = false;
      hide();
    };
    const pointerEnter = (event: PointerEvent) => {
      if (event.pointerType !== "touch") enter();
    };

    el.addEventListener("pointerenter", pointerEnter);
    el.addEventListener("focus", focus);
    el.addEventListener("blur", blur);
    document.addEventListener("pointermove", move);
    document.addEventListener("pointerleave", hide);
    window.addEventListener("resize", place);
    if (document.activeElement === el) focus();
    else if (el.matches(":hover")) enter();
    const follow = () => {
      if (hoveringRef.current || pinnedRef.current) place();
    };
    if (placementRef)
      window.addEventListener("scroll", follow, { passive: true });
    return () => {
      el.removeEventListener("pointerenter", pointerEnter);
      el.removeEventListener("focus", focus);
      el.removeEventListener("blur", blur);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerleave", hide);
      window.removeEventListener("resize", place);
      if (placementRef) window.removeEventListener("scroll", follow);
      clearGrace();
      if (!businessCard) shedPalette();
    };
  }, [anchorRef, originRef, overflowing, businessCard, placementRef]);

  /* Pinned, the scheme is held so it can be looked at properly. Escape drops it. */
  useEffect(() => {
    pinnedRef.current = pinned;
    if (!pinned && !open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setPinned(false);
      setOpen(false);
      hoveringRef.current = false;
      if (!businessCard) shedPalette();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pinned, open, businessCard]);

  const beginColor = () => {
    colorStartedRef.current = true;
    if (
      !businessCard &&
      !hidden &&
      (hoveringRef.current || pinnedRef.current) &&
      analysisRef.current
    ) {
      wearPalette(paletteFrom(analysisRef.current, isDark()));
    }
  };

  if (!origin) {
    return <span ref={containerRef} className="np-art-probe" aria-hidden />;
  }

  const showing = !!cover.image && (open || pinned) && !hidden;

  return createPortal(
    <span
      ref={containerRef}
      aria-hidden
      onClick={
        src && !businessCard
          ? () => {
              hoveringRef.current = true;
              setPinned((was) => !was);
            }
          : undefined
      }
      className={`np-art${cover.revealed ? " np-art-revealed" : ""}${showing ? " np-art-open" : ""}${pinned ? " np-art-pinned" : ""}${
        src ? "" : " np-art-empty"
      }`}
      style={{
        left: `${origin.left}px`,
        top: `${origin.top}px`,
        ...(businessCard
          ? {
              width: "min(360px, 92vw, calc((100dvh - 8vw) * 7 / 4))",
              height: "auto",
              aspectRatio: "7 / 4",
              borderRadius: 0,
              cursor: "default",
            }
          : {}),
      }}
    >
      {/* Nothing to pull a sleeve from — a plain tile in the page's own colours,
          and the scheme stays where it is. */}
      {!src && <span className="np-art-note serif">♪</span>}
      {src && !cover.failed && (
        <Image
          key={String(cover.fallback)}
          {...cover.imageProps}
          src={src}
          alt=""
          width={businessCard ? 1050 : 300}
          height={businessCard ? 600 : 300}
          loading="eager"
          decoding="async"
          unoptimized
          onLoad={(event) => {
            cover.imageProps.onLoad(event);
            if (!businessCard && !cover.fallback)
              analysisRef.current = analyzeImage(event.currentTarget);
          }}
          className={`np-art-img${cover.visible ? " np-art-img-loaded" : ""}`}
        />
      )}
      {src && !cover.failed && !cover.revealed && (
        <AsciiReveal
          src={cover.image}
          ready={!!cover.image}
          active={showing}
          onColorStart={beginColor}
          onRevealStart={cover.onRevealStart}
          onComplete={() => {
            beginColor();
            cover.onComplete();
          }}
        />
      )}
    </span>,
    document.body,
  );
}
