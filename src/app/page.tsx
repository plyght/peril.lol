"use client";

import Link from "next/link";
import { preconnect } from "react-dom";
import Script from "next/script";
import { ArrowLeft, ArrowRight } from "lucide-react";
import {
  useCallback,
  useEffect,
  useSyncExternalStore,
  useRef,
  useReducer,
  useState,
} from "react";
import { playback } from "@/lib/playback";
import { NowPlayingArt } from "@/components/now-playing-art";
import { SemicentricCard } from "@/components/semicentric-card";
import { MobileAlbumCover } from "@/components/mobile-album-cover";
import {
  fetchListenBrainzTrack,
  listenBrainzProfile,
  type ListenBrainzTrack,
} from "@/lib/listenbrainz";

// Webring arrows are hidden for now. Markup below is kept intact — flip this to
// true to bring them back.
const SHOW_WEBRING: boolean = false;

declare global {
  interface Window {
    UnicornStudio?: {
      isInitialized?: boolean;
      init: () => void;
      addScene: (opts: Record<string, unknown>) => Promise<{
        destroy: () => void;
        paused?: boolean;
        renderFrame?: () => void;
      }>;
    };
  }
}

const desktopQuery = "(min-width: 768px)";
function subscribeDesktop(update: () => void) {
  const media = window.matchMedia(desktopQuery);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export default function Home() {
  preconnect("https://api.listenbrainz.org", { crossOrigin: "anonymous" });
  const [studioReady, setStudioReady] = useState(false);
  const isDesktop = useSyncExternalStore(
    subscribeDesktop,
    () => window.matchMedia(desktopQuery).matches,
    () => false,
  );
  const [contact, setContact] = useState<
    "idle" | "copying" | "copied" | "manual"
  >("idle");
  const copied = contact === "copied";
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    },
    [],
  );
  const [player, dispatch] = useReducer(playback, {
    phase: "loading",
    track: null,
  });
  const displayedTrack = player.track;
  const isFading = player.phase === "fading";
  const npReady = displayedTrack !== null;
  const textRef = useRef<HTMLSpanElement>(null);
  const containerRef = useRef<HTMLSpanElement>(null);
  const [needsMarquee, setNeedsMarquee] = useState(false);
  const [overflowMeasured, setOverflowMeasured] = useState(false);
  const [mobileTrackOverflows, setMobileTrackOverflows] = useState(false);
  const wordmarkRef = useRef<HTMLSpanElement>(null);
  const [wordmarkWidth, setWordmarkWidth] = useState(0);
  const bioRef = useRef<HTMLDivElement>(null);
  const navRowRef = useRef<HTMLDivElement>(null);
  const nowPlayingDesktopRef = useRef<HTMLAnchorElement>(null);
  const webringRef = useRef<HTMLSpanElement>(null);
  const [bioWidth, setBioWidth] = useState(0);
  const [desktopTrackMaxPx, setDesktopTrackMaxPx] = useState<number | null>(
    null,
  );

  const fetchNowPlaying = useCallback(
    async (signal: AbortSignal, skipCache = false) => {
      const cacheKey = "listenbrainz_now_playing";
      const cacheTimeKey = "listenbrainz_now_playing_ts";
      try {
        if (!skipCache) {
          try {
            const cached = sessionStorage.getItem(cacheKey);
            const cachedTs = sessionStorage.getItem(cacheTimeKey);
            const age = Date.now() - Number(cachedTs);
            if (cached && cachedTs && age < 300000) {
              const cachedTrack: ListenBrainzTrack = JSON.parse(cached);
              const fresh = age < 30000;
              dispatch({
                type: "received",
                track: fresh ? cachedTrack : { ...cachedTrack, live: false },
              });
              if (fresh && cachedTrack.art) return;
            }
          } catch {}
        }

        const track = await fetchListenBrainzTrack(
          typeof AbortSignal.any === "function"
            ? AbortSignal.any([signal, AbortSignal.timeout(15000)])
            : signal,
          (track) => dispatch({ type: "metadata", track }),
        );
        if (signal.aborted) return;
        dispatch({ type: "received", track });
        try {
          if (track) {
            sessionStorage.setItem(cacheKey, JSON.stringify(track));
            sessionStorage.setItem(cacheTimeKey, String(Date.now()));
          } else {
            sessionStorage.removeItem(cacheKey);
            sessionStorage.removeItem(cacheTimeKey);
          }
        } catch {}
      } catch {
        if (!signal.aborted) dispatch({ type: "failed" });
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    fetchNowPlaying(controller.signal);
    const interval = setInterval(
      () => fetchNowPlaying(controller.signal, true),
      30000,
    );
    return () => {
      controller.abort();
      clearInterval(interval);
    };
  }, [fetchNowPlaying]);

  useEffect(() => {
    if (!isFading) return;
    const timer = setTimeout(() => dispatch({ type: "fade-ended" }), 450);
    return () => clearTimeout(timer);
  }, [isFading]);

  useEffect(() => {
    const container = containerRef.current;
    const text = textRef.current;
    if (!displayedTrack || !container || !text) return;
    // Observe just one copy, excluding the duplicate and gap used by the
    // looping marquee. Font swaps and resizes no longer need timed rechecks.
    const measure = () => {
      if (isDesktop) {
        setNeedsMarquee(text.offsetWidth > container.clientWidth + 10);
        setOverflowMeasured(true);
      } else {
        setMobileTrackOverflows(container.scrollWidth > container.clientWidth);
      }
    };
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    observer.observe(text);
    return () => observer.disconnect();
  }, [displayedTrack, isDesktop, desktopTrackMaxPx]);

  useEffect(() => {
    const wordmark = wordmarkRef.current;
    if (!wordmark) return;
    const ro = new ResizeObserver(([entry]) => {
      setWordmarkWidth(entry.contentRect.width);
    });
    ro.observe(wordmark);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!bioRef.current) return;
    const ro = new ResizeObserver(([entry]) => {
      setBioWidth(entry.contentRect.width);
    });
    ro.observe(bioRef.current);
    return () => ro.disconnect();
  }, []);

  const measureDesktopTrackWidth = useCallback(() => {
    if (!bioRef.current || !nowPlayingDesktopRef.current) {
      setDesktopTrackMaxPx(null);
      return;
    }
    const bio = bioRef.current.getBoundingClientRect();
    const origin = nowPlayingDesktopRef.current.getBoundingClientRect();
    const gapPx = 6;
    const rightEdge = webringRef.current
      ? webringRef.current.getBoundingClientRect().left
      : bio.right;
    setDesktopTrackMaxPx(
      Math.max(0, Math.floor(rightEdge - origin.left - gapPx)),
    );
  }, []);

  useEffect(() => {
    if (!isDesktop) return;
    const obs = [
      bioRef.current,
      navRowRef.current,
      nowPlayingDesktopRef.current,
      webringRef.current,
    ].filter((n) => n != null);
    const ro = new ResizeObserver(() => measureDesktopTrackWidth());
    obs.forEach((el) => ro.observe(el));
    window.addEventListener("resize", measureDesktopTrackWidth);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measureDesktopTrackWidth);
    };
  }, [isDesktop, measureDesktopTrackWidth, contact]);

  useEffect(() => {
    document.documentElement.classList.toggle("no-scroll", isDesktop);
    return () => document.documentElement.classList.remove("no-scroll");
  }, [isDesktop]);

  useEffect(() => {
    const studio = window.UnicornStudio;
    if (!isDesktop || !studioReady || !studio) return;
    let disposed = false;
    let scene: Awaited<ReturnType<typeof studio.addScene>> | undefined;
    let last = 0;
    const intervals: number[] = [];
    // Unicorn advances its clock by 60/fps on every rendered frame. Asking
    // for 120 on a 60 Hz screen would play the animation at half speed.
    const sample = (now: number) => {
      if (last) intervals.push(now - last);
      last = now;
      if (intervals.length < 7) {
        frame = requestAnimationFrame(sample);
        return;
      }
      const median = intervals.sort((a, b) => a - b)[3];
      const fps = Math.min(120, Math.max(60, Math.round(1000 / median)));
      studio
        .addScene({
          elementId: "unicorn-container",
          projectId: "IYyOoRrLn7Kydgb9Pmkw",
          scale: 1,
          dpi: 1.5,
          fps,
          lazyLoad: false,
          production: true,
        })
        .then((result) => {
          if (disposed) result.destroy();
          else scene = result;
        })
        .catch(() => {
          // The decorative scene is optional when its CDN is unavailable.
        });
    };
    let frame = requestAnimationFrame(sample);
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      scene?.destroy();
    };
  }, [isDesktop, studioReady]);

  return (
    <div className="min-h-[100dvh] md:h-[100dvh] flex flex-col justify-between px-[6vw] md:px-[8vw] pt-[8vh] md:pt-[14vh] pb-[2vh] overflow-x-clip md:overflow-hidden relative">
      <div
        ref={bioRef}
        className="max-w-[740px] lg:max-w-[840px] reveal reveal-d1 relative z-10 overflow-hidden w-full min-w-0 page-shell"
        style={
          bioWidth
            ? ({ "--bio-w": `${bioWidth}px` } as React.CSSProperties)
            : undefined
        }
      >
        <p className="serif text-[clamp(1.375rem,5.9vw,2.125rem)] md:text-[clamp(22px,5vw,32px)] leading-[1.5] tracking-[-0.01em] text-pretty">
          High school senior out of D.C.{" "}
          <em className="font-semibold">Developer</em>,{" "}
          <em className="font-semibold">wrestler</em>,{" "}
          <em className="font-semibold">photographer</em>. Founder of{" "}
          <SemicentricCard />.{" "}
          <span className="max-md:contents md:whitespace-nowrap">
            <span>
              SWE&nbsp;intern @&nbsp;
              <a
                href="https://ghost.ai"
                target="_blank"
                rel="noopener noreferrer"
                className="underline-link"
              >
                Ghost
              </a>
              ,
            </span>{" "}
            <span className="whitespace-nowrap">
              prev.{" "}
              <a
                href="https://char.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline-link"
              >
                Char
              </a>
              .
            </span>
          </span>{" "}
          <span className="max-md:contents md:whitespace-nowrap">
            I&apos;ve made{" "}
            <a
              href="https://github.com/plyght/spine"
              target="_blank"
              rel="noopener noreferrer"
              className="underline-link"
            >
              Spine
            </a>
            ,{" "}
            <a
              href="https://ditchcensorship.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline-link"
            >
              Ditch
            </a>
            ,{" "}
            <a
              href="https://github.com/plyght/wax"
              target="_blank"
              rel="noopener noreferrer"
              className="underline-link"
            >
              Wax
            </a>
            ,{" "}
            <span className="whitespace-nowrap">
              and{" "}
              <a
                href="https://superdetermine.com"
                target="_blank"
                rel="noopener noreferrer"
                className="underline-link"
              >
                Superdetermine
              </a>
              .
            </span>
          </span>
        </p>
        <div
          ref={navRowRef}
          className="flex flex-wrap items-center gap-5 mt-6 pb-4 text-[clamp(20px,3vw,22px)] md:text-[clamp(16px,3vw,20px)]"
        >
          <Link href="/blog" className="underline-link serif">
            Writing
          </Link>
          <Link href="/photos" className="underline-link serif">
            Photos
          </Link>
          <a
            href="https://github.com/plyght"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-link serif"
          >
            GitHub
          </a>
          <a
            href="https://x.com/pliiight"
            target="_blank"
            rel="noopener noreferrer"
            className="underline-link serif"
          >
            X
          </a>
          <button
            type="button"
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
              copyTimerRef.current = setTimeout(() => setContact("idle"), 2000);
            }}
            aria-live="polite"
            aria-busy={contact === "copying"}
            className={`${copied ? "" : "underline-link"} serif contact-copy`}
          >
            <span
              aria-hidden={copied}
              className={
                copied
                  ? "copy-text copy-text-out"
                  : "copy-text copy-text-in underline-link"
              }
            >
              Contact
            </span>
            <span
              aria-hidden={!copied}
              className={
                copied ? "copy-text copy-text-in" : "copy-text copy-text-out"
              }
            >
              Copied
            </span>
          </button>
          {contact === "manual" && (
            <span role="status" className="serif select-all">
              plyght@peril.lol
            </span>
          )}
          {isDesktop && (
            <a
              ref={nowPlayingDesktopRef}
              aria-hidden={!npReady}
              tabIndex={npReady ? undefined : -1}
              href={listenBrainzProfile}
              target="_blank"
              rel="noopener noreferrer"
              className={`now-playing now-playing-desktop serif${npReady ? " now-playing-ready" : ""}${displayedTrack?.live && !isFading ? " now-playing-live" : ""}${!overflowMeasured || needsMarquee ? " now-playing-overflow" : ""}${needsMarquee ? " now-playing-marquee" : ""}${isFading ? " now-playing-fading" : ""}`}
              style={
                {
                  "--np-track-max": `${desktopTrackMaxPx ?? 0}px`,
                } as React.CSSProperties
              }
            >
              {displayedTrack?.art && (
                <NowPlayingArt
                  key={displayedTrack.art}
                  src={displayedTrack.art}
                  anchorRef={nowPlayingDesktopRef}
                  originRef={containerRef}
                  hidden={isFading}
                  overflowing={!overflowMeasured || needsMarquee}
                />
              )}
              {displayedTrack && (
                <span
                  className={`now-playing-text${!displayedTrack.live ? " now-playing-dim" : ""}`}
                  ref={containerRef}
                >
                  <span
                    className={`now-playing-inner${needsMarquee ? " marquee" : ""}`}
                  >
                    <span className="inline-block" ref={textRef}>
                      {displayedTrack.track} · {displayedTrack.artist}
                    </span>
                    {needsMarquee && <>&nbsp;&nbsp;&nbsp;&nbsp;</>}
                    {needsMarquee && (
                      <>
                        <span aria-hidden="true">
                          {displayedTrack.track} · {displayedTrack.artist}
                        </span>
                        &nbsp;&nbsp;&nbsp;&nbsp;
                      </>
                    )}
                  </span>
                </span>
              )}
              {displayedTrack && !displayedTrack.live && (
                <span className="now-playing-label serif">last played</span>
              )}
            </a>
          )}
          {SHOW_WEBRING && (
            <span
              ref={webringRef}
              className="webring serif"
              aria-label="webring"
            >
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
        </div>
      </div>

      {isDesktop && <div id="unicorn-container" className="unicorn-idle" />}

      {!isDesktop && displayedTrack && (
        <a
          href={listenBrainzProfile}
          target="_blank"
          rel="noopener noreferrer"
          className="now-playing serif mt-auto min-h-11 shrink-0 gap-3 pt-8 pb-3 text-[18px] leading-[1.4]"
          style={{
            width: wordmarkWidth ? `${wordmarkWidth}px` : "100%",
            maxWidth: "100%",
            opacity: npReady && wordmarkWidth > 0 && !isFading ? 1 : 0,
            visibility: wordmarkWidth > 0 ? undefined : "hidden",
            filter: isFading ? "blur(6px)" : "none",
            transitionProperty: "opacity, filter",
          }}
        >
          <MobileAlbumCover key={displayedTrack.art} src={displayedTrack.art} />
          <span className="block min-w-0 flex-initial">
            {!displayedTrack.live && (
              <span className="block text-[14px] leading-none mb-1">
                last played
              </span>
            )}
            <span
              className={`block overflow-hidden whitespace-nowrap${mobileTrackOverflows ? " now-playing-track-overflow" : ""}${!displayedTrack.live ? " now-playing-dim" : ""}`}
              ref={containerRef}
            >
              <span className="inline-block" ref={textRef}>
                {displayedTrack.track} · {displayedTrack.artist}
              </span>
            </span>
          </span>
        </a>
      )}

      <div className="reveal reveal-d2 shrink-0 select-none pointer-events-none leading-none relative z-10 mb-[1vh] md:mb-[-2vh] page-shell">
        <span
          ref={wordmarkRef}
          className="serif font-bold tracking-[-0.05em] inline-block"
          style={{
            fontSize: "clamp(110px, 25vw, 420px)",
            color: "var(--color-text)",
            opacity: 0.5,
          }}
        >
          plyght
        </span>
      </div>

      {isDesktop && (
        <Script
          src="https://cdn.jsdelivr.net/gh/hiunicornstudio/unicornstudio.js@v2.1.6/dist/unicornStudio.umd.js"
          strategy="afterInteractive"
          onReady={() => setStudioReady(true)}
        />
      )}
    </div>
  );
}
