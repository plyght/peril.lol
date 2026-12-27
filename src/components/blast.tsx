"use client";

import { useEffect } from "react";
import {
  BLAST,
  createBlast,
  END,
  FACE,
  FILM,
  flightAt,
  GRAIN,
  LAND,
  LINE,
  lineAt,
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

    const resize = () => {
      const density = Math.min(
        devicePixelRatio,
        Math.sqrt(PIXELS / (innerWidth * innerHeight)),
      );
      canvas.width = Math.ceil(innerWidth * density);
      canvas.height = Math.ceil(innerHeight * density);
    };
    resize();

    let home: Element | null = null;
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
      canvas.remove();
      line.remove();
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
      if (!root.hasAttribute("data-landing")) {
        root.setAttribute("data-landing", "");
        root.removeAttribute("data-blast");
        canvas.remove();
      }
      // The page is making its own entrance, so its mark may still be moving.
      const to = home.getBoundingClientRect();
      const flown = flightAt(time);
      const x = (to.x + to.width / 2 - innerWidth / 2) * flown;
      const y = (to.y + to.height / 2 - innerHeight / 2) * flown;
      const width = parseFloat(getComputedStyle(home, "::before").width);
      const scale = 1 + (width / mark.clientWidth - 1) * flown;
      mark.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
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
      if (time >= END || stalled > 1) return finish();
      line.style.opacity = `${lineAt(time)}`;
      mark.dataset.on =
        time < BLAST
          ? ""
          : time < WHITEOUT
            ? "blast"
            : time < LAND
              ? "white"
              : "page";
      if (time < LAND) blast?.draw(time);
      else land();
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      // Too late: the page is already showing.
      if (!root.hasAttribute("data-blast")) return stop();
      home = document.querySelector("[data-mark]");
      if (!blast || !home) return finish();
      root.setAttribute("data-blast", "lit");
      document.body.append(canvas, line, mark);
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
