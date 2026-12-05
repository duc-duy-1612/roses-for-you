export const PARTICLE_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;
  attribute float aAlpha;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSizeScale;
  uniform float uGlobalAlpha;
  uniform float uIdleAmp;
  uniform float uIdleFreq;
  uniform float uIdleAxisX;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = color;

    float twinkle = 0.78 + 0.22 * sin(uTime * 2.4 + aPhase * 6.2831853);
    vAlpha = aAlpha * twinkle * uGlobalAlpha;

    vec3 pos = position;
    if (uIdleAmp > 0.0001) {
      float wave = sin(uTime * uIdleFreq + aPhase * 12.0) * uIdleAmp;
      pos.x += wave * uIdleAxisX;
      pos.y += wave * (1.0 - uIdleAxisX);
    }

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float depth = max(1.2, -mvPosition.z);

    gl_PointSize = aSize * uPixelRatio * uSizeScale * (18.0 / depth);
    gl_PointSize = clamp(gl_PointSize, 1.15, 38.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = exp(-d * d * 28.0);
    float halo = exp(-d * d * 7.2) * 0.55;
    float edgeFade = smoothstep(0.5, 0.22, d);
    float intensity = (core + halo) * edgeFade;

    vec3 finalColor = mix(vColor, vec3(1.0, 0.97, 0.99), core * 0.42);
    gl_FragColor = vec4(finalColor, intensity * vAlpha);
  }
`;

export const STARFIELD_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uMotionScale;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = color;
    float twinkle = 0.45 + 0.55 * sin(uTime * 1.15 * uMotionScale + aPhase * 6.2831853);
    vAlpha = twinkle * 0.72;

    vec3 pos = position;
    pos.y += sin(uTime * 0.18 + aPhase * 12.0) * 0.08 * uMotionScale;
    pos.x += cos(uTime * 0.14 + aPhase * 9.0) * 0.06 * uMotionScale;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float depth = max(2.0, -mvPosition.z);

    gl_PointSize = aSize * uPixelRatio * (16.0 / depth);
    gl_PointSize = clamp(gl_PointSize, 0.9, 9.5);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const STARFIELD_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float glow = exp(-d * d * 18.0) * smoothstep(0.5, 0.15, d);
    gl_FragColor = vec4(vColor, glow * vAlpha);
  }
`;

/** Soft cinematic out-of-focus rose/gold bokeh orbs floating deep behind Stage 3 rose */
export const BOKEH_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aPhase;

  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uBokehAlpha;
  uniform float uMotionScale;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = color;
    float pulse = 0.65 + 0.35 * sin(uTime * 0.55 + aPhase * 6.2831853);
    vAlpha = uBokehAlpha * pulse;

    vec3 pos = position;
    // Lazy upward cinematic float wrapping gently in background depth
    float drift = mod(pos.y + 7.5 + uTime * (0.14 + aPhase * 0.12) * uMotionScale, 15.0) - 7.5;
    pos.y = drift;
    pos.x += sin(uTime * 0.28 + aPhase * 9.0) * 0.32 * uMotionScale;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    float depth = max(3.0, -mvPosition.z);

    gl_PointSize = aSize * uPixelRatio * (68.0 / depth);
    gl_PointSize = clamp(gl_PointSize, 8.0, 96.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const BOKEH_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    // Creamy optical lens bokeh disc: soft glowing body with delicate bright rim
    float disc = smoothstep(0.5, 0.18, d);
    float rim = exp(-pow((d - 0.36) * 9.5, 2.0)) * 0.35;
    float intensity = (disc * 0.62 + rim) * smoothstep(0.5, 0.42, d);

    gl_FragColor = vec4(vColor, intensity * vAlpha);
  }
`;

/** Interactive pointer / touch stardust trail */
export const TRAIL_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aLife;

  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vLife;

  void main() {
    vColor = color;
    vLife = aLife;

    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float depth = max(1.5, -mvPosition.z);

    gl_PointSize = aSize * (0.4 + 0.6 * aLife) * uPixelRatio * (18.0 / depth);
    gl_PointSize = clamp(gl_PointSize, 0.0, 26.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const TRAIL_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vLife;

  void main() {
    if (vLife <= 0.01) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;

    float core = exp(-d * d * 24.0);
    float halo = exp(-d * d * 6.8) * 0.5;
    float alpha = (core + halo) * smoothstep(0.5, 0.2, d) * vLife * 0.85;
    gl_FragColor = vec4(mix(vColor, vec3(1.0), core * 0.45), alpha);
  }
`;
