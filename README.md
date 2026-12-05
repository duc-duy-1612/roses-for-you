# For You — Interactive 3D Particle Letter (`Gulirano`)

A faithful, high-precision WebGL / Three.js reconstruction of the 4-stage interactive 3D particle experience from the reference video.

## Experience Flow

1. **Envelope Formation (`FOR YOU`)** — `22,000` champagne-gold and blush particles converge into a luminous envelope wireframe with a glowing pink heart seal and `CLICK TO OPEN` pill CTA against a cosmic nebula starfield.
2. **Galactic Particle Vortex** — Clicking the envelope or button dissolves it into a tilted 360° crimson-magenta accretion disk with a hollow dark center that orbits with differential speed and unwinds horizontally.
3. **Calligraphic Name Reveal (`Gulirano`)** — Particles coalesce into `Great Vibes` letter contours paired with glowing rose-pink calligraphy.
4. **Interactive 3D Glowing Flower (`SEN UCHUN`)** — `Gulirano` glides smoothly to the lower canvas while particles burst radially into a volumetric 3D multi-layered blooming flower with emerald-green calyx, curved stem, and two leaves. Drag horizontally (mouse, trackpad, or touch) or use `←` / `→` arrow keys to rotate the flower 360° with inertial damping.

Top-right glassmorphic controls provide an optional **Sound** toggle (self-contained Web Audio ambient pad & transition chimes) and a **Replay** button.

## Tech Stack

- **React 19** + **TypeScript** (strict mode)
- **Vite 6** (with dedicated `three` vendor chunk splitting)
- **Three.js** + custom GLSL particle shaders (`AdditiveBlending`, radial star glow, per-particle twinkle)
- **Locally bundled webfonts**: `@fontsource/great-vibes` and `@fontsource/montserrat` (zero external network dependencies)

## Getting Started

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173/` in your browser.

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start Vite development server on `http://127.0.0.1:5173` |
| `npm run typecheck` | Run TypeScript strict type checking (`tsc --noEmit`) |
| `npm run build` | Type-check and build production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |

## Project Structure

```text
├── docs/
│   ├── VIDEO_REVERSE_ENGINEERING_SPEC.md   # Forensic storyboard, tokens, animations & timings
│   ├── IMPLEMENTATION_PLAN.md              # Architecture & stack rationale
│   └── VISUAL_FIDELITY_REPORT.md           # Screenshot comparison, refinements & QA telemetry
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── types/experience.ts                 # Stage state types, timings & copy constants
    ├── styles/
    │   ├── tokens.css                      # Centralized palette, glow & typography tokens
    │   └── global.css                      # Cosmic backdrop, overlays & responsive styles
    ├── engine/
    │   ├── particleGenerators.ts           # Deterministic Envelope, Vortex, Name & 3D Flower math
    │   ├── particleShaders.ts              # Custom GLSL vertex & fragment shaders
    │   └── ambientAudio.ts                 # Offline Web Audio synthesizer
    └── components/
        ├── ParticleScene.tsx               # WebGL stage renderer & inertial 3D drag controller
        ├── EnvelopeOverlay.tsx             # Stage 0 "FOR YOU" + "CLICK TO OPEN" overlay
        ├── NameSignatureOverlay.tsx        # Stage 2 -> Stage 3 "Gulirano" + "SEN UCHUN" overlay
        └── TopControls.tsx                 # Top-right Sound & Replay controls
```

## Customizing Text or Timings

All displayed strings (`FOR YOU`, `CLICK TO OPEN`, `Gulirano`, `SEN UCHUN`, `DRAG TO ROTATE`) and stage durations are centralized in [`src/types/experience.ts`](src/types/experience.ts).

## Documentation & Verification

- Reverse-engineering spec: [`docs/VIDEO_REVERSE_ENGINEERING_SPEC.md`](docs/VIDEO_REVERSE_ENGINEERING_SPEC.md)
- Implementation plan: [`docs/IMPLEMENTATION_PLAN.md`](docs/IMPLEMENTATION_PLAN.md)
- Visual fidelity & QA report: [`docs/VISUAL_FIDELITY_REPORT.md`](docs/VISUAL_FIDELITY_REPORT.md)
