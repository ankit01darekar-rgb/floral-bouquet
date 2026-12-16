"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { usePetalAnimation } from "@/hooks/usePetalAnimation";
import { getPetalGeometry, makeSoftTexture } from "@/lib/flowerGeometry";

interface PetalSystemProps {
  backCount: number;
  frontCount: number;
  /** Colours of the current scene — petals fade towards them. */
  colors: string[];
  /** Share of petals visible when calm (0 hides them, e.g. during the intro). */
  density: number;
  gust: React.RefObject<{ value: number; direction: number }>;
  material: THREE.Material;
  /** Optional sprite image for the foreground layer. */
  spriteUrl?: string;
  reducedMotion: boolean;
}

/** Floating petals: instanced background meshes + soft foreground sprites. */
export default function PetalSystem({
  backCount,
  frontCount,
  colors,
  density,
  gust,
  material,
  spriteUrl,
  reducedMotion,
}: PetalSystemProps) {
  const backRef = useRef<THREE.InstancedMesh>(null);
  const frontRef = useRef<THREE.InstancedMesh>(null);
  const sim = usePetalAnimation(backCount, frontCount);
  const viewport = useThree((s) => s.viewport);

  const palette = useMemo(() => colors.map((c) => new THREE.Color(c)), [colors]);
  const paletteRef = useRef(palette);
  paletteRef.current = palette;
  const densityRef = useRef(density);
  densityRef.current = density;

  const planeGeometry = useMemo(() => new THREE.PlaneGeometry(1, 1), []);
  const spriteTexture = useMemo(() => makeSoftTexture("petal"), []);
  const spriteMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: spriteTexture,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        toneMapped: false,
      }),
    [spriteTexture],
  );

  // Optional custom sprite (slide.petalTexture) — lazy-loaded, generated blur until it arrives.
  useEffect(() => {
    if (!spriteUrl) {
      spriteMaterial.map = spriteTexture;
      spriteMaterial.needsUpdate = true;
      return;
    }
    let cancelled = false;
    let loaded: THREE.Texture | null = null;
    new THREE.TextureLoader().load(spriteUrl, (tex) => {
      if (cancelled) return tex.dispose();
      tex.colorSpace = THREE.SRGBColorSpace;
      loaded = tex;
      spriteMaterial.map = tex;
      spriteMaterial.needsUpdate = true;
    });
    return () => {
      cancelled = true;
      loaded?.dispose();
    };
  }, [spriteUrl, spriteMaterial, spriteTexture]);

  useEffect(
    () => () => {
      planeGeometry.dispose();
      spriteTexture.dispose();
      spriteMaterial.dispose();
    },
    [planeGeometry, spriteTexture, spriteMaterial],
  );

  useFrame((state, delta) => {
    const g = gust.current;
    sim.step(backRef.current, frontRef.current, {
      dt: Math.min(delta, 0.05),
      time: state.clock.elapsedTime,
      viewWidth: viewport.width,
      viewHeight: viewport.height,
      palette: paletteRef.current,
      gust: g.value,
      gustDirection: g.direction,
      density: densityRef.current,
      calm: reducedMotion ? 0.35 : 1,
    });
  });

  return (
    <>
      <instancedMesh
        ref={backRef}
        args={[getPetalGeometry(), material, backCount]}
        frustumCulled={false}
        dispose={null}
      />
      {frontCount > 0 && (
        <instancedMesh
          ref={frontRef}
          args={[planeGeometry, spriteMaterial, frontCount]}
          frustumCulled={false}
          renderOrder={10}
          dispose={null}
        />
      )}
    </>
  );
}
