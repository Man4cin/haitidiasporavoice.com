"use client";

import React from "react";

interface AntiqueFrameProps {
  src: string;
  alt: string;
  label?: string;
  className?: string;
  imgClassName?: string;
  frameThickness?: number; // px for outer molding
  isCenter?: boolean;
  children?: React.ReactNode;
}

/**
 * Rich multi-layered antique carved gilded museum picture frame built with
 * procedural metallic gradients, inner rabbet fillet, carved bead-and-reel SVG
 * ornament pattern, and deep drop shadows — zero pixelation at any resolution.
 */
export function AntiqueFrame({
  src,
  alt,
  label,
  className = "",
  imgClassName = "",
  frameThickness = 18,
  isCenter = false,
  children,
}: AntiqueFrameProps) {
  const outerBorder = isCenter ? Math.max(frameThickness, 24) : frameThickness;
  const innerFillet = isCenter ? 6 : 4;

  return (
    <div
      className={`relative select-none ${className}`}
      style={{
        padding: `${outerBorder}px`,
        background:
          "linear-gradient(142deg, #6d5230 0%, #3d2c19 14%, #8a693d 28%, #2e2012 45%, #755834 62%, #4a351e 79%, #947243 92%, #3a2917 100%)",
        boxShadow: isCenter
          ? "0 30px 90px rgba(0,0,0,0.88), 0 10px 30px rgba(0,0,0,0.7), inset 0 2px 3px rgba(242,208,140,0.42), inset 0 -3px 8px rgba(0,0,0,0.88)"
          : "0 26px 65px rgba(0,0,0,0.82), 0 8px 22px rgba(0,0,0,0.68), inset 0 1px 2px rgba(242,208,140,0.48), inset 0 -2px 6px rgba(0,0,0,0.85)",
        borderRadius: "2px",
      }}
    >
      {/* Carved baroque molding relief overlay (SVG pattern around frame edge) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `
            repeating-linear-gradient(90deg, rgba(245,212,145,0.22) 0px, rgba(245,212,145,0.22) 2px, rgba(28,18,10,0.35) 2px, rgba(28,18,10,0.35) 5px, rgba(168,128,72,0.18) 5px, rgba(168,128,72,0.18) 8px, rgba(20,12,6,0.3) 8px, rgba(20,12,6,0.3) 12px),
            repeating-linear-gradient(180deg, rgba(245,212,145,0.14) 0px, rgba(245,212,145,0.14) 2px, rgba(22,14,8,0.28) 2px, rgba(22,14,8,0.28) 6px)
          `,
          mixBlendMode: "overlay",
          opacity: 0.72,
          borderRadius: "2px",
        }}
      />

      {/* Top/Right warm specular catch-light from upper-right light shaft */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(225deg, rgba(244,204,132,0.46) 0%, rgba(196,150,86,0.16) 24%, rgba(0,0,0,0) 56%, rgba(14,8,4,0.46) 100%)",
          borderRadius: "2px",
        }}
      />

      {/* Beveled outer lip */}
      <div
        className="pointer-events-none absolute"
        style={{
          inset: "4px",
          border: "1px solid rgba(235, 198, 126, 0.32)",
          boxShadow:
            "inset 0 0 0 2px rgba(24, 15, 8, 0.62), inset 0 0 0 4px rgba(178, 138, 78, 0.32)",
        }}
      />

      {/* Secondary sculpted gilded bead molding */}
      <div
        className="pointer-events-none absolute"
        style={{
          inset: `${Math.round(outerBorder * 0.44)}px`,
          border: "2px solid rgba(42, 28, 14, 0.72)",
          boxShadow:
            "0 0 0 1px rgba(222, 182, 110, 0.34), inset 0 0 0 1px rgba(222, 182, 110, 0.28)",
        }}
      />

      {/* Corner acanthus filigree accents */}
      {[
        "top-1 left-1",
        "top-1 right-1 scale-x-[-1]",
        "bottom-1 left-1 scale-y-[-1]",
        "bottom-1 right-1 scale-[-1]",
      ].map((pos, idx) => (
        <svg
          key={idx}
          viewBox="0 0 48 48"
          className={`pointer-events-none absolute h-7 w-7 opacity-70 ${pos} ${
            isCenter ? "md:h-10 md:w-10" : "md:h-8 md:w-8"
          }`}
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M3 3h22c-6 2-11 7-13 13C10 10 6 7 3 3Z"
            fill="rgba(226,188,118,0.42)"
          />
          <path
            d="M4 4c7 2 14 2 20-1-7 4-13 10-17 17 3-6 3-11-3-16Z"
            stroke="rgba(34,22,10,0.65)"
            strokeWidth="1.2"
          />
          <circle cx="9" cy="9" r="2.2" fill="rgba(244,212,148,0.55)" />
        </svg>
      ))}

      {/* Inner gilded slip / fillet */}
      <div
        className="relative h-full w-full overflow-hidden"
        style={{
          padding: `${innerFillet}px`,
          background:
            "linear-gradient(135deg, #2b1d10 0%, #6f522e 26%, #2f2012 52%, #8b6a3b 82%, #3a2816 100%)",
          boxShadow:
            "inset 0 2px 6px rgba(0,0,0,0.92), 0 0 0 1px rgba(235, 198, 128, 0.34)",
        }}
      >
        {/* Canvas opening */}
        <div className="relative h-full w-full overflow-hidden bg-[#1a120d]">
          <img
            src={src}
            alt={alt}
            draggable={false}
            className={`h-full w-full object-cover transition-transform duration-700 ease-out ${imgClassName}`}
          />

          {/* Aged varnish / museum canvas patina */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(220deg, rgba(218, 166, 98, 0.16) 0%, rgba(160, 118, 68, 0.04) 42%, rgba(22, 14, 10, 0.28) 100%)",
              mixBlendMode: "multiply",
            }}
          />

          {/* Soft inner frame shadow */}
          <div className="painting-vignette pointer-events-none absolute inset-0" />

          {/* Optional subtle caption plaque on hover */}
          {label && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#120b08]/85 via-[#120b08]/35 to-transparent px-3 pb-2.5 pt-6 opacity-0 transition-opacity duration-500 group-hover:opacity-100">
              <p className="font-museum-serif text-[11px] italic tracking-[0.14em] text-[#efe0c4]/90 md:text-xs">
                {label}
              </p>
            </div>
          )}

          {children}
        </div>
      </div>
    </div>
  );
}
