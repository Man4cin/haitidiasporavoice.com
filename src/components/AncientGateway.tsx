"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface AncientGatewayProps {
  active: boolean;
  className?: string;
}

/**
 * 06 — The Ancient Concentric Bronze & Stone Gateway Tunnel
 * Multi-layered counter-rotating ancient carved rings with warm golden inner
 * edges, atmospheric depth fog, suspended dust, and a swirling sand vortex core.
 */
export function AncientGateway({ active, className = "" }: AncientGatewayProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x140d09, 0.085);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.1, 60);
    camera.position.set(0, 0, 8.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const amb = new THREE.AmbientLight(0x8e6b43, 0.9);
    scene.add(amb);

    const centerGlow = new THREE.PointLight(0xe5b973, 4.2, 22);
    centerGlow.position.set(0, 0, -3.5);
    scene.add(centerGlow);

    const upperKey = new THREE.DirectionalLight(0xffdfb0, 2.2);
    upperKey.position.set(6, 5, 6);
    scene.add(upperKey);

    const tunnelGroup = new THREE.Group();
    scene.add(tunnelGroup);

    const rings: { mesh: THREE.Group; speed: number }[] = [];
    const ringCount = 8;

    for (let i = 0; i < ringCount; i++) {
      const rGroup = new THREE.Group();
      const radius = 2.0 + i * 0.42;
      const z = -i * 2.1 + 1.8;
      rGroup.position.z = z;

      // Main weathered stone/bronze ring
      const torusGeo = new THREE.TorusGeometry(radius, 0.11 + (i % 2) * 0.05, 16, 96);
      const torusMat = new THREE.MeshStandardMaterial({
        color: i % 2 === 0 ? 0x5c4228 : 0x3b2a1c,
        metalness: 0.68,
        roughness: 0.48,
      });
      rGroup.add(new THREE.Mesh(torusGeo, torusMat));

      // Subtle warm golden inner lip illumination
      const rimGeo = new THREE.TorusGeometry(radius - 0.13, 0.018, 8, 96);
      const rimMat = new THREE.MeshBasicMaterial({
        color: 0xdab474,
        transparent: true,
        opacity: 0.55 - i * 0.04,
      });
      rGroup.add(new THREE.Mesh(rimGeo, rimMat));

      // Segmented ancient architectural block teeth around circumference
      const segCount = 12 + (i % 3) * 6;
      const blockGeo = new THREE.BoxGeometry(0.18, 0.16, 0.22);
      const blockMat = new THREE.MeshStandardMaterial({
        color: 0x765533,
        metalness: 0.72,
        roughness: 0.42,
      });
      for (let s = 0; s < segCount; s++) {
        const a = (s / segCount) * Math.PI * 2;
        const b = new THREE.Mesh(blockGeo, blockMat);
        b.position.set(Math.cos(a) * radius, Math.sin(a) * radius, 0);
        b.rotation.z = a;
        rGroup.add(b);
      }

      tunnelGroup.add(rGroup);
      rings.push({
        mesh: rGroup,
        speed: (i % 2 === 0 ? 1 : -1) * (0.12 + i * 0.025),
      });
    }

    // Swirling central sand vortex particles travelling through the portal
    const pCount = 4800;
    const pPos = new Float32Array(pCount * 3);
    const pAngles = new Float32Array(pCount);
    const pRadii = new Float32Array(pCount);
    for (let i = 0; i < pCount; i++) {
      const r = 0.25 + Math.pow(Math.random(), 0.9) * 3.8;
      const a = Math.random() * Math.PI * 2;
      const z = -15 + Math.random() * 22;
      pPos[i * 3] = Math.cos(a) * r;
      pPos[i * 3 + 1] = Math.sin(a) * r;
      pPos[i * 3 + 2] = z;
      pAngles[i] = a;
      pRadii[i] = r;
    }
    const vortexGeo = new THREE.BufferGeometry();
    vortexGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const vortexMat = new THREE.PointsMaterial({
      color: 0xdcc08c,
      size: 0.042,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const vortex = new THREE.Points(vortexGeo, vortexMat);
    scene.add(vortex);

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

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
      const t = clock.getElapsedTime();

      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;

      // Subtle breathing depth travel inside the gateway
      camera.position.x = mouse.x * 0.85;
      camera.position.y = mouse.y * 0.65;
      camera.position.z = 7.4 + Math.sin(t * 0.42) * 1.1;
      camera.lookAt(0, 0, -6);

      rings.forEach((r) => {
        r.mesh.rotation.z = t * r.speed;
      });

      // Stream vortex sand particles gently toward camera
      const attr = vortexGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pCount; i++) {
        let z = attr.getZ(i) + 0.045;
        if (z > 8.5) z = -15.5;
        const a = pAngles[i] + t * 0.22 + (1 / (pRadii[i] + 0.5)) * 0.3;
        attr.setXYZ(i, Math.cos(a) * pRadii[i], Math.sin(a) * pRadii[i], z);
      }
      attr.needsUpdate = true;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      vortexGeo.dispose();
      vortexMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [active]);

  return <div ref={mountRef} className={`pointer-events-none ${className}`} />;
}
