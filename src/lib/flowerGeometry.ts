import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { BouquetRecipe, HeadSpec } from "./threeConfig";

/* ── Small helpers ────────────────────────────────────────────────────────── */

/** Deterministic random numbers so every visit builds the same bouquet. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const UP = new THREE.Vector3(0, 1, 0);
const X_AXIS = new THREE.Vector3(1, 0, 0);
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export interface Instance {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: THREE.Vector3;
  color: THREE.Color;
}

/* ── Petal geometry (one shared buffer for every petal on the site) ───────── */

const petalCache: Partial<Record<"high" | "low", THREE.BufferGeometry>> = {};

/**
 * A single cupped petal: base at the origin, tip at +Y, cup opening towards -Z.
 * Vertex colours darken the base so instance colours get natural depth.
 * "high" is used for the few hundred hero petals, "low" for the thousands of
 * petals inside the bouquets (4× fewer triangles).
 */
export function getPetalGeometry(detail: "high" | "low" = "high"): THREE.BufferGeometry {
  const cached = petalCache[detail];
  if (cached) return cached;
  const geo = detail === "high" ? new THREE.PlaneGeometry(1, 1, 8, 10) : new THREE.PlaneGeometry(1, 1, 4, 5);
  geo.translate(0, 0.5, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i); // -0.5 … 0.5
    const v = pos.getY(i); // 0 … 1
    const profile = Math.pow(Math.sin(Math.PI * Math.pow(v, 1.25)), 0.62) || 0;
    const width = 0.08 + 0.92 * profile;
    const x = u * width * (v > 0.985 ? 0.55 : 1);
    const cup = -0.34 * (2 * u) * (2 * u) * profile;
    const curl = -0.16 * v * v + 0.05 * Math.sin(v * Math.PI);
    pos.setXYZ(i, x, v, cup + curl);
    const shade = 0.36 + 0.64 * Math.pow(v, 0.8) + 0.08 * (1 - Math.abs(u) * 2) * v;
    colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = Math.min(1, shade);
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  petalCache[detail] = geo;
  return geo;
}

export function disposeSharedGeometry() {
  petalCache.high?.dispose();
  petalCache.low?.dispose();
  delete petalCache.high;
  delete petalCache.low;
}

/* ── Flower heads ─────────────────────────────────────────────────────────── */

export interface HeadResult {
  petals: Instance[];
  centers: Instance[];
}

function layeredHead(
  spec: HeadSpec,
  radius: number,
  pickColor: () => THREE.Color,
  centerColor: THREE.Color,
  rand: () => number,
): HeadResult {
  const petals: Instance[] = [];
  const base = pickColor();
  const twist = rand() * Math.PI * 2;
  for (let l = 0; l < spec.layers; l++) {
    const t = spec.layers === 1 ? 1 : l / (spec.layers - 1);
    const tilt = lerp(spec.tiltInner, spec.tiltOuter, Math.pow(t, 0.85));
    const count = Math.max(3, Math.round(spec.petalsPerLayer * (0.6 + 0.55 * t)));
    const length = radius * spec.petalLength * (0.42 + 0.58 * t);
    const width = length * spec.petalWidth;
    for (let k = 0; k < count; k++) {
      const theta = twist + (k / count) * Math.PI * 2 + l * 0.9 + (rand() - 0.5) * 0.18;
      const q = new THREE.Quaternion()
        .setFromAxisAngle(UP, theta)
        .multiply(
          new THREE.Quaternion().setFromAxisAngle(X_AXIS, tilt + (rand() - 0.5) * 0.14),
        );
      const off = radius * 0.1 * t;
      const position = new THREE.Vector3(
        Math.sin(theta) * off,
        -t * radius * 0.2,
        Math.cos(theta) * off,
      );
      const color = base.clone();
      // inner petals a touch deeper, outer a touch lighter
      color.offsetHSL((rand() - 0.5) * 0.012, 0, lerp(-0.07, 0.035, t) + (rand() - 0.5) * 0.03);
      petals.push({
        position,
        quaternion: q,
        scale: new THREE.Vector3(width, length, width),
        color,
      });
    }
  }
  const centers: Instance[] = [
    {
      position: new THREE.Vector3(0, radius * 0.02, 0),
      quaternion: new THREE.Quaternion(),
      scale: new THREE.Vector3(1, 0.6, 1).multiplyScalar(radius * spec.centerSize),
      color: centerColor.clone(),
    },
  ];
  return { petals, centers };
}

