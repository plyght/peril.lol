"use client";

import { useEffect } from "react";
import {
  BLAST,
  createBlast,
  END,
  FACE,
  FILM,
  GRAIN,
  LAND,
  LINE,
  lineAt,
  markAt,
  WHITEOUT,
} from "@/lib/blast";

// Enough for the grain to stay crisp without filling a 4K screen.
const PIXELS = 2_100_000;

const load = async (src: string) => {
  const image = new Image();
  image.src = src;
  await image.decode();
  return image;
};

export function Blast() {
  useEffect(() => {
    const root = document.documentElement;
    // Absent on other pages, with reduced motion, or if loading took too long.
    if (!root.hasAttribute("data-blast")) return;

    const film = document.createElement("video");
    film.muted = true;
    film.playsInline = true;
    film.preload = "auto";
    film.src = FILM;

    const stage = document.createElement("div");
    stage.className = "blast-stage";
    const canvas = document.createElement("canvas");
    canvas.className = "blast";
    canvas.setAttribute("aria-hidden", "true");
    const line = document.createElement("p");
    line.className = "blast-line";
    line.setAttribute("aria-hidden", "true");
    line.textContent = LINE;
    const mark = document.createElement("div");
    mark.className = "blast-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.dataset.on = "";

    const layout = document.querySelector('[data-design="focus"]');
    let density = 1;
    const resize = () => {
      if (!layout || !stage.isConnected) return;
      const bounds = layout.getBoundingClientRect();
      const top = Math.max(0, bounds.top);
      const available = Math.min(innerHeight, bounds.bottom) - top;
      const width = Math.min(bounds.width, available * 1.5);
      const height = Math.min(
        width * (innerWidth < 768 ? 1 : 9 / 16),
        available * 0.85,
      );
      stage.style.left = `${bounds.left + bounds.width / 2}px`;
      stage.style.top = `${top + available / 2}px`;
      stage.style.width = `${width}px`;
      stage.style.height = `${height}px`;
      density = Math.min(
        devicePixelRatio,
        Math.sqrt(PIXELS / (width * height)),
      );
      const pixelWidth = Math.ceil(width * density);
      const pixelHeight = Math.ceil(height * density);
      if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
      if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    };
    const observer = new ResizeObserver(resize);

    let home: Element | null = null;
    let from: DOMRect | null = null;
    let blast: ReturnType<typeof createBlast> = null;
    let frame = 0;
    let time = 0;
    let stalled = 0;
    let previous: number | null = null;
    const listeners = new AbortController();
    const { signal } = listeners;
    const stop = () => {
      cancelAnimationFrame(frame);
      listeners.abort();
      observer.disconnect();
      stage.remove();
      mark.remove();
      root.removeAttribute("data-landing");
      film.removeAttribute("src");
      film.load();
      blast?.destroy();
    };
    const finish = () => {
      if (signal.aborted) return;
      root.removeAttribute("data-blast");
      stop();
    };
    const land = () => {
      if (!home) return;
      if (!from) {
        from = mark.getBoundingClientRect();
        root.setAttribute("data-landing", "");
        document.body.append(mark);
        stage.remove();
        observer.disconnect();
      }
      // The page is making its own entrance, so its mark may still be moving.
      const { x, y, size } = markAt(
        time,
        from,
        home.getBoundingClientRect(),
        parseFloat(getComputedStyle(home, "::before").width),
      );
      mark.style.inset = `${y}px auto auto ${x}px`;
      mark.style.width = mark.style.height = `${size}px`;
    };
    const tick = (now: number) => {
      const delta = Math.min(now - (previous ?? now), 100) / 1000;
      previous = now;
      // The film keeps time while it runs, and the clock takes over after it.
      const next =
        time >= WHITEOUT || film.ended
          ? Math.max(time, WHITEOUT) + delta
          : film.currentTime;
      stalled = next > time ? 0 : stalled + delta;
      time = next;
      if (stalled > 1 || time >= END) return finish();
      line.style.opacity = `${lineAt(time)}`;
      mark.dataset.on =
        time < BLAST
          ? ""
          : time < WHITEOUT
            ? "blast"
            : time < LAND
              ? "white"
              : "page";
      if (time < LAND) blast?.draw(time, density);
      else land();
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      // Too late: the page is already showing.
      if (!root.hasAttribute("data-blast")) return stop();
      home = document.querySelector("[data-mark]");
      if (!blast || !home || !layout) return finish();
      root.setAttribute("data-blast", "lit");
      stage.append(canvas, line, mark);
      document.body.append(stage);
      observer.observe(layout);
      resize();
      frame = requestAnimationFrame(tick);
    };

    film.addEventListener("playing", start, { signal, once: true });
    film.addEventListener("error", finish, { signal });
    Promise.all([load(FACE), load(GRAIN)])
      .then(([face, grain]) => {
        if (signal.aborted) return;
        blast = createBlast(canvas, film, face, grain);
        if (!blast) return finish();
        return film.play();
      })
      // Browsers that refuse to autoplay go straight to the page.
      .catch(finish);

    for (const type of ["pointerdown", "keydown", "wheel"])
      window.addEventListener(type, finish, { signal, passive: true });
    window.addEventListener("resize", resize, { signal });
    canvas.addEventListener("webglcontextlost", finish, { signal });
    return stop;
  }, []);

  return null;
}
