# Video Reverse-Engineering Specification

## 1. Phase 0 — Workspace & Source Video Validation Record

| Property | Value |
|---|---|
| Workspace Path | `d:\IT for you\letter for you - 1` |
| Source Video Path | `d:\IT for you\letter for you - 1\FDown.vn_Instagram_Video_Downloader_e071.mp4` |
| Initial Workspace State | Empty except for the single reference video file |
| File Size | `2,339,077` bytes (~2.23 MB) |
| SHA-256 Checksum | `d3b832ad16daad28ffb3b8598f6cc28ee6610bdef52a830732995f93f601a76b` |
| Container Format | MP4 (`ftyp`, `moov`, `free`, `mdat`) |
| Video Codec | `avc1` (H.264) |
| Audio Codec | `mp4a` (AAC, 44,100 Hz) |
| Recording Dimensions | `720 × 1280` (9:16 portrait smartphone capture of a landscape MacBook Pro 16" browser window) |
| Duration | `19.133 s` video track (`19.247 s` container / audio track) |
| Frame Rate & Count | `30.000 fps`, `574` total video frames |
| Source Integrity Policy | Immutable — source file will never be renamed, moved, modified, or bundled into production output |

### Recording vs. Website Distinction
- The video is a hand-held mobile recording of a MacBook Pro 16" running Safari in desktop landscape orientation (~16:10 viewport aspect ratio, estimated logical CSS viewport `1440 × 900`).
- The Russian subtitles and Aladdin voiceover/music track belong to the Instagram Reels overlay, **not** to the webpage UI.
- Slight handheld camera sway and screen reflection are recording artifacts, **not** website motion.

---

## 2. Timestamped Storyboard (19 Frames Audited: `00:00` – `00:18`)

| Stage | Timestamps | Duration | Visual State & Composition | Motion & Transition Behavior | Interaction Context |
|---|---|---|---|---|---|
| **Stage 0A: Envelope Convergence** | `00:00` – `00:01` | ~1.0 s | Deep cosmic plum-black canvas with nebula glow and drifting starfield. Golden-champagne particles converge rapidly from a scattered luminous cloud into a centered rectangular envelope outline with top V-flap, glowing pink heart seal, `FOR YOU` text, and a pill CTA button below. | Thousands of particles ease inward with subtle swirl/damping into the envelope geometry; heart seal blooms; text and CTA pill settle cleanly. | Automatic on page load. |
| **Stage 0B: Envelope Idle** | `00:01` – `00:02.8` | ~1.8 s | Crisp glowing particle envelope centered in viewport (~40% width, ~1.6:1 aspect ratio). Glowing magenta heart sits at flap vertex; bold uppercase `FOR YOU` centered in lower half; rounded translucent pill button (`CLICK TO OPEN`) sits below envelope. Two tiny translucent controls sit fixed at top-right. | Continuous gentle breathing/floating parallax, particle twinkling shimmer, subtle radial glow pulse on heart seal, ambient starfield drift. | User moves trackpad cursor over the envelope/button and clicks at ~`00:02.8`. |
| **Stage 1A: Envelope Dissolve & Ignition** | `00:03` – `00:04` | ~1.0 s | Envelope text (`FOR YOU`), heart seal, and CTA button fade out quickly (~0.35 s). Envelope particles ignite into hot crimson-pink/magenta tones and break out of the rectangle into a fast-spinning oblique vortex cloud. | Coordinated explosion-to-swirl morph: outward burst impulse followed by strong tangential angular velocity pulling particles into a tilted 3D plane. | Triggered by click on envelope or CTA button. |
| **Stage 1B: Peak Galactic Vortex** | `00:04` – `00:05.5` | ~1.5 s | Tight, glowing 3D tilted accretion-disk ring (hollow dark center, fiery pink-white inner rim, deep rose-magenta outer spiral streams) centered in the viewport. | High-speed orbital rotation around the tilted normal axis with spiral arms and depth perspective. | Automatic cinematic sequence. |
| **Stage 1C: Vortex Unwind** | `00:05.5` – `00:06.5` | ~1.0 s | Tilted pink vortex stretches horizontally into a luminous ribbon and disperses across the center horizontal band, streaming directly into cursive letter coordinates. | Smooth angular deceleration + radial dispersal transitioning into letter target positions. | Automatic transition to Stage 2. |
| **Stage 2: Name Reveal (`Gulirano`)** | `00:06.5` – `00:10.5` | ~4.0 s | Large calligraphic pink-white glowing script name **`Gulirano`** centered horizontally and vertically against the deep starry space, accompanied by soft magenta halo and shimmering stardust particles. | Particles converge into the script silhouette; luminous glowing calligraphic text blooms smoothly in; gentle floating breath and twinkling aura hold for ~3.5 s. | Automatic hold before blooming into Stage 3. |
| **Stage 3A: Flower Bloom Transition** | `00:10.5` – `00:12.0` | ~1.5 s | Name **`Gulirano`** smoothly scales down (~48% size) and glides downward to the lower region (~82% viewport height). Above it (upper ~12%–68% height), particles burst outward radially like a pink firework and sculpt into a volumetric 3D blooming flower with layered rose/magenta/white-tipped petals and an emerald-green curved stem with two leaves. | Coordinated dual transition: GPU particle morph from radial burst into 3D flower point cloud + synchronized CSS/transform glide of the name downward. | Automatic transition from Stage 2. |
| **Stage 3B: Interactive 3D Flower Showcase** | `00:12.0` – `00:18+` | Ongoing | Fully formed 3D particle flower floats in upper-center. Between stem base and `Gulirano`, small tracked uppercase white subtitle **`SEN UCHUN`** fades in (~`00:13`). Beneath `Gulirano`, a subtle muted drag hint fades in near bottom edge. | Flower gently breathes/auto-rotates very subtly when untouched; dragging horizontally rotates the entire 3D flower (petals + stem + leaves) smoothly 360° around its Y-axis with inertial damping; vertical drag allows gentle pitch tilt. Typography stays upright facing viewer. | User drags trackpad left/right (`00:14`–`00:18`), demonstrating true 3D rotation and momentum. |

---

## 3. Complete Experience & Section Inventory

The reference is a **single-viewport (`100vw × 100dvh`, non-scrolling) 4-stage interactive WebGL experience**, not a scrolling multi-section marketing site.

1. **Full-Viewport Cosmic Canvas (`#07040b` – `#1e0d24`)**: Persistent WebGL layer rendering ambient background starfield, soft radial nebula glow, and the primary morphing 3D particle system.
2. **Top-Right Utility Controls**: Two understated dark glassmorphic pill buttons pinned to `top-right` (`Sound` ambient audio toggle + `Replay` sequence reset).
3. **Stage 0 Overlay (`EnvelopeHero`)**: Centered `FOR YOU` typography aligned inside the particle envelope + glowing pill CTA (`CLICK TO OPEN`) positioned directly underneath, interactive hit area covering both the envelope and button.
4. **Stage 2 / Stage 3 Typography Overlay (`NameSignature`)**: Centered hero script **`Gulirano`** that morphs/glides cleanly to the lower showcase position, paired with delayed fade-in of **`SEN UCHUN`** above it and a subtle `DRAG TO ROTATE` hint below it.

---

## 4. Visual Design System Specification

### 4.1 Estimated Reference Viewport
- **Desktop Reference Viewport**: `1440 × 900` (16:10 MacBook Pro aspect ratio, matching the Safari window recorded on the 16" MacBook Pro).
- **Overflow**: `hidden` on both axes (`100vw × 100dvh`), zero scrollbars.

### 4.2 Color Palette & Glow Tokens
| Token | Value | Usage | Confidence |
|---|---|---|---|
| `--bg-void` | `#07040b` | Deep outer canvas background | High (direct observation) |
| `--bg-nebula-mid` | `#1b0c21` | Mid radial cosmic gradient | High (direct observation) |
| `--bg-nebula-rose` | `rgba(176, 52, 114, 0.24)` | Center soft magenta nebula bloom | High (direct observation) |
| `--envelope-gold` | `#ffe3c2` / `#ffd0b0` | Envelope wireframe particles | High (direct observation) |
| `--envelope-rose` | `#ff9ec4` | Envelope secondary sparkle & glow | High (direct observation) |
| `--heart-core` | `#ff4f9a` / `#ff8cc2` | Center heart seal particle fill & bloom | High (direct observation) |
| `--vortex-core` | `#ffb8d4` / `#ff3b82` | Inner accretion disk ring | High (direct observation) |
| `--vortex-outer` | `#c7185b` / `#8f0f49` | Outer spiral streams | High (direct observation) |
| `--flower-deep` | `#b81256` / `#df1d6a` | Inner & lower cup petals | High (direct observation) |
| `--flower-mid` | `#ff4c94` / `#ff7ab8` | Main volumetric petals | High (direct observation) |
| `--flower-tip` | `#ffd4e8` / `#fff4f9` | Luminous outer petal tips | High (direct observation) |
| `--stem-green` | `#1fe08a` / `#4af5a8` / `#109c5e` | 3D stem & two leaves | High (direct observation) |
| `--text-primary` | `#ffffff` | `FOR YOU` & `SEN UCHUN` | High (direct observation) |
| `--text-script` | `#ffd8e8` with `#ff4f9a` glow | `Gulirano` calligraphic display | High (direct observation) |
| `--pill-bg` | `rgba(28, 12, 27, 0.58)` | CTA & top-right glass pills | Medium-High (observed) |
| `--pill-border` | `rgba(255, 170, 206, 0.34)` | Subtle glowing pill border | Medium-High (observed) |

### 4.3 Typography
| Element | Font Family | Size (1440×900) | Weight | Tracking | Styling | Confidence |
|---|---|---|---|---|---|---|
| `FOR YOU` | `Montserrat`, sans-serif | `clamp(26px, 3.2vw, 48px)` | 700 | `0.16em` | Uppercase, pure white, soft luminous white-pink glow | High |
| CTA Pill (`CLICK TO OPEN`) | `Montserrat`, sans-serif | `11px` | 500 | `0.24em` | Uppercase, pale pink-white (`rgba(255,235,244,0.88)`), pill border + backdrop blur | Medium (small text in clip; label inferred from CTA function & width) |
| Hero Name (`Gulirano`) | `Great Vibes`, cursive | `clamp(68px, 8.2vw, 124px)` | 400 | `0.02em` | Light rose-white fill (`#ffe3ef`) with layered magenta-pink neon bloom | High (exact script letterforms observed) |
| Showcase Name (`Gulirano`) | `Great Vibes`, cursive | `clamp(38px, 4.2vw, 62px)` | 400 | `0.02em` | Same styling, scaled smoothly downward below flower | High |
| Subtitle (`SEN UCHUN`) | `Montserrat`, sans-serif | `12px` | 400 | `0.34em` | Uppercase, crisp white (`rgba(255,245,250,0.9)`), soft glow | High (readable at `00:14`–`00:18`) |
| Bottom Drag Hint | `Montserrat`, sans-serif | `10px` | 400 | `0.26em` | Uppercase, low-opacity rose-white (`rgba(255,215,232,0.42)`) | Medium (faint centered text visible at bottom of `00:14`–`00:18`) |
| Top-Right Pills | `Montserrat`, sans-serif | `11px` | 500 | `0.10em` | Subtle glassmorphic pills with minimalist inline SVG icons | Medium (exact labels too small to read verbatim; functional controls inferred) |

---

## 5. Asset Inventory

- **No external photographic assets or third-party raster images** exist in the experience.
- All visuals are procedurally rendered in real time:
  1. **WebGL Particle Cloud (~24,000 primary morphing particles + ~1,600 ambient cosmic stars)** rendered with custom GLSL circular glowing radial-falloff shaders and `THREE.AdditiveBlending`.
  2. **Locally Bundled Webfonts**: `@fontsource/great-vibes` and `@fontsource/montserrat` (guaranteed offline availability, zero external font requests).
  3. **Minimal Inline SVG Icons**: Sound on/off icon and Replay icon inside the two top-right glass pills.
  4. **Synthesized Web Audio Ambient Pad**: Optional gentle harmonic chime/pad triggered only on user interaction / Sound toggle (zero external MP3 assets).

---

## 6. Animation Inventory

| ID | Target | Trigger | Initial State | Final State | Duration | Delay | Easing | Repeat / Behavior |
|---|---|---|---|---|---|---|---|---|
| `A1` | Ambient Cosmic Starfield | Page load | Distributed 3D volume | Continuous gentle drift + per-star phase twinkle | Continuous | `0 s` | Sinusoidal | Infinite loop |
| `A2` | Envelope Particle Convergence | Page load | Scattered spherical cloud around center | Crisp rectangular envelope + top V-flap + subtle inner fold lines + filled pink heart seal | `1.35 s` | `0 s` | Cubic ease-out + slight orbital curl | One-time on entry / replay |
| `A3` | Envelope Idle Shimmer & Heart Pulse | After `A2` | Settled envelope | Micro-breathing Z/Y drift + soft radial heart glow pulse | `3.2 s` cycle | `0.2 s` | Sine ease-in-out | Infinite while in Stage 0 |
| `A4` | `FOR YOU` + CTA Pill Entrance | Page load | `opacity: 0; scale(0.95); blur(4px)` | `opacity: 1; scale(1); blur(0)` | `0.85 s` | `0.35 s` (CTA `0.6 s`) | `cubic-bezier(0.22, 1, 0.36, 1)` | One-time; exits in `0.35 s` on click |
| `A5` | Envelope-to-Vortex Morph | Click on envelope or CTA | Envelope positions, gold/pink palette | Tilted 3D hollow-core accretion disk rotating rapidly, crimson/magenta/white-pink palette | `1.15 s` morph + `1.65 s` peak spin | `0 s` | Custom smoothstep + angular acceleration | One-time per run |
| `A6` | Vortex-to-Name Unwind | Auto timer (`2.8 s` post-click) | Spinning tilted pink ring | Horizontal stretching stream converging into `Gulirano` particle + script text position | `1.1 s` | `0 s` | Cubic ease-in-out | Automatic |
| `A7` | Hero Name (`Gulirano`) Bloom | End of `A6` | `opacity: 0; scale(0.92); blur(8px)` | `opacity: 1; scale(1); blur(0)` with radiant glowing aura + sparkling letter particles | `0.8 s` reveal + `3.0 s` hold | `0.15 s` | `cubic-bezier(0.16, 1, 0.3, 1)` | Holds gently breathing |
| `A8` | Name Glide to Showcase Footer | Auto timer (`~3.8 s` after reveal) | Centered large `Gulirano` | Scaled down (~50%) and smoothly translated to lower canvas (~82% Y) | `1.2 s` | `0 s` | `cubic-bezier(0.22, 1, 0.36, 1)` | One-time |
| `A9` | 3D Flower Bloom & Particle Morph | Coordinated with `A8` | Particles concentrated near center + radial burst | Volumetric multi-layered 3D pink/rose/white-tipped flower head + curved emerald stem + 2 leaves | `1.55 s` | `0 s` | Outward burst + smooth settle | One-time morph into interactive idle |
| `A10` | `SEN UCHUN` & Drag Hint Reveal | After `A9` settles | `opacity: 0; translateY(8px)` | `opacity: 1; translateY(0)` | `0.9 s` | `0.85 s` (hint `1.3 s`) | Ease-out | Staggered reveal |
| `A11` | 3D Flower Interactive Rotation | Pointer/touch drag in Stage 3 | Current flower Euler Y/X angles | Smooth 360° Y-axis spin + clamped X-axis pitch with inertial damping (`0.93` decay) + very gentle idle sway | Continuous | `0 s` | Inertial velocity damping | Ongoing interactive |

---

## 7. Interaction Inventory

1. **Open Letter Interaction (Stage 0)**:
   - Hovering over the envelope or CTA pill subtly intensifies the button border glow, scales CTA gently (`1.03`), and changes cursor to `pointer`.
   - Clicking anywhere on the envelope or the CTA pill (or pressing `Enter` / `Space`) launches Stage 1 → Stage 2 → Stage 3 cinematic sequence.
2. **3D Flower Rotation (Stage 3)**:
   - Pointer drag (mouse / trackpad / single-finger touch) rotates the 3D flower freely around Y (360°) and tilts gently around X (`±28°`).
   - Releasing pointer preserves angular momentum with silky damping, then returns to a whisper-subtle ambient float.
   - Cursor shows `grab` on hover and `grabbing` during active drag.
3. **Top-Right Utility Controls (All Stages)**:
   - **Sound Toggle**: Enables/disables subtle Web Audio harmonic shimmer & transition chime (starts muted/standby until toggled, or cleanly toggleable at any moment).
   - **Replay Button**: Resets the sequence smoothly back to Stage 0 (Envelope convergence), re-enabling the full interactive flow.

---

## 8. Confidence Levels & Documented Uncertainties

- **High Confidence**: 4-stage flow, exact timestamps & pacing, envelope geometry + pink heart seal + `FOR YOU`, tilted hollow-center pink vortex disk, exact recipient name **`Gulirano`** in slanted pink calligraphy, exact subtitle **`SEN UCHUN`**, volumetric multi-petal pink-to-white 3D flower head + curved emerald green stem + 2 leaves, true 3D drag rotation, cosmic plum-black background + starfield, two small top-right controls.
- **Medium Confidence (Evidence-Based Reconstruction)**:
  - Exact wording inside the small Stage 0 pill button (too low-res in handheld 720p footage to read individual letters verbatim; reconstructed as `CLICK TO OPEN` matching exact pill proportions and letter count).
  - Exact wording of the faint bottom hint in Stage 3 (reconstructed as `DRAG TO ROTATE` matching width and interactive demonstration).
  - Exact labels of the two tiny top-right pills (reconstructed as `Sound` and `Replay` matching their tiny pill sizes and practical UX utility).
  - Mobile & tablet layouts (recording only shows 16:10 desktop; responsive scaling and touch drag will be carefully adapted).

---

## 9. Prioritized Implementation Checklist

1. [ ] Scaffold clean React + TypeScript + Vite project with `three`, `@types/three`, `@fontsource/great-vibes`, and `@fontsource/montserrat`.
2. [ ] Build procedural 3D particle geometry generators (`envelope`, `vortex`, `name` sampled from offscreen 2D canvas of `Great Vibes` `"Gulirano"`, and volumetric `flower` with multi-layer ruffled petals + calyx + curved stem + 2 sculpted 3D leaves).
3. [ ] Implement custom GLSL WebGL particle shader with soft radial glow sprite, per-particle twinkle, additive blending, vortex swirl interpolation, and stage color morphing.
4. [ ] Build `ParticleStageCanvas` with smooth 4-stage state machine, exact reference timing, ambient 3D starfield, and inertial 3D drag/touch rotation in Stage 3.
5. [ ] Implement `EnvelopeOverlay`, `NameSignatureOverlay`, and `TopControls` with exact typography, pink neon bloom, staggered transitions, and responsive CSS tokens.
6. [ ] Add subtle optional Web Audio synthesizer for Sound toggle (zero external audio dependencies).
7. [ ] Visually validate every single stage (`00:01` Envelope, `00:05` Vortex, `00:08` Gulirano, `00:14` Flower, `00:16` Rotated Flower) + responsive viewports in real Chromium browser, compare side-by-side against reference frames, and iterate on visual mismatches.
8. [ ] Run full technical QA (`tsc`, `vite build`, console/network verification, responsive checks) and complete `docs/VISUAL_FIDELITY_REPORT.md` and `README.md`.
