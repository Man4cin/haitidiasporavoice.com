"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { CinematicLoader } from "./CinematicLoader";
import { MuseumHero } from "./MuseumHero";
import { CrystalScene } from "./CrystalScene";
import { AncientGateway } from "./AncientGateway";
import { SandMonumentsCarousel } from "./SandMonumentsCarousel";
import { SandRevealBackground } from "./SandRevealBackground";
import { museumAudio } from "@/lib/museumAudio";

const YOUTUBE_URL = "https://www.youtube.com/channel/UCcuYKCItd0bVy3MFZ-IBdnQ";

const PRELOAD_ASSETS = [
  "/assets/museum-wall-bg.jpg",
  "/assets/painting-center.jpg",
  "/assets/painting-tl.jpg",
  "/assets/painting-bl.jpg",
  "/assets/painting-tr.jpg",
  "/assets/painting-br.jpg",
  "/assets/detail-citadelle.jpg",
  "/assets/detail-dessalines-horse.jpg",
  "/assets/detail-vertieres-bronze.webp",
  "/assets/detail-battle-1803.webp",
  "/assets/detail-dessalines-portrait.jpg",
];

type Stage = 0 | 1 | 2 | 3 | 4;

interface MonumentMeta {
  num: string;
  title: string;
  year: string;
  subtitle: string;
  desc: string;
}

const MONUMENTS: MonumentMeta[] = [
  {
    num: "01",
    title: "Citadelle Laferrière",
    year: "1805 — 1820",
    subtitle: "The Mountaintop Fortress",
    desc: "Rising 3,000 feet above the plains of Milot, the Citadelle stands as the largest fortress in the Americas—built by a newly freed nation to defend its sovereignty forever.",
  },
  {
    num: "02",
    title: "Sans-Souci Palace",
    year: "1810 — 1813",
    subtitle: "The Royal Seat of Freedom",
    desc: "Once the gleaming royal residence of King Henri Christophe, Sans-Souci declared to the empires of the world that Haitian dignity and architecture stood equal to any court.",
  },
  {
    num: "03",
    title: "Monument of Vertières",
    year: "November 18, 1803",
    subtitle: "The Final Victory",
    desc: "Commemorating the decisive battle where Jean-Jacques Dessalines and Capois-La-Mort shattered Napoleon's forces, opening the path to the first free Black republic.",
  },
];

interface RelicDetail {
  id: "citadelle" | "sanssouci";
  eyebrow: string;
  title: string;
  date: string;
  heroImg: string;
  secondaryImg: string;
  quote: string;
  body: string;
  facts: { label: string; value: string }[];
}

const RELIC_DETAILS: Record<"citadelle" | "sanssouci", RelicDetail> = {
  citadelle: {
    id: "citadelle",
    eyebrow: "Artifact I · Northern Ridge",
    title: "The Citadelle Laferrière",
    date: "Built 1805 — 1820",
    heroImg: "/assets/detail-citadelle.jpg",
    secondaryImg: "/assets/detail-dessalines-horse.jpg",
    quote:
      "“I have built my fortress upon the clouds so freedom may never again be dragged to the sea.”",
    body: "Constructed atop Bonnet à l’Évêque in northern Haiti, the Citadelle Laferrière rises like a massive stone ship above the misty peaks. Built with lime mortar, sand, molasses, and the resolve of twenty thousand workers, it was engineered to shelter a garrison of five thousand defenders and defend the young republic’s hard-won liberty.",
    facts: [
      { label: "Elevation", value: "900 m (3,000 ft)" },
      { label: "Walls", value: "Up to 40 m high" },
      { label: "UNESCO Status", value: "Inscribed 1982" },
    ],
  },
  sanssouci: {
    id: "sanssouci",
    eyebrow: "Artifact II · Royal Valley",
    title: "Sans-Souci & The Revolution",
    date: "1803 — 1813",
    heroImg: "/assets/painting-tl.jpg",
    secondaryImg: "/assets/detail-battle-1803.webp",
    quote:
      "“Remember that I sacrificed everything to rally to your defense... and now I am rich only with your liberty.” — Jean-Jacques Dessalines",
    body: "Nestled beneath the Citadelle’s watch, the grand staircases and arches of Sans-Souci Palace rose from the ashes of the 1803 revolution. Together with the Battle of Vertières and the proclamation of January 1, 1804, it forged a living testament to self-determination that reshaped the entire Atlantic world.",
    facts: [
      { label: "Independence", value: "January 1, 1804" },
      { label: "Decisive Battle", value: "Vertières, 1803" },
      { label: "Location", value: "Milot, Haiti" },
    ],
  },
};

