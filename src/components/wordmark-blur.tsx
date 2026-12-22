"use client";

import { useEffect, useState } from "react";

export function WordmarkBlur() {
  const [active, setActive] = useState(false);
  const [band, setBand] = useState(0);
  const [chrome, setChrome] = useState(0);

  useEffect(() => {
    const wordmark = document.querySelector<HTMLElement>(
      "[data-blog-wordmark]",
    );
    if (!wordmark) return;

    // `bottom: 0` on a fixed box lands on the layout viewport, which iOS Safari
    // insets above its floating tab bar. `lvh` still measures the whole screen,
    // so the difference is exactly how far we have to reach to sit under it.
    const probe = document.createElement("div");
    probe.style.cssText =
      "position:absolute;top:0;left:0;width:0;height:100lvh;visibility:hidden;pointer-events:none";
    document.documentElement.appendChild(probe);

    const desktop = window.matchMedia("(min-width: 768px)");
    let intersection: IntersectionObserver | undefined;
    let disposed = false;
    let queued = 0;
    const ctx = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true });

    // ratios are relative to the font size, so they survive every resize step
    const FALLBACK = { top: 0.55, bottom: 0.21, baseline: 0.85 };
    // ascender tips and the dots on the i's reach far above the body of the
    // word, and text passing over those strokes stays perfectly readable — the
    // blur is only worth it once the dense part of the glyphs is behind it.
    const COVERAGE = 0.25;
    let cacheKey = "";
    let ratios = FALLBACK;

    const inkRatios = (style: CSSStyleDeclaration) => {
      const size = parseFloat(style.fontSize);
      const key = `${size}|${style.fontWeight}|${style.fontFamily}`;
      if (key === cacheKey) return ratios;
      if (!ctx || !size) return FALLBACK;

      const text = wordmark.textContent ?? "";
      const scale = Math.min(1, 96 / size);
      const px = size * scale;
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${px}px ${style.fontFamily}`;
      const m = ctx.measureText(text);
      if (!m.actualBoundingBoxAscent || !m.fontBoundingBoxAscent)
        return FALLBACK;

      const w = Math.ceil(m.width);
      const base = Math.ceil(m.actualBoundingBoxAscent) + 1;
      const h = base + Math.ceil(m.actualBoundingBoxDescent) + 1;
      if (w < 1 || h < 1) return FALLBACK;

      const canvas = ctx.canvas;
      canvas.width = w;
      canvas.height = h;
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${px}px ${style.fontFamily}`;
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#fff";
      ctx.fillText(text, 0, base);

      const data = ctx.getImageData(0, 0, w, h).data;
      let row = -1;
      for (let y = 0; y < base && row < 0; y++) {
        let lit = 0;
        for (let x = 0; x < w; x++) if (data[(y * w + x) * 4 + 3] > 24) lit++;
        if (lit / w >= COVERAGE) row = y;
      }
      if (row < 0) return FALLBACK;

      cacheKey = key;
      ratios = {
        top: (base - row) / px,
        bottom: m.actualBoundingBoxDescent / px,
        baseline:
          ((size * scale -
            (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) /
            2 +
            m.fontBoundingBoxAscent) /
          px,
      };
      return ratios;
    };

    const inkBox = (rect: DOMRect, style: CSSStyleDeclaration) => {
      const size = parseFloat(style.fontSize);
      const r = inkRatios(style);
      // the line box is a whole em tall and the glyphs sit centred inside it
      const baseline = rect.top + (rect.height - size) / 2 + r.baseline * size;
      return {
        top: baseline - r.top * size,
        bottom: baseline + r.bottom * size,
      };
    };

    const measure = () => {
      queued = 0;
      intersection?.disconnect();
      // Route changes can detach the wordmark before passive cleanup runs.
      if (!desktop.matches || !wordmark.isConnected) return;
      const viewportH = document.documentElement.clientHeight;
      const wm = wordmark.getBoundingClientRect();
      if (!wm.height) return;
      const ink = inkBox(wm, getComputedStyle(wordmark));
      if (!Number.isFinite(ink.top) || !Number.isFinite(ink.bottom)) return;

      setChrome(
        Math.max(
          0,
          Math.round(probe.getBoundingClientRect().height - viewportH),
        ),
      );
      // the band only has to cover the wordmark — anything taller frosts bare
      // background, which is the whole of what it looked like on small screens.
      setBand(Math.max(0, Math.round(viewportH - ink.top)));

      // Observe the text crossing the dense band of ink. The browser tracks
      // intersections during scroll without a layout read for each link.
      const overlapping = new Set<Element>();
      const observer = new IntersectionObserver(
        (entries) => {
          if (disposed || intersection !== observer) return;
          for (const entry of entries) {
            if (entry.isIntersecting) overlapping.add(entry.target);
            else overlapping.delete(entry.target);
          }
          setActive(overlapping.size > 0);
        },
        {
          rootMargin: `${Math.round(-ink.top)}px 0px ${Math.round(ink.bottom - viewportH)}px 0px`,
        },
      );
      intersection = observer;
      const links = document.querySelectorAll("[data-blog-link]");
      if (!links.length) setActive(false);
      for (const link of links)
        observer.observe(link.firstElementChild ?? link);
    };

    const schedule = () => {
      if (!disposed && !queued) queued = requestAnimationFrame(measure);
    };

    measure();
    document.fonts?.ready.then(() => {
      cacheKey = "";
      schedule();
    });
    desktop.addEventListener("change", schedule);
    window.addEventListener("resize", schedule);
    const ro = new ResizeObserver(schedule);
    ro.observe(wordmark);
    const mo = new MutationObserver(schedule);
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      if (queued) cancelAnimationFrame(queued);
      disposed = true;
      intersection?.disconnect();
      desktop.removeEventListener("change", schedule);
      window.removeEventListener("resize", schedule);
      ro.disconnect();
      mo.disconnect();
      probe.remove();
    };
  }, []);

  return (
    <div
      className={`blog-wordmark-blur${active ? " blog-wordmark-blur-active" : ""}`}
      style={
        {
          "--wordmark-band": `${band}px`,
          "--chrome-inset": `${chrome}px`,
        } as React.CSSProperties
      }
      aria-hidden
    />
  );
}
