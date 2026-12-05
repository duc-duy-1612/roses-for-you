import { generateRoseParticles, type RoseParticleData } from './roseGeometry';

export interface ParticleTarget {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  alphas: Float32Array;
}

export interface VortexParams {
  radii: Float32Array;
  angles: Float32Array;
  heights: Float32Array;
  speeds: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  alphas: Float32Array;
}

export const PRIMARY_PARTICLE_COUNT = 22000;
export const STARFIELD_PARTICLE_COUNT = 1500;

/** Deterministic PRNG so every stage silhouette is clean and reproducible */
function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gaussian(rng: () => number): number {
  const u1 = Math.max(1e-6, rng());
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function setColorRGB(arr: Float32Array, idx: number, r: number, g: number, b: number): void {
  const i3 = idx * 3;
  arr[i3] = r;
  arr[i3 + 1] = g;
  arr[i3 + 2] = b;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Initial scattered cloud for Stage 0 convergence (00:00) */
export function generateScatteredStart(count: number): Float32Array {
  const rng = createRng(101);
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const radius = 2.6 + Math.pow(rng(), 0.65) * 4.8;
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta) * 1.35;
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta) * 0.92 + 0.3;
    positions[i * 3 + 2] = radius * Math.cos(phi) * 0.85;
  }
  return positions;
}

/** Ambient background cosmic starfield */
export function generateStarfield(count: number): {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  phases: Float32Array;
} {
  const rng = createRng(707);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (rng() - 0.5) * 28;
    positions[i * 3 + 1] = (rng() - 0.5) * 18;
    positions[i * 3 + 2] = -2.5 - rng() * 14;

    const tint = rng();
    if (tint < 0.55) {
      setColorRGB(colors, i, 1.0, 0.96, 0.99);
    } else if (tint < 0.82) {
      setColorRGB(colors, i, 1.0, 0.72, 0.86);
    } else {
      setColorRGB(colors, i, 1.0, 0.86, 0.74);
    }

    sizes[i] = 0.55 + Math.pow(rng(), 2.2) * 2.1;
    phases[i] = rng();
  }

  return { positions, colors, sizes, phases };
}

/**
 * Stage 0: Luminous champagne-gold envelope wireframe + top V-flap + lower folds + glowing pink heart seal
 * Heart sits cleanly above "FOR YOU" (at ~42% from top of envelope), matching 00:01 – 00:02.
 */
