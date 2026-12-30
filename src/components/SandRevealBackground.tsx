"use client";

import React, { useEffect, useRef } from "react";

interface SandRevealBackgroundProps {
  images: string[];
  /** Palette matching the exact section background so images stay 100% hidden initially */
  palette: {
    center: string;
    mid: string;
    edge: string;
    grain: string;
    grainHighlight: string;
  };
  active: boolean;
}

interface RevealImpulse {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number; // 0..1 (1 = fully closed after ~1.8s)
  seed: number;
  lobes: { ox: number; oy: number; r: number }[];
}

interface SwirlingGrain {
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  seed: number;
  bright: boolean;
}

/**
 * Interactive organic sand-reveal background exclusively for the Sans-Souci
 * and Vertières sections. All underlying historical images remain completely
 * hidden until the cursor sweeps across, dispersing irregular feathered gaps
 * in the sand with live swirling grains that naturally flow back in ~1.8s.
 */
export function SandRevealBackground({
  images,
  palette,
  active,
}: SandRevealBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let w = canvas.clientWidth || window.innerWidth;
    let h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.max(1, Math.floor(w * dpr));
    canvas.height = Math.max(1, Math.floor(h * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Pre-render the opaque textured sand cover onto an offscreen canvas matching exact section colors
    const coverCanvas = document.createElement("canvas");
    coverCanvas.width = Math.max(1, Math.floor(w));
    coverCanvas.height = Math.max(1, Math.floor(h));
    const cctx = coverCanvas.getContext("2d");

    const paintCover = () => {
      if (!cctx) return;
      coverCanvas.width = Math.max(1, Math.floor(w));
      coverCanvas.height = Math.max(1, Math.floor(h));
      const grad = cctx.createRadialGradient(
        w * 0.52,
        h * 0.44,
        Math.min(w, h) * 0.08,
        w * 0.5,
        h * 0.5,
        Math.max(w, h) * 0.72
      );
      grad.addColorStop(0, palette.center);
      grad.addColorStop(0.54, palette.mid);
      grad.addColorStop(1, palette.edge);
      cctx.fillStyle = grad;
      cctx.fillRect(0, 0, w, h);

      // Subtle tactile matte sand grain speckles baked into the cover
      const count = Math.min(7500, Math.floor((w * h) / 220));
      for (let i = 0; i < count; i++) {
        const gx = Math.random() * w;
        const gy = Math.random() * h;
        const gs = 0.6 + Math.random() * 1.3;
        cctx.fillStyle = i % 3 === 0 ? palette.grainHighlight : palette.grain;
        cctx.globalAlpha = 0.08 + Math.random() * 0.14;
        cctx.fillRect(gx, gy, gs, gs);
      }
      cctx.globalAlpha = 1;
    };
    paintCover();

    const impulses: RevealImpulse[] = [];
    const grains: SwirlingGrain[] = [];
    let lastPos: { x: number; y: number } | null = null;
    let lastTime = performance.now();
    let emitAccum = 0;

    // Seed displaced swirling sand particles along revealed paths
    const spawnGrains = (x: number, y: number, vx: number, vy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        if (grains.length > 420) grains.shift();
        const a = Math.random() * Math.PI * 2;
        const dist = 6 + Math.random() * 34;
        const hx = x + Math.cos(a) * dist;
        const hy = y + Math.sin(a) * dist;
        const burst = 1.6 + Math.random() * 3.8;
        grains.push({
          hx,
          hy,
          x: hx,
          y: hy,
          vx: Math.cos(a) * burst + vx * 0.18 + (Math.random() - 0.5) * 1.4,
          vy: Math.sin(a) * burst + vy * 0.18 + (Math.random() - 0.5) * 1.4,
          size: 0.9 + Math.random() * 2.1,
          alpha: 0.45 + Math.random() * 0.5,
          seed: Math.random() * Math.PI * 2,
          bright: Math.random() > 0.35,
        });
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

      const vx = lastPos ? Math.max(-28, Math.min(28, x - lastPos.x)) : 0;
      const vy = lastPos ? Math.max(-28, Math.min(28, y - lastPos.y)) : 0;
      const speed = Math.hypot(vx, vy);

      emitAccum += speed;
      if (!lastPos || emitAccum > 14 || speed > 4) {
        emitAccum = 0;
        const baseR = 68 + Math.min(speed * 2.8, 56);
        const lobes = Array.from({ length: 5 }, (_, idx) => {
          const a = (idx / 5) * Math.PI * 2 + Math.random() * 0.9;
          const off = baseR * (0.28 + Math.random() * 0.32);
          return {
            ox: Math.cos(a) * off,
            oy: Math.sin(a) * off,
            r: baseR * (0.48 + Math.random() * 0.42),
          };
        });
        impulses.push({
          x,
          y,
          vx,
          vy,
          radius: baseR,
          age: 0,
          seed: Math.random() * 100,
          lobes,
        });
        if (impulses.length > 42) impulses.shift();
        spawnGrains(x, y, vx, vy, Math.min(18, 7 + Math.floor(speed * 0.4)));
      }
      lastPos = { x, y };
    };

    const onPointerLeave = () => {
      lastPos = null;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("pointerleave", onPointerLeave);

    const onResize = () => {
      w = canvas.clientWidth || window.innerWidth;
      h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      paintCover();
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      // 1. Draw full opaque sand cover (keeps underlying images 100% hidden initially)
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(coverCanvas, 0, 0, w, h);

      // 2. Carve organic irregular feathered apertures along cursor wake (auto-close in ~1.75s)
      if (impulses.length > 0) {
        ctx.globalCompositeOperation = "destination-out";
        for (let i = impulses.length - 1; i >= 0; i--) {
          const imp = impulses[i];
          imp.age += dt * 0.56; // ~1.78s natural sand re-cover
          if (imp.age >= 1) {
            impulses.splice(i, 1);
            continue;
          }
          // Smooth inward easing as sand flows back
          const life = 1 - imp.age;
          const ease = life * life * (3 - 2 * life);
          const driftX = imp.vx * imp.age * 1.4 + Math.sin(now * 0.002 + imp.seed) * 6 * imp.age;
          const driftY = imp.vy * imp.age * 1.4 + Math.cos(now * 0.0018 + imp.seed) * 6 * imp.age;

          for (let l = 0; l < imp.lobes.length; l++) {
            const lobe = imp.lobes[l];
            const lx = imp.x + lobe.ox * (0.8 + imp.age * 0.25) + driftX;
            const ly = imp.y + lobe.oy * (0.8 + imp.age * 0.25) + driftY;
            const lr = Math.max(2, lobe.r * (0.35 + ease * 0.72));
            const maskGrad = ctx.createRadialGradient(lx, ly, lr * 0.08, lx, ly, lr);
            maskGrad.addColorStop(0, `rgba(0,0,0,${(0.92 * ease).toFixed(3)})`);
            maskGrad.addColorStop(0.55, `rgba(0,0,0,${(0.52 * ease).toFixed(3)})`);
            maskGrad.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = maskGrad;
            ctx.beginPath();
            ctx.arc(lx, ly, lr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.globalCompositeOperation = "source-over";
      }

      // 3. Animate displaced sand grains swirling outward then flowing back inward with spring inertia
      for (let i = grains.length - 1; i >= 0; i--) {
        const g = grains[i];
        const dx = g.hx - g.x;
        const dy = g.hy - g.y;
        // Spring return force + subtle organic turbulence
        g.vx += dx * 2.8 * dt + Math.sin(now * 0.004 + g.seed) * 8 * dt;
        g.vy += dy * 2.8 * dt + Math.cos(now * 0.0036 + g.seed) * 8 * dt;
        g.vx *= 0.91;
        g.vy *= 0.91;
        g.x += g.vx;
        g.y += g.vy;
        g.alpha -= dt * 0.56;

        if (g.alpha <= 0.02) {
          grains.splice(i, 1);
          continue;
        }
        ctx.fillStyle = g.bright ? palette.grainHighlight : palette.grain;
        ctx.globalAlpha = Math.max(0, Math.min(1, g.alpha));
        ctx.beginPath();
        ctx.arc(g.x, g.y, g.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("resize", onResize);
    };
  }, [active, palette]);

  if (!active) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-[0] overflow-hidden" aria-hidden="true">
      {/* Underlying 2×2 historical image collage (100% hidden beneath the sand cover initially) */}
      <div className="absolute inset-0 grid grid-cols-2 grid-rows-2">
        {images.slice(0, 4).map((src, i) => (
          <div key={`${src}-${i}`} className="relative h-full w-full overflow-hidden">
            <img
              src={src}
              alt=""
              draggable={false}
              className="h-full w-full object-cover sepia-[0.28] contrast-[1.04] brightness-[0.82]"
            />
          </div>
        ))}
      </div>

      {/* Organic textured sand cover + live cursor dispersion canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
