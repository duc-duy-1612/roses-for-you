# Implementation Plan

## 1. Technology Stack & Rationale

| Layer | Choice | Rationale |
|---|---|---|
| Framework | **React 19 + TypeScript** | Clean component separation, predictable stage state machine, strict typing |
| Build Tool | **Vite 6** | Fast HMR, optimal ES module bundling, excludes root reference video from `dist/` |
| 3D / Particle Engine | **Three.js + Custom GLSL Shaders** | GPU-accelerated rendering of ~24,000 luminous morphing particles + ambient starfield at 60 FPS with `AdditiveBlending`, per-particle glow falloff, vortex swirl physics, and true 3D flower rotation |
| Styling | **Modular CSS with Centralized Design Tokens** | Clean CSS variables (`tokens.css`), hardware-accelerated transforms/opacity, crisp neon glow effects, zero Tailwind bloat |
| Fonts | **`@fontsource/great-vibes` & `@fontsource/montserrat`** | Exact calligraphy & geometric sans matches bundled locally — zero external network requests, instant deterministic rendering |
| Audio | **Native Web Audio API (`ambientAudio.ts`)** | Self-contained gentle harmonic chime/pad for the Sound toggle with zero external media files |

## 2. Project Structure

```text
├── docs/
│   ├── VIDEO_REVERSE_ENGINEERING_SPEC.md
│   ├── IMPLEMENTATION_PLAN.md
│   └── VISUAL_FIDELITY_REPORT.md
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── types/
    │   └── experience.ts
    ├── styles/
    │   ├── tokens.css
    │   └── global.css
    ├── engine/
    │   ├── particleGenerators.ts
    │   ├── particleShaders.ts
    │   └── ambientAudio.ts
    └── components/
        ├── ParticleScene.tsx
        ├── EnvelopeOverlay.tsx
        ├── NameSignatureOverlay.tsx
        └── TopControls.tsx
```

## 3. Core Engineering Strategy

### 3.1 Particle Morphing State Machine
A single primary `THREE.BufferGeometry` (`24,000` particles) holds precomputed target position/color/size arrays for all 4 stages (`scattered`, `envelope`, `vortex`, `name`, `flower`). During each transition, particles interpolate smoothly on CPU/GPU using curved trajectories:
- **Stage 0 (`envelope`)**: Crisp outer rectangle (`1.62:1` aspect), bright top V-flap converging at center, subtle lower fold creases, warm champagne-gold dust border, plus ~2,600 dense bright pink/magenta particles sculpting the central glowing heart seal.
- **Stage 1 (`vortex`)**: Fast ignition into crimson/magenta/hot-pink particles spinning along a tilted 3D accretion ring (`tilt ≈ 68°`, hollow dark center eye, bright inner rim, sweeping spiral outer arms), then stretching horizontally into a luminous ribbon as it unwinds into the name.
- **Stage 2 (`name`)**: Offscreen 2D Canvas renders `"Gulirano"` in `Great Vibes` to sample ~24,000 authentic letterform particle targets, seamlessly blending with a glowing calligraphic DOM text layer so the name has both crisp calligraphic strokes and twinkling stardust aura.
- **Stage 3 (`flower`)**: Radial pink firework burst sculpting into a volumetric 3D multi-layered flower:
  - ~17,500 petal particles arranged across 7 concentric ruffled whorls (deep ruby/crimson inner core → vibrant rose-magenta body → luminous pale-pink/white outer rim tips) with organic petal cupping and scalloped edges.
  - ~6,500 emerald/mint-green particles sculpting the calyx cup, gracefully S-curved 3D stem, and two volumetric veined leaves protruding at opposing angles.
  - Full 360° horizontal + gentle vertical pointer/touch drag rotation with inertial momentum damping (`0.935`) and whisper-soft ambient sway.

### 3.2 Visual Verification & Refinement Loop
After initial build, launch the Vite dev server, inspect live rendering at `1440×900` (desktop reference viewport), `768×1024` (tablet), and `390×844` (mobile), capture screenshots across all stages (`00:01` Envelope, `00:05` Vortex, `00:08` Gulirano, `00:14` Flower, `00:16` Rotated Flower), compare directly against reference video frames, and refine geometry, glow intensity, proportions, and timings until high fidelity is confirmed.
