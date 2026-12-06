import * as THREE from 'three';
import type { ParticleTarget } from './particleGenerators';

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

const HEART_CENTER_Y = 0.88;
const HEART_SCALE = 0.112;

function evaluateHeartContour(t: number): [number, number] {
  const sinT = Math.sin(t);
  const cosT = Math.cos(t);
  const hx = 16 * sinT * sinT * sinT;
  const hy = 13 * cosT - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
  return [hx, hy];
}

// Precompute cumulative arc-length LUT so sampling around the heart contour is uniform in distance
// (prevents particle bunching near the top cleft t=0 and bottom tip t=PI where dx/dt -> 0).
const ARC_LUT_SIZE = 256;
const HEART_ARC_T = new Float32Array(ARC_LUT_SIZE + 1);
(() => {
  const rawSteps = 1024;
  const cumLen = new Float32Array(rawSteps + 1);
  let [px, py] = evaluateHeartContour(0);
  for (let i = 1; i <= rawSteps; i++) {
    const t = (i / rawSteps) * Math.PI * 2;
    const [cx, cy] = evaluateHeartContour(t);
    cumLen[i] = cumLen[i - 1] + Math.hypot(cx - px, cy - py);
    px = cx;
    py = cy;
  }
  const totalLen = cumLen[rawSteps];
  let j = 0;
  for (let k = 0; k <= ARC_LUT_SIZE; k++) {
    const target = (k / ARC_LUT_SIZE) * totalLen;
    while (j < rawSteps - 1 && cumLen[j + 1] < target) j++;
    const seg = Math.max(1e-6, cumLen[j + 1] - cumLen[j]);
    const frac = (target - cumLen[j]) / seg;
    HEART_ARC_T[k] = ((j + frac) / rawSteps) * Math.PI * 2;
  }
})();

function sampleArcLengthT(u01: number): number {
  const wrapped = ((u01 % 1) + 1) % 1;
  const f = wrapped * ARC_LUT_SIZE;
  const i = Math.min(ARC_LUT_SIZE - 1, Math.floor(f));
  return lerp(HEART_ARC_T[i], HEART_ARC_T[i + 1], f - i);
}

/**
 * Evaluates a point on a seamless, C1-smooth 3D ruby-crystal cushion heart surface:
 * - t in [0, 2*PI]: angle around the classic parametric heart silhouette
 * - s in [-1, 1]: front-to-back dome coordinate (-1 = back apex, 0 = silhouette rim, +1 = front apex)
 *
 * At |s| = 1 (radialScale = 0), x = 0, y = HEART_CENTER_Y, z = ±0.72 completely independent of t,
 * eliminating any center pole pinch, vertical crease, or mini-heart hole.
 */
function evaluate3DHeartSurface(t: number, s: number): [number, number, number] {
  const [hx, hy] = evaluateHeartContour(t);

  // Smooth elliptical dome scaling from rim (|s|=0 -> r=1) to front/back apex (|s|=1 -> r=0)
  const clampedS = Math.max(-1, Math.min(1, s));
  const r = Math.sqrt(Math.max(0, 1 - clampedS * clampedS));
  const x = hx * HEART_SCALE * r;
  // Center vertical pivot slightly upward (+2.4) so the plumpest dome sits gracefully in the heart body
  const y = HEART_CENTER_Y + (hy + 2.4) * HEART_SCALE * r;

  // Plump cushion thickness: base smooth ellipsoid (0.72) + upper-lobe sculptural puff that vanishes smoothly as r^2 -> 0
  const absS = Math.abs(clampedS);
  const sSign = clampedS >= 0 ? 1 : -1;
  const upperLobeFactor = Math.max(0, (hy + 8) / 22);
  const lobePuff = upperLobeFactor * r * r * absS * 0.32;
  const z = sSign * (absS * 0.72 + lobePuff);

  return [x, y, z];
}

/**
 * Generates 22,000 luminous particles forming a floating 3D Crystal Crimson Heart + orbiting wish-sparks.
 */
