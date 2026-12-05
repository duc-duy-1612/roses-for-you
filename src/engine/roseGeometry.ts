import * as THREE from 'three';

export interface RoseParticleData {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  alphas: Float32Array;
  /** Per-particle normalized stagger delay in [0, 0.45] for natural botanical unfolding */
  bloomDelays: Float32Array;
}

interface PetalSpec {
  whorl: number;
  azimuth: number;
  baseRadius: number;
  baseY: number;
  length: number;
  maxHalfWidth: number;
  tiltAngle: number;
  wrapAngle: number;
  cupDepth: number;
  recurveOut: number;
  tipNotch: number;
  asymmetry: number;
  weight: number;
  bloomDelay: number;
}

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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function setColorRGB(arr: Float32Array, idx: number, r: number, g: number, b: number): void {
  const i3 = idx * 3;
  arr[i3] = r;
  arr[i3 + 1] = g;
  arr[i3 + 2] = b;
}

/** Calyx seat positioned high enough so emerald sepals, curved stem & both leaves sit 100% unobstructed */
const CALYX_SEAT_Y = 0.62;
/** Regal subtle forward pitch (~17 deg) showing both the coiled spiral heart & plush rose goblet on arrival */
const HEAD_TILT_X = 0.295;
const COS_HEAD_TILT = Math.cos(HEAD_TILT_X);
const SIN_HEAD_TILT = Math.sin(HEAD_TILT_X);

function applyHeadTransform(x: number, y: number, z: number): [number, number, number] {
  const ty = y * COS_HEAD_TILT - z * SIN_HEAD_TILT;
  const tz = y * SIN_HEAD_TILT + z * COS_HEAD_TILT;
  return [x, ty + CALYX_SEAT_Y, tz];
}

/**
 * Generates a classic, upright, rounded-cup 3D Hybrid Tea Rose across 5 Fibonacci spiral whorls (26 petals):
 * - Whorl 0 (4 petals): Tall tightly coiled central rosebud heart
 * - Whorl 1 (5 petals): Deeply cupped inner embracing petals
 * - Whorl 2 (5 petals): Plush rounded mid-body petals gently rolling outward at the top lip
 * - Whorl 3 (6 petals): Lush blooming petals framing the rounded goblet silhouette
 * - Whorl 4 (6 petals): Graceful outer petals cupping cleanly above the emerald calyx & sepals
 */
