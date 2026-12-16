"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import type { Slide } from "@/data/siteContent";
import {
  applyInstances,
  buildBouquet,
  getPetalGeometry,
  makeSoftTexture,
} from "@/lib/flowerGeometry";
import { BOUQUET_RECIPES, LAYOUT, type Breakpoint } from "@/lib/threeConfig";
import type { Phase } from "@/hooks/useSceneController";

export interface AssetAvailability {
  image: boolean;
  model: boolean;
}

export interface BouquetAnchor {
  x: number;
  y: number;
  scale: number;
}

/** Where the hero bouquet sits for the current screen size. */
export function getAnchor(viewWidth: number, viewHeight: number, bp: Breakpoint): BouquetAnchor {
  const cfg = LAYOUT[bp];
  const scale = Math.min(
    (viewHeight * cfg.heightFill) / LAYOUT.bouquetHeight,
    (viewWidth * (bp === "mobile" ? 0.92 : 0.42)) / LAYOUT.bouquetWidth,
  );
  return { x: viewWidth * cfg.x, y: viewHeight * cfg.y + 0.55 * scale, scale };
}

/** Row placement for the closing section. */
export function getFinalSlot(
  slot: number,
  total: number,
  viewWidth: number,
  viewHeight: number,
  bp: Breakpoint,
): BouquetAnchor & { z: number; rot: number } {
  const usable = viewWidth * (bp === "mobile" ? 1.6 : 0.94);
  const spacing = usable / total;
  const mid = (total - 1) / 2;
  const scale = Math.min((spacing * 1.42) / LAYOUT.bouquetWidth, (viewHeight * (bp === "mobile" ? 0.36 : 0.5)) / LAYOUT.bouquetHeight);
  const fromCentre = Math.abs(slot - mid);
  return {
    x: (slot - mid) * spacing,
    y: -viewHeight * 0.5 + scale * 2.35 - fromCentre * scale * 0.05,
    scale,
    z: -fromCentre * 0.25 + (slot % 2 ? 0.12 : 0),
    rot: (slot - mid) * -0.045,
  };
}

interface Transform {
  x: number;
  y: number;
  z: number;
  scale: number;
  rot: number;
  spin: number;
}

/* ── One bouquet ──────────────────────────────────────────────────────────── */

interface BouquetProps {
  slide: Slide;
  assets: AssetAvailability;
  petalMaterial: THREE.Material;
  shadowTexture: THREE.Texture;
  transform: Transform;
  visible: React.RefObject<boolean>;
  floatOffset: number;
  reducedMotion: boolean;
  loadAssets: boolean;
  onHover?: (hovering: boolean) => void;
  onShake?: () => void;
}

