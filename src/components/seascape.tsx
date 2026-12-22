import { useEffect, useRef, useState } from "react";
import styles from "./seascape.module.css";

export function Seascape() {
  const scene = useRef<HTMLButtonElement>(null);
  const [paused, setPaused] = useState(true);

  useEffect(() => {
    const element = scene.current;
    if (!element) return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPaused(preference.matches);
    preference.addEventListener("change", sync);
    sync();
    const observer = new IntersectionObserver(([entry]) => {
      element.toggleAttribute("data-visible", entry.isIntersecting);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      preference.removeEventListener("change", sync);
    };
  }, []);

  return (
    <button
      ref={scene}
      type="button"
      aria-label={paused ? "Play seascape" : "Pause seascape"}
      onClick={() => setPaused(!paused)}
      data-paused={paused || undefined}
      className={styles.coast}
    >
      <span className={styles.water} aria-hidden="true" />
      <svg aria-hidden="true" className={styles.boat} viewBox="0 0 120 154">
        <g className={styles.sails}>
          <path fill="#152935" d="M58 3h3v81h-3zM0 80h120L102 99H20z" />
          <path fill="#fff2cf" d="M10 75 35 5h24L35 75zM61 5h24l25 70H85z" />
          <path
            fill="#e3ad6b"
            d="m10 75 24-9L59 5 35 75zM61 5l27 59 22 11H85z"
          />
          <path fill="#d07b43" d="M60 3 78 6 60 9z" />
          <path stroke="#f5d29b" strokeWidth="2.5" d="M0 80h120" />
          <path fill="#7b4634" d="M6 86h108l-4 4H10z" />
        </g>
        <g className={styles.reflection}>
          <path
            d="M10 102h103l-8 4H16zM28 110h70l9 2H21zM8 116h57v2H8zM85 119h22v2H85z"
            fill="#122837"
          />
          <path
            d="M20 121h24l-12 3H17zM81 125h18v2H77zM25 131h17v2H29zM74 137h24l-15 2zm-46 10h14v1H28z"
            fill="#ffe5ba"
          />
        </g>
      </svg>
    </button>
  );
}
