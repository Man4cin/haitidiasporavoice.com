"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface CrystalSceneProps {
  imageSrc: string;
  variant: "citadelle" | "sanssouci";
  active: boolean;
  onClick?: () => void;
  className?: string;
}

/**
 * 04 & 05 — Floating 3D Faceted Glass Crystal Relic
 * Physical refractive glass crystal shell containing an interior parallax
 * historical Haitian environment + orbiting sand dust motes, reacting smoothly
 * to cursor movement with rotation, shimmering specular reflections, and subtle magnification.
 */
export function CrystalScene({
  imageSrc,
  variant,
  active,
  onClick,
  className = "",
}: CrystalSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 640;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0, 5.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const isCitadelle = variant === "citadelle";

    // Lighting — distinct atmosphere per civilization relic
    const amb = new THREE.AmbientLight(isCitadelle ? 0xd9be93 : 0xc4be98, 1.0);
    scene.add(amb);

    const keyLight = new THREE.DirectionalLight(isCitadelle ? 0xffe0ad : 0xeae2b4, 2.8);
    keyLight.position.set(4.5, 5.2, 4.2);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(isCitadelle ? 0xc88a45 : 0x8ea06d, 3.2, 16);
    rimLight.position.set(-3.8, -1.8, 3.0);
    scene.add(rimLight);

    const backLight = new THREE.PointLight(isCitadelle ? 0xf2cb88 : 0xd0d4a4, 2.6, 14);
    backLight.position.set(2.5, 3.0, -3.5);
    scene.add(backLight);

    const group = new THREE.Group();
    scene.add(group);

    // 1. Irregular faceted 3D crystal geometry (distinct shape per variant)
    const rawGeo = isCitadelle
      ? new THREE.OctahedronGeometry(1.58, 1)
      : new THREE.DodecahedronGeometry(1.48, 0);
    const posAttr = rawGeo.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      let x = posAttr.getX(i);
      let y = posAttr.getY(i);
      let z = posAttr.getZ(i);
      const scaleY = isCitadelle ? 1.24 : 1.08;
      const asym = Math.sin(x * 2.1 + y * 1.4) * (isCitadelle ? 0.14 : 0.12);
      const twist = Math.cos(z * 1.9 - y * 1.6) * 0.09;
      x *= 0.96 + asym;
      y *= scaleY + twist;
      z *= 0.72 + asym * 0.45;
      posAttr.setXYZ(i, x, y, z);
    }
    rawGeo.computeVertexNormals();

    // Physical translucent glass shell (no transmission FBO so interior painting shines crisply through facets)
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: isCitadelle ? 0xf5e5c4 : 0xdde0be,
      metalness: 0.14,
      roughness: 0.08,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      reflectivity: 0.95,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      side: THREE.FrontSide,
    });
    const crystalMesh = new THREE.Mesh(rawGeo, glassMat);
    crystalMesh.renderOrder = 3;
    group.add(crystalMesh);

    // Fine gilded crystalline edge wireframe for beveled antique light catches
    const edgesGeo = new THREE.EdgesGeometry(rawGeo, 14);
    const edgesMat = new THREE.LineBasicMaterial({
      color: isCitadelle ? 0xecd096 : 0xd2d6a3,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const edgeLines = new THREE.LineSegments(edgesGeo, edgesMat);
    edgeLines.renderOrder = 4;
    group.add(edgeLines);

    // 2. Interior parallax historical painting plane clipped naturally inside the relic
    const texLoader = new THREE.TextureLoader();
    const innerTex = texLoader.load(imageSrc);
    innerTex.colorSpace = THREE.SRGBColorSpace;

    const innerGeo = isCitadelle
      ? new THREE.OctahedronGeometry(1.18, 1)
      : new THREE.DodecahedronGeometry(1.14, 0);
    const innerPos = innerGeo.attributes.position;
    for (let i = 0; i < innerPos.count; i++) {
      const x = innerPos.getX(i);
      const y = innerPos.getY(i);
      const z = innerPos.getZ(i);
      innerPos.setXYZ(i, x * 0.92, y * (isCitadelle ? 1.18 : 1.04), z * 0.45);
    }
    innerGeo.computeVertexNormals();

    // Flat luminous painting card inside with subtle parallax depth
    const cardGeo = new THREE.PlaneGeometry(2.35, isCitadelle ? 2.65 : 2.35, 16, 16);
    const cardMat = new THREE.MeshBasicMaterial({
      map: innerTex,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const innerCard = new THREE.Mesh(cardGeo, cardMat);
    innerCard.position.set(0, 0, -0.05);
    innerCard.renderOrder = 1;
    // Soft radial mask via canvas alphaMap so image blends organically into crystal facets
    const maskCanvas = document.createElement("canvas");
    maskCanvas.width = 256;
    maskCanvas.height = 256;
    const mctx = maskCanvas.getContext("2d");
    if (mctx) {
      const grad = mctx.createRadialGradient(128, 128, 36, 128, 128, 122);
      grad.addColorStop(0, "rgba(255,255,255,1)");
      grad.addColorStop(0.68, "rgba(255,255,255,0.88)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      mctx.fillStyle = grad;
      mctx.fillRect(0, 0, 256, 256);
    }
    cardMat.alphaMap = new THREE.CanvasTexture(maskCanvas);
    group.add(innerCard);

    // 3. Orbiting matte golden-sand dust halo around the crystal
    const dustCount = 900;
    const dPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const r = 1.65 + Math.random() * 1.45;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      dPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      dPos[i * 3 + 1] = Math.cos(phi) * r * 1.05;
      dPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r * 0.72;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: isCitadelle ? 0xd9bb86 : 0xc6c897,
      size: 0.032,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    group.add(dustPoints);

    // Pointer hover parallax state
    const targetMouse = { x: 0, y: 0 };
    const smoothMouse = { x: 0, y: 0 };
    let hovered = false;

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    const onEnter = () => {
      hovered = true;
    };
    const onLeave = () => {
      hovered = false;
      targetMouse.x = 0;
      targetMouse.y = 0;
    };

    container.addEventListener("pointermove", onMove, { passive: true });
    container.addEventListener("pointerenter", onEnter);
    container.addEventListener("pointerleave", onLeave);

    const onResize = () => {
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 640;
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
      const t = clock.getElapsedTime();

      smoothMouse.x += (targetMouse.x - smoothMouse.x) * 0.065;
      smoothMouse.y += (targetMouse.y - smoothMouse.y) * 0.065;

      // Floating crystal motion + cursor tilt
      group.position.y = Math.sin(t * 0.72) * 0.14;
      group.rotation.y = Math.sin(t * 0.24) * 0.22 + smoothMouse.x * 0.52;
      group.rotation.x = Math.cos(t * 0.21) * 0.08 - smoothMouse.y * 0.34;

      // Subtle magnification on hover
      const targetScale = hovered ? 1.075 : 1.0;
      group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.08);

      // Independent parallax between crystal shell and inner historical painting
      innerCard.position.x = -smoothMouse.x * 0.28;
      innerCard.position.y = -smoothMouse.y * 0.22;
      innerCard.rotation.y = -smoothMouse.x * 0.18;

      // Slow counter-rotation of sand dust halo
      dustPoints.rotation.y = -t * 0.08 + smoothMouse.x * 0.2;
      dustPoints.rotation.z = t * 0.03;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerenter", onEnter);
      container.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
      rawGeo.dispose();
      glassMat.dispose();
      edgesGeo.dispose();
      edgesMat.dispose();
      innerGeo.dispose();
      cardGeo.dispose();
      cardMat.dispose();
      innerTex.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [imageSrc, variant, active]);

  return (
    <div
      ref={mountRef}
      onClick={onClick}
      className={`cursor-pointer select-none ${className}`}
      role="button"
      tabIndex={0}
      aria-label={`Inspect ${variant} relic`}
    />
  );
}