function buildRosePetalSpecs(): PetalSpec[] {
  const rng = createRng(90210);
  const goldenAngle = Math.PI * (3 - Math.sqrt(5)); // 137.508 deg
  const specs: PetalSpec[] = [];

  const whorls = [
    {
      count: 4,
      baseR: [0.02, 0.055],
      baseY: [0.16, 0.22],
      len: [1.08, 1.2],
      halfW: [0.24, 0.3],
      tilt: [0.04, 0.13],
      wrap: [1.55, 1.32],
      cup: 0.12,
      recurve: 0.06,
      weight: 0.78,
      delay: 0.08,
    },
    {
      count: 5,
      baseR: [0.075, 0.13],
      baseY: [0.12, 0.18],
      len: [1.26, 1.38],
      halfW: [0.38, 0.46],
      tilt: [0.16, 0.28],
      wrap: [1.2, 1.02],
      cup: 0.18,
      recurve: 0.14,
      weight: 0.94,
      delay: 0.16,
    },
    {
      count: 5,
      baseR: [0.145, 0.2],
      baseY: [0.08, 0.14],
      len: [1.4, 1.52],
      halfW: [0.5, 0.6],
      tilt: [0.3, 0.43],
      wrap: [0.95, 0.82],
      cup: 0.22,
      recurve: 0.22,
      weight: 1.08,
      delay: 0.24,
    },
    {
      count: 6,
      baseR: [0.21, 0.27],
      baseY: [0.04, 0.09],
      len: [1.48, 1.6],
      halfW: [0.6, 0.7],
      tilt: [0.46, 0.59],
      wrap: [0.78, 0.68],
      cup: 0.22,
      recurve: 0.3,
      weight: 1.18,
      delay: 0.32,
    },
    {
      count: 6,
      baseR: [0.27, 0.33],
      baseY: [0.0, 0.05],
      len: [1.42, 1.54],
      halfW: [0.66, 0.76],
      tilt: [0.6, 0.74],
      wrap: [0.66, 0.56],
      cup: 0.19,
      recurve: 0.36,
      weight: 1.16,
      delay: 0.4,
    },
  ];

  let idx = 0;
  for (let w = 0; w < whorls.length; w++) {
    const cfg = whorls[w];
    for (let j = 0; j < cfg.count; j++, idx++) {
      const f = cfg.count > 1 ? j / (cfg.count - 1) : 0.5;
      const azimuth = idx * goldenAngle + (rng() - 0.5) * 0.14;

      specs.push({
        whorl: w,
        azimuth,
        baseRadius: lerp(cfg.baseR[0], cfg.baseR[1], f) + (rng() - 0.5) * 0.012,
        baseY: lerp(cfg.baseY[0], cfg.baseY[1], f),
        length: lerp(cfg.len[0], cfg.len[1], f) * (0.96 + rng() * 0.08),
        maxHalfWidth: lerp(cfg.halfW[0], cfg.halfW[1], f) * (0.95 + rng() * 0.1),
        tiltAngle: lerp(cfg.tilt[0], cfg.tilt[1], f) + (rng() - 0.5) * 0.03,
        wrapAngle: lerp(cfg.wrap[0], cfg.wrap[1], f),
        cupDepth: cfg.cup * (0.92 + rng() * 0.16),
        recurveOut: cfg.recurve * (0.92 + rng() * 0.16),
        tipNotch: 0.025 + rng() * 0.03,
        asymmetry: (rng() - 0.5) * 0.06,
        weight: cfg.weight,
        bloomDelay: cfg.delay + f * 0.05,
      });
    }
  }

  return specs;
}

const CACHED_PETAL_SPECS: PetalSpec[] = buildRosePetalSpecs();

/**
 * Evaluates a smooth, plush, rounded-edge 3D rose petal surface for u in [0, 1] (base -> rim)
 * and v in [-1, 1] (left edge -> right edge).
 * Zero spiky corners: smooth obovate contour curves gracefully around a cupped rose goblet.
 */