export function generateHeartTarget(count: number): ParticleTarget {
  const rng = createRng(5201314);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const alphas = new Float32Array(count);

  const rimCount = Math.floor(count * 0.28);
  const facetCount = Math.floor(count * 0.14);
  const surfaceCount = Math.floor(count * 0.46);
  const wishHaloCount = count - rimCount - facetCount - surfaceCount;

  let cursor = 0;

  // 1. Crisp Arc-Length-Uniform Glowing Silhouette Rim (unmistakable heart contour from every 360° angle)
  for (let i = 0; i < rimCount; i++, cursor++) {
    const t = sampleArcLengthT(rng());
    const s = gaussian(rng) * 0.13;
    const clampedS = Math.max(-0.96, Math.min(0.96, s));
    const [x, y, z] = evaluate3DHeartSurface(t, clampedS);

    positions[cursor * 3] = x + gaussian(rng) * 0.01;
    positions[cursor * 3 + 1] = y + gaussian(rng) * 0.01;
    positions[cursor * 3 + 2] = z + gaussian(rng) * 0.012;

    const upperGlow = Math.max(0, Math.min(1, (y - HEART_CENTER_Y + 1.5) / 3.0));
    setColorRGB(
      colors,
      cursor,
      1.0,
      lerp(0.42, 0.92, upperGlow),
      lerp(0.68, 0.97, upperGlow),
    );
    sizes[cursor] = 1.0 + rng() * 1.1;
    alphas[cursor] = 0.78 + rng() * 0.22;
  }

  // 2. Sculpted Concentric Crystal Facet Rings (replaces pole-converging ribs so the center stays clean & jewel-like)
  const facetRings = [0.42, 0.66, 0.84];
  for (let i = 0; i < facetCount; i++, cursor++) {
    const ringR = facetRings[i % facetRings.length] + gaussian(rng) * 0.022;
    const r = Math.max(0.22, Math.min(0.96, ringR));
    const sign = rng() < 0.5 ? 1 : -1;
    const s = sign * Math.sqrt(Math.max(0, 1 - r * r));
    const t = sampleArcLengthT(rng());
    const [x, y, z] = evaluate3DHeartSurface(t, s);

    positions[cursor * 3] = x + gaussian(rng) * 0.012;
    positions[cursor * 3 + 1] = y + gaussian(rng) * 0.012;
    positions[cursor * 3 + 2] = z + gaussian(rng) * 0.012;

    const ringHighlight = 1 - r * 0.65;
    setColorRGB(
      colors,
      cursor,
      1.0,
      lerp(0.36, 0.82, ringHighlight),
      lerp(0.62, 0.93, ringHighlight),
    );
    sizes[cursor] = 0.8 + rng() * 0.9;
    alphas[cursor] = 0.42 + 0.34 * ringHighlight;
  }

  // 3. Area-Uniform Lush Volumetric Ruby-to-Crimson Heart Surface
  for (let i = 0; i < surfaceCount; i++, cursor++) {
    const t = sampleArcLengthT(rng());
    // Area-weighted radial sampling (r = sqrt(u)) distributes sparkle evenly across front & back pillows with zero center hotspot
    const r = Math.sqrt(rng());
    const sign = rng() < 0.5 ? 1 : -1;
    const s = sign * Math.sqrt(Math.max(0, 1 - r * r));
    const [x, y, z] = evaluate3DHeartSurface(t, s);

    positions[cursor * 3] = x + gaussian(rng) * 0.018;
    positions[cursor * 3 + 1] = y + gaussian(rng) * 0.018;
    positions[cursor * 3 + 2] = z + gaussian(rng) * 0.018;

    const domeShine = Math.abs(s) * 0.5 + Math.max(0, (y - HEART_CENTER_Y + 1.2) / 2.6) * 0.5;
    const tone = Math.min(1, Math.max(0, domeShine));
    setColorRGB(
      colors,
      cursor,
      lerp(0.84, 1.0, tone),
      lerp(0.08, 0.44, tone),
      lerp(0.38, 0.72, tone),
    );
    sizes[cursor] = 0.8 + rng() * 1.02;
    alphas[cursor] = lerp(0.32, 0.64, tone);
  }

  // 4. Orbiting Floating Wish Stardust Halo spiraling softly around the 3D Heart
  for (let i = 0; i < wishHaloCount; i++, cursor++) {
    const spiralTurn = rng() * Math.PI * 4;
    const radial = 1.65 + Math.pow(rng(), 0.75) * 1.35;
    const ySpread = (rng() - 0.5) * 2.9;
    const tilt = 0.32;

    const lx = Math.cos(spiralTurn) * radial;
    const lz = Math.sin(spiralTurn) * radial * 0.78;
    const ly = ySpread + Math.sin(spiralTurn * 0.5) * 0.45;

    const wx = lx;
    const wy = HEART_CENTER_Y + ly * Math.cos(tilt) - lz * Math.sin(tilt);
    const wz = ly * Math.sin(tilt) + lz * Math.cos(tilt);

    positions[cursor * 3] = wx;
    positions[cursor * 3 + 1] = wy;
    positions[cursor * 3 + 2] = wz;

    const isGoldWish = rng() < 0.32;
    if (isGoldWish) {
      setColorRGB(colors, cursor, 1.0, 0.84 + rng() * 0.14, 0.62 + rng() * 0.24);
    } else {
      setColorRGB(colors, cursor, 1.0, 0.52 + rng() * 0.36, 0.76 + rng() * 0.2);
    }
    sizes[cursor] = 0.65 + rng() * 1.15;
    alphas[cursor] = 0.26 + rng() * 0.46;
  }

  return { positions, colors, sizes, alphas };
}

/**
 * Builds a translucent ruby-crystal 3D heart depth-occlusion mesh from the exact same surface.
 * Provides crisp crystalline Fresnel rim highlights, internal ruby depth, and clean 360° depth separation.
 */
