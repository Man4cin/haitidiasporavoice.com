"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { AntiqueFrame } from "./AntiqueFrame";
import { SandParticleCharacter } from "./SandParticleCharacter";

const YOUTUBE_URL = "https://www.youtube.com/channel/UCcuYKCItd0bVy3MFZ-IBdnQ";

interface FrameConfig {
  id: string;
  src: string;
  alt: string;
  label: string;
  positionClass: string;
  floatClass: string;
  baseRotate: number;
  parallaxX: number;
  parallaxY: number;
  parallaxRot: number;
  duration: number;
  delay: number;
  frameThickness: number;
  imgClassName: string;
  zClass: string;
}

const SURROUNDING_FRAMES: FrameConfig[] = [
  {
    id: "frame-tl",
    src: "/assets/painting-tl.jpg",
    alt: "Sans-Souci Palace, Milot, Haiti",
    label: "Sans-Souci Palace · 1813",
    positionClass:
      "left-[-3.5vw] top-[15vh] w-[26vw] min-w-[180px] max-w-[390px] aspect-[4/3]",
    floatClass: "float-frame-tl",
    baseRotate: 12.5,
    parallaxX: 28,
    parallaxY: 20,
    parallaxRot: 1.8,
    duration: 1.45,
    delay: 0.04,
    frameThickness: 15,
    imgClassName:
      "sepia-[0.46] saturate-[0.62] brightness-[0.82] contrast-[0.98] group-hover:scale-105",
    zClass: "z-[20]",
  },
  {
    id: "frame-bl",
    src: "/assets/painting-bl.jpg",
    alt: "Battle of Vertières, 1803",
    label: "Battle of Vertières · 1803",
    positionClass:
      "left-[-1.5vw] bottom-[15vh] w-[24.5vw] min-w-[175px] max-w-[365px] aspect-[4/3]",
    floatClass: "float-frame-bl",
    baseRotate: -11.5,
    parallaxX: 40,
    parallaxY: 28,
    parallaxRot: -2.4,
    duration: 1.85,
    delay: 0.09,
    frameThickness: 16,
    imgClassName:
      "sepia-[0.48] saturate-[0.58] brightness-[0.78] contrast-[0.96] group-hover:scale-105",
    zClass: "z-[22]",
  },
  {
    id: "frame-tr",
    src: "/assets/painting-tr.jpg",
    alt: "Haitian Revolution, 1804",
    label: "Birth of the Republic · 1804",
    positionClass:
      "right-[6vw] top-[5.5vh] w-[20.5vw] min-w-[150px] max-w-[305px] aspect-[4/3]",
    floatClass: "float-frame-tr",
    baseRotate: -15.5,
    parallaxX: -32,
    parallaxY: 22,
    parallaxRot: 2.1,
    duration: 1.55,
    delay: 0.06,
    frameThickness: 14,
    imgClassName:
      "sepia-[0.45] saturate-[0.60] brightness-[0.84] contrast-[0.95] group-hover:scale-105",
    zClass: "z-[21]",
  },
  {
    id: "frame-br",
    src: "/assets/painting-br.jpg",
    alt: "Citadelle Laferrière & Stone Arches",
    label: "Citadelle Laferrière · 1820",
    positionClass:
      "right-[-2.5vw] bottom-[14vh] w-[30.5vw] min-w-[210px] max-w-[460px] aspect-[4/3]",
    floatClass: "float-frame-br",
    baseRotate: -12,
    parallaxX: -46,
    parallaxY: -26,
    parallaxRot: -1.9,
    duration: 2.05,
    delay: 0.12,
    frameThickness: 18,
    imgClassName: "brightness-[0.88] contrast-[0.98] group-hover:scale-105",
    zClass: "z-[23]",
  },
];

interface MuseumHeroProps {
  onEnterGallery?: () => void;
  embedded?: boolean;
}

