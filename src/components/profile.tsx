"use client";

import styles from "./site.module.css";
import bio from "./bio.module.css";
import { mount as mountBioScenes } from "@/lib/motion/bio-scenes";
import { preconnect } from "react-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Check, Copy, ArrowUpRight } from "./site-icons";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useReducer,
  useState,
} from "react";
import {
  playback,
  readTrack,
  saveTrack,
  withPreviousArt,
} from "@/lib/playback";
import { press } from "@/lib/motion/turntable";
import { useCoverPalette } from "@/components/now-playing-art";
import { SemicentricCard } from "@/components/semicentric-card";
import { useAsciiReveal } from "./ascii-reveal";
import { MobileAlbumCover } from "@/components/mobile-album-cover";
import {
  fetchListenBrainzTrack,
  listenBrainzProfile,
  type ListenBrainzTrack,
} from "@/lib/listenbrainz";

// Webring arrows are hidden for now. Markup below is kept intact — flip this to
// true to bring them back.
const SHOW_WEBRING: boolean = false;

function IdentityMark() {
  // Unicorn advances its clock by 60/fps on every rendered frame. Asking
  // for 120 on a 60 Hz screen would play the animation at half speed.
  // The decorative scene is optional when its CDN is unavailable.
  return <span data-mark="" aria-hidden="true" className={styles.mark} />;
}

function Vinyl({ title }: { title: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const vinyl = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext("2d");
    if (ctx) press(ctx, title);
  }, [title]);

  useEffect(() => {
    const element = vinyl.current;
    if (!element) return;
    let inView = false;
    const sync = () =>
      element.toggleAttribute("data-visible", inView && !document.hidden);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      sync();
    });
    observer.observe(element);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <span aria-hidden="true" data-vinyl="" className={styles.vinyl} ref={vinyl}>
      <span>
        <canvas ref={canvas} width={132} height={132} />
        <i />
      </span>
    </span>
  );
}

function SongLine({ children }: { children: React.ReactNode }) {
  const textRef = useRef<HTMLSpanElement>(null);
  const containerRef = useRef<HTMLSpanElement>(null);
  const [needsMarquee, setNeedsMarquee] = useState(false);
  useEffect(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!container || !text) return;
    // Observe just one copy, excluding the duplicate and gap used by the
    // looping marquee. Font swaps and resizes no longer need timed rechecks.

    const measure = () =>
      setNeedsMarquee(text.offsetWidth > container.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(text);
    return () => observer.disconnect();
  }, []);

  return (
    <span
      className={styles.clip}
      ref={containerRef}
      data-overflow={needsMarquee}
    >
      <span className={styles.loop}>
        <span ref={textRef}>{children}</span>
        {needsMarquee && <span aria-hidden="true">{children}</span>}
      </span>
    </span>
  );
}

function Music() {
  preconnect("https://api.listenbrainz.org", { crossOrigin: "anonymous" });
  const ascii = useAsciiReveal();
  const anchor = useRef<HTMLAnchorElement>(null);
  const [player, dispatch] = useReducer(playback, {
    phase: "loading",
    track: null,
  });
  const displayedTrack = player.track;
  const isFading = player.phase === "fading";
  useCoverPalette(anchor, displayedTrack?.art, displayedTrack?.track);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    // Restore exactly what was visible, then revalidate without clearing it.
    let previous = readTrack();
    if (previous) dispatch({ type: "received", track: previous });

    const receive = (track: ListenBrainzTrack | null) => {
      if (signal.aborted) return;
      previous = withPreviousArt(previous, track);
      saveTrack(previous);
      dispatch({ type: "received", track: previous });
    };

    let inFlight = false;
    let checked = 0;
    async function refresh() {
      if (inFlight || document.hidden) return;
      inFlight = true;
      checked = Date.now();
      const request = new AbortController();
      const cancel = () => request.abort();
      const timeout = setTimeout(cancel, 15000);
      signal.addEventListener("abort", cancel, { once: true });
      try {
        const track = await fetchListenBrainzTrack(request.signal, receive);
        receive(track);
      } catch {
        if (!signal.aborted) dispatch({ type: "failed" });
      } finally {
        clearTimeout(timeout);
        signal.removeEventListener("abort", cancel);
        inFlight = false;
      }
    }
    const resume = () => {
      if (Date.now() - checked >= 30000) void refresh();
    };
    document.addEventListener("visibilitychange", resume, { signal });
    void refresh();
    const interval = setInterval(refresh, 30000);
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!isFading) return;
    const timer = setTimeout(() => dispatch({ type: "fade-ended" }), 450);
    return () => clearTimeout(timer);
  }, [isFading]);

  return (
    <a
      aria-hidden={player.phase === "loading"}
      tabIndex={player.phase === "loading" ? -1 : undefined}
      ref={anchor}
      data-turntable={displayedTrack ? "" : undefined}
      data-playing={
        (player.phase === "showing" && displayedTrack?.live) || undefined
      }
      target="_blank"
      href={listenBrainzProfile}
      rel="noopener noreferrer"
      className={`page-enter reveal-d1 mobile-player ${styles.music} ${isFading ? "now-playing-fading" : ""}`}
    >
      {displayedTrack ? (
        <>
          <Vinyl title={displayedTrack.track + " · " + displayedTrack.artist} />
          <MobileAlbumCover
            reserved
            ascii={ascii}
            key={displayedTrack.art}
            src={displayedTrack.art}
          />
          <span className={styles.song}>
            <SongLine>
              {displayedTrack.track}
              <span> · {displayedTrack.artist}</span>
            </SongLine>
            <SongLine>{displayedTrack.artist}</SongLine>
          </span>
        </>
      ) : player.phase === "loading" ? null : (
        <span className={styles.label}>
          Listening history <ArrowUpRight size={14} aria-hidden="true" />
        </span>
      )}
    </a>
  );
}

