"use client";

import React, { useEffect, useRef, useState } from "react";

interface CinematicLoaderProps {
  assets: string[];
  onComplete: () => void;
}

interface SandGrain {
  angle: number;
  ringR: number;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  size: number;
  alpha: number;
  tone: string;
  speed: number;
  driftPhase: number;
}

/**
 * 01 — Cinematic Sand Astrolabe Loader
 * Warm dark bronze environment where thousands of sand grains assemble into an
 * ancient astronomical astrolabe with independently rotating engraved rings,
 * tied to real asset preloading. At 100%, disintegrates inward into flowing
 * sand to seamlessly reveal the Hero section.
 */
export function CinematicLoader({ assets, onComplete }: CinematicLoaderProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState<"loading" | "dissolving" | "done">("loading");
  const progressRef = useRef(0);
  const phaseRef = useRef<"loading" | "dissolving" | "done">("loading");
  const dissolveStartRef = useRef(0);

  // Sync real asset preloading with smooth minimum pacing (~2.2s)
  useEffect(() => {
    let loadedCount = 0;
    const total = Math.max(assets.length, 1);
    const startTime = performance.now();
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const elapsed = performance.now() - startTime;
      const timeCap = Math.min(1, elapsed / 2200);
      const assetRatio = loadedCount / total;
      const next = Math.min(100, Math.round(Math.min(assetRatio * 0.65 + timeCap * 0.35, timeCap) * 100));
      progressRef.current = next;
      setProgress(next);

      if (next >= 100 && phaseRef.current === "loading") {
        phaseRef.current = "dissolving";
        dissolveStartRef.current = performance.now();
        setPhase("dissolving");
        setTimeout(() => {
          if (!cancelled) {
            phaseRef.current = "done";
            setPhase("done");
            onComplete();
          }
        }, 920);
        return;
      }
      requestAnimationFrame(tick);
    };

    assets.forEach((url) => {
      const img = new Image();
      const done = () => {
        loadedCount++;
      };
      img.onload = done;
      img.onerror = done;
      img.src = url;
    });

    const raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
    };
  }, [assets, onComplete]);

  // Sand grain assembly & rotating engraved astrolabe canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = window.innerWidth;
    let h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.scale(dpr, dpr);

    const cx = w / 2;
    const cy = h / 2;
    const baseR = Math.min(w, h) * 0.255;

    const tones = [
      "rgba(214, 184, 132,",
      "rgba(182, 148, 98,",
      "rgba(148, 114, 72,",
      "rgba(235, 212, 170,",
    ];

    const grains: SandGrain[] = [];
    const count = 2200;
    for (let i = 0; i < count; i++) {
      const isRing = i < 1650;
      const ringChoice = i % 3;
      const r = isRing
        ? baseR * (ringChoice === 0 ? 1.0 : ringChoice === 1 ? 0.78 : 0.52) + (Math.random() - 0.5) * 8
        : Math.random() * Math.max(w, h) * 0.62;
      const angle = Math.random() * Math.PI * 2;
      const spread = Math.max(w, h) * (0.45 + Math.random() * 0.45);
      const startAngle = Math.random() * Math.PI * 2;

      grains.push({
        angle,
        ringR: r,
        sx: cx + Math.cos(startAngle) * spread,
        sy: cy + Math.sin(startAngle) * spread,
        tx: cx + Math.cos(angle) * r,
        ty: cy + Math.sin(angle) * r,
        size: isRing ? 0.9 + Math.random() * 1.65 : 0.7 + Math.random() * 1.4,
        alpha: isRing ? 0.35 + Math.random() * 0.6 : 0.14 + Math.random() * 0.28,
        tone: tones[i % tones.length],
        speed: (ringChoice === 1 ? -1 : 1) * (0.12 + ringChoice * 0.08),
        driftPhase: Math.random() * Math.PI * 2,
      });
    }

    let rafId = 0;
    const t0 = performance.now();

    const drawEngravedRing = (
      radius: number,
      rot: number,
      ticks: number,
      opacity: number,
      dash: number[] = []
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.globalAlpha = opacity;

      ctx.strokeStyle = "#c9a66b";
      ctx.lineWidth = 1.1;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Engraved radial astronomical tick marks
      for (let i = 0; i < ticks; i++) {
        const a = (i / ticks) * Math.PI * 2;
        const major = i % 6 === 0;
        const len = major ? 10 : 4.5;
        ctx.strokeStyle = major ? "rgba(232, 198, 134, 0.72)" : "rgba(182, 146, 92, 0.42)";
        ctx.lineWidth = major ? 1.2 : 0.7;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (radius - len * 0.5), Math.sin(a) * (radius - len * 0.5));
        ctx.lineTo(Math.cos(a) * (radius + len * 0.5), Math.sin(a) * (radius + len * 0.5));
        ctx.stroke();
      }
      ctx.restore();
    };

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const t = (now - t0) * 0.001;
      const p = progressRef.current / 100;
      const easeP = 1 - Math.pow(1 - p, 2.6);

      let dissolveT = 0;
      if (phaseRef.current === "dissolving") {
        dissolveT = Math.min(1, (now - dissolveStartRef.current) / 880);
      }

      ctx.clearRect(0, 0, w, h);

      // Subtle warm dark bronze atmospheric background
      const bgGrad = ctx.createRadialGradient(cx, cy, baseR * 0.1, cx, cy, Math.max(w, h) * 0.72);
      bgGrad.addColorStop(0, "rgba(44, 28, 18, 0.96)");
      bgGrad.addColorStop(0.55, "rgba(22, 13, 9, 0.98)");
      bgGrad.addColorStop(1, "rgba(10, 6, 4, 1)");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // Faint upper-right warm light wash
      const glow = ctx.createRadialGradient(w * 0.9, h * 0.08, 10, w * 0.88, h * 0.12, w * 0.55);
      glow.addColorStop(0, "rgba(218, 166, 98, 0.16)");
      glow.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Engraved rotating bronze rings fade in as grains assemble
      const ringOpacity = Math.max(0, easeP * (1 - dissolveT * 1.15));
      if (ringOpacity > 0.01) {
        drawEngravedRing(baseR * 1.0, t * 0.11, 72, ringOpacity * 0.55);
        drawEngravedRing(baseR * 0.89, -t * 0.08, 36, ringOpacity * 0.35, [8, 10]);
        drawEngravedRing(baseR * 0.78, -t * 0.17, 48, ringOpacity * 0.62);
        drawEngravedRing(baseR * 0.52, t * 0.24, 24, ringOpacity * 0.45);
      }

      // Draw assembling / disintegrating sand grains
      for (let i = 0; i < grains.length; i++) {
        const g = grains[i];
        const isRing = i < 1650;
        let x: number;
        let y: number;
        let alpha = g.alpha;

        if (isRing) {
          const curAngle = g.angle + t * g.speed;
          const targetX = cx + Math.cos(curAngle) * g.ringR;
          const targetY = cy + Math.sin(curAngle) * g.ringR;

          // Assemble inward from ambient dust
          x = g.sx + (targetX - g.sx) * easeP;
          y = g.sy + (targetY - g.sy) * easeP;

          // Subtle organic drift
          x += Math.sin(t * 1.4 + g.driftPhase) * (1.8 + (1 - easeP) * 8);
          y += Math.cos(t * 1.1 + g.driftPhase) * (1.8 + (1 - easeP) * 8);

          // Dissolve: swirl inward toward center sand character
          if (dissolveT > 0) {
            const dEase = dissolveT * dissolveT;
            const swirlA = curAngle + dEase * 2.4;
            const nextR = g.ringR * (1 - dEase * 0.92);
            x = cx + Math.cos(swirlA) * nextR + Math.sin(g.driftPhase) * dEase * 60;
            y = cy + Math.sin(swirlA) * nextR + Math.cos(g.driftPhase) * dEase * 60;
            alpha *= 1 - dissolveT * 0.85;
          }
        } else {
          // Ambient atmospheric dust
          x = g.tx + Math.sin(t * 0.35 + g.driftPhase) * 28;
          y = g.ty + Math.cos(t * 0.28 + g.driftPhase) * 22;
          alpha *= 1 - dissolveT;
        }

        ctx.fillStyle = `${g.tone}${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, g.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    rafId = requestAnimationFrame(render);

    const handleResize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#0d0806] transition-opacity duration-700 ease-out ${
        phase === "dissolving" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      {/* Integrated centered antique emblem & live progress */}
      <div className="relative z-10 flex flex-col items-center text-center select-none">
        <span className="font-museum-script text-xl text-[#d9bd8c]/85 tracking-wide">
          haitidiasporavoice.com
        </span>
        <h2
          className="font-display-condensed mt-1 text-4xl font-light uppercase tracking-[0.42em] text-[#f0e4ce] md:text-5xl"
          style={{ textShadow: "0 4px 24px rgba(0,0,0,0.8)" }}
        >
          HDV
        </h2>
        <div className="mt-5 h-[1px] w-28 overflow-hidden bg-[#b8935d]/25">
          <div
            className="h-full bg-[#dec08a] transition-all duration-150 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="font-museum-serif mt-2.5 text-sm italic tracking-[0.22em] text-[#d6be96]/90">
          {String(progress).padStart(2, "0")}%
        </span>
      </div>

      {/* Subtle skip link */}
      <button
        type="button"
        onClick={() => {
          progressRef.current = 100;
          setProgress(100);
          phaseRef.current = "done";
          setPhase("done");
          onComplete();
        }}
        className="font-museum-serif absolute bottom-8 right-10 z-10 text-xs italic tracking-[0.18em] text-[#c7ae84]/65 transition-colors hover:text-[#f2e4ca]"
      >
        Skip intro
      </button>
    </div>
  );
}