function evaluatePetalSurface(spec: PetalSpec, u: number, v: number): [number, number, number] {
  const v2 = v * v;

  // Smooth rounded obovate rose contour: broad rounded upper lobe tapering gently at sides (no angular spikes)
  const topRoundCap = Math.sqrt(Math.max(0.06, 1 - v2 * 0.72));
  const effU = u * (0.76 + 0.24 * topRoundCap);

  // Smooth petal width along height: narrow base claw swelling smoothly to plump rounded shoulders
  const widthAlongU = Math.pow(Math.sin(Math.min(0.99, Math.pow(u, 0.72)) * Math.PI * 0.96), 0.58);
  const organicAsym = 1 + spec.asymmetry * v * u;
  const halfW = spec.maxHalfWidth * widthAlongU * organicAsym;

  // Gentle wrap around rose axis so inner whorls coil into an authentic spiral bud
  const wrapTheta = spec.azimuth + v * spec.wrapAngle * (0.34 + 0.66 * Math.pow(u, 0.68));
  const tangentSpan = v * halfW * (1 - 0.42 * Math.min(1, spec.wrapAngle / 1.55));

  // Graceful upward-cupped goblet flare (never flat saucer)
  const flare = spec.tiltAngle * Math.pow(effU, 1.04);

  // Soft, plush outward-rolled rose petal lip in the top 35% (strongest at center, smoothly tapering toward rounded sides!)
  const lipT = Math.max(0, (u - 0.62) / 0.38);
  const sideSoftener = 1 - 0.55 * v2; // prevents spiky corners while curling center & shoulders smoothly
  const lipPushOut = spec.recurveOut * Math.pow(lipT, 2.0) * sideSoftener;
  const lipDropY = -spec.recurveOut * 0.28 * Math.pow(lipT, 2.3) * sideSoftener;

  // Subtle organic rose cleft/point at exact top center
  const centerLipLift = spec.tipNotch * Math.exp(-v2 * 10) * Math.pow(u, 2.5);

  // Concave spoon cupping across petal body + plush rounded goblet belly fullness (eliminates narrow trumpet waist)
  const whorlNorm = spec.whorl / 4;
  const bellySwell = lerp(0.05, 0.34, whorlNorm) * Math.sin(Math.pow(u, 0.82) * Math.PI);
  const bowlCup = -spec.cupDepth * (1 - v2) * Math.sin(u * Math.PI);

  // Delicate organic petal ripple (soft, never jagged)
  const gentleWave = 0.018 * Math.sin(v * Math.PI * 2 + spec.azimuth) * Math.pow(u, 2.0) * sideSoftener;

  const radial =
    spec.baseRadius +
    spec.length * effU * Math.sin(flare) +
    bellySwell +
    lipPushOut +
    bowlCup +
    gentleWave;

  const localY =
    spec.baseY +
    spec.length * effU * Math.cos(flare) +
    lipDropY +
    centerLipLift;

  const cosT = Math.cos(wrapTheta);
  const sinT = Math.sin(wrapTheta);

  const rx = radial * cosT - tangentSpan * sinT;
  const rz = radial * sinT + tangentSpan * cosT;

  return applyHeadTransform(rx, localY, rz);
}

/** Organic S-curved 3D rose stem path for t in [0, 1] (0 = calyx base, 1 = stem bottom) */
export function sampleRoseStem(t: number): [number, number, number] {
  const yTop = CALYX_SEAT_Y - 0.04;
  const yBottom = -1.36;
  const y = lerp(yTop, yBottom, t);
  const x = Math.sin(t * Math.PI * 1.1) * 0.075 - t * 0.02;
  const z = Math.sin(t * Math.PI * 1.32) * 0.05;
  return [x, y, z];
}

/**
 * Generates the luminous 22,000-particle sculpted 3D rose target:
 * - Radiant rose-pink & blush-white glowing rolled petal rims clearly outlining all 26 overlapping petals
 * - Luminous magenta botanical petal veins & rich velvety crimson cup shading
 * - Delicate sparkling floral dust halo echoing reference frames 00:12 – 00:18
 * - Fully visible emerald green ovary calyx, 5 curved sepals, slender S-curved stem & 2 serrated veined leaves
 */
