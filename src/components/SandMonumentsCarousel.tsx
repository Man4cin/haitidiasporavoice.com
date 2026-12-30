"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface SandMonumentsCarouselProps {
  activeIndex: number; // 0 = Citadelle, 1 = Sans-Souci, 2 = Monument of Vertières
  active: boolean;
  className?: string;
}

const PARTICLE_COUNT = 42000;

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** 01 / 03 — Citadelle Laferrière atop dramatic mountain peak */
function generateCitadellePoints(count: number): Float32Array {
  const rng = seeded(1820);
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = rng();
    let x = 0, y = 0, z = 0;
    if (r < 0.42) {
      // Mountain peak base
      const h = rng();
      const spread = (1 - h) * 1.95 + 0.55;
      const a = rng() * Math.PI * 2;
      const rr = Math.pow(rng(), 0.55) * spread;
      x = Math.cos(a) * rr * 1.15;
      z = Math.sin(a) * rr * 0.78;
      y = -0.95 + h * 0.92;
    } else if (r < 0.86) {
      // Monumental fortress stone walls & prow bastion
      const part = rng();
      if (part < 0.45) {
        // Main rectangular citadel mass
        x = (rng() - 0.5) * 1.45;
        y = -0.08 + rng() * 0.72;
        z = (rng() - 0.5) * 0.78;
      } else if (part < 0.75) {
        // Iconic curved ship-prow tower on front-left
        const a = rng() * Math.PI * 2;
        const rad = 0.28 + rng() * 0.06;
        x = -0.68 + Math.cos(a) * rad;
        z = 0.14 + Math.sin(a) * rad;
        y = -0.25 + rng() * 1.02;
      } else {
        // Rear keep turret
        x = 0.42 + (rng() - 0.5) * 0.48;
        y = 0.4 + rng() * 0.42;
        z = -0.1 + (rng() - 0.5) * 0.48;
      }
    } else {
      // Circular stone plinth & loose atmospheric rim dust
      const a = rng() * Math.PI * 2;
      const rr = 1.6 + rng() * 0.55;
      x = Math.cos(a) * rr;
      z = Math.sin(a) * rr;
      y = -0.98 + (rng() - 0.5) * 0.08;
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}

/** 02 / 03 — Sans-Souci Palace classical grand facade & sweeping staircase */
function generateSansSouciPoints(count: number): Float32Array {
  const rng = seeded(1813);
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = rng();
    let x = 0, y = 0, z = 0;
    if (r < 0.46) {
      // Broad symmetrical palace facade & upper colonnade
      x = (rng() - 0.5) * 2.35;
      y = -0.18 + rng() * 0.88;
      // Carve subtle classical window arch gaps
      const bay = Math.abs(Math.sin(x * 7.8));
      z = (rng() - 0.5) * 0.34 - (bay > 0.72 && y > 0.05 && y < 0.48 ? 0.1 : 0);
    } else if (r < 0.68) {
      // Central raised pediment & cupola crown
      const t = rng();
      x = (rng() - 0.5) * (0.95 - t * 0.32);
      y = 0.65 + t * 0.34;
      z = (rng() - 0.5) * 0.28;
    } else if (r < 0.9) {
      // Sweeping grand double terrace staircase below
      const tier = Math.floor(rng() * 6) / 6;
      x = (rng() - 0.5) * (1.2 + tier * 0.85);
      y = -0.22 - tier * 0.74;
      z = 0.18 + tier * 0.68;
    } else {
      // Plinth dust
      const a = rng() * Math.PI * 2;
      const rr = 1.65 + rng() * 0.5;
      x = Math.cos(a) * rr;
      z = Math.sin(a) * rr;
      y = -0.98 + (rng() - 0.5) * 0.08;
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}

/** 03 / 03 — Heroic Monument of Vertières on stepped pedestal */
function generateVertieresPoints(count: number): Float32Array {
  const rng = seeded(1803);
  const out = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = rng();
    let x = 0, y = 0, z = 0;
    if (r < 0.38) {
      // Stepped heroic stone plinth
      const step = Math.floor(rng() * 3);
      const w = 1.45 - step * 0.32;
      x = (rng() - 0.5) * w * 1.45;
      z = (rng() - 0.5) * w * 0.75;
      y = -0.96 + step * 0.19 + rng() * 0.18;
    } else if (r < 0.88) {
      // Six ascending heroic bronze figures clustered along ridge
      const fig = Math.floor(rng() * 6);
      const fx = -0.82 + fig * 0.33;
      const fh = [0.76, 0.92, 1.05, 1.12, 0.96, 1.02][fig];
      const u = rng();
      const torsoY = -0.38 + u * fh;
      const bodyW = u > 0.78 ? 0.085 : 0.12;
      x = fx + (rng() - 0.5) * bodyW * (u > 0.55 && fig === 5 ? 1.8 : 1.0);
      z = (rng() - 0.5) * 0.18;
      y = torsoY;
    } else {
      // Rising flag banner pole silhouette on right
      if (rng() < 0.35) {
        x = 0.62 + (rng() - 0.5) * 0.03;
        y = -0.2 + rng() * 1.42;
        z = -0.06;
      } else {
        x = 0.62 + rng() * 0.48;
        y = 0.92 + Math.sin((x - 0.62) * 8.0) * 0.06 + (rng() - 0.5) * 0.28;
        z = -0.06 + Math.cos((x - 0.62) * 6.0) * 0.05;
      }
    }
    out[i * 3] = x;
    out[i * 3 + 1] = y;
    out[i * 3 + 2] = z;
  }
  return out;
}

const VERT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uMorph;
  uniform float uPixelRatio;
  uniform vec3 uCursorWorld;
  uniform float uCursorActive;

  attribute vec3 aTarget;
  attribute float aRand;

  varying float vShade;
  varying float vScatter;
  varying float vAlpha;

  void main() {
    // Fluid billowing particle morph through 3D space between monuments
    float arc = sin(uMorph * 3.14159265);
    vec3 swirlDir = normalize(vec3(sin(aRand * 41.2), cos(aRand * 27.9), sin(aRand * 19.3)) + vec3(0.001));
    vec3 pos = mix(position, aTarget, smoothstep(0.0, 1.0, uMorph));
    pos += swirlDir * arc * (0.65 + aRand * 1.15);

    // Gentle living sand drift
    pos.x += sin(uTime * 0.55 + pos.y * 2.2 + aRand * 11.0) * 0.012;
    pos.y += cos(uTime * 0.48 + pos.x * 2.0 + aRand * 9.0) * 0.01;

    // Cursor scatter physics
    float scatter = 0.0;
    if (uCursorActive > 0.01) {
      vec3 d = pos - uCursorWorld;
      float dist = length(vec3(d.x, d.y, d.z * 0.45));
      if (dist < 0.52) {
        float f = pow(1.0 - dist / 0.52, 1.8) * uCursorActive;
        pos += normalize(d + vec3(0.001)) * f * (0.28 + aRand * 0.3);
        pos += vec3(-d.y, d.x, 0.15) * f * 0.22;
        scatter = f;
      }
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float sizeBase = 2.0 + aRand * 1.8;
    gl_PointSize = clamp(sizeBase * uPixelRatio * (4.1 / max(1.4, -mvPos.z)) * (1.0 + scatter * 0.35), 1.3, 6.2);

    vShade = clamp(0.32 + (pos.y + 1.0) * 0.28 + (pos.x * 0.18) + (aRand - 0.5) * 0.16, 0.08, 1.0);
    vScatter = clamp(scatter + arc * 0.45, 0.0, 1.0);
    vAlpha = clamp(0.72 + vShade * 0.25 - arc * 0.18, 0.2, 0.98);
  }
`;

const FRAG_SHADER = /* glsl */ `
  varying float vShade;
  varying float vScatter;
  varying float vAlpha;

  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float edge = smoothstep(0.5, 0.14, d);

    vec3 darkSand = vec3(0.32, 0.23, 0.15);
    vec3 warmSand = vec3(0.74, 0.61, 0.44);
    vec3 sunlit   = vec3(0.93, 0.83, 0.66);

    vec3 col = mix(darkSand, warmSand, vShade);
    col = mix(col, sunlit, vScatter * 0.72);
    gl_FragColor = vec4(col, vAlpha * edge);
  }
`;

/**
 * 07 — Interactive GPU Sand Monuments Morphing Carousel
 */
export function SandMonumentsCarousel({
  activeIndex,
  active,
  className = "",
}: SandMonumentsCarouselProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const morphRef = useRef({ current: 0, targetIdx: activeIndex, fromIdx: activeIndex, animating: false });

  useEffect(() => {
    const m = morphRef.current;
    if (activeIndex !== m.targetIdx) {
      m.fromIdx = m.targetIdx;
      m.targetIdx = activeIndex;
      m.current = 0;
      m.animating = true;
    }
  }, [activeIndex]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 30);
    camera.position.set(0, 0.32, 4.9);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const sets = [
      generateCitadellePoints(PARTICLE_COUNT),
      generateSansSouciPoints(PARTICLE_COUNT),
      generateVertieresPoints(PARTICLE_COUNT),
    ];

    const randArr = new Float32Array(PARTICLE_COUNT);
    const rng = seeded(2026);
    for (let i = 0; i < PARTICLE_COUNT; i++) randArr[i] = rng();

    const geo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(new Float32Array(sets[0]), 3);
    const targetAttr = new THREE.BufferAttribute(new Float32Array(sets[0]), 3);
    geo.setAttribute("position", posAttr);
    geo.setAttribute("aTarget", targetAttr);
    geo.setAttribute("aRand", new THREE.BufferAttribute(randArr, 1));

    const uniforms = {
      uTime: { value: 0 },
      uMorph: { value: 1 },
      uPixelRatio: { value: dpr },
      uCursorWorld: { value: new THREE.Vector3(99, 99, 0) },
      uCursorActive: { value: 0 },
    };

    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT_SHADER,
      fragmentShader: FRAG_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });

    const points = new THREE.Points(geo, mat);
    points.position.set(0, -0.05, 0);
    scene.add(points);

    // Subtle circular museum plinth ring beneath monument
    const plinthGeo = new THREE.RingGeometry(1.52, 2.02, 72);
    const plinthMat = new THREE.MeshBasicMaterial({
      color: 0xc29e67,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.rotation.x = -Math.PI / 2;
    plinth.position.y = -1.03;
    scene.add(plinth);

    const raycaster = new THREE.Raycaster();
    const hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const ndc = new THREE.Vector2(0, 0);
    let inside = false;
    let lastLoadedFrom = -1;
    let lastLoadedTo = -1;

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      inside = true;
    };
    const onLeave = () => {
      inside = false;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!active) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      uniforms.uTime.value = t;

      // Handle smooth GPU sand morph between monuments
      const m = morphRef.current;
      if (m.fromIdx !== lastLoadedFrom || m.targetIdx !== lastLoadedTo) {
        (posAttr.array as Float32Array).set(sets[m.fromIdx]);
        (targetAttr.array as Float32Array).set(sets[m.targetIdx]);
        posAttr.needsUpdate = true;
        targetAttr.needsUpdate = true;
        lastLoadedFrom = m.fromIdx;
        lastLoadedTo = m.targetIdx;
      }

      if (m.animating) {
        m.current = Math.min(1, m.current + dt * 0.72);
        uniforms.uMorph.value = m.current;
        if (m.current >= 1) m.animating = false;
      }

      // Slow dignified pedestal rotation
      points.rotation.y = Math.sin(t * 0.16) * 0.24 + (inside ? ndc.x * 0.16 : 0);

      // Update cursor projection
      const targetAct = inside ? 1 : 0;
      uniforms.uCursorActive.value += (targetAct - uniforms.uCursorActive.value) * 0.12;
      if (inside) {
        raycaster.setFromCamera(ndc, camera);
        const hit = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(hitPlane, hit)) {
          // Rotate hit into local space
          const cos = Math.cos(-points.rotation.y);
          const sin = Math.sin(-points.rotation.y);
          const lx = hit.x * cos + hit.z * sin;
          const lz = -hit.x * sin + hit.z * cos;
          uniforms.uCursorWorld.value.set(lx, hit.y - points.position.y, lz);
        }
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
      geo.dispose();
      mat.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [active]);

  return <div ref={mountRef} className={`select-none ${className}`} />;
}