export function Profile() {
  const bioRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (bioRef.current) return mountBioScenes(bioRef.current);
  }, []);
  const [contact, setContact] = useState<
    "idle" | "copying" | "copied" | "manual"
  >("idle");
  const copied = contact === "copied";
  const emailRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (contact !== "manual") return;
    function dismiss(event: Event) {
      if (!emailRef.current?.contains(event.target as Node)) setContact("idle");
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") setContact("idle");
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [contact]);

  useEffect(
    () => () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    },
    [],
  );

  return (
    <>
      <div className={styles.identity}>
        <IdentityMark />
        <div className={styles.details}>
          <div className={`page-enter ${styles.name}`}>plyght</div>
          <div className={`page-enter ${styles.location}`}>
            Washington, D.C.
          </div>
        </div>
      </div>
      <div
        ref={bioRef}
        data-bio=""
        className={`page-enter reveal-d1 ${styles.bio} ${bio.interactive}`}
      >
        <p>
          I’m a high school senior from D.C., and I’m currently an engineering
          intern at{" "}
          <span className={styles.company}>
            <a
              href="https://ghost.ai"
              target="_blank"
              rel="noopener noreferrer"
              className="underline-link"
            >
              Ghost
            </a>
            .
          </span>{" "}
          I’ve also worked at{" "}
          <span className={styles.company}>
            <a
              href="https://char.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline-link"
            >
              Char
            </a>
            ,
          </span>{" "}
          and I’m the solo founder of{" "}
          <span className={styles.company}>
            <SemicentricCard />,
          </span>{" "}
          a security and robotics company. I build things to solve problems I
          have and work on ideas I believe in. Outside of school and work, I
          wrestle, read, and take photos.
        </p>
      </div>
      <div className={styles.actions}>
        <div className={`page-enter reveal-d1 ${styles.links}`}>
          <div ref={emailRef} className={styles.email}>
            <button
              type="button"
              aria-label="Copy email address"
              title={copied ? "Copied" : "Copy email address"}
              data-copied={copied}
              onClick={async () => {
                if (contact === "copying") return;
                if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
                setContact("copying");
                try {
                  await navigator.clipboard.writeText("plyght@peril.lol");
                } catch {
                  setContact("manual");
                  return;
                }
                setContact("copied");
                copyTimerRef.current = setTimeout(
                  () => setContact("idle"),
                  1500,
                );
              }}
            >
              Email
              <span aria-hidden="true" className={styles.copyState}>
                <Copy size={14} />
                <Check size={14} />
              </span>
            </button>
            <span
              role="status"
              className={contact === "manual" ? styles.manual : "sr-only"}
            >
              {copied
                ? "Email copied"
                : contact === "manual"
                  ? "plyght@peril.lol"
                  : ""}
            </span>
          </div>
          <a
            href="https://github.com/plyght"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub <ArrowUpRight aria-hidden="true" size={14} />
          </a>
          <a
            aria-label="X (Twitter)"
            href="https://x.com/pliiight"
            target="_blank"
            rel="noopener noreferrer"
          >
            X <ArrowUpRight aria-hidden="true" size={14} />
          </a>
        </div>
        {SHOW_WEBRING && (
          <span className="webring serif" aria-label="webring">
            <a
              href="https://ring.liampas.ca/left"
              target="_blank"
              className="underline-link"
              title="webring · previous"
              aria-label="previous site in webring"
            >
              <ArrowLeft size={17} strokeWidth={1.75} />
            </a>
            <a
              href="https://ring.liampas.ca/right"
              target="_blank"
              className="underline-link"
              title="webring · next"
              aria-label="next site in webring"
            >
              <ArrowRight size={17} strokeWidth={1.75} />
            </a>
          </span>
        )}
        <Music />
      </div>
    </>
  );
}
