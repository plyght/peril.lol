"use client";

import { useEffect } from "react";
import {
  agoAt,
  BURN,
  createBlast,
  END,
  FILM,
  FILM_END,
  shotAt,
} from "@/lib/blast";

// The film is 540 lines tall, so a sharper canvas would only sharpen the grain.
const PIXELS = 1_200_000;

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
    const caption = document.createElement("p");
    caption.className = "blast-caption";
    caption.setAttribute("aria-hidden", "true");
    const name = document.createElement("span");
    const ago = document.createElement("span");
    caption.append(name, ago);

    const resize = () => {
      const scale = Math.min(1, Math.sqrt(PIXELS / (innerWidth * innerHeight)));
      canvas.width = Math.ceil(innerWidth * scale);
      canvas.height = Math.ceil(innerHeight * scale);
    };
    resize();

    let blast: ReturnType<typeof createBlast> = null;
    let frame = 0;
    let time = 0;
    let stalled = 0;
    let previous: number | null = null;
    const year = new Date().getFullYear();
    const listeners = new AbortController();
    const { signal } = listeners;
    const stop = () => {
      cancelAnimationFrame(frame);
      listeners.abort();
      canvas.remove();
      caption.remove();
      film.removeAttribute("src");
      film.load();
      blast?.destroy();
    };
    const finish = () => {
      if (signal.aborted) return;
      root.removeAttribute("data-blast");
      stop();
    };
    const tick = (now: number) => {
      const delta = Math.min(now - (previous ?? now), 100) / 1000;
      previous = now;
      // The film keeps time while it runs, and the clock takes over after it.
      const next =
        time >= FILM_END || film.ended
          ? Math.max(time, FILM_END) + delta
          : film.currentTime;
      stalled = next > time ? 0 : stalled + delta;
      time = next;
      if (time >= END || stalled > 1) return finish();
      if (time >= BURN) {
        root.removeAttribute("data-blast");
        canvas.style.pointerEvents = "none";
      }
      name.textContent = shotAt(time).name;
      ago.textContent = agoAt(time, year);
      caption.toggleAttribute("data-now", name.textContent === "Now");
      caption.hidden = time >= BURN;
      blast?.draw(time);
      frame = requestAnimationFrame(tick);
    };
    const start = () => {
      // Too late: the page is already showing.
      if (!root.hasAttribute("data-blast")) return stop();
      blast = createBlast(canvas, film);
      if (!blast) return finish();
      root.setAttribute("data-blast", "lit");
      document.body.append(canvas, caption);
      frame = requestAnimationFrame(tick);
    };

    film.addEventListener("playing", start, { signal, once: true });
    film.addEventListener("error", finish, { signal });
    // Browsers that refuse to autoplay go straight to the page.
    film.play().catch(finish);

    for (const type of ["pointerdown", "keydown", "wheel"])
      window.addEventListener(type, finish, { signal, passive: true });
    window.addEventListener("resize", resize, { signal });
    canvas.addEventListener("webglcontextlost", finish, { signal });
    return stop;
  }, []);

  return null;
}