export function buildCrystalHeartUnderlay(): {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  dispose: () => void;
} {
  const tSegs = 72;
  const sSegs = 32;
  const vertCount = (tSegs + 1) * (sSegs + 1);

  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  let vi = 0;
  for (let is = 0; is <= sSegs; is++) {
    // Map s cleanly across [-1, +1] so back & front apexes close completely at a single smooth point
    const uS = is / sSegs;
    const s = is === 0 ? -1 : is === sSegs ? 1 : Math.cos((1 - uS) * Math.PI);
    for (let it = 0; it <= tSegs; it++, vi++) {
      const t = it === tSegs ? 0 : sampleArcLengthT(it / tSegs);
      const [x, y, z] = evaluate3DHeartSurface(t, s);
      // Slight inward inset (0.955x) so all front glowing heart particles sparkle cleanly in front
      positions[vi * 3] = x * 0.955;
      positions[vi * 3 + 1] = HEART_CENTER_Y + (y - HEART_CENTER_Y) * 0.955;
      positions[vi * 3 + 2] = z * 0.955;
      uvs[vi * 2] = it / tSegs;
      uvs[vi * 2 + 1] = uS;
    }
  }

  for (let is = 0; is < sSegs; is++) {
    for (let it = 0; it < tSegs; it++) {
      const a = is * (tSegs + 1) + it;
      const b = a + 1;
      const c = a + (tSegs + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  // Fix pole & UV seam normals so specular gemstone highlights flow seamlessly across the center apex
  const normAttr = geo.getAttribute('normal') as THREE.BufferAttribute;
  for (let it = 0; it <= tSegs; it++) {
    // Back apex (is = 0)
    normAttr.setXYZ(it, 0, 0, -1);
    // Front apex (is = sSegs)
    const frontIdx = sSegs * (tSegs + 1) + it;
    normAttr.setXYZ(frontIdx, 0, 0, 1);
  }
  for (let is = 1; is < sSegs; is++) {
    const startIdx = is * (tSegs + 1);
    const endIdx = startIdx + tSegs;
    const nx = (normAttr.getX(startIdx) + normAttr.getX(endIdx)) * 0.5;
    const ny = (normAttr.getY(startIdx) + normAttr.getY(endIdx)) * 0.5;
    const nz = (normAttr.getZ(startIdx) + normAttr.getZ(endIdx)) * 0.5;
    const len = Math.hypot(nx, ny, nz) || 1;
    normAttr.setXYZ(startIdx, nx / len, ny / len, nz / len);
    normAttr.setXYZ(endIdx, nx / len, ny / len, nz / len);
  }
  normAttr.needsUpdate = true;

  const crystalVertexShader = /* glsl */ `
    varying vec3 vNormalView;
    varying vec3 vViewPos;
    varying vec3 vWorldPos;

    void main() {
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vViewPos = -mvPosition.xyz;
      vNormalView = normalize(normalMatrix * normal);
      vWorldPos = position;
      gl_Position = projectionMatrix * mvPosition;
    }
  `;

  const crystalFragmentShader = /* glsl */ `
    uniform float uOpacity;
    uniform float uTime;

    varying vec3 vNormalView;
    varying vec3 vViewPos;
    varying vec3 vWorldPos;

    void main() {
      vec3 N = normalize(vNormalView);
      if (!gl_FrontFacing) N = -N;
      vec3 V = normalize(vViewPos);

      float ndv = clamp(dot(N, V), 0.0, 1.0);
      float fresnel = pow(1.0 - ndv, 2.2);

      // Dual crystalline specular glints for ruby gemstone refraction feel
      vec3 L1 = normalize(vec3(0.45, 0.72, 0.65));
      vec3 L2 = normalize(vec3(-0.55, 0.35, 0.5));
      vec3 H1 = normalize(L1 + V);
      vec3 H2 = normalize(L2 + V);
      float spec1 = pow(clamp(dot(N, H1), 0.0, 1.0), 28.0);
      float spec2 = pow(clamp(dot(N, H2), 0.0, 1.0), 18.0);
      float diffuse = clamp(dot(N, L1) * 0.5 + 0.5, 0.0, 1.0);

      vec3 deepRuby = vec3(0.22, 0.015, 0.11);
      vec3 jewelCrimson = vec3(0.76, 0.08, 0.36);
      vec3 crystalRim = vec3(1.0, 0.56, 0.8);
      vec3 specularTint = vec3(1.0, 0.88, 0.95);

      float pulse = 0.92 + 0.08 * sin(uTime * 2.1);
      vec3 col = mix(deepRuby, jewelCrimson, diffuse * 0.82) * pulse;
      col += crystalRim * (fresnel * 0.65);
      col += specularTint * (spec1 * 0.52 + spec2 * 0.24);

      float alpha = uOpacity * (0.58 + 0.42 * fresnel);
      gl_FragColor = vec4(col, alpha);
    }
  `;

  const material = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0.0 },
      uTime: { value: 0.0 },
    },
    vertexShader: crystalVertexShader,
    fragmentShader: crystalFragmentShader,
    transparent: true,
    depthWrite: true,
    depthTest: true,
    side: THREE.DoubleSide,
  });

  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = 0;
  mesh.visible = false;

  return {
    mesh,
    material,
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}
