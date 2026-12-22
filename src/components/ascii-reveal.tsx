"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

function subscribeReveal() {
  return () => {};
}

export function useAsciiReveal() {
  return useSyncExternalStore(
    subscribeReveal,
    () =>
      !!document.querySelector('meta[name="peril-reveal"][content="ascii"]'),
    () => false,
  );
}

const REVEAL_DURATION = 850;

const FINISH_DURATION = 1000;

export const ASCII_ATLAS_GLYPHS = ".:+x0369#X=";

export function asciiFinish(progress: number) {
  const ease = (value: number) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  };
  return {
    color: ease(progress / 0.55),
    background: 1 - ease((progress - 0.16) / 0.74),
    glyphs: 1 - ease((progress - 0.42) / 0.58),
  };
}

// Each cell drops its backing on its own schedule, so the photo dissolves in
// through the grid instead of surfacing as one veiled box.
export function asciiCellBackground(progress: number, scatter: number) {
  const t = Math.max(0, Math.min(1, (progress - 0.16 - scatter * 0.4) / 0.34));
  return 1 - t * t * (3 - 2 * t);
}

// A well-mixed per-cell hash in [0, 1): neighbouring cells get unrelated
// values, so the dissolve reads as noise rather than stripes.
export function asciiScatter(index: number) {
  let h = Math.imul(index + 1, 0x9e3779b1);
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export function asciiGlyph(density: number) {
  const glyphs = ".:+x0369#";
  return glyphs[
    Math.min(
      glyphs.length - 1,
      Math.max(0, Math.floor(density * glyphs.length)),
    )
  ];
}

export function asciiDetail(pixels: Uint8ClampedArray, columns: number) {
  const light = Array.from({ length: pixels.length / 4 }, (_, index) => {
    const offset = index * 4;
    const alpha = pixels[offset + 3] / 255;
    return (
      ((pixels[offset] * 0.2126 +
        pixels[offset + 1] * 0.7152 +
        pixels[offset + 2] * 0.0722) /
        255) *
        alpha +
      1 -
      alpha
    );
  });
  const sorted = [...light].sort((a, b) => a - b);
  const low = sorted[Math.floor(sorted.length * 0.03)] ?? 0;
  const high = sorted[Math.floor(sorted.length * 0.97)] ?? 1;
  const range = Math.max(0.25, high - low);
  const darkBackground = (sorted[Math.floor(sorted.length / 2)] ?? 1) < 0.45;
  return light.map((value, index) => {
    const x = index % columns;
    const left = light[x > 0 ? index - 1 : index];
    const right =
      light[x < columns - 1 ? Math.min(light.length - 1, index + 1) : index];
    const above = light[index >= columns ? index - columns : index];
    const below =
      light[index + columns < light.length ? index + columns : index];
    const edge = Math.min(
      1,
      (Math.hypot(right - left, below - above) * 1.2) / range,
    );
    const normalized = high - low < 0.25 ? value : (value - low) / range;
    const tone = Math.pow(
      Math.max(0, Math.min(1, darkBackground ? normalized : 1 - normalized)),
      1.5,
    );
    return { tone, edge };
  });
}

function asciiCells(pixels: Uint8ClampedArray, columns: number) {
  return asciiDetail(pixels, columns).map(({ tone, edge }, index) => {
    const seed = Math.imul(index + 1, 2654435761) >>> 0;
    const prominence = Math.max(tone * 0.7, edge);
    const density = Math.min(1, tone * 0.9 + edge * 0.15);
    return {
      threshold: ((seed % 1000) / 1000) * (1 - prominence * 0.45),
      offset: seed >>> 8,
      variants: density > 0.65 ? "0369#X" : density > 0.25 ? ":=+x" : ".:",
      final: density < 0.12 ? "." : asciiGlyph(density),
      opacity: 0.07 + prominence * 0.9,
      scatter: asciiScatter(index),
      current: "",
      settled: false,
    };
  });
}

type AsciiRevealProps = {
  src: string | HTMLImageElement | null;
  ready: boolean;
  active?: boolean;
  overscan?: number;
  onComplete: () => void;
  onRevealStart?: () => void;
  onColorStart?: () => void;
};

export function AsciiReveal({
  src,
  ready,
  active = true,
  overscan = 0,
  onComplete,
  onRevealStart,
  onColorStart,
}: AsciiRevealProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backgroundRef = useRef<HTMLCanvasElement>(null);
  const controls = useRef({
    ready,
    active,
    onComplete,
    onRevealStart,
    onColorStart,
  });
  const resume = useRef<(() => void) | null>(null);

  useEffect(() => {
    controls.current = {
      ready,
      active,
      onComplete,
      onRevealStart,
      onColorStart,
    };
    resume.current?.();
  }, [ready, active, onComplete, onRevealStart, onColorStart]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const background = backgroundRef.current;
    if (!canvas || !background) return;

    if (!src) return;

    const context = canvas.getContext("2d");
    const backing = background.getContext("2d");
    let tinted = false;
    const sample = document.createElement("canvas");
    const sampler = sample.getContext("2d", { willReadFrequently: true });
    const atlas = document.createElement("canvas");
    const atlasContext = atlas.getContext("2d");
    const mask = document.createElement("canvas");
    const maskContext = mask.getContext("2d");
    const glyphs = document.createElement("canvas");
    const grid = glyphs.getContext("2d");
    let alpha: ImageData;
    let atlasWidth = 0;
    let atlasHeight = 0;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const revealDuration = REVEAL_DURATION + 50 + Math.random() * 150;
    const preview = typeof src === "string" ? new window.Image() : null;
    const image = typeof src === "string" ? preview! : src;
    let cells: ReturnType<typeof asciiCells> = [];

    let width = 0;
    let height = 0;
    let rows = 0;
    let elapsed = 0;
    let fadeElapsed = 0;
    let previous: number | null = null;
    let frame = 0;
    let visible = false;
    let disposed = false;
    let completed = false;
    let revealStarted = false;
    let colorStarted = false;
    let failed =
      !backing ||
      !context ||
      !sampler ||
      !atlasContext ||
      !maskContext ||
      !grid;
    let columns = 60;
    canvas.style.opacity = "1";
    background.style.background = "var(--color-bg)";
    background.style.opacity = "1";

    const complete = () => {
      if (disposed || completed) return;
      completed = true;
      cancelAnimationFrame(frame);
      frame = 0;
      canvas.style.opacity = "0";
      background.style.opacity = "0";
      controls.current.onComplete();
    };

    // Cache the glyph shapes at integer atlas coordinates. Only cells
    // changing character need rasterizing. Animate opacity in a tiny
    // one-pixel-per-cell mask instead of thousands of canvas calls per frame.
    const style = getComputedStyle(canvas);
    const draw = () => {
      if (!context || !cells.length || !grid || !maskContext || !backing)
        return;
      const fade = fadeElapsed / FINISH_DURATION;
      const finish = asciiFinish(fade);
      if (finish.color > 0 && !colorStarted) {
        colorStarted = true;
        controls.current.onColorStart?.();
      }
      if (finish.background < 1 && !revealStarted) {
        revealStarted = true;
        background.style.background = "transparent";
        controls.current.onRevealStart?.();
      }

      if (!tinted) {
        const color = style.color;
        const progress = elapsed / revealDuration;
        const coverage = 0.025 + Math.pow(progress, 1.35) * 0.975;
        const phase = Math.floor(elapsed / 90);
        for (let i = 0; i < cells.length; i++) {
          const cell = cells[i];
          const age = Math.min(1, Math.max(0, (coverage - cell.threshold) * 5));
          if (age > 0 && !cell.settled) {
            cell.settled = progress >= 0.85 || age >= 0.85;
            const glyph = cell.settled
              ? cell.final
              : cell.variants[(cell.offset + phase) % cell.variants.length];
            if (glyph !== cell.current) {
              const x = (i % columns) * atlasWidth;
              const y = Math.floor(i / columns) * atlasHeight;
              if (cell.current) grid.clearRect(x, y, atlasWidth, atlasHeight);
              grid.drawImage(
                atlas,
                ASCII_ATLAS_GLYPHS.indexOf(glyph) * atlasWidth,
                0,
                atlasWidth,
                atlasHeight,
                x,
                y,
                atlasWidth,
                atlasHeight,
              );
              cell.current = glyph;
            }
          }
          const opacity = cell.opacity * age * age * (3 - 2 * age);
          alpha.data[i * 4 + 3] =
            255 * (opacity + (0.95 - opacity) * finish.color);
        }

        // Tint the mask at grid resolution before scaling to the screen.
        maskContext.putImageData(alpha, 0, 0);
        maskContext.globalCompositeOperation = "source-in";
        maskContext.fillStyle = color;
        maskContext.fillRect(0, 0, columns, rows);
        if (finish.color > 0) {
          maskContext.globalCompositeOperation = "source-atop";
          maskContext.globalAlpha = finish.color;
          maskContext.drawImage(sample, 0, 0);
          maskContext.globalAlpha = 1;
        }
        context.globalCompositeOperation = "copy";
        context.drawImage(glyphs, 0, 0, width, height);
        context.imageSmoothingEnabled = false;
        context.globalCompositeOperation = "source-in";
        context.drawImage(mask, 0, 0, width, height);
        context.imageSmoothingEnabled = true;
        context.globalCompositeOperation = "source-over";
        tinted = finish.color === 1;
      }
      if (finish.glyphs < 1) canvas.style.opacity = String(finish.glyphs);
      if (!finish.background) {
        background.style.opacity = "0";
      } else if (revealStarted) {
        for (let i = 0; i < cells.length; i++) {
          alpha.data[i * 4 + 3] =
            255 * asciiCellBackground(fade, cells[i].scatter);
        }
        backing.putImageData(alpha, 0, 0);
        backing.globalCompositeOperation = "source-in";
        backing.fillStyle =
          style.getPropertyValue("--color-bg").trim() || "#0f0f0f";
        backing.fillRect(0, 0, columns, rows);
      }
    };

    const tick = (now: number) => {
      frame = 0;
      if (disposed || completed) return;
      if (controls.current.ready && (failed || motion.matches)) {
        complete();
        return;
      }
      if (motion.matches) {
        elapsed = revealDuration;
        draw();
        return;
      }
      if (
        !visible ||
        !controls.current.active ||
        document.hidden ||
        !cells.length
      ) {
        previous = null;
        return;
      }
      const delta = previous === null ? 0 : now - previous;
      previous = now;
      elapsed = Math.min(revealDuration, elapsed + delta);
      if (controls.current.ready && elapsed >= revealDuration * 0.8) {
        const finishDelta = Math.min(
          delta,
          Math.max(0, elapsed - revealDuration * 0.8),
        );
        fadeElapsed = Math.min(FINISH_DURATION, fadeElapsed + finishDelta);
      }
      if (fadeElapsed === FINISH_DURATION) {
        complete();
        return;
      }
      draw();
      if (elapsed < revealDuration || controls.current.ready) {
        frame = requestAnimationFrame(tick);
      } else {
        previous = null;
      }
    };

    const wake = () => {
      if (disposed || completed || frame) return;
      previous = null;
      frame = requestAnimationFrame(tick);
    };

    const resize = () => {
      if (
        disposed ||
        failed ||
        !visible ||
        !controls.current.active ||
        !image.naturalWidth
      )
        return;
      const bounds = canvas.getBoundingClientRect();
      if (cells.length && bounds.width === width && bounds.height === height)
        return;
      width = bounds.width;
      height = bounds.height;
      if (!width || !height) return;
      tinted = false;
      const ratio = Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(500000 / (width * height)),
      );
      canvas.width = Math.ceil(width * ratio);
      canvas.height = Math.ceil(height * ratio);
      // Scale to the rounded backing store so every edge pixel is painted.
      context!.setTransform(
        canvas.width / width,
        0,
        0,
        canvas.height / height,
        0,
        0,
      );

      columns = Math.max(32, Math.min(100, Math.round(width / 6)));
      rows = Math.max(
        1,
        Math.min(180, Math.round((height / width) * columns * 0.6)),
      );
      atlasWidth = Math.ceil((width / columns) * ratio);
      atlasHeight = Math.ceil((height / rows) * ratio);
      glyphs.width = columns * atlasWidth;
      glyphs.height = rows * atlasHeight;
      alpha = new ImageData(columns, rows);
      atlas.width = atlasWidth * ASCII_ATLAS_GLYPHS.length;
      atlas.height = atlasHeight;
      atlasContext!.font = `${(height / rows) * 0.95 * ratio}px monospace`;
      atlasContext!.textAlign = "center";
      atlasContext!.textBaseline = "middle";
      atlasContext!.fillStyle = "#fff";
      for (let index = 0; index < ASCII_ATLAS_GLYPHS.length; index++) {
        atlasContext!.fillText(
          ASCII_ATLAS_GLYPHS[index],
          (index + 0.5) * atlasWidth,
          atlasHeight / 2,
        );
      }
      sample.width = columns;
      sample.height = rows;
      mask.width = columns;
      mask.height = rows;
      background.width = columns;
      background.height = rows;
      const scale = Math.max(
        width / image.naturalWidth,
        height / image.naturalHeight,
      );
      const cropWidth = width / scale;
      const cropHeight = height / scale;
      try {
        sampler!.drawImage(
          image,
          (image.naturalWidth - cropWidth) / 2,
          (image.naturalHeight - cropHeight) / 2,
          cropWidth,
          cropHeight,
          0,
          0,
          columns,
          rows,
        );
        const pixels = sampler!.getImageData(0, 0, columns, rows).data;
        cells = asciiCells(pixels, columns);
      } catch {
        failed = true;
      }
      wake();
    };

    const refresh = () => {
      resize();
      wake();
    };
    resume.current = refresh;
    let timeout: number | undefined;
    if (preview && typeof src === "string") {
      const fail = () => {
        failed = true;
        wake();
      };
      timeout = window.setTimeout(fail, 5000);
      preview.onload = () => {
        window.clearTimeout(timeout);
        refresh();
      };
      preview.onerror = fail;
      preview.src = src;
    }
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    });
    const observer = new ResizeObserver(resize);
    const themeObserver = new MutationObserver(wake);
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["style", "class", "data-theme"],
    });
    intersection.observe(canvas);
    observer.observe(canvas);
    motion.addEventListener("change", wake);
    document.addEventListener("visibilitychange", wake);

    wake();

    return () => {
      disposed = true;
      resume.current = null;
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
      intersection.disconnect();
      observer.disconnect();
      themeObserver.disconnect();
      motion.removeEventListener("change", wake);
      document.removeEventListener("visibilitychange", wake);
      if (preview && typeof src === "string") {
        preview.onload = null;
        preview.onerror = null;
      }
      glyphs.width = 0;
      glyphs.height = 0;
      atlas.width = 0;
      atlas.height = 0;
      sample.width = 0;
      sample.height = 0;
      mask.width = 0;
      mask.height = 0;
    };
  }, [src]);

  const layer: React.CSSProperties = {
    position: "absolute",
    zIndex: 2,
    inset: -overscan,
    width: overscan ? `calc(100% + ${overscan * 2}px)` : "100%",
    height: overscan ? `calc(100% + ${overscan * 2}px)` : "100%",
    pointerEvents: "none",
  };

  return (
    <>
      <canvas
        ref={backgroundRef}
        aria-hidden="true"
        style={{ ...layer, background: "var(--color-bg)" }}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ ...layer, color: "var(--color-text)" }}
      />
    </>
  );
}