export function generateEnvelopeTarget(count: number): ParticleTarget {
  const rng = createRng(2026);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);

  const W = 5.55;
  const H = 3.42;
  const halfW = W * 0.5;
  const halfH = H * 0.5;
  const centerY = 0.42;
  const flapApexY = 0.24; // positioned slightly above envelope vertical midpoint

  const frameCount = Math.floor(count * 0.39);
  const flapCount = Math.floor(count * 0.22);
  const lowerFoldCount = Math.floor(count * 0.08);
  const dustCount = Math.floor(count * 0.15);
  const heartCount = count - frameCount - flapCount - lowerFoldCount - dustCount;

  let cursor = 0;

  // 1. Crisp Outer Rectangle Frame (champagne-gold / warm ivory)
  const perimeter = 2 * (W + H);
  for (let i = 0; i < frameCount; i++, cursor++) {
    const p = rng() * perimeter;
    let x = 0;
    let y = 0;
    if (p < W) {
      x = -halfW + p;
      y = halfH;
    } else if (p < W + H) {
      x = halfW;
      y = halfH - (p - W);
    } else if (p < 2 * W + H) {
      x = halfW - (p - W - H);
      y = -halfH;
    } else {
      x = -halfW;
      y = -halfH + (p - 2 * W - H);
    }

    const isHalo = rng() < 0.24;
    const spread = isHalo ? 0.072 : 0.011;
    positions[cursor * 3] = x + gaussian(rng) * spread;
    positions[cursor * 3 + 1] = y + centerY + gaussian(rng) * spread;
    positions[cursor * 3 + 2] = gaussian(rng) * (isHalo ? 0.06 : 0.018);

    const warmth = rng();
    setColorRGB(
      colors,
      cursor,
      1.0,
      lerp(0.82, 0.94, warmth),
      lerp(0.64, 0.84, warmth),
    );
    sizes[cursor] = isHalo ? 0.6 + rng() * 1.0 : 0.85 + rng() * 1.1;
    alphas[cursor] = isHalo ? 0.24 + rng() * 0.3 : 0.72 + rng() * 0.26;
  }

  // 2. Top V-Flap (crisp glowing diagonals converging right behind the pink heart)
  for (let i = 0; i < flapCount; i++, cursor++) {
    const rightSide = i % 2 === 0;
    const t = rng();
    const sx = rightSide ? halfW : -halfW;
    const sy = halfH;
    const x = lerp(sx, 0, t);
    const y = lerp(sy, flapApexY, t);

    const isHalo = rng() < 0.22;
    const spread = isHalo ? 0.065 : 0.011;
    positions[cursor * 3] = x + gaussian(rng) * spread;
    positions[cursor * 3 + 1] = y + centerY + gaussian(rng) * spread;
    positions[cursor * 3 + 2] = 0.01 + gaussian(rng) * 0.018;

    const warmth = rng();
    setColorRGB(
      colors,
      cursor,
      1.0,
      lerp(0.8, 0.93, warmth),
      lerp(0.65, 0.84, warmth),
    );
    sizes[cursor] = isHalo ? 0.58 + rng() * 0.95 : 0.82 + rng() * 1.05;
    alphas[cursor] = isHalo ? 0.24 + rng() * 0.28 : 0.7 + rng() * 0.26;
  }

  // 3. Subtle Lower Envelope Fold Creases
  for (let i = 0; i < lowerFoldCount; i++, cursor++) {
    const rightSide = i % 2 === 0;
    const t = rng() * 0.72;
    const sx = rightSide ? halfW : -halfW;
    const sy = -halfH;
    const tx = rightSide ? halfW * 0.26 : -halfW * 0.26;
    const ty = flapApexY - 0.14;
    const x = lerp(sx, tx, t);
    const y = lerp(sy, ty, t);

    positions[cursor * 3] = x + gaussian(rng) * 0.022;
    positions[cursor * 3 + 1] = y + centerY + gaussian(rng) * 0.022;
    positions[cursor * 3 + 2] = gaussian(rng) * 0.024;

    setColorRGB(colors, cursor, 1.0, 0.8, 0.7);
    sizes[cursor] = 0.62 + rng() * 0.82;
    alphas[cursor] = (0.24 + rng() * 0.26) * (1 - t * 0.55);
  }

  // 4. Delicate Interior & Outer Ambient Envelope Stardust
  for (let i = 0; i < dustCount; i++, cursor++) {
    const inside = rng() < 0.74;
    let x: number;
    let y: number;
    if (inside) {
      x = (rng() - 0.5) * (W * 0.96);
      y = (rng() - 0.5) * (H * 0.96);
    } else {
      const angle = rng() * Math.PI * 2;
      const rx = halfW * (1.03 + rng() * 0.24);
      const ry = halfH * (1.03 + rng() * 0.28);
      x = Math.cos(angle) * rx;
      y = Math.sin(angle) * ry;
    }

    positions[cursor * 3] = x;
    positions[cursor * 3 + 1] = y + centerY;
    positions[cursor * 3 + 2] = (rng() - 0.5) * 0.24;

    const roseTint = rng();
    setColorRGB(
      colors,
      cursor,
      1.0,
      lerp(0.68, 0.88, roseTint),
      lerp(0.72, 0.85, roseTint),
    );
    sizes[cursor] = 0.48 + rng() * 0.95;
    alphas[cursor] = inside ? 0.12 + rng() * 0.22 : 0.14 + rng() * 0.22;
  }

  // 5. Glowing Hot-Pink Filled Heart Seal perched cleanly at V-flap Vertex (uniform rejection sampling = zero seam)
  const heartCenterY = centerY + flapApexY + 0.04;
  const heartRadius = 0.3;
  for (let i = 0; i < heartCount; i++, cursor++) {
    const mode = rng();
    let hx = 0;
    let hy = 0;
    let distNorm = 0;

    if (mode < 0.72) {
      // Uniform interior fill using implicit heart equation (x^2 + y^2 - 1)^3 - x^2 * y^3 <= 0
      for (let attempt = 0; attempt < 24; attempt++) {
        const ux = (rng() * 2 - 1) * 1.25;
        const uy = (rng() * 2 - 1) * 1.25 + 0.1;
        const a = ux * ux + uy * uy - 1;
        if (a * a * a - ux * ux * uy * uy * uy <= 0) {
          hx = ux * heartRadius;
          hy = (uy - 0.1) * heartRadius;
          distNorm = Math.min(1, Math.hypot(ux, uy) / 1.18);
          break;
        }
      }
    } else if (mode < 0.88) {
      // Smooth parametric rim
      const t = rng() * Math.PI * 2;
      const rx = (16 * Math.pow(Math.sin(t), 3)) / 16;
      const ry = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
      hx = rx * heartRadius * 1.06 + gaussian(rng) * 0.008;
      hy = ry * heartRadius * 1.06 + gaussian(rng) * 0.008;
      distNorm = 1.0;
    } else {
      // Soft pink radial aura around heart
      const t = rng() * Math.PI * 2;
      const rx = (16 * Math.pow(Math.sin(t), 3)) / 16;
      const ry = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16;
      const spread = 1.08 + Math.pow(rng(), 1.6) * 0.65;
      hx = rx * heartRadius * spread;
      hy = ry * heartRadius * spread;
      distNorm = 1.3;
    }

    positions[cursor * 3] = hx;
    positions[cursor * 3 + 1] = hy + heartCenterY;
    positions[cursor * 3 + 2] = 0.12 + gaussian(rng) * 0.025;

    if (distNorm < 0.45) {
      setColorRGB(colors, cursor, 1.0, 0.56, 0.8);
      sizes[cursor] = 0.95 + rng() * 1.05;
      alphas[cursor] = 0.72 + rng() * 0.22;
    } else if (distNorm <= 1.05) {
      setColorRGB(colors, cursor, 1.0, 0.22 + rng() * 0.18, 0.54 + rng() * 0.14);
      sizes[cursor] = 0.88 + rng() * 1.1;
      alphas[cursor] = 0.66 + rng() * 0.24;
    } else {
      setColorRGB(colors, cursor, 0.96, 0.18, 0.5);
      sizes[cursor] = 1.0 + rng() * 1.35;
      alphas[cursor] = 0.16 + rng() * 0.2;
    }
  }

  return { positions, colors, sizes, alphas };
}