const SANSSOUCI_REVEAL_IMAGES = [
  "/assets/painting-tl.jpg",
  "/assets/detail-sanssouci-night.jpg",
  "/assets/detail-dessalines-quote.webp",
  "/assets/painting-br.jpg",
];

const VERTIERES_REVEAL_IMAGES = [
  "/assets/painting-bl.jpg",
  "/assets/detail-battle-1803.webp",
  "/assets/detail-vertieres-bronze.webp",
  "/assets/detail-dessalines-horse.jpg",
];

const STAGE_BG: Record<Stage, string> = {
  0: "bg-[#120908]",
  1: "bg-[radial-gradient(ellipse_78%_72%_at_52%_44%,#3f2f21_0%,#211710_52%,#0e0907_100%)]",
  2: "bg-[radial-gradient(ellipse_78%_72%_at_52%_44%,#2e3223_0%,#191b14_52%,#0c0c09_100%)]",
  3: "bg-[radial-gradient(ellipse_70%_70%_at_50%_50%,#2d1e13_0%,#150d08_55%,#080504_100%)]",
  4: "bg-[radial-gradient(ellipse_76%_68%_at_50%_40%,#36281d_0%,#1c130d_56%,#0b0806_100%)]",
};

const STAGE_LABELS = ["Hero", "Citadelle", "Sans-Souci", "Gateway", "Monuments"];

/**
 * Full-screen connected 5-stage museum journey:
 * 0 Hero -> 1 Citadelle Crystal -> 2 Sans-Souci Crystal -> 3 Ancient Gateway -> 4 Sand Monuments Carousel
 */
