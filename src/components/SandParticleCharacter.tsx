"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

const TRAIL_COUNT = 28;

interface SandParticleCharacterProps {
  className?: string;
}

/** Deterministic fast PRNG for reproducible natural sand grain distribution */
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates the sculpted 3D draped human sand bust matching the reference
 * silhouette, 3/4 leftward head turn, rounded shoulders, diagonal cloak fold,
 * porous outer rim, and loose drifting ambient desert sand grains.
 */
function buildSandGeometry() {
  const rng = createRng(18040101); // Haiti independence seed

  const surfaceCount = 92000;
  const haloCount = 13500;
  const ambientCount = 3200;
  const totalCount = surfaceCount + haloCount + ambientCount;

  const positions = new Float32Array(totalCount * 3);
  const normals = new Float32Array(totalCount * 3);
  const seeds = new Float32Array(totalCount * 4); // x: rand1, y: sizeVar, z: layerType(0=body,1=halo,2=ambient), w: grainShade
  const delays = new Float32Array(totalCount); // individualized inertia/response factor

  let idx = 0;

  // Helper to push a particle
  const writeParticle = (
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    layer: number,
    sizeBase: number
  ) => {
    const i3 = idx * 3;
    const i4 = idx * 4;
    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;

    const nLen = Math.hypot(nx, ny, nz) || 1;
    normals[i3] = nx / nLen;
    normals[i3 + 1] = ny / nLen;
    normals[i3 + 2] = nz / nLen;

    seeds[i4] = rng();
    seeds[i4 + 1] = sizeBase * (0.65 + rng() * 0.95);
    seeds[i4 + 2] = layer;
    seeds[i4 + 3] = rng();

    delays[idx] = 0.72 + rng() * 0.65;
    idx++;
  };

  // Sample head/cranium/face turned slightly left (~26 deg) and tilted downward (~10 deg)
  const sampleHeadPoint = (jitter: number) => {
    const u = rng();
    const v = rng();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);

    let sx = Math.sin(phi) * Math.cos(theta);
    let sy = Math.cos(phi);
    let sz = Math.sin(phi) * Math.sin(theta);

    // Sculpted ovoid head proportions
    let rx = 0.34;
    let ry = 0.455;
    let rz = 0.38;

    // Slight taper toward lower jaw/chin
    if (sy < 0) {
      const chinT = Math.min(1, -sy);
      rx *= 1 - chinT * 0.24;
      rz *= 1 - chinT * 0.14;
      // Subtle forward chin projection
      if (sz > 0) {
        sz += chinT * 0.08 * (1 - Math.abs(sx));
      }
    } else {
      // Slightly fuller upper cranium
      rx *= 1 + Math.sin(sy * Math.PI) * 0.05;
    }

    let x = sx * rx;
    let y = sy * ry;
    let z = sz * rz;

    // Gentle downward nod (rotate X)
    const nod = 0.16;
    const yn = y * Math.cos(nod) - z * Math.sin(nod);
    const zn = y * Math.sin(nod) + z * Math.cos(nod);
    y = yn;
    z = zn;

    // Turn head left (~-30 deg around Y)
    const yaw = -0.52;
    const xr = x * Math.cos(yaw) + z * Math.sin(yaw);
    const zr = -x * Math.sin(yaw) + z * Math.cos(yaw);
    x = xr;
    z = zr;

    // Normal rotated identically
    let nx = sx / rx;
    let ny = sy / ry;
    let nz = sz / rz;
    const nyn = ny * Math.cos(nod) - nz * Math.sin(nod);
    const nzn = ny * Math.sin(nod) + nz * Math.cos(nod);
    ny = nyn;
    nz = nzn;
    const nxr = nx * Math.cos(yaw) + nz * Math.sin(yaw);
    const nzr = -nx * Math.sin(yaw) + nz * Math.cos(yaw);
    nx = nxr;
    nz = nzr;

    // Position head just above center matching reference
    const hx = x - 0.08;
    const hy = y + 0.34;
    const hz = z + 0.06;

    // Porous sand displacement along normal
    const d = (rng() - 0.42) * jitter;
    return {
      x: hx + nx * d * 0.28,
      y: hy + ny * d * 0.28,
      z: hz + nz * d * 0.28,
      nx,
      ny,
      nz,
    };
  };

  // Sample neck connector
  const sampleNeckPoint = (jitter: number) => {
    const t = rng(); // 0 bottom, 1 top
    const angle = rng() * Math.PI * 2;
    const r = 0.18 + (1 - t) * 0.06;
    let x = Math.cos(angle) * r - 0.04;
    let y = -0.04 + t * 0.22;
    let z = Math.sin(angle) * (r * 0.94) - 0.02;

    const nx = Math.cos(angle);
    const ny = 0.15;
    const nz = Math.sin(angle);
    const d = (rng() - 0.45) * jitter;

    return {
      x: x + nx * d,
      y: y + ny * d,
      z: z + nz * d,
      nx,
      ny,
      nz,
    };
  };

  // Sample draped mantle/cloak body with sculpted shoulder slope and fold creases
  const sampleCloakPoint = (jitter: number) => {
    const t = rng(); // 0 = neck/collar, 1 = bottom edge below frame
    const u = rng();
    // Bias sampling gently toward front hemisphere (+Z) so front silhouette is lush and dense
    const frontBias = Math.pow(rng(), 0.72);
    const angle =
      (frontBias < 0.72 ? -0.15 : 0) +
      (u * Math.PI * 2);

    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    // Broad sculpted cloak silhouette matching reference:
    // Tighter near the neck, sweeping softly outward on the right (sunlit shoulder)
    // and sloping gently downward to the left.
    const y = -0.02 - t * 1.62;

    // Asymmetric width curve — wider and fuller near bottom
    const profileX = 0.24 + Math.pow(t, 0.76) * 0.88;
    const profileZ = 0.19 + Math.pow(t, 0.82) * 0.44;

    // Asymmetry: right side (+X) has the prominent sweeping shoulder ridge
    const shoulderRidge =
      Math.exp(-Math.pow((t - 0.22) * 3.8, 2)) *
      Math.max(0, cosA) *
      0.16;

    // Diagonal collar wrap sloping down from right shoulder toward left chest
    const collarTilt = cosA * -0.11 * (1 - Math.min(1, t * 1.8));
    const yShaped = y + collarTilt;

    // Sculptural fabric folds sweeping diagonally across chest/cloak
    const foldPhase = cosA * 4.2 + t * 7.8 + sinA * 1.2;
    const foldDepth =
      (Math.sin(foldPhase) * 0.032 + Math.cos(t * 14.0 - cosA * 2.5) * 0.018) *
      (0.35 + t * 0.85);

    // Prominent raised diagonal cowl fold across upper chest
    const cowlLine = Math.abs(t - (0.14 + (1 - cosA) * 0.09));
    const cowlBump = Math.exp(-Math.pow(cowlLine * 13.0, 2)) * 0.048 * Math.max(0, sinA + 0.3);

    // Shift cloak subtly right relative to head center (matches reference composition)
    const centerX = 0.03 + t * 0.08;

    let x = centerX + cosA * (profileX + shoulderRidge + foldDepth);
    let z = sinA * (profileZ + foldDepth * 0.9 + cowlBump);

    // Compute smooth approximate surface normal including fold slope
    let nx = cosA * 0.92;
    let ny = 0.34 * (1 - t * 0.55) + Math.cos(foldPhase) * 0.16;
    let nz = sinA * 0.96 + Math.sin(foldPhase) * 0.12;

    const d = (rng() - 0.44) * jitter * (0.8 + t * 0.7);
    return {
      x: x + (nx / (Math.hypot(nx, ny, nz) || 1)) * d,
      y: yShaped + (ny / (Math.hypot(nx, ny, nz) || 1)) * d,
      z: z + (nz / (Math.hypot(nx, ny, nz) || 1)) * d,
      nx,
      ny,
      nz,
    };
  };

  // 1. Dense Sculpted Body Surface (head 34%, neck 7%, cloak 59%)
  for (let i = 0; i < surfaceCount; i++) {
    const r = rng();
    const p =
      r < 0.34
        ? sampleHeadPoint(0.036)
        : r < 0.41
          ? sampleNeckPoint(0.032)
          : sampleCloakPoint(0.034);
    // Keep front-facing hemisphere denser and slightly fuller for velvety matte sand opacity
    if (p.z < -0.18 && rng() < 0.65) {
      // Reflect sample toward front shell so visible surface looks richly sculpted
      p.z = Math.abs(p.z);
      p.nz = Math.abs(p.nz);
    }
    const size = r < 0.34 ? 1.35 + rng() * 0.95 : 1.45 + rng() * 1.05;
    writeParticle(p.x, p.y, p.z, p.nx, p.ny, p.nz, 0.0, size);
  }

  // 2. Porous Eroded Halo Rim — irregular wind-scattered edge grains
  for (let i = 0; i < haloCount; i++) {
    const r = rng();
    const p =
      r < 0.38
        ? sampleHeadPoint(0.18)
        : r < 0.44
          ? sampleNeckPoint(0.14)
          : sampleCloakPoint(0.22);

    // Push slightly outward along sunlit crest and edges for natural porous feathering
    const driftBoost = Math.pow(rng(), 1.6) * (p.nx > 0.1 ? 0.19 : 0.11);
    const x = p.x + p.nx * driftBoost + (rng() - 0.32) * 0.055;
    const y = p.y + p.ny * driftBoost * 0.65 + rng() * 0.05;
    const z = p.z + p.nz * driftBoost * 0.4 + (rng() - 0.5) * 0.05;

    writeParticle(x, y, z, p.nx, p.ny, p.nz, 1.0, 0.78 + rng() * 0.75);
  }

  // 3. Ambient Drifting Sand Dust Motes around the figure
  for (let i = 0; i < ambientCount; i++) {
    const spreadX = (rng() - 0.42) * 2.85;
    const spreadY = -1.45 + rng() * 2.45;
    const spreadZ = (rng() - 0.5) * 1.45;
    writeParticle(
      spreadX,
      spreadY,
      spreadZ,
      0.7,
      0.5,
      0.5,
      2.0,
      0.55 + rng() * 0.65
    );
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aNormal", new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 4));
  geometry.setAttribute("aDelay", new THREE.BufferAttribute(delays, 1));
  return geometry;
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSizeScale;
  uniform vec2 uMouseNdc;
  uniform vec3 uCursorWorld;
  uniform vec3 uCursorVel;
  uniform float uCursorActive;
  uniform vec3 uTrailPos[${TRAIL_COUNT}];
  uniform vec3 uTrailVel[${TRAIL_COUNT}];
  uniform float uTrailAge[${TRAIL_COUNT}];

  attribute vec3 aNormal;
  attribute vec4 aSeed;
  attribute float aDelay;

  varying float vShade;
  varying float vScatter;
  varying float vAlpha;
  varying float vLayer;
  varying float vSeed;

  // Compact smooth pseudo-curl turbulence for organic desert sand motion
  vec3 organicDrift(vec3 p, float t, float seed) {
    float wx = sin(p.y * 2.7 + t * 0.62 + seed * 19.3) * cos(p.z * 2.3 + t * 0.41);
    float wy = cos(p.x * 2.4 + t * 0.53 + seed * 11.7) * sin(p.z * 2.9 - t * 0.37);
    float wz = sin(p.x * 2.1 - t * 0.48 + seed * 27.1) * cos(p.y * 2.5 + t * 0.44);
    return vec3(wx, wy, wz);
  }

  void main() {
    float r1 = aSeed.x;
    float sizeVar = aSeed.y;
    float layer = aSeed.z;
    float grainTone = aSeed.w;

    vec3 pos = position;
    vec3 norm = normalize(aNormal);

    // Subtle idle breathing & dignified organic poise
    float breath = sin(uTime * 0.68) * 0.012;
    pos.y += breath * smoothstep(-0.2, 0.7, pos.y);
    pos.x += sin(uTime * 0.38 + pos.y * 1.4) * 0.008;

    // Very subtle parallax turn toward cursor for tactile depth
    float parallaxYaw = uMouseNdc.x * 0.065;
    float cY = cos(parallaxYaw);
    float sY = sin(parallaxYaw);
    pos.xz = mat2(cY, -sY, sY, cY) * pos.xz;
    norm.xz = mat2(cY, -sY, sY, cY) * norm.xz;
    pos.y += uMouseNdc.y * 0.025;

    // Continuous organic idle turbulence
    vec3 drift = organicDrift(pos * 1.35, uTime, r1);
    if (layer < 0.5) {
      // Sculpted body: subtle living surface vibration
      pos += drift * 0.0085;
    } else if (layer < 1.5) {
      // Porous rim halo: gentle drifting sand shedding into upper-right air
      float shed = fract(uTime * 0.065 + r1 * 13.7);
      pos += drift * 0.032;
      pos.x += shed * 0.065 * (0.4 + max(0.0, norm.x));
      pos.y += shed * 0.095;
    } else {
      // Ambient loose desert dust motes
      float cycle = fract(uTime * 0.035 + r1 * 7.3);
      pos.x += sin(uTime * 0.22 + r1 * 31.4) * 0.14 + cycle * 0.22;
      pos.y += (cycle - 0.5) * 0.38;
      pos.z += cos(uTime * 0.19 + r1 * 17.2) * 0.09;
    }

    // ---- GPU Cursor Wake & Swirl Physics (Spring-Return Trail Buffer) ----
    vec3 disp = vec3(0.0);
    float scatterEnergy = 0.0;

    // 1. Live cursor repulsion + swirl vortex
    if (uCursorActive > 0.001) {
      vec3 toParticle = pos - uCursorWorld;
      // Slightly deeper Z influence so front/back grains react smoothly together
      vec3 scaledDelta = vec3(toParticle.x, toParticle.y, toParticle.z * 0.42);
      float dist = length(scaledDelta);
      float speed = length(uCursorVel);
      float radius = 0.36 + min(speed * 0.14, 0.22);

      if (dist < radius) {
        float falloff = pow(1.0 - dist / radius, 1.85);
        vec3 dir = normalize(scaledDelta + vec3(0.0001, 0.0001, 0.0));
        // Swirling vortex perpendicular to cursor plane
        vec3 swirl = normalize(vec3(-dir.y, dir.x, (r1 - 0.5) * 0.7));
        float turb = 0.6 + r1 * 0.95;

        float pushMag = falloff * (0.22 + min(speed * 0.42, 0.52)) * turb * aDelay * uCursorActive;
        disp += dir * pushMag * 0.68;
        disp += swirl * pushMag * 0.46;
        disp += uCursorVel * falloff * 0.16 * turb;
        disp += drift * falloff * 0.09;
        scatterEnergy = max(scatterEnergy, falloff * min(1.0, 0.48 + speed * 0.9));
      }
    }

    // 2. Trailing wake impulses with smooth inertia & spring recovery
    for (int i = 0; i < ${TRAIL_COUNT}; i++) {
      float age = uTrailAge[i];
      if (age < 1.0 && age >= 0.0) {
        float life = 1.0 - age; // 1 = fresh, 0 = decayed
        // Elastic spring-return envelope
        float springEnv = life * life * (0.88 + 0.12 * sin(age * 11.0 + r1 * 6.28));
        vec3 tPos = uTrailPos[i];
        vec3 tVel = uTrailVel[i];
        vec3 delta = pos - tPos;
        vec3 sDelta = vec3(delta.x, delta.y, delta.z * 0.38);
        float d = length(sDelta);
        float tSpeed = length(tVel);
        float tRad = 0.30 + min(tSpeed * 0.16, 0.24) + age * 0.18;

        if (d < tRad) {
          float f = pow(1.0 - d / tRad, 1.95) * springEnv;
          vec3 dir = normalize(sDelta + vec3(0.0001));
          vec3 vortex = vec3(-dir.y, dir.x, sin(r1 * 21.3 + age * 5.0) * 0.45);
          float randKick = 0.55 + r1 * 1.15;

          disp += (dir * 0.14 + vortex * 0.16 + tVel * 0.19) * f * randKick * aDelay;
          disp += drift * f * 0.065;
          scatterEnergy = max(scatterEnergy, f * (0.55 + min(tSpeed * 0.9, 0.65)));
        }
      }
    }

    pos += disp;

    // ---- Matte Desert Sand Directional Lighting (warm upper-right sun) ----
    vec3 sunDir = normalize(vec3(0.76, 0.56, 0.54));
    vec3 fillDir = normalize(vec3(-0.6, 0.15, 0.6));
    float ndl = dot(norm, sunDir);
    float rimLight = pow(1.0 - max(0.0, norm.z), 2.35) * smoothstep(-0.2, 0.9, dot(norm, normalize(vec3(0.82, 0.48, 0.2))));
    float softFill = max(0.0, dot(norm, fillDir)) * 0.16;

    // Subtle per-grain matte variation matching natural sandstone/desert quartz
    float baseShade = smoothstep(-0.55, 0.92, ndl) * 0.84 + rimLight * 0.38 + softFill;
    baseShade = clamp(baseShade + (grainTone - 0.5) * 0.16, 0.04, 1.0);

    // Lower torso gently dissolves into the dark wooden museum wainscoting
    float bottomFade = smoothstep(-1.58, -0.58, pos.y);
    float edgeSoft = layer < 0.5 ? 1.0 : (layer < 1.5 ? 0.66 : 0.36);

    // Subtle density occlusion in shadow recesses
    float opacity = bottomFade * edgeSoft * (layer < 0.5 ? (0.88 + baseShade * 0.12) : (0.52 + baseShade * 0.42));
    if (layer > 1.5) {
      opacity *= smoothstep(1.2, 0.1, length(pos.xy - vec2(0.0, 0.1)) * 0.58);
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Perspective-correct grain sizing (individual natural sand grains, lush core density)
    float distAtten = 4.75 / max(1.2, -mvPosition.z);
    float scatterGrow = 1.0 + scatterEnergy * 0.38;
    gl_PointSize = clamp(sizeVar * uSizeScale * uPixelRatio * distAtten * scatterGrow, 1.25, 7.2);

    vShade = baseShade;
    vScatter = clamp(scatterEnergy, 0.0, 1.0);
    vAlpha = clamp(opacity + vScatter * 0.18, 0.0, 1.0);
    vLayer = layer;
    vSeed = grainTone;
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  varying float vShade;
  varying float vScatter;
  varying float vAlpha;
  varying float vLayer;
  varying float vSeed;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Slightly soft, irregular matte mineral sand grain silhouette
    float alphaShape = smoothstep(0.5, 0.14, d);

    // Realistic matte desert sand palette (no metallic gold or neon glow)
    vec3 deepShadowSand = vec3(0.24, 0.17, 0.12);   // Deep warm umber shadow
    vec3 midUmberSand   = vec3(0.49, 0.37, 0.26);   // Shaded muted dune sand
    vec3 warmOchreSand  = vec3(0.72, 0.59, 0.43);   // Sunlit desert sand
    vec3 brightCrest    = vec3(0.87, 0.76, 0.58);   // Upper-right sunlit grain crest
    vec3 disturbedWarm  = vec3(0.93, 0.84, 0.67);   // Lighter warm sand reaction when scattered

    vec3 col;
    if (vShade < 0.42) {
      col = mix(deepShadowSand, midUmberSand, vShade / 0.42);
    } else if (vShade < 0.78) {
      col = mix(midUmberSand, warmOchreSand, (vShade - 0.42) / 0.36);
    } else {
      col = mix(warmOchreSand, brightCrest, (vShade - 0.78) / 0.22);
    }

    // Subtle per-grain color variance (quartz / silt / amber speckles)
    col *= 0.88 + vSeed * 0.24;

    // Temporarily warm and lighten disturbed particles in the cursor wake
    col = mix(col, disturbedWarm, vScatter * 0.72);

    // Slightly soften halo and ambient motes
    float finalAlpha = vAlpha * alphaShape;
    if (vLayer > 1.5) {
      finalAlpha *= 0.62;
    }

    gl_FragColor = vec4(col, finalAlpha);
  }
`;

export function SandParticleCharacter({ className = "" }: SandParticleCharacterProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 30);
    camera.position.set(0, -0.14, 4.15);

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

    // Build GPU particle system
    const geometry = buildSandGeometry();

    const trailPos: THREE.Vector3[] = [];
    const trailVel: THREE.Vector3[] = [];
    const trailAge: number[] = [];
    for (let i = 0; i < TRAIL_COUNT; i++) {
      trailPos.push(new THREE.Vector3(99, 99, 0));
      trailVel.push(new THREE.Vector3(0, 0, 0));
      trailAge.push(2.0);
    }

    const uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uSizeScale: { value: Math.max(1.35, Math.min(2.1, height / 520)) },
      uMouseNdc: { value: new THREE.Vector2(0, 0) },
      uCursorWorld: { value: new THREE.Vector3(99, 99, 0) },
      uCursorVel: { value: new THREE.Vector3(0, 0, 0) },
      uCursorActive: { value: 0 },
      uTrailPos: { value: trailPos },
      uTrailVel: { value: trailVel },
      uTrailAge: { value: trailAge },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending, // Matte sand — avoids artificial glowing blowout
    });

    const points = new THREE.Points(geometry, material);
    // Position character lower so crown cleanly meets lower edge of "DIASPORA" (exact reference match)
    points.position.set(0.01, -0.58, 0.0);
    scene.add(points);

    // Pointer tracking projected onto the character's z=0 plane
    const raycaster = new THREE.Raycaster();
    const hitPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    const targetNdc = new THREE.Vector2(0, 0);
    const smoothNdc = new THREE.Vector2(0, 0);
    const prevWorld = new THREE.Vector3(0, 0, 0);
    const currWorld = new THREE.Vector3(0, 0, 0);
    const instVel = new THREE.Vector3(0, 0, 0);

    let pointerInside = false;
    let hasPrevWorld = false;
    let cursorActiveSmooth = 0;
    let trailHead = 0;
    let lastEmitTime = 0;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerInside = true;
    };

    const handlePointerLeave = () => {
      pointerInside = false;
      hasPrevWorld = false;
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    document.addEventListener("pointerleave", handlePointerLeave);

    const handleResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      uniforms.uPixelRatio.value = nextDpr;
      uniforms.uSizeScale.value = Math.max(1.35, Math.min(2.1, h / 520));
    };

    window.addEventListener("resize", handleResize);

    // Animation loop
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      uniforms.uTime.value = elapsed;

      // Smooth NDC for dignified subtle head/body parallax
      smoothNdc.lerp(targetNdc, 0.065);
      uniforms.uMouseNdc.value.copy(smoothNdc);

      // Smooth cursor active envelope
      const targetActive = pointerInside ? 1.0 : 0.0;
      cursorActiveSmooth += (targetActive - cursorActiveSmooth) * (pointerInside ? 0.16 : 0.06);
      uniforms.uCursorActive.value = cursorActiveSmooth;

      // Project cursor into particle local space
      if (pointerInside) {
        raycaster.setFromCamera(targetNdc, camera);
        const intersection = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(hitPlane, intersection)) {
          // Convert world intersection into points local space
          currWorld.copy(intersection).sub(points.position);

          if (!hasPrevWorld) {
            prevWorld.copy(currWorld);
            hasPrevWorld = true;
          }

          instVel.copy(currWorld).sub(prevWorld).divideScalar(Math.max(dt, 0.008));
          // Clamp extreme spikes from rapid tab switches
          if (instVel.length() > 7.5) instVel.setLength(7.5);

          uniforms.uCursorWorld.value.lerp(currWorld, 0.42);
          uniforms.uCursorVel.value.lerp(instVel, 0.28);

          // Emit wake trail impulse when cursor moves or hovers nearby
          const movedDist = currWorld.distanceTo(prevWorld);
          if (elapsed - lastEmitTime > 0.024 && (movedDist > 0.008 || elapsed - lastEmitTime > 0.085)) {
            trailPos[trailHead].copy(currWorld);
            trailVel[trailHead].copy(uniforms.uCursorVel.value);
            trailAge[trailHead] = 0.0;
            trailHead = (trailHead + 1) % TRAIL_COUNT;
            lastEmitTime = elapsed;
          }

          prevWorld.copy(currWorld);
        }
      } else {
        uniforms.uCursorVel.value.multiplyScalar(0.88);
      }

      // Age trail impulses smoothly for spring-like recovery
      for (let i = 0; i < TRAIL_COUNT; i++) {
        if (trailAge[i] < 1.0) {
          trailAge[i] += dt * 0.72; // ~1.38s organic settle back
          if (trailAge[i] > 1.0) trailAge[i] = 2.0;
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handlePointerMove);
      document.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("resize", handleResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    />
  );
}