/**
 * Stage 1: Continuous 360-degree tilted hollow-center crimson-pink galactic vortex / accretion disk.
 * Unbroken luminous ring around a crisp dark black-hole eye, matching reference frame 00:05.
 */
export function generateVortexParams(count: number): VortexParams {
  const rng = createRng(404);
  const radii = new Float32Array(count);
  const angles = new Float32Array(count);
  const heights = new Float32Array(count);
  const speeds = new Float32Array(count);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);

  const rInner = 1.02;
  const rOuter = 3.55;

  for (let i = 0; i < count; i++) {
    // Continuous 360° angular distribution with subtle organic spiral filament waves (no hard gaps)
    const u = rng();
    const radialFactor = Math.pow(u, 1.28);
    const radius = rInner + radialFactor * (rOuter - rInner);

    let angle = rng() * Math.PI * 2;
    // Gentle spiral filament clustering along 3 swirling streams without leaving dark voids
    const spiralPhase = angle * 3 - (radius - rInner) * 2.1;
    angle += Math.sin(spiralPhase) * 0.14;

    // Thin razor-like luminous accretion disk near inner rim, slightly thicker dusty outer disk
    const height = gaussian(rng) * (0.04 + radialFactor * 0.14);

    // Smooth Keplerian differential rotation
    const speed = 2.45 / Math.pow(radius * 0.72, 0.58);

    radii[i] = radius;
    angles[i] = angle;
    heights[i] = height;
    speeds[i] = speed;

    // Saturated fiery rose-pink inner ring -> vivid crimson-magenta mid -> deep ruby outer edge
    if (radialFactor < 0.2) {
      const k = radialFactor / 0.2;
      setColorRGB(colors, i, 1.0, lerp(0.46, 0.24, k), lerp(0.68, 0.5, k));
      sizes[i] = 0.85 + rng() * 1.05;
      alphas[i] = 0.44 + rng() * 0.28;
    } else if (radialFactor < 0.62) {
      const k = (radialFactor - 0.2) / 0.42;
      setColorRGB(colors, i, lerp(0.98, 0.84, k), lerp(0.22, 0.1, k), lerp(0.48, 0.36, k));
      sizes[i] = 0.78 + rng() * 1.1;
      alphas[i] = 0.4 + rng() * 0.28;
    } else {
      const k = (radialFactor - 0.62) / 0.38;
      setColorRGB(colors, i, lerp(0.84, 0.56, k), lerp(0.11, 0.06, k), lerp(0.36, 0.26, k));
      sizes[i] = 0.65 + rng() * 0.95;
      alphas[i] = lerp(0.44, 0.14, k) * (0.7 + rng() * 0.3);
    }
  }

  return { radii, angles, heights, speeds, colors, sizes, alphas };
}