function Bouquet({
  slide,
  assets,
  petalMaterial,
  shadowTexture,
  transform,
  visible,
  floatOffset,
  reducedMotion,
  loadAssets,
  onHover,
  onShake,
}: BouquetProps) {
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const petalsRef = useRef<THREE.InstancedMesh>(null);
  const centersRef = useRef<THREE.InstancedMesh>(null);
  const stemsRef = useRef<THREE.InstancedMesh>(null);
  const [texture, setTexture] = useState<THREE.Texture | null>(null);
  const [model, setModel] = useState<THREE.Object3D | null>(null);

  const build = useMemo(
    () =>
      buildBouquet(
        BOUQUET_RECIPES[slide.bouquetStyle],
        slide.flowerColors,
        slide.flowerCenterColor,
        slide.id,
      ),
    [slide.bouquetStyle, slide.flowerColors, slide.flowerCenterColor, slide.id],
  );

  const materials = useMemo(() => {
    const wrap = new THREE.Color(slide.wrapColor);
    return {
      wrapOuter: new THREE.MeshStandardMaterial({
        color: wrap,
        emissive: wrap,
        emissiveIntensity: 0.22,
        side: THREE.DoubleSide,
        roughness: 0.95,
      }),
      wrapInner: new THREE.MeshStandardMaterial({
        color: wrap.clone().offsetHSL(0, -0.03, 0.045),
        emissive: wrap,
        emissiveIntensity: 0.28,
        side: THREE.DoubleSide,
        roughness: 0.95,
      }),
      bow: new THREE.MeshStandardMaterial({
        color: slide.ribbonColor,
        side: THREE.DoubleSide,
        roughness: 0.5,
        transparent: true,
        opacity: 0.9,
      }),
      solid: new THREE.MeshStandardMaterial({ roughness: 0.8 }),
      filler: new THREE.MeshStandardMaterial({
        color: new THREE.Color(BOUQUET_RECIPES[slide.bouquetStyle].leafColor).multiplyScalar(0.42),
        roughness: 1,
      }),
      shadow: new THREE.MeshBasicMaterial({
        map: shadowTexture,
        transparent: true,
        opacity: 0.3,
        depthWrite: false,
        toneMapped: false,
      }),
    };
  }, [slide.wrapColor, slide.ribbonColor, slide.bouquetStyle, shadowTexture]);

  const shared = useMemo(
    () => ({
      sphere: new THREE.SphereGeometry(1, 10, 8),
      stem: new THREE.CylinderGeometry(0.032, 0.03, 1, 6),
      plane: new THREE.PlaneGeometry(1, 1),
    }),
    [],
  );

  useLayoutEffect(() => {
    if (petalsRef.current) applyInstances(petalsRef.current, build.petals);
    if (centersRef.current) applyInstances(centersRef.current, build.centers);
    if (stemsRef.current) applyInstances(stemsRef.current, build.stems);
  }, [build, texture, model]);

  // Free GPU memory when the bouquet (or its recipe) goes away.
  useEffect(
    () => () => {
      build.wrapOuter.dispose();
      build.wrapInner.dispose();
      build.bow.dispose();
    },
    [build],
  );
  useEffect(() => () => Object.values(materials).forEach((m) => m.dispose()), [materials]);
  useEffect(() => () => Object.values(shared).forEach((g) => g.dispose()), [shared]);

  // Real photo / model — only fetched when the file is known to exist.
  useEffect(() => {
    if (!loadAssets) return;
    let cancelled = false;
    let tex: THREE.Texture | null = null;
    let scene: THREE.Object3D | null = null;

    if (assets.model && slide.bouquetModel) {
      import("three/examples/jsm/loaders/GLTFLoader.js").then(({ GLTFLoader }) => {
        new GLTFLoader().load(slide.bouquetModel!, (gltf) => {
          if (cancelled) return;
          // normalise to the same height as the procedural bouquet
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const size = box.getSize(new THREE.Vector3());
          const centre = box.getCenter(new THREE.Vector3());
          const k = LAYOUT.bouquetHeight / Math.max(size.y, 0.0001);
          gltf.scene.scale.setScalar(k);
          gltf.scene.position.set(-centre.x * k, -centre.y * k - 0.55, -centre.z * k);
          scene = gltf.scene;
          setModel(gltf.scene);
        });
      });
    } else if (assets.image) {
      new THREE.TextureLoader().load(slide.bouquetImage, (loaded) => {
        if (cancelled) return loaded.dispose();
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = 8;
        tex = loaded;
        setTexture(loaded);
      });
    }
    return () => {
      cancelled = true;
      tex?.dispose();
      scene?.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        const mat = mesh.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      });
      setTexture(null);
      setModel(null);
    };
  }, [loadAssets, assets.image, assets.model, slide.bouquetImage, slide.bouquetModel]);

  const imageMaterial = useMemo(
    () =>
      texture
        ? new THREE.MeshBasicMaterial({ map: texture, transparent: true, toneMapped: false })
        : null,
    [texture],
  );
  useEffect(() => () => imageMaterial?.dispose(), [imageMaterial]);

  useFrame((state) => {
    const g = outer.current;
    const f = inner.current;
    if (!g || !f) return;
    g.visible = visible.current;
    if (!g.visible) return;
    const t = state.clock.elapsedTime + floatOffset;
    const calm = reducedMotion ? 0.25 : 1;
    g.position.set(transform.x, transform.y, transform.z);
    g.scale.setScalar(Math.max(0.0001, transform.scale));
    g.rotation.z = transform.rot;
    // subtle floating + a slow turn so the 3D depth reads
    f.position.y = Math.sin(t * 0.9) * 0.06 * calm;
    f.rotation.y = Math.sin(t * 0.45) * 0.13 * calm + transform.spin;
    f.rotation.x = Math.sin(t * 0.6 + 1) * 0.025 * calm;
    f.rotation.z = Math.sin(t * 0.7) * 0.012 * calm;
  });

  const imageAspect = texture
    ? (texture.image as { width: number; height: number }).width /
      (texture.image as { width: number; height: number }).height
    : 1;

  return (
    <group ref={outer} visible={false}>
      {/* soft contact shadow on the "wall" behind the bouquet */}
      <mesh
        geometry={shared.plane}
        material={materials.shadow}
        position={[0.35, -0.75, -1.9]}
        scale={[5.4, 6.4, 1]}
        dispose={null}
      />
      <group
        ref={inner}
        onPointerOver={onHover ? () => onHover(true) : undefined}
        onPointerOut={onHover ? () => onHover(false) : undefined}
        onClick={onShake}
      >
        {model ? (
          <primitive object={model} dispose={null} />
        ) : texture && imageMaterial ? (
          <mesh
            geometry={shared.plane}
            material={imageMaterial}
            position={[0, -0.55, 0]}
            scale={[LAYOUT.bouquetHeight * imageAspect, LAYOUT.bouquetHeight, 1]}
            dispose={null}
          />
        ) : (
          <>
            {/* dark foliage mass so no paper shows between the blooms */}
            <mesh
              geometry={shared.sphere}
              material={materials.filler}
              position={[0, 0.25, 0.05]}
              scale={[1.2, 1.02, 0.95]}
              dispose={null}
            />
            <mesh geometry={build.wrapOuter} material={materials.wrapOuter} dispose={null} />
            <mesh geometry={build.wrapInner} material={materials.wrapInner} dispose={null} />
            <instancedMesh
              ref={petalsRef}
              args={[getPetalGeometry("low"), petalMaterial, build.petals.length]}
              dispose={null}
            />
            <instancedMesh
              ref={centersRef}
              args={[shared.sphere, materials.solid, build.centers.length]}
              dispose={null}
            />
            <instancedMesh
              ref={stemsRef}
              args={[shared.stem, materials.solid, build.stems.length]}
              dispose={null}
            />
            <mesh geometry={build.bow} material={materials.bow} position={[0, -1.72, 0.3]} dispose={null} />
          </>
        )}
      </group>
    </group>
  );
}