export function generateRoseParticles(count: number): RoseParticleData {
  const rng = createRng(202607);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);
  const bloomDelays = new Float32Array(count);

  const petalsBudget = Math.floor(count * 0.74);
  const ambientSparkleBudget = Math.floor(count * 0.045);
  const calyxBudget = Math.floor(count * 0.055);
  const stemBudget = Math.floor(count * 0.07);
  const leavesBudget = count - petalsBudget - ambientSparkleBudget - calyxBudget - stemBudget;

  const totalWeight = CACHED_PETAL_SPECS.reduce((acc, s) => acc + s.weight, 0);

  let cursor = 0;

  // 1. 26 Sculpted Layered 3D Rose Petals (Glowing Rolled Lips + Veins + Lush Particle Body)
  for (let p = 0; p < CACHED_PETAL_SPECS.length; p++) {
    const spec = CACHED_PETAL_SPECS[p];
    const isLast = p === CACHED_PETAL_SPECS.length - 1;
    const petalCount = isLast
      ? petalsBudget - cursor
      : Math.floor((spec.weight / totalWeight) * petalsBudget);

    const whorlNorm = spec.whorl / 4; // 0 = inner spiral bud, 1 = outer cupped petals

    for (let k = 0; k < petalCount; k++, cursor++) {
      const mode = rng();
      let u: number;
      let v: number;
      let isRim = false;
      let isVein = false;

      if (mode < 0.36) {
        // Luminous rolled upper petal lip & rounded side contour
        isRim = true;
        if (rng() < 0.78) {
          u = 0.93 + rng() * 0.07;
          v = rng() * 2 - 1;
        } else {
          u = 0.25 + rng() * 0.75;
          v = (rng() < 0.5 ? -1 : 1) * (0.91 + rng() * 0.09);
        }
      } else if (mode < 0.62) {
        // Curved botanical petal veins catching pink light across the cupped surface
        isVein = true;
        const veinIdx = (k % 9) - 4;
        u = Math.pow(rng(), 0.76);
        const vCenter = (veinIdx / 4.4) * (0.3 + 0.7 * Math.pow(u, 0.72));
        v = Math.max(-1, Math.min(1, vCenter + gaussian(rng) * 0.032));
      } else {
        // Luminous crimson-to-rose particle body filling the cupped petal softly
        u = Math.pow(rng(), 0.72);
        v = rng() * 2 - 1;
      }

      const [px, py, pz] = evaluatePetalSurface(spec, u, v);
      const jitter = isRim ? 0.008 : isVein ? 0.013 : 0.018;

      positions[cursor * 3] = px + gaussian(rng) * jitter;
      positions[cursor * 3 + 1] = py + gaussian(rng) * jitter;
      positions[cursor * 3 + 2] = pz + gaussian(rng) * jitter;

      // Reference-matched radiant crimson -> hot rose-pink -> luminous blush-white curled tips
      if (isRim) {
        const lipHighlight = Math.pow(u, 1.8) * (1 - 0.25 * Math.abs(v));
        const rimT = Math.min(1, 0.38 + lipHighlight * 0.62);
        setColorRGB(
          colors,
          cursor,
          1.0,
          lerp(0.5, 0.92, rimT),
          lerp(0.74, 0.97, rimT),
        );
        sizes[cursor] = 1.05 + rng() * 1.1;
        alphas[cursor] = 0.8 + rng() * 0.2;
      } else if (isVein) {
        const veinGlow = Math.pow(u, 1.25) * (0.45 + 0.55 * whorlNorm);
        setColorRGB(
          colors,
          cursor,
          lerp(0.92, 1.0, veinGlow),
          lerp(0.16, 0.5, veinGlow),
          lerp(0.46, 0.74, veinGlow),
        );
        sizes[cursor] = 0.85 + rng() * 0.95;
        alphas[cursor] = 0.48 + 0.34 * u;
      } else {
        const baseGrad = Math.pow(u, 0.95);
        const whorlShade = 0.62 + 0.38 * whorlNorm;
        const tone = baseGrad * whorlShade;
        setColorRGB(
          colors,
          cursor,
          lerp(0.84, 1.0, tone),
          lerp(0.1, 0.38, tone),
          lerp(0.4, 0.66, tone),
        );
        sizes[cursor] = 0.92 + rng() * 1.05;
        alphas[cursor] = lerp(0.38, 0.68, baseGrad);
      }

      bloomDelays[cursor] = spec.bloomDelay + u * 0.08;
    }
  }

  // 2. Ethereal Glowing Rose-Dust Halo framing the upper blossom softly (matching 00:12 – 00:18)
  for (let i = 0; i < ambientSparkleBudget; i++, cursor++) {
    const theta = rng() * Math.PI * 2;
    const phi = Math.acos(2 * rng() - 1);
    const rx = 1.18 + rng() * 0.62;
    const ry = 0.92 + rng() * 0.55;
    const [hx, hy, hz] = applyHeadTransform(
      Math.sin(phi) * Math.cos(theta) * rx,
      1.05 + Math.cos(phi) * ry,
      Math.sin(phi) * Math.sin(theta) * rx,
    );

    positions[cursor * 3] = hx;
    positions[cursor * 3 + 1] = hy;
    positions[cursor * 3 + 2] = hz;

    const pale = rng();
    setColorRGB(colors, cursor, 1.0, lerp(0.55, 0.92, pale), lerp(0.76, 0.96, pale));
    sizes[cursor] = 0.6 + rng() * 1.05;
    alphas[cursor] = 0.22 + rng() * 0.34;
    bloomDelays[cursor] = 0.34 + rng() * 0.14;
  }

  // 3. Emerald Green Calyx Cup (Rose Hip) & 5 Graceful Pointed Sepals clasping outer guard petals
  for (let i = 0; i < calyxBudget; i++, cursor++) {
    const isSepal = rng() < 0.58;
    let x: number;
    let y: number;
    let z: number;

    if (isSepal) {
      const sepalIdx = i % 5;
      const baseAngle = (sepalIdx / 5) * Math.PI * 2 + 0.28;
      const u = Math.pow(rng(), 0.8);
      const taper = Math.pow(1 - u, 0.72);
      const v = (rng() * 2 - 1) * taper * 0.15;
      const flareRad = 0.16 + u * 0.56;
      const h = 0.02 + u * 0.42 - Math.pow(u, 2.3) * 0.2;
      const ang = baseAngle + v;
      [x, y, z] = applyHeadTransform(Math.cos(ang) * flareRad, h, Math.sin(ang) * flareRad);
    } else {
      const u = rng();
      const ang = rng() * Math.PI * 2;
      const bulbR = 0.065 + Math.sin(u * Math.PI * 0.86) * 0.185;
      const h = lerp(-0.18, 0.14, u);
      [x, y, z] = applyHeadTransform(Math.cos(ang) * bulbR, h, Math.sin(ang) * bulbR);
    }

    positions[cursor * 3] = x + gaussian(rng) * 0.009;
    positions[cursor * 3 + 1] = y + gaussian(rng) * 0.009;
    positions[cursor * 3 + 2] = z + gaussian(rng) * 0.009;

    const gTone = rng();
    setColorRGB(colors, cursor, lerp(0.08, 0.34, gTone), lerp(0.74, 1.0, gTone), lerp(0.45, 0.76, gTone));
    sizes[cursor] = 0.82 + rng() * 0.98;
    alphas[cursor] = 0.76 + rng() * 0.24;
    bloomDelays[cursor] = 0.02 + rng() * 0.08;
  }

  // 4. Slender S-Curved 3D Emerald Stem
  for (let i = 0; i < stemBudget; i++, cursor++) {
    const t = rng();
    const [sx, sy, sz] = sampleRoseStem(t);
    const angle = rng() * Math.PI * 2;
    const tubeR = lerp(0.052, 0.036, t) * (0.4 + 0.6 * Math.sqrt(rng()));

    positions[cursor * 3] = sx + Math.cos(angle) * tubeR + gaussian(rng) * 0.006;
    positions[cursor * 3 + 1] = sy + gaussian(rng) * 0.006;
    positions[cursor * 3 + 2] = sz + Math.sin(angle) * tubeR + gaussian(rng) * 0.006;

    const hi = rng();
    setColorRGB(colors, cursor, lerp(0.06, 0.38, hi), lerp(0.76, 1.0, hi), lerp(0.46, 0.78, hi));
    sizes[cursor] = 0.82 + rng() * 0.95;
    alphas[cursor] = 0.78 + rng() * 0.22;
    bloomDelays[cursor] = 0.0 + t * 0.06;
  }

  // 5. Two Fully Visible Veined & Gently Serrated 3D Rose Leaves
  const leafConfigs = [
    { stemT: 0.44, yaw: -0.22, length: 0.96, maxWidth: 0.3, rise: 0.24, arch: 0.14, count: Math.floor(leavesBudget * 0.54) },
    { stemT: 0.6, yaw: Math.PI + 0.32, length: 0.8, maxWidth: 0.25, rise: 0.2, arch: 0.12, count: leavesBudget - Math.floor(leavesBudget * 0.54) },
  ];

  for (const leaf of leafConfigs) {
    const [ax, ay, az] = sampleRoseStem(leaf.stemT);
    const cosY = Math.cos(leaf.yaw);
    const sinY = Math.sin(leaf.yaw);

    for (let i = 0; i < leaf.count; i++, cursor++) {
      const style = rng();
      const u = Math.pow(rng(), 0.84);
      let v: number;
      let isHighlight = false;

      if (style < 0.22) {
        isHighlight = true;
        v = gaussian(rng) * 0.045;
      } else if (style < 0.44) {
        isHighlight = true;
        const serration = 1 + 0.065 * Math.sin(u * Math.PI * 11);
        v = (rng() < 0.5 ? -1 : 1) * (0.94 + rng() * 0.06) * serration;
      } else if (style < 0.62) {
        isHighlight = true;
        const veinBand = ((i % 6) + 0.5) / 6.5;
        const side = rng() < 0.5 ? -1 : 1;
        const s = rng();
        const vu = Math.min(0.96, veinBand + s * 0.22);
        const bladeW = Math.pow(Math.sin(vu * Math.PI), 0.68) * leaf.maxWidth;
        const localX = vu * leaf.length;
        const localZ = side * s * bladeW;
        const localY = leaf.rise * Math.pow(vu, 0.85) + leaf.arch * Math.sin(vu * Math.PI) + s * 0.055;
        positions[cursor * 3] = ax + localX * cosY - localZ * sinY + gaussian(rng) * 0.008;
        positions[cursor * 3 + 1] = ay + localY + gaussian(rng) * 0.008;
        positions[cursor * 3 + 2] = az + localX * sinY + localZ * cosY + gaussian(rng) * 0.008;
        setColorRGB(colors, cursor, 0.3, 0.98, 0.7);
        sizes[cursor] = 0.85 + rng() * 0.92;
        alphas[cursor] = 0.76 + rng() * 0.24;
        bloomDelays[cursor] = 0.26 + vu * 0.14;
        continue;
      } else {
        v = rng() * 2 - 1;
      }

      const bladeWidth = Math.pow(Math.sin(u * Math.PI), 0.68) * leaf.maxWidth;
      const localX = u * leaf.length;
      const localZ = v * bladeWidth;
      const localY = leaf.rise * Math.pow(u, 0.85) + leaf.arch * Math.sin(u * Math.PI) + Math.abs(v) * 0.055 * (1 - u * 0.35);

      positions[cursor * 3] = ax + localX * cosY - localZ * sinY + gaussian(rng) * 0.008;
      positions[cursor * 3 + 1] = ay + localY + gaussian(rng) * 0.008;
      positions[cursor * 3 + 2] = az + localX * sinY + localZ * cosY + gaussian(rng) * 0.008;

      const edgeGlow = Math.abs(v) * 0.4 + u * 0.3;
      setColorRGB(
        colors,
        cursor,
        lerp(0.06, 0.46, edgeGlow),
        lerp(0.72, 1.0, Math.min(1, edgeGlow + 0.18)),
        lerp(0.42, 0.78, edgeGlow),
      );
      sizes[cursor] = isHighlight ? 0.9 + rng() * 0.95 : 0.72 + rng() * 0.85;
      alphas[cursor] = isHighlight ? 0.82 + rng() * 0.18 : 0.48 + rng() * 0.28;
      bloomDelays[cursor] = 0.24 + u * 0.16;
    }
  }

  return { positions, colors, sizes, alphas, bloomDelays };
}