function floretHead(
  spec: HeadSpec,
  radius: number,
  pickColor: () => THREE.Color,
  centerColor: THREE.Color,
  rand: () => number,
): HeadResult {
  const petals: Instance[] = [];
  const centers: Instance[] = [];
  const n = spec.florets ?? 30;
  const base = pickColor();
  const spike = spec.kind === "spike";
  const height = radius * 4.2;
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    const theta = i * GOLDEN;
    let origin: THREE.Vector3;
    let normal: THREE.Vector3;
    let size = radius * spec.petalLength * (0.85 + rand() * 0.3);
    if (spike) {
      const r = radius * 0.42 * (1 - f * 0.75);
      origin = new THREE.Vector3(Math.cos(theta) * r, f * height, Math.sin(theta) * r);
      normal = new THREE.Vector3(Math.cos(theta), 0.45, Math.sin(theta)).normalize();
      size *= 1.9 * (1 - f * 0.55);
    } else {
      const phi = Math.acos(1 - f * 1.25); // slightly more than a hemisphere
      normal = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta),
      );
      origin = normal.clone().multiplyScalar(radius * 0.82);
      origin.y -= radius * 0.25;
    }
    const orient = new THREE.Quaternion().setFromUnitVectors(UP, normal);
    const color = base.clone();
    color.offsetHSL((rand() - 0.5) * 0.05, (rand() - 0.5) * 0.08, (rand() - 0.5) * 0.12);
    const spin = rand() * Math.PI;
    for (let k = 0; k < spec.petalsPerLayer; k++) {
      const a = spin + (k / spec.petalsPerLayer) * Math.PI * 2;
      const local = new THREE.Quaternion()
        .setFromAxisAngle(UP, a)
        .multiply(new THREE.Quaternion().setFromAxisAngle(X_AXIS, spec.tiltOuter));
      petals.push({
        position: origin.clone(),
        quaternion: orient.clone().multiply(local),
        scale: new THREE.Vector3(size * spec.petalWidth, size, size),
        color,
      });
    }
    centers.push({
      position: origin.clone().addScaledVector(normal, size * 0.06),
      quaternion: new THREE.Quaternion(),
      scale: new THREE.Vector3(1, 1, 1).multiplyScalar(Math.max(0.012, radius * spec.centerSize)),
      color: centerColor.clone(),
    });
  }
  return { petals, centers };
}

export function buildHead(
  spec: HeadSpec,
  radius: number,
  pickColor: () => THREE.Color,
  centerColor: THREE.Color,
  rand: () => number,
): HeadResult {
  return spec.kind === "layered"
    ? layeredHead(spec, radius, pickColor, centerColor, rand)
    : floretHead(spec, radius, pickColor, centerColor, rand);
}

/* ── Ribbon strips ────────────────────────────────────────────────────────── */