export function GalleryExperience() {
  const [loaded, setLoaded] = useState(false);
  const [stage, setStage] = useState<Stage>(0);
  const [monumentIdx, setMonumentIdx] = useState(0);
  const [openRelic, setOpenRelic] = useState<"citadelle" | "sanssouci" | null>(null);
  const [soundOn, setSoundOn] = useState(false);
  const lockRef = useRef(false);
  const lastPtrRef = useRef<{ x: number; y: number; t: number } | null>(null);
  const touchStartY = useRef<number | null>(null);
  const dragStartX = useRef<number | null>(null);

  const toggleSound = useCallback(() => {
    const enabled = museumAudio.toggle();
    setSoundOn(enabled);
  }, []);

  // Global subtle delegated SFX for hovers, clicks, and sand-particle cursor motion
  useEffect(() => {
    const onPointerOver = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("button, a, [role='button']")) {
        museumAudio.playHover();
      }
    };
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      // Gracefully unlock ambient score + SFX on first natural user click,
      // even when clicking the sound toggle button
      if (!soundOn) {
        const unlocked = museumAudio.unlockOnFirstGesture();
        if (unlocked) setSoundOn(true);
      }
      // Allow sound toggle to work without blocking unlock
      if (target && target.closest("[data-sound-toggle]")) {
        museumAudio.playClick();
        return;
      }
      if (target && target.closest("button, a, [role='button']")) {
        museumAudio.playClick();
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!soundOn || (stage !== 0 && stage !== 4)) return;
      const now = performance.now();
      const prev = lastPtrRef.current;
      if (prev) {
        const dist = Math.hypot(e.clientX - prev.x, e.clientY - prev.y);
        const dt = Math.max(16, now - prev.t);
        const speed = dist / dt;
        // Soft sand sifting when cursor sweeps over the center sand character or monument
        const inCenter =
          e.clientX > window.innerWidth * 0.25 &&
          e.clientX < window.innerWidth * 0.75 &&
          e.clientY > window.innerHeight * 0.22;
        if (inCenter && speed > 0.45) {
          museumAudio.playSandScatter(Math.min(1, speed / 2.6));
        }
      }
      lastPtrRef.current = { x: e.clientX, y: e.clientY, t: now };
    };

    document.addEventListener("pointerover", onPointerOver, { passive: true });
    document.addEventListener("click", onClick, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      document.removeEventListener("pointerover", onPointerOver);
      document.removeEventListener("click", onClick);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, [soundOn, stage]);

  const goToStage = useCallback((next: Stage) => {
    if (lockRef.current || openRelic) return;
    lockRef.current = true;
    museumAudio.playStageTransition();
    setStage(next);
    setTimeout(() => {
      lockRef.current = false;
    }, 820);
  }, [openRelic]);

  const selectMonument = useCallback((nextIdx: number) => {
    setMonumentIdx((prev) => {
      if (prev !== nextIdx) museumAudio.playMonumentMorph();
      return nextIdx;
    });
  }, []);

  const openCrystalRelic = useCallback((id: "citadelle" | "sanssouci") => {
    museumAudio.playCrystalOpen();
    setOpenRelic(id);
  }, []);

  const stepStage = useCallback(
    (delta: number) => {
      const next = Math.max(0, Math.min(4, stage + delta)) as Stage;
      if (next !== stage) goToStage(next);
    },
    [stage, goToStage]
  );

  // One deliberate scroll gesture = one controlled transition
  useEffect(() => {
    if (!loaded || openRelic) return;

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 28) return;
      if (lockRef.current) return;
      if (e.deltaY > 0) stepStage(1);
      else stepStage(-1);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown") stepStage(1);
      if (e.key === "ArrowUp" || e.key === "PageUp") stepStage(-1);
      if (stage === 4 && e.key === "ArrowRight") {
        selectMonument((monumentIdx + 1) % MONUMENTS.length);
      }
      if (stage === 4 && e.key === "ArrowLeft") {
        selectMonument((monumentIdx - 1 + MONUMENTS.length) % MONUMENTS.length);
      }
      if (e.key === "Escape") setOpenRelic(null);
    };

    const onTouchStart = (e: TouchEvent) => {
      touchStartY.current = e.touches[0].clientY;
    };
    const onTouchEnd = (e: TouchEvent) => {
      if (touchStartY.current === null) return;
      const dy = touchStartY.current - e.changedTouches[0].clientY;
      touchStartY.current = null;
      if (Math.abs(dy) > 60) stepStage(dy > 0 ? 1 : -1);
    };

    window.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("keydown", onKey);
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [loaded, openRelic, stage, stepStage, monumentIdx, selectMonument]);

  const inGalleryContainer = stage > 0;
  const relic = openRelic ? RELIC_DETAILS[openRelic] : null;
  const currentMonument = MONUMENTS[monumentIdx];

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#0a0605]">
      {/* 01 — Cinematic Sand Astrolabe Loader */}
      {!loaded && (
        <CinematicLoader
          assets={PRELOAD_ASSETS}
          onComplete={() => setLoaded(true)}
        />
      )}

      {/* Main Viewport Frame: smoothly morphs from 100% fullscreen Hero to 95%x95% rounded gallery container */}
      <div
        className={`relative h-full w-full transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          inGalleryContainer ? "p-[2.5vh_2.5vw]" : "p-0"
        }`}
      >
        <div
          className={`relative h-full w-full overflow-hidden transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            inGalleryContainer
              ? "rounded-[24px] border border-[#c6a168]/22 shadow-[0_32px_100px_rgba(0,0,0,0.92)]"
              : "rounded-none border-0"
          } ${STAGE_BG[stage]}`}
        >
          {/* STAGE 0: Existing Fullscreen Museum Hero */}
          <div
            className={`absolute inset-0 transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              stage === 0
                ? "opacity-100 scale-100 pointer-events-auto"
                : "opacity-0 scale-110 pointer-events-none"
            }`}
          >
            <MuseumHero embedded onEnterGallery={() => goToStage(1)} />
          </div>

          {/* Persistent Subtle Top Navigation inside Gallery Stages (1–4) */}
          {inGalleryContainer && (
            <header className="pointer-events-none absolute inset-x-0 top-0 z-[55] flex items-center justify-between bg-gradient-to-b from-[#0b0705]/70 via-[#0b0705]/25 to-transparent px-8 pb-4 pt-6">
              <button
                type="button"
                onClick={() => goToStage(0)}
                className="font-display-condensed pointer-events-auto text-sm font-light uppercase tracking-[0.36em] text-[#efe5d5]/95 transition-opacity hover:text-white"
              >
                HDV
                <span className="ml-3 hidden text-[0.75em] tracking-[0.26em] text-[#d6be96]/80 sm:inline">
                  Haiti Diaspora Voice
                </span>
              </button>

              <a
                href={YOUTUBE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-museum-serif pointer-events-auto text-base italic tracking-[0.06em] text-[#eadbc2]/95 transition-all hover:text-white hover:tracking-[0.1em]"
              >
                YouTube Channel
              </a>
            </header>
          )}

          {/* STAGE 1: EGYPT-STYLE CRYSTAL — CITADELLE LAFERRIÈRE */}
          <section
            className={`absolute inset-0 flex items-center justify-center transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              stage === 1
                ? "opacity-100 scale-100 pointer-events-auto"
                : stage > 1
                  ? "opacity-0 -translate-y-12 scale-90 pointer-events-none"
                  : "opacity-0 translate-y-16 scale-95 pointer-events-none"
            }`}
          >
            <div className="relative flex h-full w-full items-center justify-center px-[5vw]">
              {/* Left editorial annotation + connecting hairline */}
              <div className="pointer-events-none hidden max-w-[260px] flex-col md:flex">
                <span className="font-museum-serif text-xs uppercase tracking-[0.28em] text-[#d0b17f]/80">
                  01 · Artifact
                </span>
                <h2 className="font-display-condensed mt-2 text-4xl font-medium uppercase leading-[0.95] tracking-[0.04em] text-[#f2e7d4] lg:text-5xl">
                  Citadelle
                  <br />
                  Laferrière
                </h2>
                <div className="my-4 h-[1px] w-28 bg-gradient-to-r from-[#d2b17a]/80 to-transparent" />
                <p className="font-museum-serif text-base italic leading-relaxed text-[#dfd0b8]/85">
                  The fortress above the clouds—built to safeguard the liberty of the first free Black republic.
                </p>
              </div>

              {/* Center 3D Refractive Glass Crystal */}
              <CrystalScene
                imageSrc="/assets/detail-citadelle.jpg"
                variant="citadelle"
                active={stage === 1}
                onClick={() => openCrystalRelic("citadelle")}
                className="relative h-[68vh] w-[min(76vw,540px)]"
              />

              {/* Right click callout + hairline */}
              <div className="hidden flex-col items-end text-right md:flex">
                <div className="h-[1px] w-20 bg-[#d2b17a]/65" />
                <span className="font-museum-serif mt-3 text-sm italic text-[#d8c19a]/85">
                  1805 — 1820 · Milot, Haiti
                </span>
                <button
                  type="button"
                  onClick={() => openCrystalRelic("citadelle")}
                  className="font-display-condensed mt-5 border border-[#cca76d]/55 bg-[#cca76d]/10 px-6 py-2.5 text-xs uppercase tracking-[0.24em] text-[#f5e8d1] transition-all hover:border-[#ebd09c] hover:bg-[#cca76d]/22"
                >
                  Enter Crystal
                </button>
              </div>
            </div>
          </section>

          {/* STAGE 2: PERSIA-STYLE CRYSTAL — SANS-SOUCI & THE REVOLUTION */}
          <section
            className={`absolute inset-0 flex items-center justify-center transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              stage === 2
                ? "opacity-100 scale-100 pointer-events-auto"
                : stage > 2
                  ? "opacity-0 -translate-y-12 scale-90 pointer-events-none"
                  : "opacity-0 translate-y-16 scale-95 pointer-events-none"
            }`}
          >
            {/* Interactive sand-reveal background exclusive to Sans-Souci */}
            <SandRevealBackground
              active={stage === 2}
              images={SANSSOUCI_REVEAL_IMAGES}
              palette={{
                center: "#2e3223",
                mid: "#191b14",
                edge: "#0c0c09",
                grain: "#b8b182",
                grainHighlight: "#e3dcb0",
              }}
            />

            <div className="relative z-[2] flex h-full w-full items-center justify-center px-[5vw]">
              <div className="pointer-events-none hidden max-w-[270px] flex-col md:flex">
                <span className="font-museum-serif text-xs uppercase tracking-[0.28em] text-[#c7c28e]/85">
                  02 · Artifact
                </span>
                <h2 className="font-display-condensed mt-2 text-4xl font-medium uppercase leading-[0.95] tracking-[0.04em] text-[#f0ebd4] lg:text-5xl">
                  Sans-Souci
                  <br />
                  Palace
                </h2>
                <div className="my-4 h-[1px] w-28 bg-gradient-to-r from-[#c4c087]/80 to-transparent" />
                <p className="font-museum-serif text-base italic leading-relaxed text-[#dbd8be]/85">
                  Grand classical arches echoing the courage of Vertières and the sovereign dawn of 1804.
                </p>
              </div>

              <CrystalScene
                imageSrc="/assets/painting-tl.jpg"
                variant="sanssouci"
                active={stage === 2}
                onClick={() => openCrystalRelic("sanssouci")}
                className="relative h-[68vh] w-[min(76vw,540px)]"
              />

              <div className="hidden flex-col items-end text-right md:flex">
                <div className="h-[1px] w-20 bg-[#c4c087]/65" />
                <span className="font-museum-serif mt-3 text-sm italic text-[#d5d0a3]/85">
                  1803 — 1813 · Royal Valley
                </span>
                <button
                  type="button"
                  onClick={() => openCrystalRelic("sanssouci")}
                  className="font-display-condensed mt-5 border border-[#c4c087]/55 bg-[#c4c087]/10 px-6 py-2.5 text-xs uppercase tracking-[0.24em] text-[#f3f0d9] transition-all hover:border-[#e6e1b2] hover:bg-[#c4c087]/22"
                >
                  Enter Crystal
                </button>
              </div>
            </div>
          </section>

          {/* STAGE 3: THE ANCIENT GATEWAY TUNNEL */}
          <section
            className={`absolute inset-0 transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              stage === 3
                ? "opacity-100 scale-100 pointer-events-auto"
                : stage > 3
                  ? "opacity-0 scale-125 pointer-events-none"
                  : "opacity-0 scale-90 pointer-events-none"
            }`}
          >
            <AncientGateway active={stage === 3} className="absolute inset-0 h-full w-full" />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <span className="font-museum-script text-2xl text-[#dfc08d]/90">
                Through the portal of memory
              </span>
              <h2
                className="font-display-condensed mt-1 text-4xl font-semibold uppercase tracking-[0.18em] text-[#f2e7d2] md:text-6xl"
                style={{ textShadow: "0 6px 30px rgba(0,0,0,0.85)" }}
              >
                The Ancient Gateway
              </h2>
              <button
                type="button"
                onClick={() => goToStage(4)}
                className="font-museum-serif pointer-events-auto mt-6 border-b border-[#d9b880]/70 pb-1 text-lg italic text-[#f1e4cd] transition-all hover:border-white hover:text-white"
              >
                Enter the monuments
              </button>
            </div>
          </section>

          {/* STAGE 4: INTERACTIVE GPU SAND MONUMENTS CAROUSEL */}
          <section
            className={`absolute inset-0 transition-all duration-1000 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              stage === 4
                ? "opacity-100 scale-100 pointer-events-auto"
                : "opacity-0 scale-95 pointer-events-none"
            }`}
            onPointerDown={(e) => {
              dragStartX.current = e.clientX;
            }}
            onPointerUp={(e) => {
              if (dragStartX.current === null) return;
              const dx = dragStartX.current - e.clientX;
              dragStartX.current = null;
              if (Math.abs(dx) > 55) {
                selectMonument(
                  dx > 0
                    ? (monumentIdx + 1) % MONUMENTS.length
                    : (monumentIdx - 1 + MONUMENTS.length) % MONUMENTS.length
                );
              }
            }}
          >
            {/* Interactive sand-reveal background exclusive to Vertières (03 / 03) */}
            <SandRevealBackground
              active={stage === 4 && monumentIdx === 2}
              images={VERTIERES_REVEAL_IMAGES}
              palette={{
                center: "#36281d",
                mid: "#1c130d",
                edge: "#0b0806",
                grain: "#b89562",
                grainHighlight: "#e8cfa0",
              }}
            />

            <SandMonumentsCarousel
              activeIndex={monumentIdx}
              active={stage === 4}
              className="absolute inset-0 z-[1] h-full w-full"
            />

            {/* Editorial Monument Title & Slide Counter */}
            <div className="pointer-events-none absolute inset-x-0 bottom-[6vh] z-[2] flex flex-col items-center px-6 text-center">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() =>
                    selectMonument((monumentIdx - 1 + MONUMENTS.length) % MONUMENTS.length)
                  }
                  aria-label="Previous monument"
                  className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#c9a66b]/45 text-[#efe2cb] transition-all hover:border-[#f0d3a0] hover:bg-[#c9a66b]/18"
                >
                  ←
                </button>
                <div>
                  <span className="font-display-condensed text-xs tracking-[0.3em] text-[#d5b57e]">
                    {currentMonument.num} / 03 · {currentMonument.year}
                  </span>
                  <h2 className="font-display-condensed mt-1 text-3xl font-semibold uppercase tracking-[0.06em] text-[#f3e8d5] md:text-5xl">
                    {currentMonument.title}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => selectMonument((monumentIdx + 1) % MONUMENTS.length)}
                  aria-label="Next monument"
                  className="pointer-events-auto flex h-10 w-10 items-center justify-center rounded-full border border-[#c9a66b]/45 text-[#efe2cb] transition-all hover:border-[#f0d3a0] hover:bg-[#c9a66b]/18"
                >
                  →
                </button>
              </div>
              <p className="font-museum-serif mt-2.5 max-w-xl text-sm italic text-[#e3d3b8]/85 md:text-base">
                {currentMonument.desc}
              </p>

              {/* Monument selector tabs */}
              <div className="pointer-events-auto mt-5 flex flex-wrap items-center justify-center gap-6">
                {MONUMENTS.map((m, idx) => (
                  <button
                    key={m.num}
                    type="button"
                    onClick={() => selectMonument(idx)}
                    className={`font-museum-serif pb-1 text-sm italic transition-all ${
                      idx === monumentIdx
                        ? "border-b border-[#e5c48c] text-[#fff4e0]"
                        : "text-[#c8b28d]/65 hover:text-[#f0dfc2]"
                    }`}
                  >
                    {m.num} · {m.title}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Consistent Subtle Peripheral Atmosphere inside Gallery Container (Stages 1–4) */}
          {inGalleryContainer && (
            <>
              <div className="museum-vignette pointer-events-none absolute inset-0 z-[38]" />
              <div className="dof-top-right-glow pointer-events-none absolute inset-0 z-[39] opacity-55" />
              <div className="museum-grain pointer-events-none absolute inset-0 z-[40] opacity-[0.045] mix-blend-overlay" />
            </>
          )}

          {/* Minimal Stage Progress Rail (right edge, Stages 1–4) */}
          {inGalleryContainer && (
            <nav
              aria-label="Gallery chapters"
              className="absolute right-6 top-1/2 z-[46] hidden -translate-y-1/2 flex-col items-end gap-3 md:flex"
            >
              {STAGE_LABELS.map((label, idx) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => goToStage(idx as Stage)}
                  className="group flex items-center gap-2.5"
                >
                  <span
                    className={`font-museum-serif text-xs italic transition-opacity ${
                      stage === idx
                        ? "opacity-95 text-[#f4e6cf]"
                        : "opacity-0 group-hover:opacity-75 text-[#d4bc93]"
                    }`}
                  >
                    {label}
                  </span>
                  <span
                    className={`block rounded-full transition-all duration-300 ${
                      stage === idx
                        ? "h-2.5 w-2.5 bg-[#e6c58c]"
                        : "h-1.5 w-1.5 bg-[#b89a6c]/45 group-hover:bg-[#e6c58c]/80"
                    }`}
                  />
                </button>
              ))}
            </nav>
          )}
        </div>
      </div>

      {/* Minimal Floating Sound Toggle (non-intrusive museum aesthetic) */}
      <button
        type="button"
        data-sound-toggle="true"
        onClick={toggleSound}
        aria-label={soundOn ? "Mute sound" : "Enable sound"}
        className="font-museum-serif fixed bottom-4 left-1/2 z-[110] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#d2ae72]/50 bg-[#140c09]/78 px-4 py-1.5 text-xs italic tracking-[0.16em] text-[#f2e4cc] shadow-[0_6px_20px_rgba(0,0,0,0.65)] backdrop-blur-sm transition-all hover:border-[#efd199] hover:text-white md:left-auto md:right-[11.5vw] md:translate-x-0 md:bottom-[5.1vh]"
      >
        <span className="flex h-2.5 items-end gap-[2px]" aria-hidden="true">
          <span
            className={`w-[1.5px] bg-[#dfb979] transition-all duration-300 ${
              soundOn ? "h-2.5 animate-pulse" : "h-1 opacity-45"
            }`}
          />
          <span
            className={`w-[1.5px] bg-[#dfb979] transition-all duration-300 ${
              soundOn ? "h-1.5 animate-pulse" : "h-1 opacity-45"
            }`}
          />
          <span
            className={`w-[1.5px] bg-[#dfb979] transition-all duration-300 ${
              soundOn ? "h-2 animate-pulse" : "h-1 opacity-45"
            }`}
          />
        </span>
        <span>{soundOn ? "Sound: On" : "Sound: Off"}</span>
      </button>

      {/* HISTORICAL CRYSTAL DETAIL VIEW OVERLAY */}
      {relic && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-[#0a0604]/90 backdrop-blur-lg p-6"
          onClick={() => setOpenRelic(null)}
        >
          <div
            className="relative grid max-h-[88vh] w-full max-w-5xl grid-cols-1 overflow-y-auto border border-[#c6a168]/35 bg-[#160f0c]/95 shadow-[0_32px_110px_rgba(0,0,0,0.95)] md:grid-cols-2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative min-h-[280px] overflow-hidden">
              <img
                src={relic.heroImg}
                alt={relic.title}
                className="h-full w-full object-cover sepia-[0.22] contrast-[1.04]"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#160f0c]/80 via-transparent to-transparent" />
            </div>

            <div className="flex flex-col justify-center p-8 md:p-12">
              <span className="font-museum-serif text-xs uppercase tracking-[0.28em] text-[#d4b37e]">
                {relic.eyebrow} · {relic.date}
              </span>
              <h2 className="font-display-condensed mt-2 text-3xl font-semibold uppercase tracking-[0.06em] text-[#f4e8d3] md:text-4xl">
                {relic.title}
              </h2>
              <p className="font-museum-serif mt-4 text-lg italic leading-relaxed text-[#e8d5b3]">
                {relic.quote}
              </p>
              <p className="font-museum-serif mt-4 text-base leading-relaxed text-[#d9cbb4]/88">
                {relic.body}
              </p>

              <div className="mt-6 grid grid-cols-3 gap-4 border-y border-[#c6a168]/25 py-4">
                {relic.facts.map((f) => (
                  <div key={f.label}>
                    <div className="font-display-condensed text-[11px] uppercase tracking-[0.18em] text-[#c2a475]">
                      {f.label}
                    </div>
                    <div className="font-museum-serif mt-0.5 text-sm italic text-[#f1e4cd]">
                      {f.value}
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-5">
                <button
                  type="button"
                  onClick={() => setOpenRelic(null)}
                  className="font-display-condensed border border-[#cca76d]/65 bg-[#cca76d]/12 px-6 py-2.5 text-xs uppercase tracking-[0.24em] text-[#f5e9d4] transition-all hover:bg-[#cca76d]/24"
                >
                  ← Return to Crystal
                </button>
                <a
                  href={YOUTUBE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-museum-serif text-sm italic text-[#d9be92] underline decoration-[#b8935d]/50 underline-offset-4 hover:text-white"
                >
                  Watch documentary on YouTube
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