export function MuseumHero({ onEnterGallery, embedded = false }: MuseumHeroProps = {}) {
  const heroRef = useRef<HTMLElement | null>(null);
  const bgRef = useRef<HTMLDivElement | null>(null);
  const centerRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const frameRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [menuOpen, setMenuOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [audioOn, setAudioOn] = useState(false);

  // Subtle ambient audio toggle
  const toggleAudio = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audioOn) {
      audio.pause();
      setAudioOn(false);
    } else {
      audio.volume = 0.28;
      audio
        .play()
        .then(() => setAudioOn(true))
        .catch(() => setAudioOn(false));
    }
  };

  // GSAP entrance + independent multidirectional cursor parallax
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Gentle museum reveal entrance
      gsap.from(".hero-reveal", {
        opacity: 0,
        y: 18,
        duration: 1.25,
        ease: "power3.out",
        stagger: 0.08,
        clearProps: "transform",
      });

      gsap.from(".hero-frame-enter", {
        opacity: 0,
        scale: 0.94,
        duration: 1.4,
        ease: "power3.out",
        stagger: 0.1,
        delay: 0.12,
      });

      const handleMove = (e: PointerEvent) => {
        const nx = (e.clientX / window.innerWidth) * 2 - 1; // -1 to 1
        const ny = (e.clientY / window.innerHeight) * 2 - 1; // -1 to 1

        // Background wall subtle opposite depth shift
        if (bgRef.current) {
          gsap.to(bgRef.current, {
            x: nx * -10,
            y: ny * -7,
            duration: 2.2,
            ease: "power2.out",
            overwrite: "auto",
          });
        }

        // Center frame subtle anchor shift
        if (centerRef.current) {
          gsap.to(centerRef.current, {
            x: nx * -12,
            y: ny * -8,
            rotateY: nx * 1.4,
            rotateX: -ny * 1.1,
            duration: 1.8,
            ease: "power2.out",
            overwrite: "auto",
          });
        }

        // Center typography slight foreground depth separation
        if (titleRef.current) {
          gsap.to(titleRef.current, {
            x: nx * 6,
            y: ny * 4,
            duration: 1.5,
            ease: "power2.out",
            overwrite: "auto",
          });
        }

        // Independent surrounding frames — distinct distance, rotation, speed & delay
        SURROUNDING_FRAMES.forEach((f) => {
          const el = frameRefs.current[f.id];
          if (!el) return;
          gsap.to(el, {
            x: nx * f.parallaxX,
            y: ny * f.parallaxY,
            rotate: f.baseRotate + nx * f.parallaxRot + ny * (f.parallaxRot * 0.45),
            rotateY: nx * (f.parallaxRot * 1.5),
            rotateX: -ny * (f.parallaxRot * 1.2),
            duration: f.duration,
            delay: f.delay,
            ease: "power2.out",
            overwrite: "auto",
          });
        });
      };

      const handleReset = () => {
        if (bgRef.current) {
          gsap.to(bgRef.current, { x: 0, y: 0, duration: 2.0, ease: "power3.out" });
        }
        if (centerRef.current) {
          gsap.to(centerRef.current, {
            x: 0,
            y: 0,
            rotateX: 0,
            rotateY: 0,
            duration: 1.8,
            ease: "power3.out",
          });
        }
        if (titleRef.current) {
          gsap.to(titleRef.current, { x: 0, y: 0, duration: 1.6, ease: "power3.out" });
        }
        SURROUNDING_FRAMES.forEach((f) => {
          const el = frameRefs.current[f.id];
          if (!el) return;
          gsap.to(el, {
            x: 0,
            y: 0,
            rotate: f.baseRotate,
            rotateX: 0,
            rotateY: 0,
            duration: 2.0,
            ease: "power3.out",
          });
        });
      };

      // Subtle wheel-down opens the gallery modal (keeps hero strictly fullscreen)
      const handleWheel = (e: WheelEvent) => {
        if (embedded) return;
        if (e.deltaY > 40 && !menuOpen && !galleryOpen) {
          if (onEnterGallery) onEnterGallery();
          else setGalleryOpen(true);
        }
      };

      window.addEventListener("pointermove", handleMove, { passive: true });
      document.addEventListener("pointerleave", handleReset);
      window.addEventListener("wheel", handleWheel, { passive: true });

      return () => {
        window.removeEventListener("pointermove", handleMove);
        document.removeEventListener("pointerleave", handleReset);
        window.removeEventListener("wheel", handleWheel);
      };
    }, heroRef);

    return () => ctx.revert();
  }, [menuOpen, galleryOpen]);

  return (
    <main
      ref={heroRef}
      className="relative h-screen w-screen overflow-hidden bg-[#120908] select-none"
      style={{ perspective: "1400px" }}
    >
      {/* Hidden ambient soundtrack from workspace assets */}
      <audio ref={audioRef} src="/assets/ambient.mp3" loop preload="none" />

      {/* LAYER 0: Independent Museum Wall Background (Burgundy Damask + Walnut Wainscoting) */}
      <div
        ref={bgRef}
        className="pointer-events-none absolute -inset-[3%] z-[0] will-change-transform"
      >
        <img
          src="/assets/frame-replacement.jpg"
          alt="Antique museum gallery wall"
          className="h-full w-full object-cover brightness-[0.86] contrast-[1.06] saturate-[0.94]"
          draggable={false}
        />
        {/* Warm atmospheric depth wash across upper wall */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 64% 58% at 52% 46%, rgba(86,52,32,0.16) 0%, rgba(16,8,6,0.42) 100%)",
          }}
        />
      </div>

      {/* LAYER 1: Grand Center Framed Painting (Citadelle Laferrière) + Hero Typography */}
      <div className="pointer-events-none absolute inset-0 z-[10] flex items-center justify-center">
        <div
          ref={centerRef}
          className="hero-frame-enter relative -mt-[5vh] h-[68vh] w-[53vw] min-w-[320px] max-w-[820px] will-change-transform max-md:w-[86vw] max-md:h-[58vh]"
          style={{ transformStyle: "preserve-3d" }}
        >
          <AntiqueFrame
            src="/assets/painting-center.jpg"
            alt="Citadelle Laferrière above the misty mountains of Haiti"
            isCenter
            frameThickness={26}
            className="h-full w-full"
            imgClassName="brightness-[0.82] contrast-[0.98] saturate-[0.88] object-[center_42%]"
          >
            {/* Subtle darkening scrim behind center title for razor-sharp readability */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 68% 54% at 50% 34%, rgba(18,12,8,0.42) 0%, rgba(18,12,8,0.16) 56%, rgba(18,12,8,0) 85%)",
              }}
            />

            {/* Hero Typography nested inside the central painting frame, BEHIND the sand character */}
            <div
              ref={titleRef}
              className="hero-reveal pointer-events-none absolute inset-x-0 top-[7%] flex flex-col items-center text-center will-change-transform"
            >
              <span
                className="font-museum-script text-[clamp(1.15rem,2.1vw,1.95rem)] tracking-[0.02em] text-[#ede1cb]/95"
                style={{ textShadow: "0 2px 14px rgba(0,0,0,0.62)" }}
              >
                Echoes beyond the frame
              </span>
              <h1
                className="font-display-condensed mt-1 flex flex-col items-center font-semibold uppercase leading-[0.86] tracking-[0.01em] text-[#e9decb]"
                style={{
                  fontSize: "clamp(3.1rem, 8.1vw, 7.6rem)",
                  textShadow:
                    "0 8px 34px rgba(10, 6, 4, 0.72), 0 2px 6px rgba(0, 0, 0, 0.55)",
                }}
              >
                <span>HAITI</span>
                <span className="-mt-[0.03em]">DIASPORA</span>
              </h1>
            </div>
          </AntiqueFrame>
        </div>
      </div>

      {/* LAYER 2: Four Surrounding Interactive Paintings (independent parallax, float, rotation, hover) */}
      <div className="pointer-events-none absolute inset-0 z-[20]">
        {SURROUNDING_FRAMES.map((frame) => (
          <div
            key={frame.id}
            ref={(el) => {
              frameRefs.current[frame.id] = el;
            }}
            className={`hero-frame-enter pointer-events-auto absolute will-change-transform max-md:hidden ${frame.positionClass} ${frame.zClass}`}
            style={{
              transform: `rotate(${frame.baseRotate}deg)`,
              transformStyle: "preserve-3d",
            }}
          >
            <div className={`${frame.floatClass} group h-full w-full cursor-pointer transition-transform duration-700 ease-out hover:scale-[1.035]`}>
              <AntiqueFrame
                src={frame.src}
                alt={frame.alt}
                label={frame.label}
                frameThickness={frame.frameThickness}
                imgClassName={frame.imgClassName}
                className="h-full w-full"
              />
            </div>
          </div>
        ))}
      </div>

      {/* LAYER 3: GPU-Accelerated Interactive Sand Particle Character (Three.js + Custom GLSL) */}
      <SandParticleCharacter className="absolute inset-0 z-[30] h-full w-full" />

      {/* LAYER 4: Corner Blending, Depth-of-Field Blur, Irregular Vignette & Upper-Right Warm Glow */}
      {/* Outer left-top soft depth-of-field blur blending */}
      <div
        className="dof-left-top pointer-events-none absolute inset-0 z-[36]"
        style={{
          backdropFilter: "blur(3.6px)",
          WebkitBackdropFilter: "blur(3.6px)",
        }}
      />
      {/* Outer right-bottom soft depth-of-field blur blending */}
      <div
        className="dof-right-bottom pointer-events-none absolute inset-0 z-[36]"
        style={{
          backdropFilter: "blur(4px)",
          WebkitBackdropFilter: "blur(4px)",
        }}
      />
      {/* Irregular soft museum vignette (never uniform black border) */}
      <div className="museum-vignette pointer-events-none absolute inset-0 z-[38]" />

      {/* Warm diffused volumetric sunlight shaft from upper-right corner */}
      <div className="dof-top-right-glow pointer-events-none absolute inset-0 z-[39] opacity-80" />

      {/* Delicate analog museum film grain */}
      <div className="museum-grain pointer-events-none absolute inset-0 z-[40] opacity-[0.06] mix-blend-overlay" />

      {/* LAYER 5: Minimal Editorial Museum UI (exact reference placement) */}
      <header className="hero-reveal pointer-events-none absolute inset-x-0 top-0 z-[50] flex items-center justify-between px-[3.6vw] pt-[4.2vh]">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            setGalleryOpen(false);
            setMenuOpen(false);
          }}
          className="font-display-condensed pointer-events-auto text-[clamp(0.95rem,1.25vw,1.22rem)] font-light uppercase tracking-[0.38em] text-[#efe5d5]/92 transition-opacity hover:opacity-100"
          style={{ textShadow: "0 2px 12px rgba(0,0,0,0.65)" }}
        >
          HDV
          <span className="ml-3 hidden text-[0.72em] tracking-[0.3em] text-[#e5d5bc]/75 sm:inline">
            Haiti Diaspora Voice
          </span>
        </a>

        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className={`font-museum-serif pointer-events-auto text-[clamp(1.1rem,1.35vw,1.35rem)] italic tracking-[0.04em] text-[#f2e8d6]/95 transition-all hover:tracking-[0.09em] hover:text-white ${
            menuOpen || galleryOpen ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
          style={{ textShadow: "0 2px 12px rgba(0,0,0,0.65)" }}
        >
          Menu
        </button>
      </header>

      <footer className="hero-reveal pointer-events-none absolute inset-x-0 bottom-0 z-[50] flex items-end justify-between px-[4vw] pb-[5.2vh]">
        {/* Bottom-left editorial tagline */}
        <p
          className="font-museum-serif max-w-[260px] text-[clamp(1.05rem,1.55vw,1.52rem)] italic leading-[1.24] text-[#ede1cc]/92"
          style={{ textShadow: "0 2px 16px rgba(0,0,0,0.75)" }}
        >
          Wander through the
          <br />
          legacy of the first.
        </p>

        {/* Bottom-center primary CTA with thin hairline underline */}
        <button
          type="button"
          onClick={() => {
            if (onEnterGallery) onEnterGallery();
            else setGalleryOpen(true);
          }}
          className="font-museum-serif pointer-events-auto group relative flex flex-col items-center px-5 py-1.5 text-[clamp(1.2rem,1.75vw,1.68rem)] italic tracking-[0.03em] text-[#f5ebd8] transition-colors hover:text-white max-sm:hidden"
          style={{
            textShadow:
              "0 2px 18px rgba(10,6,4,0.95), 0 0 28px rgba(10,6,4,0.75)",
          }}
        >
          <span>Enter gallery</span>
          <span className="mt-1 h-[1px] w-[112%] bg-[#e6d2b1]/85 transition-all duration-500 group-hover:w-[126%] group-hover:bg-[#fff0d4]" />
        </button>

        {/* Bottom-right Scroll cue with vertical rule */}
        <button
          type="button"
          onClick={() => {
            if (onEnterGallery) onEnterGallery();
            else setGalleryOpen(true);
          }}
          className="font-museum-serif pointer-events-auto flex items-center gap-4 text-[clamp(0.95rem,1.15vw,1.12rem)] italic tracking-[0.03em] text-[#e8dcc6]/88 transition-colors hover:text-white"
          style={{ textShadow: "0 2px 14px rgba(0,0,0,0.75)" }}
        >
          <span>Scroll to enter</span>
          <span className="scroll-line-anim h-10 w-[1px] bg-[#e6d2b1]/75" />
        </button>
      </footer>

      {/* SLEEK MUSEUM MENU OVERLAY */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0f0806]/82 backdrop-blur-md transition-opacity"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="relative mx-6 w-full max-w-lg border border-[#b8935d]/35 bg-[#180f0c]/95 px-10 py-12 text-center shadow-[0_30px_90px_rgba(0,0,0,0.9)]"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="font-museum-script text-2xl text-[#d7bc90]">
              haitidiasporavoice.com
            </p>
            <h2 className="font-display-condensed mt-2 text-3xl uppercase tracking-[0.2em] text-[#f0e4d0]">
              Archive Menu
            </h2>
            <div className="mx-auto my-6 h-[1px] w-20 bg-[#b8935d]/45" />

            <nav className="flex flex-col gap-5">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setGalleryOpen(true);
                }}
                className="font-museum-serif text-xl italic text-[#ede0c9] transition-colors hover:text-[#fff6e6]"
              >
                Enter the Historical Gallery
              </button>
              <a
                href={YOUTUBE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-museum-serif text-xl italic text-[#ede0c9] transition-colors hover:text-[#fff6e6]"
              >
                Watch on YouTube (@HaitiDiasporaVoice-d3m)
              </a>
              <button
                type="button"
                onClick={toggleAudio}
                className="font-museum-serif text-lg italic text-[#cbb48c] transition-colors hover:text-[#f5e7cf]"
              >
                Ambient Score: {audioOn ? "Playing — The Dawn of Valor" : "Off (Click to listen)"}
              </button>
            </nav>

            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="font-display-condensed mt-9 text-xs uppercase tracking-[0.3em] text-[#b89a6c] transition-colors hover:text-[#efe0c4]"
            >
              Return to Hero
            </button>
          </div>
        </div>
      )}

      {/* MINIMAL GALLERY PREVIEW MODAL (keeps page strictly focused on fullscreen hero) */}
      {galleryOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#0d0705]/86 backdrop-blur-md"
          onClick={() => setGalleryOpen(false)}
        >
          <div
            className="relative mx-6 w-full max-w-2xl border border-[#b8935d]/40 bg-[#180f0b]/95 p-8 md:p-12 shadow-[0_30px_100px_rgba(0,0,0,0.92)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-museum-script text-2xl text-[#d7bc90]">
                  Educate · Awaken · Inspire
                </p>
                <h2 className="font-display-condensed mt-1 text-3xl uppercase tracking-[0.12em] text-[#f2e6d2] md:text-4xl">
                  Haiti Diaspora Voice
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setGalleryOpen(false)}
                className="font-museum-serif text-lg italic text-[#c9b086] hover:text-white"
              >
                Close
              </button>
            </div>

            <div className="my-6 h-[1px] w-full bg-gradient-to-r from-[#b8935d]/55 via-[#b8935d]/20 to-transparent" />

            <p className="font-museum-serif text-lg leading-relaxed text-[#e6d7be]/90">
              An independent archive dedicated to Haiti&apos;s true history, revolutionary
              legacy, and the enduring dignity of the global Black diaspora. From the
              Citadelle Laferrière to the Battle of Vertières, every frame carries the
              echoes of those who forged the first free Black republic.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-6">
              <a
                href={YOUTUBE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-display-condensed border border-[#caa369]/65 bg-[#caa369]/12 px-7 py-3 text-sm uppercase tracking-[0.22em] text-[#f5e9d4] transition-all hover:bg-[#caa369]/24 hover:border-[#e6c48c]"
              >
                Visit YouTube Channel
              </a>
              <button
                type="button"
                onClick={toggleAudio}
                className="font-museum-serif text-base italic text-[#cfb68d] underline decoration-[#b8935d]/45 underline-offset-4 hover:text-white"
              >
                {audioOn ? "Pause Ambient Score" : "Play Ambient Score"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