/** Flat ribbon following `points`; `widthDir` returns the across-ribbon direction. */
export function buildStrip(
  points: THREE.Vector3[],
  width: (s: number) => number,
  widthDir: (s: number, tangent: THREE.Vector3) => THREE.Vector3,
): THREE.BufferGeometry {
  const n = points.length;
  const positions = new Float32Array(n * 2 * 3);
  const uvs = new Float32Array(n * 2 * 2);
  const indices: number[] = [];
  const tangent = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1);
    tangent
      .subVectors(points[Math.min(n - 1, i + 1)], points[Math.max(0, i - 1)])
      .normalize();
    const dir = widthDir(s, tangent).clone().normalize();
    const w = width(s) * 0.5;
    const p = points[i];
    positions.set([p.x - dir.x * w, p.y - dir.y * w, p.z - dir.z * w], i * 6);
    positions.set([p.x + dir.x * w, p.y + dir.y * w, p.z + dir.z * w], i * 6 + 3);
    uvs.set([0, s, 1, s], i * 4);
    if (i < n - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const Z_AXIS = new THREE.Vector3(0, 0, 1);

/** Bow (two loops, two tails, knot) centred on the tie point. */
function buildBow(rand: () => number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const inPlane = (_s: number, tangent: THREE.Vector3) =>
    new THREE.Vector3().crossVectors(tangent, Z_AXIS);

  for (const side of [-1, 1]) {
    // loop
    const loop: THREE.Vector3[] = [];
    const droop = 0.06 + rand() * 0.08;
    for (let i = 0; i <= 36; i++) {
      const s = i / 36;
      loop.push(
        new THREE.Vector3(
          side * 0.7 * Math.sin(Math.PI * s),
          0.28 * Math.sin(2 * Math.PI * s) + 0.1 - droop * Math.sin(Math.PI * s),
          0.16 * Math.sin(Math.PI * s),
        ),
      );
    }
    parts.push(buildStrip(loop, (s) => 0.14 + 0.2 * Math.sin(Math.PI * s), inPlane));

    // tail
    const tail: THREE.Vector3[] = [];
    const len = 1.2 + rand() * 0.3;
    const spread = 0.34 + rand() * 0.16;
    for (let i = 0; i <= 28; i++) {
      const s = i / 28;
      tail.push(
        new THREE.Vector3(
          side * (0.06 + spread * s + 0.05 * Math.sin(s * 5 + rand() * 0.2)),
          -len * s,
          0.1 + 0.1 * Math.sin(s * 6 + side),
        ),
      );
    }
    parts.push(
      buildStrip(
        tail,
        (s) => 0.17 + 0.17 * s,
        (s, tangent) =>
          new THREE.Vector3()
            .crossVectors(tangent, Z_AXIS)
            .applyAxisAngle(tangent, Math.sin(s * 4 + side) * 0.5),
      ),
    );
  }

  const knot = new THREE.SphereGeometry(0.15, 12, 10);
  knot.scale(1.15, 0.95, 0.8);
  parts.push(knot);

  // every part needs the same attribute set before merging
  parts.forEach((g) => g.deleteAttribute("uv"));
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((g) => g.dispose());
  return merged;
}

/** Wrapping paper: a cone open at the top, high at the back, cut low at the front. */
function buildWrap(phase: number, grow: number, drop: number): THREE.BufferGeometry {
  const radial = 72;
  const rings = 14;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= rings; j++) {
    const h = j / rings;
    for (let i = 0; i <= radial; i++) {
      const a = (i / radial) * Math.PI * 2;
      const front = Math.pow((1 + Math.sin(a)) / 2, 1.25); // 1 at +Z
      const fold = Math.abs(Math.sin(a * 2.5 + phase));
      const topY = lerp(1.6, -1.02, front) + 0.26 * fold - drop;
      const topR = (lerp(1.86, 1.34, front) + 0.12 * fold) * grow;
      const y = lerp(-1.72, topY, h);
      const r = lerp(0.2, topR, Math.pow(h, 0.82)) * (1 + 0.025 * Math.sin(a * 9 + phase) * h);
      positions.push(Math.cos(a) * r, y, Math.sin(a) * r);
    }
  }
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < radial; i++) {
      const a = j * (radial + 1) + i;
      const b = a + radial + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/* ── Whole bouquet ────────────────────────────────────────────────────────── */

export interface BouquetBuild {
  petals: Instance[];
  centers: Instance[];
  stems: Instance[];
  wrapOuter: THREE.BufferGeometry;
  wrapInner: THREE.BufferGeometry;
  bow: THREE.BufferGeometry;
}

export function buildBouquet(
  recipe: BouquetRecipe,
  flowerColors: string[],
  centerColor: string,
  seed: number,
): BouquetBuild {
  const rand = mulberry32(seed * 7919 + 13);
  const palette = flowerColors.map((c) => new THREE.Color(c));
  const pick = () => palette[Math.floor(rand() * palette.length)].clone();
  const center = new THREE.Color(centerColor);

  const petals: Instance[] = [];
  const centers: Instance[] = [];

  // The dome of blooms faces the viewer and slightly upwards.
  const domeAxis = new THREE.Vector3(0, 0.42, 0.91).normalize();
  const domeQ = new THREE.Quaternion().setFromUnitVectors(UP, domeAxis);
  const domeCenter = new THREE.Vector3(0, 0.22, 0.1);
  const domeR = 1.3;
  const capAngle = 1.5;

  for (let i = 0; i < recipe.headCount; i++) {
    const f = (i + 0.35) / recipe.headCount;
    const phi = capAngle * Math.sqrt(f);
    const theta = i * GOLDEN + 0.6;
    const n = new THREE.Vector3(
      Math.sin(phi) * Math.cos(theta),
      Math.cos(phi),
      Math.sin(phi) * Math.sin(theta),
    );
    const useSecondary = !!recipe.secondary && i % recipe.secondary.every === recipe.secondary.every - 1;
    const spec = useSecondary ? recipe.secondary!.spec : recipe.main;
    const radius =
      (useSecondary ? recipe.secondary!.radius : recipe.headRadius) * (0.86 + rand() * 0.28);
    const lift = useSecondary ? (recipe.secondary!.lift ?? 0) : 0;

    const pos = new THREE.Vector3(n.x * domeR, n.y * domeR * 0.7, n.z * domeR)
      .multiplyScalar(1 + (rand() - 0.5) * 0.06)
      .applyQuaternion(domeQ)
      .add(domeCenter);

    // each bloom looks outwards, biased towards the viewer
    const axis = n
      .clone()
      .applyQuaternion(domeQ)
      .multiplyScalar(0.55)
      .add(new THREE.Vector3(0, 0.25, 0.75))
      .add(new THREE.Vector3((rand() - 0.5) * 0.3, (rand() - 0.5) * 0.3, 0))
      .normalize();
    if (spec.kind === "spike") {
      axis.set((rand() - 0.5) * 0.25, 1, 0.12).normalize();
      pos.y += lift * 0.2;
      pos.z -= 0.35;
    }
    const q = new THREE.Quaternion().setFromUnitVectors(UP, axis);

    const head = buildHead(spec, radius, pick, center, rand);
    for (const p of head.petals) {
      p.position.applyQuaternion(q).add(pos);
      p.quaternion.premultiply(q);
      petals.push(p);
    }
    for (const c of head.centers) {
      c.position.applyQuaternion(q).add(pos);
      c.quaternion.premultiply(q);
      centers.push(c);
    }
  }

  // foliage tucked around the rim
  const leaf = new THREE.Color(recipe.leafColor);
  for (let i = 0; i < recipe.leafCount; i++) {
    const a = (i / recipe.leafCount) * Math.PI * 2 + rand() * 0.4;
    const n = new THREE.Vector3(Math.cos(a), 0.12 + rand() * 0.3, Math.sin(a)).normalize();
    const dir = n.clone().applyQuaternion(domeQ).add(new THREE.Vector3(0, 0.1, 0.25)).normalize();
    const pos = n
      .clone()
      .multiplyScalar(domeR * 0.92)
      .applyQuaternion(domeQ)
      .add(domeCenter);
    const q = new THREE.Quaternion()
      .setFromUnitVectors(UP, dir)
      .multiply(new THREE.Quaternion().setFromAxisAngle(UP, rand() * Math.PI * 2));
    const size = 0.46 + rand() * 0.3;
    const color = leaf.clone();
    color.offsetHSL((rand() - 0.5) * 0.03, 0, (rand() - 0.5) * 0.1);
    petals.push({
      position: pos,
      quaternion: q,
      scale: new THREE.Vector3(size * 0.5, size, size * 0.4),
      color,
    });
  }

  // stems below the tie
  const stems: Instance[] = [];
  const stemColor = new THREE.Color(recipe.stemColor);
  for (let i = 0; i < 16; i++) {
    const a = rand() * Math.PI * 2;
    const r = Math.sqrt(rand()) * 0.15;
    const lean = new THREE.Vector3(Math.cos(a) * r * 1.4, -1, Math.sin(a) * r * 1.4).normalize();
    const length = 1.0 + rand() * 0.22;
    const top = new THREE.Vector3(Math.cos(a) * r, -1.68, Math.sin(a) * r);
    const color = stemColor.clone();
    color.offsetHSL(0, 0, (rand() - 0.5) * 0.12);
    stems.push({
      position: top.clone().addScaledVector(lean, length / 2),
      quaternion: new THREE.Quaternion().setFromUnitVectors(UP, lean.clone().negate()),
      scale: new THREE.Vector3(1, length, 1),
      color,
    });
  }

  return {
    petals,
    centers,
    stems,
    wrapOuter: buildWrap(seed * 1.7, 1.04, 0),
    wrapInner: buildWrap(seed * 1.7 + 1.3, 0.97, 0.12),
    bow: buildBow(rand),
  };
}

/** Write instance transforms + colours into an InstancedMesh. */
export function applyInstances(mesh: THREE.InstancedMesh, list: Instance[]) {
  const m = new THREE.Matrix4();
  list.forEach((inst, i) => {
    m.compose(inst.position, inst.quaternion, inst.scale);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, inst.color);
  });
  mesh.count = list.length;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingSphere();
}

/** Soft radial sprite — used for bouquet shadows and out-of-focus petals. */
export function makeSoftTexture(kind: "shadow" | "petal"): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  if (kind === "shadow") {
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(0.45, "rgba(0,0,0,0.55)");
    g.addColorStop(1, "rgba(0,0,0,0)");
  } else {
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.55, "rgba(255,255,255,0.92)");
    g.addColorStop(0.85, "rgba(255,255,255,0.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