/* ── All bouquets + choreography ──────────────────────────────────────────── */

interface BouquetSceneProps {
  slides: Slide[];
  assets: AssetAvailability[];
  phase: Phase;
  index: number;
  previousIndex: number;
  direction: 1 | -1;
  finalOrder: number[];
  breakpoint: Breakpoint;
  duration: number;
  petalMaterial: THREE.Material;
  reducedMotion: boolean;
  onHover: (hovering: boolean) => void;
  onShake: () => void;
}

/**
 * Presents the six bouquets. One stays centre-stage; on a scene change the old
 * one is swept away with the petals while the next arrives; in the closing
 * section all six line up in a row.
 */
export default function BouquetScene({
  slides,
  assets,
  phase,
  index,
  previousIndex,
  direction,
  finalOrder,
  breakpoint,
  duration,
  petalMaterial,
  reducedMotion,
  onHover,
  onShake,
}: BouquetSceneProps) {
  const viewport = useThree((s) => s.viewport);
  const shadowTexture = useMemo(() => makeSoftTexture("shadow"), []);
  useEffect(() => () => shadowTexture.dispose(), [shadowTexture]);

  const transforms = useMemo<Transform[]>(
    () => slides.map(() => ({ x: 0, y: -20, z: 0, scale: 0.001, rot: 0, spin: 0 })),
    [slides],
  );
  const visibility = useMemo(() => slides.map(() => ({ current: false })), [slides]);
  const last = useRef({ key: "", mode: "intro", vw: 0, vh: 0 });

  const isFinal = index >= slides.length;
  const mode = phase === "intro" ? "intro" : isFinal ? "final" : "slide";

  useEffect(() => {
    const vw = viewport.width;
    const vh = viewport.height;
    const anchor = getAnchor(vw, vh, breakpoint);
    const key = `${mode}:${index}`;
    const sceneChanged = last.current.key !== key;
    const resized = last.current.vw !== vw || last.current.vh !== vh;
    const previousMode = last.current.mode;
    last.current = { key, mode, vw, vh };
    // nothing to do when neither the scene nor the screen size changed
    if (!sceneChanged && !resized) return;
    const T = reducedMotion ? 0.6 : duration;

    slides.forEach((slide, i) => {
      const t = transforms[i];
      const vis = visibility[i];

      if (mode === "intro") {
        gsap.killTweensOf(t);
        vis.current = false;
        return;
      }

      if (mode === "final") {
        const slot = Math.max(0, finalOrder.indexOf(slide.id));
        const s = getFinalSlot(slot, slides.length, vw, vh, breakpoint);
        if (!sceneChanged) {
          gsap.to(t, { x: s.x, y: s.y, z: s.z, scale: s.scale, rot: s.rot, spin: 0, duration: 0.4, overwrite: true });
          return;
        }
        if (!vis.current) {
          // arrives from below
          Object.assign(t, { x: s.x, y: -vh * 0.5 - s.scale * 4, z: s.z, scale: s.scale * 0.8, rot: s.rot * 4, spin: 0.6 });
          vis.current = true;
        }
        gsap.to(t, {
          x: s.x,
          y: s.y,
          z: s.z,
          scale: s.scale,
          rot: s.rot,
          spin: 0,
          duration: T * 1.15,
          delay: T * 0.18 + slot * 0.07,
          ease: "power3.out",
          overwrite: true,
        });
        return;
      }

      // ── slide mode ──
      if (i === index) {
        if (!sceneChanged) {
          gsap.to(t, { x: anchor.x, y: anchor.y, z: 0, scale: anchor.scale, rot: 0, spin: 0, duration: 0.4, overwrite: true });
          return;
        }
        const cameFromRow = previousMode === "final" && vis.current;
        if (!cameFromRow) {
          Object.assign(t, {
            x: anchor.x + direction * vw * 0.7,
            y: anchor.y - vh * 0.45,
            z: 0,
            scale: anchor.scale * 0.72,
            rot: -direction * 0.55,
            spin: direction * 1.1,
          });
        }
        vis.current = true;
        gsap.to(t, {
          x: anchor.x,
          y: anchor.y,
          z: 0,
          scale: anchor.scale,
          rot: 0,
          spin: 0,
          duration: T * 1.05,
          delay: cameFromRow ? 0 : T * 0.3,
          ease: "power3.out",
          overwrite: true,
        });
        return;
      }

      if (!vis.current) return;
      if (!sceneChanged) return;

      if (previousMode === "final") {
        // the rest of the row sinks away
        gsap.to(t, {
          y: -vh * 0.5 - t.scale * 4,
          duration: T * 0.55,
          ease: "power2.in",
          overwrite: true,
          onComplete: () => {
            vis.current = false;
          },
        });
      } else if (i === previousIndex) {
        gsap.to(t, {
          x: t.x - direction * vw * 0.75,
          y: t.y + vh * 0.22,
          scale: t.scale * 0.78,
          rot: direction * 0.6,
          spin: -direction * 1.2,
          duration: T * 0.62,
          ease: "power2.in",
          overwrite: true,
          onComplete: () => {
            vis.current = false;
          },
        });
      } else {
        // was mid-flight from an earlier click — hurry it off stage
        gsap.to(t, {
          x: t.x - direction * vw,
          duration: T * 0.35,
          ease: "power1.in",
          overwrite: true,
          onComplete: () => {
            vis.current = false;
          },
        });
      }
    });
  }, [
    mode,
    index,
    previousIndex,
    direction,
    viewport.width,
    viewport.height,
    breakpoint,
    duration,
    slides,
    transforms,
    visibility,
    finalOrder,
    reducedMotion,
  ]);

  useEffect(
    () => () => {
      transforms.forEach((t) => gsap.killTweensOf(t));
    },
    [transforms],
  );

  return (
    <>
      {slides.map((slide, i) => (
        <Bouquet
          key={slide.id}
          slide={slide}
          assets={assets[i] ?? { image: false, model: false }}
          petalMaterial={petalMaterial}
          shadowTexture={shadowTexture}
          transform={transforms[i]}
          visible={visibility[i]}
          floatOffset={i * 1.7}
          reducedMotion={reducedMotion}
          loadAssets={phase === "main"}
          onHover={mode === "slide" && i === index ? onHover : undefined}
          onShake={mode === "slide" && i === index ? onShake : undefined}
        />
      ))}
    </>
  );
}
