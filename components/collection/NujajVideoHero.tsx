"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Pause, Play } from "lucide-react";
import { capture } from "@/lib/analytics/client";
import { analyticsEvents } from "@/lib/analytics/events";
import styles from "./NujajVideoHero.module.css";

const destination = "/product/nujaj-desk-lamp?variant=1-smoke-grey";

export default function NujajVideoHero() {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const requested = useRef<boolean | null>(null);
  const syncPlayback = useRef<() => void>(() => {});

  useEffect(() => {
    const player = video.current;
    if (!player || failed || !window.matchMedia) return;
    const portrait = window.matchMedia("(max-width: 767px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
      .connection;
    let inView = false;

    function sync() {
      if (!player) return;
      const play = requested.current ?? (!reduced.matches && !connection?.saveData);
      if (!inView || document.hidden || !play) {
        if (!play && requested.current === null) player.style.visibility = "hidden";
        player.pause();
        return;
      }
      const file = portrait.matches ? "mobile" : "desktop";
      const src = `/nujaj-hero/${file}.mp4`;
      if (player.getAttribute("src") !== src) {
        player.style.visibility = "hidden";
        player.src = src;
      }
      player.muted = true;
      // A browser that blocks autoplay still shows the poster and a play button.
      void player.play().catch(() => {});
    }

    if (typeof IntersectionObserver === "undefined") {
      inView = true;
      syncPlayback.current = sync;
      return () => player.pause();
    }
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      // Keep both the play control and the product link reachable, even while paused.
      player.toggleAttribute("data-defer-game-invitation", inView);
      sync();
    });
    syncPlayback.current = sync;
    observer.observe(player);
    portrait.addEventListener("change", sync);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      syncPlayback.current = () => {};
      observer.disconnect();
      player.removeAttribute("data-defer-game-invitation");
      portrait.removeEventListener("change", sync);
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [failed]);

  return (
    <section aria-label="NUJĀJ in Smoke Grey" className={styles.hero}>
      <picture>
        <source media="(max-width: 767px)" srcSet="/nujaj-hero/mobile.webp" />
        <Image
          src="/nujaj-hero/desktop.webp"
          alt="Light passing through the fluted shade and patterned base of NUJĀJ in Smoke Grey"
          fill
          unoptimized
          loading="lazy"
          className={styles.media}
        />
      </picture>
      <video
        aria-hidden="true"
        className={styles.media}
        ref={video}
        muted
        playsInline
        loop
        preload="none"
        onPlaying={(event) => {
          event.currentTarget.style.visibility = "visible";
          setPlaying(true);
        }}
        onPause={() => setPlaying(false)}
        onError={() => setFailed(true)}
        style={{ visibility: "hidden" }}
        hidden={failed}
      />
      <div className={styles.copy}>
        <div>
          <h2 className={`collection-hero-title ${styles.name}`} aria-label="NUJĀJ">
            NUJAJ
          </h2>
          <span className={styles.colour}>Smoke Grey</span>
        </div>
        <Link
          className={styles.link}
          href={destination}
          aria-label="View NUJĀJ in Smoke Grey"
          onClick={() =>
            capture(analyticsEvents.productLinkClicked, {
              source: "collection_hero",
              product_name: "NUJĀJ",
              variant_id: "1-smoke-grey",
              destination,
            })
          }
        >
          View lamp <ArrowRight size={19} strokeWidth={1.6} aria-hidden="true" />
        </Link>
      </div>
      {!failed && (
        <button
          type="button"
          aria-label={playing ? "Pause video" : "Play video"}
          onClick={() => {
            requested.current = !playing;
            syncPlayback.current();
          }}
          className={styles.toggle}
        >
          {playing ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" />
          )}
        </button>
      )}
    </section>
  );
}