/**
 * Builds an ultra-dark, silky, edge-feathered velvet 3D rose occlusion core from the exact 26 petal surfaces.
 * Inset slightly (0.955x) so ALL front-facing glowing particles blaze cleanly above it while rear-facing
 * petals behind the blossom are softly shadowed/occluded — preserving 100% ethereal glowing particle rose
 * aesthetics with crisp 3D depth separation and ZERO hard polygonal edges.
 */
export function buildVelvetRoseUnderlay(): {
  group: THREE.Group;
  materials: THREE.ShaderMaterial[];
  dispose: () => void;
} {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.ShaderMaterial[] = [];

  const uSegs = 22;
  const vSegs = 18;

  const velvetVertexShader = /* glsl */ `
    varying vec2 vUv;
    varying vec3 vNormalView;
    varying vec3 vViewPos;

    void main() {
      vUv = uv;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vViewPos = -mvPosition.xyz;
      vNormalView = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * mvPosition;
    }
  `;

  const velvetFragmentShader = /* glsl */ `
    uniform float uOpacity;
    uniform float uWhorlNorm;

    varying vec2 vUv;
    varying vec3 vNormalView;
    varying vec3 vViewPos;

    void main() {
      vec3 N = normalize(vNormalView);
      if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(vViewPos);

      float ndv = clamp(dot(N, V), 0.0, 1.0);
      float fresnel = pow(1.0 - ndv, 2.6);
      float light = clamp(dot(N, normalize(vec3(0.3, 0.75, 0.58))) * 0.5 + 0.5, 0.0, 1.0);

      // Rich luminous velvet rose-crimson shading with subtle subsurface glow (eliminates dark lower cup)
      vec3 deepCore = vec3(0.2, 0.02, 0.1);
      vec3 richCrimson = mix(vec3(0.42, 0.045, 0.2), vec3(0.64, 0.09, 0.32), uWhorlNorm);
      vec3 softLipTint = vec3(0.96, 0.34, 0.62);

      float hGrad = smoothstep(0.02, 0.9, vUv.y);
      vec3 col = mix(deepCore, richCrimson, hGrad * (0.55 + 0.45 * light));
      col += softLipTint * (fresnel * 0.32 + smoothstep(0.78, 1.0, vUv.y) * 0.24);

      // Softly feather edges so no sharp mesh boundary ever shows through the stardust petals
      float sideFeather = smoothstep(0.0, 0.16, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
      float topFeather = smoothstep(1.0, 0.88, vUv.y);
      float baseFeather = smoothstep(0.0, 0.12, vUv.y);
      float alpha = uOpacity * sideFeather * topFeather * baseFeather;

      if (alpha < 0.01) discard;
      gl_FragColor = vec4(col, alpha);
    }
  `;

  for (const spec of CACHED_PETAL_SPECS) {
    const vertCount = (uSegs + 1) * (vSegs + 1);
    const positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];

    let vi = 0;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      for (let iv = 0; iv <= vSegs; iv++, vi++) {
        const v = (iv / vSegs) * 2 - 1;
        const [x, y, z] = evaluatePetalSurface(spec, u, v);
        // Subtle inward inset toward rose center so glowing surface particles sit cleanly in front
        positions[vi * 3] = x * 0.952;
        positions[vi * 3 + 1] = CALYX_SEAT_Y + (y - CALYX_SEAT_Y) * 0.975;
        positions[vi * 3 + 2] = z * 0.952;
        uvs[vi * 2] = iv / vSegs;
        uvs[vi * 2 + 1] = u;
      }
    }

    for (let iu = 0; iu < uSegs; iu++) {
      for (let iv = 0; iv < vSegs; iv++) {
        const a = iu * (vSegs + 1) + iv;
        const b = a + 1;
        const c = a + (vSegs + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uOpacity: { value: 0.0 },
        uWhorlNorm: { value: spec.whorl / 4 },
      },
      vertexShader: velvetVertexShader,
      fragmentShader: velvetFragmentShader,
      transparent: true,
      depthWrite: true,
      depthTest: true,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 0;
    group.add(mesh);
    geometries.push(geo);
    materials.push(mat);
  }

  group.visible = false;

  return {
    group,
    materials,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
