"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";

export interface RibbonTarget {
  x: number;
  y: number;
  /** Horizontal and depth radius of the orbit. */
  radiusX: number;
  radiusZ: number;
  width: number;
  /** 0 hides the ribbon. */
  opacity: number;
}

interface RibbonAnimationProps {
  target: RibbonTarget;
  color: string;
  gust: React.RefObject<{ value: number; direction: number }>;
  duration: number;
  reducedMotion: boolean;
}

const SEGMENTS = 110;
const ARC = Math.PI * 1.62;

/**
 * Decorative ribbon: a flat strip swept along an animated curve that orbits the
 * bouquet, passing in front of and behind it. Vertices are rewritten every frame
 * into one reused buffer — no geometry is re-created while animating.
 */
export default function RibbonAnimation({ target, color, gust, duration, reducedMotion }: RibbonAnimationProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const live = useRef<RibbonTarget>({ ...target, opacity: 0 });
  const spin = useRef(0.6);
  const targetColor = useMemo(() => new THREE.Color(color), [color]);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    const count = (SEGMENTS + 1) * 2;
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const indices: number[] = [];
    for (let i = 0; i < SEGMENTS; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    geo.setIndex(indices);
    return geo;
  }, []);

  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: new THREE.Color(color),
        side: THREE.DoubleSide,
        roughness: 0.42,
        metalness: 0.08,
        transparent: true,
        opacity: 0,
      }),
    // colour is animated in the frame loop
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );

  useEffect(() => {
    const tween = gsap.to(live.current, {
      ...target,
      duration,
      ease: "power3.inOut",
      overwrite: true,
    });
    return () => {
      tween.kill();
    };
  }, [target, duration]);

  const scratch = useMemo(
    () => ({ p: new THREE.Vector3(), radial: new THREE.Vector3(), dir: new THREE.Vector3() }),
    [],
  );

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    if (!mesh) return;
    const dt = Math.min(delta, 0.05);
    const g = gust.current;
    const r = live.current;
    const t = state.clock.elapsedTime;

    material.color.lerp(targetColor, Math.min(1, dt * 3));
    material.opacity = r.opacity;
    mesh.visible = r.opacity > 0.01;
    if (!mesh.visible) return;

    spin.current += dt * ((reducedMotion ? 0.12 : 0.38) + g.value * 5.5 * g.direction);
    const swell = 1 + g.value * 0.55;
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const { p, radial, dir } = scratch;

    for (let i = 0; i <= SEGMENTS; i++) {
      const s = i / SEGMENTS;
      const angle = spin.current + s * ARC;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const breathe = 1 + 0.07 * Math.sin(angle * 2 + t * 0.7);
      p.set(
        r.x + cos * r.radiusX * swell * breathe,
        r.y + Math.sin(angle * 1.5 + t * 0.6) * 0.28 + sin * 0.35,
        sin * r.radiusZ * swell,
      );
      radial.set(cos, 0, sin);
      const twist = Math.sin(angle * 1.3 + t * 0.9) * 0.95;
      dir.set(0, Math.cos(twist), 0).addScaledVector(radial, Math.sin(twist)).normalize();
      const w = r.width * Math.pow(Math.sin(Math.PI * s), 0.55) * 0.5;
      pos.setXYZ(i * 2, p.x - dir.x * w, p.y - dir.y * w, p.z - dir.z * w);
      pos.setXYZ(i * 2 + 1, p.x + dir.x * w, p.y + dir.y * w, p.z + dir.z * w);
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  });

  return <mesh ref={meshRef} geometry={geometry} material={material} frustumCulled={false} dispose={null} />;
}
