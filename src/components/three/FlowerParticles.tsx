"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import gsap from "gsap";
import { buildHead, getPetalGeometry, mulberry32 } from "@/lib/flowerGeometry";
import type { HeadSpec } from "@/lib/threeConfig";
import type { Phase } from "@/hooks/useSceneController";

interface FlowerParticlesProps {
  phase: Phase;
  colors: string[];
  /** Approximate petal budget. */
  count: number;
  duration: number;
  material: THREE.Material;
  reducedMotion: boolean;
  /** Called when the rose has formed and the main experience should start. */
  onDone: () => void;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Opening animation: scattered petals orbit, spiral inwards and lock together
 * into a 3D rose, which then rushes the camera and bursts into the first scene.
 */
export default function FlowerParticles({
  phase,
  colors,
  count,
  duration,
  material,
  reducedMotion,
  onDone,
}: FlowerParticlesProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const groupRef = useRef<THREE.Group>(null);
  const viewport = useThree((s) => s.viewport);
  const [gone, setGone] = useState(false);
  const anim = useRef({ gather: reducedMotion ? 1 : 0, appear: reducedMotion ? 1 : 0, zoom: 0, burst: 0 });
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  const petals = useMemo(() => {
    const rand = mulberry32(2024);
    const palette = colors.map((c) => new THREE.Color(c));
    const layers = Math.max(6, Math.min(10, Math.round(count / 26)));
    const spec: HeadSpec = {
      kind: "layered",
      layers,
      petalsPerLayer: Math.round(count / layers / 0.9),
      petalLength: 1,
      petalWidth: 1.08,
      tiltInner: 0.12,
      tiltOuter: 1.36,
      centerSize: 0,
    };
    const head = buildHead(
      spec,
      1,
      () => palette[Math.floor(rand() * palette.length)].clone(),
      new THREE.Color("#000"),
      rand,
    );
    // rose looks straight at the camera
    const face = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      new THREE.Vector3(0, 0, 1),
    );
    const total = head.petals.length;
    return head.petals.map((p, i) => {
      p.position.applyQuaternion(face);
      p.quaternion.premultiply(face);
      p.color = palette[Math.floor(rand() * palette.length)].clone();
      p.color.offsetHSL(0, 0, (rand() - 0.5) * 0.08);
      const order = i / total; // 0 centre → 1 outer
      return {
        target: p,
        targetRadius: Math.hypot(p.position.x, p.position.y),
        targetAngle: Math.atan2(p.position.y, p.position.x),
        startRadius: 1.55 + rand() * 1.15 + (rand() < 0.1 ? rand() * 0.8 : 0),
        swirl: 2.2 + rand() * 2.6,
        startZ: (rand() - 0.5) * 3,
        startScale: 0.16 + rand() * 0.2,
        delay: (1 - order) * 0.22 + rand() * 0.1,
        orbit: 0.5 + rand() * 0.5,
        tumbleAxis: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
        tumbleSpeed: 1 + rand() * 2.5,
        tumblePhase: rand() * Math.PI * 2,
        burstDir: new THREE.Vector3(rand() - 0.5, rand() - 0.5, rand() * 0.6).normalize(),
      };
    });
  }, [colors, count]);

  // Timeline: gather → hold → zoom, then hand over to the main experience.
  useEffect(() => {
    const a = anim.current;
    const tl = gsap.timeline();
    if (reducedMotion) {
      tl.to({}, { duration: Math.min(1.2, duration) }).add(() => onDoneRef.current());
    } else {
      tl.to(a, { appear: 1, duration: 0.5, ease: "power2.out" }, 0)
        .to(a, { gather: 1, duration: duration * 0.66, ease: "power2.inOut" }, 0)
        .to(a, { zoom: 1, duration: duration * 0.26, ease: "power3.in" }, duration * 0.78)
        .add(() => onDoneRef.current(), duration * 0.9);
    }
    return () => {
      tl.kill();
    };
  }, [duration, reducedMotion]);

  // Once the main phase starts the rose flies apart and unmounts.
  useEffect(() => {
    if (phase !== "main") return;
    const a = anim.current;
    const tween = gsap.to(a, {
      burst: 1,
      zoom: 1,
      duration: reducedMotion ? 0.5 : 1.15,
      ease: "power2.out",
      onComplete: () => setGone(true),
    });
    return () => {
      tween.kill();
    };
  }, [phase, reducedMotion]);

  const scratch = useMemo(
    () => ({
      o: new THREE.Object3D(),
      q: new THREE.Quaternion(),
      v: new THREE.Vector3(),
      m: new THREE.Matrix4(),
    }),
    [],
  );

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh) return;
    petals.forEach((p, i) => mesh.setColorAt(i, p.target.color));
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [petals]);

  useFrame((state) => {
    const mesh = meshRef.current;
    const group = groupRef.current;
    if (!mesh || !group) return;
    const a = anim.current;
    const t = state.clock.elapsedTime;
    const { o, q, v } = scratch;

    // keep the rose a comfortable size on any screen
    const fit = Math.min(viewport.width, viewport.height) * 0.19;
    const zoom = a.zoom * a.zoom;
    group.scale.setScalar(fit * (1 + zoom * 5.5));
    group.position.set(0, viewport.height * 0.085 * (1 - zoom), zoom * 3);
    group.rotation.z = t * 0.22 + a.gather * 0.6;

    for (let i = 0; i < petals.length; i++) {
      const p = petals[i];
      const e = easeInOut(clamp01((a.gather * 1.32 - p.delay) / 1));
      const radius = THREE.MathUtils.lerp(p.startRadius, p.targetRadius, e);
      const angle = p.targetAngle + (1 - e) * (p.swirl + t * p.orbit);
      const z = THREE.MathUtils.lerp(p.startZ, p.target.position.z, e);
      o.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius, z);

      q.setFromAxisAngle(p.tumbleAxis, p.tumblePhase + t * p.tumbleSpeed);
      o.quaternion.copy(q).slerp(p.target.quaternion, e * e);

      const sx = THREE.MathUtils.lerp(p.startScale, p.target.scale.x, e);
      const sy = THREE.MathUtils.lerp(p.startScale * 1.2, p.target.scale.y, e);
      let s = a.appear;

      if (a.burst > 0) {
        v.copy(o.position).normalize().multiplyScalar(0.6).add(p.burstDir);
        o.position.addScaledVector(v, a.burst * 2.4);
        q.setFromAxisAngle(p.tumbleAxis, a.burst * p.tumbleSpeed * 2);
        o.quaternion.multiply(q);
        s *= 1 - a.burst * a.burst;
      }
      o.scale.set(sx * s, sy * s, sx * s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  if (gone) return null;

  return (
    <group ref={groupRef}>
      <instancedMesh
        ref={meshRef}
        args={[getPetalGeometry(), material, petals.length]}
        frustumCulled={false}
        dispose={null}
      />
    </group>
  );
}