/**
 * Stage 2: Sample calligraphic recipient name pixels from an offscreen canvas using Great Vibes
 * mapped tightly to align with the glowing calligraphic DOM layer (matching 00:07 – 00:10).
 */
export function generateNameTarget(count: number, text: string): ParticleTarget {
  const rng = createRng(808);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);

  const sampledPoints: Array<[number, number]> = [];

  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    const width = 1024;
    const height = 320;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');

    if (ctx) {
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '400 176px "Great Vibes", "Brush Script MT", cursive';
      ctx.fillText(text, width / 2, height / 2 + 8);

      const imageData = ctx.getImageData(0, 0, width, height).data;
      const step = 2;
      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          const alpha = imageData[(y * width + x) * 4 + 3];
          if (alpha > 85) {
            const wx = ((x / width) - 0.5) * 6.95;
            const wy = (0.5 - (y / height)) * 2.18 + 0.12;
            sampledPoints.push([wx, wy]);
          }
        }
      }
    }
  }

  const hasPoints = sampledPoints.length > 0;
  const letterShare = Math.floor(count * 0.78);

  for (let i = 0; i < count; i++) {
    if (i < letterShare && hasPoints) {
      const pt = sampledPoints[Math.floor(rng() * sampledPoints.length)];
      const isSparkle = rng() < 0.24;
      const jitter = isSparkle ? 0.11 : 0.022;

      positions[i * 3] = pt[0] + gaussian(rng) * jitter;
      positions[i * 3 + 1] = pt[1] + gaussian(rng) * jitter;
      positions[i * 3 + 2] = gaussian(rng) * (isSparkle ? 0.2 : 0.05);

      const bright = rng();
      setColorRGB(
        colors,
        i,
        1.0,
        lerp(0.42, 0.82, bright),
        lerp(0.68, 0.9, bright),
      );
      sizes[i] = isSparkle ? 0.85 + rng() * 1.15 : 0.7 + rng() * 1.0;
      alphas[i] = isSparkle ? 0.42 + rng() * 0.36 : 0.28 + rng() * 0.26;
    } else {
      const spreadX = (rng() - 0.5) * 8.6;
      const spreadY = gaussian(rng) * 1.25 + 0.08;
      const spreadZ = (rng() - 0.5) * 1.6;

      positions[i * 3] = spreadX;
      positions[i * 3 + 1] = spreadY;
      positions[i * 3 + 2] = spreadZ;

      setColorRGB(colors, i, 1.0, 0.5 + rng() * 0.3, 0.72 + rng() * 0.22);
      sizes[i] = 0.52 + rng() * 1.05;
      alphas[i] = 0.14 + rng() * 0.24;
    }
  }

  return { positions, colors, sizes, alphas };
}

/**
 * Stage 3: Sculpted 28-petal Fibonacci-spiral 3D blooming rose with inner coiled bud,
 * recurved luminous petal lips, emerald calyx & sepals, curved stem, and veined rose leaves.
 */
export function generateFlowerTarget(count: number): RoseParticleData {
  return generateRoseParticles(count);
}
