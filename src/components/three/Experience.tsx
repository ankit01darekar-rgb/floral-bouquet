"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import gsap from "gsap";
import { siteContent } from "@/data/siteContent";
import {
  CAMERA,
  PETAL_BUDGET,
  breakpointFor,
  detectTier,
  type Tier,
} from "@/lib/threeConfig";
import { disposeSharedGeometry } from "@/lib/flowerGeometry";
import type { Phase } from "@/hooks/useSceneController";
import PetalSystem from "./PetalSystem";
import FlowerParticles from "./FlowerParticles";
import RibbonAnimation, { type RibbonTarget } from "./RibbonAnimation";
import BouquetScene, { getAnchor, getFinalSlot, type AssetAvailability } from "./BouquetScene";

export interface ExperienceProps {
  phase: Phase;
  index: number;
  previousIndex: number;
  direction: 1 | -1;
  assets: (AssetAvailability & { petalTexture: boolean })[];
  reducedMotion: boolean;
  /** HTML element that receives pointer events for the 3D scene. */
  eventSource: React.RefObject<HTMLDivElement | null>;
  onIntroDone: () => void;
  onBouquetHover: (hovering: boolean) => void;
}

function Scene({
  phase,
  index,
  previousIndex,
  direction,
  assets,
  reducedMotion,
  onIntroDone,
  onBouquetHover,
  tier,
}: Omit<ExperienceProps, "eventSource"> & { tier: Tier }) {
  const { slides, final, intro, timings } = siteContent;
  const viewport = useThree((s) => s.viewport);
  const size = useThree((s) => s.size);
  const camera = useThree((s) => s.camera);
  const breakpoint = breakpointFor(size.width, size.height);
  const budget = PETAL_BUDGET[tier];

  const isFinal = index >= slides.length;
  const mode = phase === "intro" ? "intro" : isFinal ? "final" : "slide";
  const slide = slides[Math.min(index, slides.length - 1)];

  // One material for every petal on screen (intro rose, bouquets, floating petals).
  const petalMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        side: THREE.DoubleSide,
        roughness: 0.62,
        metalness: 0,
      }),
    [],
  );
  useEffect(
    () => () => {
      petalMaterial.dispose();
      disposeSharedGeometry();
    },
    [petalMaterial],
  );

  // Transition wind shared by petals and ribbon.
  const gust = useRef({ value: 0, direction: 1 });
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    if (phase !== "main") return;
    const g = gust.current;
    g.direction = direction;
    const T = timings.transitionDuration;
    const peak = reducedMotion ? 0.2 : 1;
    gsap.killTweensOf(g);
    const tl = gsap
      .timeline()
      .to(g, { value: peak, duration: T * 0.32, ease: "power2.in" })
      .to(g, { value: 0, duration: T * 0.85, ease: "power2.out" });
    return () => {
      tl.kill();
    };
  }, [phase, index, direction, timings.transitionDuration, reducedMotion]);
  useEffect(() => {
    const g = gust.current;
    return () => gsap.killTweensOf(g);
  }, []);

  const shake = () => {
    if (reducedMotion) return;
    const g = gust.current;
    g.direction = Math.random() > 0.5 ? 1 : -1;
    gsap.killTweensOf(g);
    gsap
      .timeline()
      .to(g, { value: 0.45, duration: 0.18, ease: "power2.out" })
      .to(g, { value: 0, duration: 0.9, ease: "power2.out" });
  };

  const petalColors = useMemo(() => {
    if (mode === "intro") return intro.petalColors;
    if (mode === "final")
      return [...slides.flatMap((s) => s.petalColors.slice(0, 3)), ...final.extraPetalColors];
    return slide.petalColors;
  }, [mode, slide, slides, final.extraPetalColors, intro.petalColors]);

  const ribbonTarget = useMemo<RibbonTarget>(() => {
    const vw = viewport.width;
    const vh = viewport.height;
    if (mode === "final") {
      const row = getFinalSlot(0, slides.length, vw, vh, breakpoint);
      return {
        x: 0,
        y: row.y + row.scale * 0.35,
        radiusX: vw * 0.47,
        radiusZ: 1.7,
        width: 0.17,
        opacity: 0.95,
      };
    }
    const a = getAnchor(vw, vh, breakpoint);
    return {
      x: a.x,
      y: a.y - a.scale * 0.15,
      radiusX: a.scale * 2.35,
      radiusZ: a.scale * 1.75,
      width: 0.13 * a.scale,
      opacity: mode === "intro" ? 0 : 0.95,
    };
  }, [mode, viewport.width, viewport.height, breakpoint, slides.length]);

  // Gentle pointer parallax.
  useFrame((state, delta) => {
    const k = reducedMotion || breakpoint === "mobile" ? 0 : 1;
    const tx = state.pointer.x * 0.28 * k;
    const ty = state.pointer.y * 0.16 * k;
    const rate = Math.min(1, delta * 2.5);
    camera.position.x += (tx - camera.position.x) * rate;
    camera.position.y += (ty - camera.position.y) * rate;
    camera.lookAt(0, 0, 0);
  });

  const spriteUrl = !isFinal && assets[index]?.petalTexture ? slide.petalTexture : undefined;

  return (
    <>
      <ambientLight intensity={0.85} />
      <hemisphereLight args={["#ffffff", "#77808c", 0.55]} />
      <directionalLight position={[3.5, 6, 7]} intensity={1.55} />
      <directionalLight position={[-5, 2, 4]} intensity={0.4} color="#ffe9d6" />

      <FlowerParticles
        phase={phase}
        colors={intro.petalColors}
        count={Math.min(intro.petalCount, budget.intro)}
        duration={timings.introDuration}
        material={petalMaterial}
        reducedMotion={reducedMotion}
        onDone={onIntroDone}
      />

      <BouquetScene
        slides={slides}
        assets={assets}
        phase={phase}
        index={index}
        previousIndex={previousIndex}
        direction={direction}
        finalOrder={final.order}
        breakpoint={breakpoint}
        duration={timings.transitionDuration}
        petalMaterial={petalMaterial}
        reducedMotion={reducedMotion}
        onHover={onBouquetHover}
        onShake={shake}
      />

      <RibbonAnimation
        target={ribbonTarget}
        color={isFinal ? final.ribbonColor : slide.ribbonColor}
        gust={gust}
        duration={timings.transitionDuration}
        reducedMotion={reducedMotion}
      />

      <PetalSystem
        backCount={budget.back}
        frontCount={budget.front}
        colors={petalColors}
        density={mode === "intro" ? 0 : mode === "final" ? 0.8 : 0.5}
        gust={gust}
        material={petalMaterial}
        spriteUrl={spriteUrl}
        reducedMotion={reducedMotion}
      />
    </>
  );
}

/** The single WebGL canvas behind the whole experience. */
export default function Experience({ eventSource, ...props }: ExperienceProps) {
  const [tier] = useState<Tier>(() => detectTier());
  const [maxDpr, setMaxDpr] = useState(tier === "low" ? 1.5 : 2);
  const [tabVisible, setTabVisible] = useState(true);

  // Stop rendering entirely while the tab is in the background.
  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return (
    <Canvas
      flat
      dpr={[1, maxDpr]}
      camera={{ fov: CAMERA.fov, position: [0, 0, CAMERA.z], near: CAMERA.near, far: CAMERA.far }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      frameloop={tabVisible ? "always" : "never"}
      eventSource={eventSource as React.RefObject<HTMLElement>}
      eventPrefix="client"
    >
      <PerformanceMonitor onDecline={() => setMaxDpr(1)} />
      <Scene {...props} tier={tier} />
    </Canvas>
  );
}
