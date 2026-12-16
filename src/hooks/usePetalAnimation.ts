"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { CAMERA } from "@/lib/threeConfig";
import { mulberry32 } from "@/lib/flowerGeometry";

export interface PetalFrame {
  /** Seconds since last frame (already clamped). */
  dt: number;
  time: number;
  /** Visible width / height at z = 0. */
  viewWidth: number;
  viewHeight: number;
  palette: THREE.Color[];
  /** 0 … 1 strength of the transition wind. */
  gust: number;
  /** +1 blows right → left, -1 the other way. */
  gustDirection: number;
  /** 0 … 1 share of petals visible when the air is calm. */
  density: number;
  /** Multiplies drift speed (reduced motion uses < 1). */
  calm: number;
}

interface Layer {
  count: number;
  nx: Float32Array;
  ny: Float32Array;
  z: Float32Array;
  fall: Float32Array;
  sway: Float32Array;
  phase: Float32Array;
  rot: Float32Array; // xyz euler
  spin: Float32Array; // xyz rates
  size: Float32Array;
  slot: Float32Array;
  threshold: Float32Array;
  visible: Float32Array;
  color: Float32Array;
  push: Float32Array;
}

function createLayer(count: number, zMin: number, zMax: number, sizeMin: number, sizeMax: number, seed: number): Layer {
  const rand = mulberry32(seed);
  const layer: Layer = {
    count,
    nx: new Float32Array(count),
    ny: new Float32Array(count),
    z: new Float32Array(count),
    fall: new Float32Array(count),
    sway: new Float32Array(count),
    phase: new Float32Array(count),
    rot: new Float32Array(count * 3),
    spin: new Float32Array(count * 3),
    size: new Float32Array(count),
    slot: new Float32Array(count),
    threshold: new Float32Array(count),
    visible: new Float32Array(count),
    color: new Float32Array(count * 3).fill(1),
    push: new Float32Array(count),
  };
  for (let i = 0; i < count; i++) {
    layer.nx[i] = rand() * 2 - 1;
    layer.ny[i] = rand() * 2 - 1;
    layer.z[i] = zMin + rand() * (zMax - zMin);
    layer.fall[i] = 0.25 + rand() * 0.6;
    layer.sway[i] = 0.15 + rand() * 0.45;
    layer.phase[i] = rand() * Math.PI * 2;
    for (let k = 0; k < 3; k++) {
      layer.rot[i * 3 + k] = rand() * Math.PI * 2;
      layer.spin[i * 3 + k] = (rand() - 0.5) * 1.6;
    }
    layer.size[i] = sizeMin + Math.pow(rand(), 1.6) * (sizeMax - sizeMin);
    layer.slot[i] = rand();
    layer.threshold[i] = rand();
    layer.push[i] = 0.55 + rand() * 0.9;
  }
  return layer;
}

const TAN_HALF_FOV = Math.tan(((CAMERA.fov / 2) * Math.PI) / 180);
const dummy = new THREE.Object3D();
const tmpColor = new THREE.Color();

/**
 * CPU simulation for the floating petals: a deep background layer of real
 * petal meshes and a shallow, out-of-focus foreground layer of soft sprites.
 * Everything is written straight into two InstancedMeshes — two draw calls.
 */
export function usePetalAnimation(backCount: number, frontCount: number) {
  return useMemo(() => {
    const back = createLayer(backCount, -5, 4.5, 0.12, 0.34, 11);
    const front = createLayer(frontCount, 6.2, 9.0, 0.24, 0.48, 29);

    const stepLayer = (layer: Layer, mesh: THREE.InstancedMesh, f: PetalFrame, isFront: boolean) => {
      const aspect = f.viewWidth / f.viewHeight;
      const shown = Math.min(1, f.density + f.gust * (1 - f.density) * 1.1);
      const colorRate = Math.min(1, f.dt * 3.2);
      const visRate = Math.min(1, f.dt * (f.gust > 0.2 ? 6 : 2.2));
      const n = f.palette.length;

      for (let i = 0; i < layer.count; i++) {
        const z = layer.z[i];
        const halfH = (CAMERA.z - z) * TAN_HALF_FOV;
        const halfW = halfH * aspect;
        const margin = 1.18;

        const wind = -f.gustDirection * f.gust * (isFront ? 9 : 15) * layer.push[i];
        const swayX = Math.sin(f.time * layer.sway[i] * 1.7 + layer.phase[i]) * 0.35 * f.calm;
        layer.nx[i] += ((swayX + wind) * f.dt) / halfW;
        layer.ny[i] -= ((layer.fall[i] * f.calm + f.gust * 1.6 * layer.push[i]) * f.dt) / halfH;

        if (layer.ny[i] < -margin) {
          layer.ny[i] = margin;
          layer.nx[i] = Math.random() * 2 - 1;
        }
        if (layer.nx[i] < -margin) layer.nx[i] += margin * 2;
        else if (layer.nx[i] > margin) layer.nx[i] -= margin * 2;

        const spinBoost = (0.35 * f.calm + f.gust * 4) * f.dt;
        layer.rot[i * 3] += layer.spin[i * 3] * spinBoost;
        layer.rot[i * 3 + 1] += layer.spin[i * 3 + 1] * spinBoost;
        layer.rot[i * 3 + 2] += layer.spin[i * 3 + 2] * spinBoost;

        const target = layer.threshold[i] <= shown ? 1 : 0;
        layer.visible[i] += (target - layer.visible[i]) * visRate;
        // petals swell a little in the gust so the storm really fills the frame
        const s = layer.size[i] * layer.visible[i] * (1 + f.gust * (isFront ? 0.5 : 1.1));

        dummy.position.set(layer.nx[i] * halfW, layer.ny[i] * halfH, z);
        if (isFront) {
          // sprites always face the camera; wind stretches them like motion blur
          dummy.rotation.set(0, 0, layer.rot[i * 3 + 2]);
          dummy.scale.set(s * (1 + f.gust * 1.4), s * 0.72, s);
        } else {
          dummy.rotation.set(layer.rot[i * 3], layer.rot[i * 3 + 1], layer.rot[i * 3 + 2]);
          dummy.scale.set(s, s * 1.15, s);
        }
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);

        if (n > 0) {
          const c = f.palette[Math.min(n - 1, Math.floor(layer.slot[i] * n))];
          layer.color[i * 3] += (c.r - layer.color[i * 3]) * colorRate;
          layer.color[i * 3 + 1] += (c.g - layer.color[i * 3 + 1]) * colorRate;
          layer.color[i * 3 + 2] += (c.b - layer.color[i * 3 + 2]) * colorRate;
          tmpColor.setRGB(layer.color[i * 3], layer.color[i * 3 + 1], layer.color[i * 3 + 2]);
          mesh.setColorAt(i, tmpColor);
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    };

    return {
      step(backMesh: THREE.InstancedMesh | null, frontMesh: THREE.InstancedMesh | null, frame: PetalFrame) {
        if (backMesh) stepLayer(back, backMesh, frame, false);
        if (frontMesh && front.count > 0) stepLayer(front, frontMesh, frame, true);
      },
    };
  }, [backCount, frontCount]);
}
