import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  STAGE_TIMINGS,
  type ExperienceStage,
} from '../types/experience';
import {
  PRIMARY_PARTICLE_COUNT,
  STARFIELD_PARTICLE_COUNT,
  generateEnvelopeTarget,
  generateFlowerTarget,
  generateNameTarget,
  generateScatteredStart,
  generateStarfield,
  generateVortexParams,
  type ParticleTarget,
} from '../engine/particleGenerators';
import {
  BOKEH_FRAGMENT_SHADER,
  BOKEH_VERTEX_SHADER,
  PARTICLE_FRAGMENT_SHADER,
  PARTICLE_VERTEX_SHADER,
  STARFIELD_FRAGMENT_SHADER,
  STARFIELD_VERTEX_SHADER,
  TRAIL_FRAGMENT_SHADER,
  TRAIL_VERTEX_SHADER,
} from '../engine/particleShaders';
import { buildVelvetRoseUnderlay } from '../engine/roseGeometry';
import { buildCrystalHeartUnderlay, generateHeartTarget } from '../engine/heartGeometry';

interface ParticleSceneProps {
  stage: ExperienceStage;
  recipientName: string;
  replayToken: number;
  interactionLocked?: boolean;
  onUserDragStart?: () => void;
}

const BOKEH_COUNT = 34;
const TRAIL_COUNT = 128;
const METEOR_SEGMENTS = 24;
const MIN_ZOOM = 0.72;
const MAX_ZOOM = 1.38;

function easeOutCubic(t: number): number {
  const k = 1 - Math.max(0, Math.min(1, t));
  return 1 - k * k * k;
}

function easeInOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function computeBaseCameraZ(width: number, height: number): number {
  const aspect = width / Math.max(1, height);
  if (aspect >= 1.45) return 10.6;
  if (aspect >= 1.15) return 11.4;
  if (aspect >= 0.8) return 13.0;
  return Math.min(18.5, 11.4 / Math.max(0.46, aspect * 0.86));
}

export function ParticleScene({
  stage,
  recipientName,
  replayToken,
  interactionLocked = false,
  onUserDragStart,
}: ParticleSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<ExperienceStage>(stage);
  const lockedRef = useRef<boolean>(interactionLocked);
  lockedRef.current = interactionLocked;
  const onDragStartRef = useRef(onUserDragStart);
  onDragStartRef.current = onUserDragStart;

  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const controllerRef = useRef<{
    stage: ExperienceStage;
    stageEnteredAt: number;
    stageSettled: boolean;
    rotY: number;
    rotX: number;
    velY: number;
    velX: number;
    targetZoom: number;
    currentZoom: number;
    isDragging: boolean;
    hasUserDragged: boolean;
    resetToEnvelope: () => void;
    transitionTo: (next: ExperienceStage) => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    let baseCameraZ = computeBaseCameraZ(width, height);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.1, 100);
    camera.position.set(0, 0.12, baseCameraZ);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reducedMotionQuery.matches;
    const onMotionPrefChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    reducedMotionQuery.addEventListener('change', onMotionPrefChange);

    // ---------------------------------------------------------
    // 1. Ambient Cosmic Starfield
    // ---------------------------------------------------------
    const starData = generateStarfield(STARFIELD_PARTICLE_COUNT);
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starData.positions, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(starData.colors, 3));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starData.sizes, 1));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starData.phases, 1));

    const starUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uMotionScale: { value: reducedMotion ? 0.15 : 1.0 },
    };

    const starMaterial = new THREE.ShaderMaterial({
      uniforms: starUniforms,
      vertexShader: STARFIELD_VERTEX_SHADER,
      fragmentShader: STARFIELD_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
    });

    const starPoints = new THREE.Points(starGeo, starMaterial);
    scene.add(starPoints);

    // ---------------------------------------------------------
    // 2. Cinematic Stage 3 Atmospheric Bokeh Layer
    // ---------------------------------------------------------
    const bokehPos = new Float32Array(BOKEH_COUNT * 3);
    const bokehCol = new Float32Array(BOKEH_COUNT * 3);
    const bokehSize = new Float32Array(BOKEH_COUNT);
    const bokehPhase = new Float32Array(BOKEH_COUNT);

    const crimsonBokeh: Array<[number, number, number]> = [
      [1.0, 0.76, 0.62],
      [1.0, 0.38, 0.68],
      [0.82, 0.34, 0.78],
    ];

    for (let i = 0; i < BOKEH_COUNT; i++) {
      // Independent 2D R2 low-discrepancy sequence (plastic constant) for organic full-sky scatter
      const h1 = ((0.5 + (i + 1) * 0.7548776662) % 1);
      const h2 = ((0.5 + (i + 1) * 0.5698402909) % 1);
      const h3 = ((0.5 + (i + 1) * 0.430159709) % 1);
      bokehPos[i * 3] = (h1 - 0.5) * 16.5;
      bokehPos[i * 3 + 1] = (h2 - 0.5) * 14.0;
      bokehPos[i * 3 + 2] = -4.2 - h3 * 5.8;
      const c = crimsonBokeh[i % crimsonBokeh.length];
      bokehCol[i * 3] = c[0];
      bokehCol[i * 3 + 1] = c[1];
      bokehCol[i * 3 + 2] = c[2];
      bokehSize[i] = 2.8 + h3 * 5.4;
      bokehPhase[i] = h2;
    }

    const bokehGeo = new THREE.BufferGeometry();
    bokehGeo.setAttribute('position', new THREE.BufferAttribute(bokehPos, 3));
    bokehGeo.setAttribute('color', new THREE.BufferAttribute(bokehCol, 3));
    bokehGeo.setAttribute('aSize', new THREE.BufferAttribute(bokehSize, 1));
    bokehGeo.setAttribute('aPhase', new THREE.BufferAttribute(bokehPhase, 1));

    const bokehUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uBokehAlpha: { value: 0.0 },
      uMotionScale: { value: reducedMotion ? 0.1 : 1.0 },
    };

    const bokehMaterial = new THREE.ShaderMaterial({
      uniforms: bokehUniforms,
      vertexShader: BOKEH_VERTEX_SHADER,
      fragmentShader: BOKEH_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
    });

    const bokehPoints = new THREE.Points(bokehGeo, bokehMaterial);
    scene.add(bokehPoints);

    // ---------------------------------------------------------
    // 3. Primary Morphing Particle System + Velvet Rose Core
    // ---------------------------------------------------------
    const N = PRIMARY_PARTICLE_COUNT;
    const scatteredStart = generateScatteredStart(N);
    const envelopeTarget = generateEnvelopeTarget(N);
    const vortexParams = generateVortexParams(N);
    let nameTarget: ParticleTarget = generateNameTarget(N, recipientName);
    const flowerTarget = generateFlowerTarget(N);
    const heartTarget = generateHeartTarget(N);

    if (typeof document !== 'undefined' && document.fonts) {
      void document.fonts.ready.then(() => {
        nameTarget = generateNameTarget(N, recipientName);
      });
    }

    const currentPos = new Float32Array(scatteredStart);
    const currentCol = new Float32Array(envelopeTarget.colors);
    const currentSize = new Float32Array(envelopeTarget.sizes);
    const currentAlpha = new Float32Array(envelopeTarget.alphas);
    const phases = new Float32Array(N);
    const burstDirs = new Float32Array(N * 3);

    for (let i = 0; i < N; i++) {
      phases[i] = (i * 0.61803398875) % 1;
      const theta = (i * 2.3999632) % (Math.PI * 2);
      const y = 1 - 2 * ((i * 0.381966) % 1);
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const mag = 1.4 + ((i * 17) % 100) / 55;
      burstDirs[i * 3] = Math.cos(theta) * r * mag;
      burstDirs[i * 3 + 1] = y * mag * 0.92;
      burstDirs[i * 3 + 2] = Math.sin(theta) * r * mag;
    }

    const primaryGeo = new THREE.BufferGeometry();
    const posAttr = new THREE.BufferAttribute(currentPos, 3);
    const colAttr = new THREE.BufferAttribute(currentCol, 3);
    const sizeAttr = new THREE.BufferAttribute(currentSize, 1);
    const alphaAttr = new THREE.BufferAttribute(currentAlpha, 1);
    posAttr.setUsage(THREE.DynamicDrawUsage);
    colAttr.setUsage(THREE.DynamicDrawUsage);
    sizeAttr.setUsage(THREE.DynamicDrawUsage);
    alphaAttr.setUsage(THREE.DynamicDrawUsage);

    primaryGeo.setAttribute('position', posAttr);
    primaryGeo.setAttribute('color', colAttr);
    primaryGeo.setAttribute('aSize', sizeAttr);
    primaryGeo.setAttribute('aAlpha', alphaAttr);
    primaryGeo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const primaryUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
      uSizeScale: { value: 1.0 },
      uGlobalAlpha: { value: 1.0 },
      uIdleAmp: { value: 0.0 },
      uIdleFreq: { value: 1.6 },
      uIdleAxisX: { value: 0.0 },
    };

    const primaryMaterial = new THREE.ShaderMaterial({
      uniforms: primaryUniforms,
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
    });

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const velvetRose = buildVelvetRoseUnderlay();
    stageGroup.add(velvetRose.group);

    const crystalHeart = buildCrystalHeartUnderlay();
    stageGroup.add(crystalHeart.mesh);

    // ---------------------------------------------------------
    // 3B. Delicate Cinematic Shooting Star (Stage 3 upper sky)
    // ---------------------------------------------------------
    const meteorPos = new Float32Array(METEOR_SEGMENTS * 3);
    const meteorCol = new Float32Array(METEOR_SEGMENTS * 3);
    const meteorGeo = new THREE.BufferGeometry();
    const meteorPosAttr = new THREE.BufferAttribute(meteorPos, 3);
    const meteorColAttr = new THREE.BufferAttribute(meteorCol, 3);
    meteorPosAttr.setUsage(THREE.DynamicDrawUsage);
    meteorColAttr.setUsage(THREE.DynamicDrawUsage);
    meteorGeo.setAttribute('position', meteorPosAttr);
    meteorGeo.setAttribute('color', meteorColAttr);

    const meteorMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const meteorLine = new THREE.Line(meteorGeo, meteorMat);
    meteorLine.visible = false;
    scene.add(meteorLine);

    const meteorState = {
      active: false,
      startTime: 0,
      duration: 1.05,
      nextSpawnAt: 4.5,
      startX: -6.5,
      startY: 4.2,
      dirX: 5.8,
      dirY: -2.6,
    };

    const primaryPoints = new THREE.Points(primaryGeo, primaryMaterial);
    primaryPoints.renderOrder = 2;
    stageGroup.add(primaryPoints);

    // ---------------------------------------------------------
    // 4. Lightweight Interactive Pointer Stardust Trail (Ring Buffer)
    // ---------------------------------------------------------
    const trailPos = new Float32Array(TRAIL_COUNT * 3);
    const trailVel = new Float32Array(TRAIL_COUNT * 3);
    const trailCol = new Float32Array(TRAIL_COUNT * 3);
    const trailSize = new Float32Array(TRAIL_COUNT);
    const trailLife = new Float32Array(TRAIL_COUNT);

    const trailGeo = new THREE.BufferGeometry();
    const trailPosAttr = new THREE.BufferAttribute(trailPos, 3);
    const trailColAttr = new THREE.BufferAttribute(trailCol, 3);
    const trailSizeAttr = new THREE.BufferAttribute(trailSize, 1);
    const trailLifeAttr = new THREE.BufferAttribute(trailLife, 1);
    trailPosAttr.setUsage(THREE.DynamicDrawUsage);
    trailLifeAttr.setUsage(THREE.DynamicDrawUsage);

    trailGeo.setAttribute('position', trailPosAttr);
    trailGeo.setAttribute('color', trailColAttr);
    trailGeo.setAttribute('aSize', trailSizeAttr);
    trailGeo.setAttribute('aLife', trailLifeAttr);

    const trailUniforms = {
      uPixelRatio: { value: dpr },
    };

    const trailMaterial = new THREE.ShaderMaterial({
      uniforms: trailUniforms,
      vertexShader: TRAIL_VERTEX_SHADER,
      fragmentShader: TRAIL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
    });

    const trailPoints = new THREE.Points(trailGeo, trailMaterial);
    trailPoints.renderOrder = 4;
    scene.add(trailPoints);

    let trailCursor = 0;
    let lastTrailEmitMs = 0;
    const tempNdc = new THREE.Vector3();
    const tempDir = new THREE.Vector3();

    const emitTrailSparkle = (ndcX: number, ndcY: number, strong: boolean) => {
      if (reducedMotion || lockedRef.current) return;
      const now = performance.now();
      const minInterval = strong ? 18 : 34;
      if (now - lastTrailEmitMs < minInterval) return;
      lastTrailEmitMs = now;

      tempNdc.set(ndcX, -ndcY, 0.5).unproject(camera);
      tempDir.copy(tempNdc).sub(camera.position).normalize();
      const dist = (1.1 - camera.position.z) / tempDir.z;
      const wx = camera.position.x + tempDir.x * dist;
      const wy = camera.position.y + tempDir.y * dist;
      const wz = 1.1;

      const count = strong ? 2 : 1;
      for (let k = 0; k < count; k++) {
        const idx = trailCursor;
        trailCursor = (trailCursor + 1) % TRAIL_COUNT;
        const i3 = idx * 3;
        trailPos[i3] = wx + (Math.random() - 0.5) * 0.14;
        trailPos[i3 + 1] = wy + (Math.random() - 0.5) * 0.14;
        trailPos[i3 + 2] = wz + (Math.random() - 0.5) * 0.12;

        trailVel[i3] = (Math.random() - 0.5) * 0.008;
        trailVel[i3 + 1] = 0.006 + Math.random() * 0.011;
        trailVel[i3 + 2] = (Math.random() - 0.5) * 0.004;

        const mixT = Math.random();
        trailCol[i3] = 1.0;
        trailCol[i3 + 1] = lerp(0.46, 0.9, mixT);
        trailCol[i3 + 2] = lerp(0.74, 0.96, mixT);

        trailSize[idx] = strong ? 1.0 + Math.random() * 1.1 : 0.75 + Math.random() * 0.85;
        trailLife[idx] = 1.0;
      }

      trailPosAttr.needsUpdate = true;
      trailColAttr.needsUpdate = true;
      trailSizeAttr.needsUpdate = true;
      trailLifeAttr.needsUpdate = true;
    };

    const emitHeartPulse = () => {
      if (reducedMotion || lockedRef.current) return;
      for (let k = 0; k < 32; k++) {
        const idx = trailCursor;
        trailCursor = (trailCursor + 1) % TRAIL_COUNT;
        const i3 = idx * 3;
        const ang = (k / 32) * Math.PI * 2 + (Math.random() - 0.5) * 0.16;
        const speed = 0.022 + Math.random() * 0.024;
        trailPos[i3] = (Math.random() - 0.5) * 0.16;
        trailPos[i3 + 1] = 1.42 + (Math.random() - 0.5) * 0.14;
        trailPos[i3 + 2] = 0.55 + (Math.random() - 0.5) * 0.25;

        trailVel[i3] = Math.cos(ang) * speed;
        trailVel[i3 + 1] = Math.sin(ang) * speed * 0.72 + 0.008;
        trailVel[i3 + 2] = (Math.random() - 0.5) * 0.014;

        const mixT = Math.random();
        trailCol[i3] = 1.0;
        trailCol[i3 + 1] = lerp(0.48, 0.92, mixT);
        trailCol[i3 + 2] = lerp(0.74, 0.97, mixT);
        trailSize[idx] = 1.25 + Math.random() * 1.25;
        trailLife[idx] = 1.0;
      }
      trailPosAttr.needsUpdate = true;
      trailColAttr.needsUpdate = true;
      trailSizeAttr.needsUpdate = true;
      trailLifeAttr.needsUpdate = true;
    };

    // ---------------------------------------------------------
    // 5. Stage State Machine & Pointer/Pinch/Wheel Controller
    // ---------------------------------------------------------
    const snapshotPos = new Float32Array(scatteredStart);
    const snapshotCol = new Float32Array(envelopeTarget.colors);
    const snapshotSize = new Float32Array(envelopeTarget.sizes);
    const snapshotAlpha = new Float32Array(envelopeTarget.alphas);

    let elapsed = 0;
    let pointerParallaxX = 0;
    let pointerParallaxY = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let contextLost = false;
    let activeBokehAlpha = 0;

    // Multi-touch pinch tracking
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastPinchDist: number | null = null;

    const commitTargetAttributes = (target: ParticleTarget) => {
      currentPos.set(target.positions);
      currentCol.set(target.colors);
      currentSize.set(target.sizes);
      currentAlpha.set(target.alphas);
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      sizeAttr.needsUpdate = true;
      alphaAttr.needsUpdate = true;
    };

    const ctrl = {
      stage: stageRef.current,
      stageEnteredAt: 0,
      stageSettled: false,
      rotY: 0,
      rotX: 0.08,
      velY: 0,
      velX: 0,
      targetZoom: 1.0,
      currentZoom: 1.0,
      isDragging: false,
      hasUserDragged: false,
      resetToEnvelope: () => {
        snapshotPos.set(scatteredStart);
        snapshotCol.set(envelopeTarget.colors);
        snapshotSize.set(envelopeTarget.sizes);
        snapshotAlpha.set(envelopeTarget.alphas);
        ctrl.stage = 'envelope';
        ctrl.stageEnteredAt = elapsed;
        ctrl.stageSettled = false;
        ctrl.rotY = 0;
        ctrl.rotX = 0;
        ctrl.velY = 0;
        ctrl.velX = 0;
        ctrl.targetZoom = 1.0;
        ctrl.hasUserDragged = false;
        stageGroup.rotation.set(0, 0, 0);
        stageGroup.scale.setScalar(1);
        velvetRose.group.visible = false;
        crystalHeart.mesh.visible = false;
        primaryMaterial.depthTest = false;
      },
      transitionTo: (next: ExperienceStage) => {
        if (ctrl.stage === next) return;
        const prev = ctrl.stage;
        snapshotPos.set(currentPos);
        snapshotCol.set(currentCol);
        snapshotSize.set(currentSize);
        snapshotAlpha.set(currentAlpha);
        ctrl.stage = next;
        ctrl.stageEnteredAt = elapsed;
        ctrl.stageSettled = false;

        if (next === 'flower' || next === 'heart') {
          if (prev === 'flower' || prev === 'heart') {
            // Rose <-> Crystal Heart toggle: burst sparkles & keep natural smooth orientation
            emitHeartPulse();
            ctrl.targetZoom = 1.0;
          } else {
            ctrl.rotY = 0;
            ctrl.rotX = 0.08;
            ctrl.velY = 0;
            ctrl.velX = 0;
            ctrl.targetZoom = 1.0;
            ctrl.hasUserDragged = false;
          }
          if (next === 'flower') {
            crystalHeart.mesh.visible = false;
            crystalHeart.material.uniforms.uOpacity.value = 0;
          } else {
            velvetRose.group.visible = false;
            for (let m = 0; m < velvetRose.materials.length; m++) {
              velvetRose.materials[m].uniforms.uOpacity.value = 0;
            }
          }
        } else {
          ctrl.velY = 0;
          ctrl.velX = 0;
          ctrl.targetZoom = 1.0;
          stageGroup.scale.setScalar(1);
          velvetRose.group.visible = false;
          crystalHeart.mesh.visible = false;
          primaryMaterial.depthTest = false;
        }
      },
    };
    controllerRef.current = ctrl;

    let lastTapMs = 0;
    let downX = 0;
    let downY = 0;

    const getPinchDistance = (): number | null => {
      if (activePointers.size < 2) return null;
      const pts = Array.from(activePointers.values());
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const isShowcaseStage = (s: ExperienceStage) => s === 'flower' || s === 'heart';

    const onPointerDown = (e: PointerEvent) => {
      if (lockedRef.current) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (activePointers.size === 2 && isShowcaseStage(ctrl.stage)) {
        ctrl.isDragging = false;
        lastPinchDist = getPinchDistance();
        return;
      }

      if (!isShowcaseStage(ctrl.stage)) return;
      ctrl.isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      downX = e.clientX;
      downY = e.clientY;
      container.classList.add('is-dragging');
      if (!ctrl.hasUserDragged) {
        ctrl.hasUserDragged = true;
        onDragStartRef.current?.();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (lockedRef.current) return;

      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
      pointerParallaxX = nx;
      pointerParallaxY = ny;

      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      // Two-finger pinch zoom in Stage 3 & Scene 5
      if (activePointers.size >= 2 && isShowcaseStage(ctrl.stage)) {
        const dist = getPinchDistance();
        if (dist !== null && lastPinchDist !== null && lastPinchDist > 10) {
          const ratio = lastPinchDist / dist;
          ctrl.targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, ctrl.targetZoom * ratio));
          onDragStartRef.current?.();
        }
        lastPinchDist = dist;
        return;
      }

      if (isShowcaseStage(ctrl.stage) || ctrl.stage === 'envelope') {
        emitTrailSparkle(nx, ny, ctrl.isDragging);
      }

      if (!ctrl.isDragging || !isShowcaseStage(ctrl.stage)) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      const deltaY = dx * 0.0115;
      const deltaX = dy * 0.0046;
      ctrl.rotY += deltaY;
      ctrl.rotX = Math.max(-0.42, Math.min(0.42, ctrl.rotX + deltaX));
      ctrl.velY = deltaY;
      ctrl.velX = deltaX;
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasClick = Math.hypot(e.clientX - downX, e.clientY - downY) < 8;
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        lastPinchDist = null;
      }
      if (activePointers.size === 0 && ctrl.isDragging) {
        ctrl.isDragging = false;
        container.classList.remove('is-dragging');

        // Double-tap / double-click toggles intimate close-up & fires stardust pulse
        if (wasClick && isShowcaseStage(ctrl.stage) && !lockedRef.current) {
          const now = performance.now();
          if (now - lastTapMs < 330) {
            ctrl.targetZoom = ctrl.targetZoom < 0.88 ? 1.0 : 0.74;
            emitHeartPulse();
            lastTapMs = 0;
          } else {
            lastTapMs = now;
          }
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (lockedRef.current || !isShowcaseStage(ctrl.stage)) return;
      e.preventDefault();
      const delta = Math.sign(e.deltaY) * 0.075;
      ctrl.targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, ctrl.targetZoom + delta));
      onDragStartRef.current?.();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (lockedRef.current || !isShowcaseStage(ctrl.stage)) return;
      if (e.key === 'ArrowLeft') {
        ctrl.velY -= 0.045;
        onDragStartRef.current?.();
      } else if (e.key === 'ArrowRight') {
        ctrl.velY += 0.045;
        onDragStartRef.current?.();
      } else if (e.key === '+' || e.key === '=') {
        ctrl.targetZoom = Math.max(MIN_ZOOM, ctrl.targetZoom - 0.1);
      } else if (e.key === '-' || e.key === '_') {
        ctrl.targetZoom = Math.min(MAX_ZOOM, ctrl.targetZoom + 0.1);
      }
    };

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      baseCameraZ = computeBaseCameraZ(w, h);
      camera.aspect = w / Math.max(1, h);
      camera.position.z = baseCameraZ * ctrl.currentZoom;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h);
      primaryUniforms.uPixelRatio.value = nextDpr;
      starUniforms.uPixelRatio.value = nextDpr;
      bokehUniforms.uPixelRatio.value = nextDpr;
      trailUniforms.uPixelRatio.value = nextDpr;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
      ctrl.stageSettled = false;
    };

    const canvasEl = renderer.domElement;
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);
    container.addEventListener('pointerdown', onPointerDown);
    container.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    // ---------------------------------------------------------
    // 6. Render & Particle Morph Loop
    // ---------------------------------------------------------
    const startWallMs = performance.now();
    let rafId = 0;

    const peakTiltX = 1.16;
    const peakTiltZ = -0.045;

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      if (document.hidden || contextLost) return;

      elapsed = (performance.now() - startWallMs) / 1000;
      const motionScale = reducedMotion ? 0.0 : 1.0;

      starUniforms.uTime.value = elapsed;
      starUniforms.uMotionScale.value = reducedMotion ? 0.15 : 1.0;
      bokehUniforms.uTime.value = elapsed;
      bokehUniforms.uMotionScale.value = reducedMotion ? 0.1 : 1.0;
      primaryUniforms.uTime.value = elapsed;

      // Smoothly ease zoom camera Z
      ctrl.currentZoom = lerp(ctrl.currentZoom, ctrl.targetZoom, 0.1);
      camera.position.z = baseCameraZ * ctrl.currentZoom;

      // Fade cinematic bokeh softly in Stage 3 & Scene 5
      const inShowcase = isShowcaseStage(ctrl.stage);
      const targetBokeh = inShowcase ? 0.32 : 0.0;
      activeBokehAlpha = lerp(activeBokehAlpha, targetBokeh, 0.035);
      bokehUniforms.uBokehAlpha.value = activeBokehAlpha;
      bokehPoints.visible = activeBokehAlpha > 0.005;

      // Occasional delicate shooting star across the upper night sky in Stage 3 & Scene 5
      if (inShowcase && !reducedMotion) {
        if (!meteorState.active && elapsed >= meteorState.nextSpawnAt) {
          meteorState.active = true;
          meteorState.startTime = elapsed;
          meteorState.duration = 0.9 + Math.random() * 0.4;
          const fromLeft = Math.random() < 0.55;
          meteorState.startX = fromLeft ? -7.5 - Math.random() * 2.5 : 7.5 + Math.random() * 2.5;
          meteorState.startY = 2.6 + Math.random() * 2.4;
          meteorState.dirX = (fromLeft ? 1 : -1) * (6.2 + Math.random() * 2.4);
          meteorState.dirY = -(2.4 + Math.random() * 1.4);
          meteorLine.visible = true;
        }
        if (meteorState.active) {
          const mp = (elapsed - meteorState.startTime) / meteorState.duration;
          if (mp >= 1) {
            meteorState.active = false;
            meteorLine.visible = false;
            meteorState.nextSpawnAt = elapsed + 6.5 + Math.random() * 3.8;
          } else {
            const fade = Math.sin(mp * Math.PI);
            const tailLen = 0.22;
            for (let s = 0; s < METEOR_SEGMENTS; s++) {
              const frac = s / (METEOR_SEGMENTS - 1);
              const t = Math.max(0, mp - frac * tailLen);
              const i3 = s * 3;
              meteorPos[i3] = meteorState.startX + meteorState.dirX * t;
              meteorPos[i3 + 1] = meteorState.startY + meteorState.dirY * t;
              meteorPos[i3 + 2] = -8.2;
              const lum = Math.pow(1 - frac, 2.2) * fade;
              meteorCol[i3] = 1.0 * lum;
              meteorCol[i3 + 1] = 0.9 * lum;
              meteorCol[i3 + 2] = 0.95 * lum;
            }
            meteorPosAttr.needsUpdate = true;
            meteorColAttr.needsUpdate = true;
          }
        }
      } else if (meteorLine.visible) {
        meteorState.active = false;
        meteorLine.visible = false;
      }

      // Update active pointer trail sparkles (only touches tiny 96-item buffer when live)
      let hasLiveTrail = false;
      for (let i = 0; i < TRAIL_COUNT; i++) {
        if (trailLife[i] > 0.005) {
          hasLiveTrail = true;
          const i3 = i * 3;
          trailPos[i3] += trailVel[i3];
          trailPos[i3 + 1] += trailVel[i3 + 1];
          trailPos[i3 + 2] += trailVel[i3 + 2];
          trailLife[i] = Math.max(0, trailLife[i] - 0.024);
        }
      }
      if (hasLiveTrail) {
        trailPosAttr.needsUpdate = true;
        trailLifeAttr.needsUpdate = true;
      }

      if (!reducedMotion) {
        starPoints.rotation.y = elapsed * 0.012;
        starPoints.rotation.x = Math.sin(elapsed * 0.08) * 0.015;
      }

      const stageT = elapsed - ctrl.stageEnteredAt;
      const activeStage = ctrl.stage;

      if (activeStage === 'envelope') {
        const introP = Math.min(1, stageT / STAGE_TIMINGS.envelopeIntroDuration);

        if (introP >= 1) {
          if (!ctrl.stageSettled) {
            commitTargetAttributes(envelopeTarget);
            ctrl.stageSettled = true;
          }
          primaryUniforms.uIdleAmp.value = 0.012 * motionScale;
          primaryUniforms.uIdleFreq.value = 1.6;
          primaryUniforms.uIdleAxisX.value = 0.0;
        } else {
          const eased = easeOutCubic(introP);
          const swirlFade = (1 - eased) * 1.15 * motionScale;

          const envP = envelopeTarget.positions;
          const envC = envelopeTarget.colors;
          const envS = envelopeTarget.sizes;
          const envA = envelopeTarget.alphas;

          for (let i = 0; i < N; i++) {
            const i3 = i * 3;
            let px = lerp(snapshotPos[i3], envP[i3], eased);
            let py = lerp(snapshotPos[i3 + 1], envP[i3 + 1], eased);
            const pz = lerp(snapshotPos[i3 + 2], envP[i3 + 2], eased);

            if (swirlFade > 0.002) {
              const ang = swirlFade * (0.65 + phases[i] * 0.9);
              const c = Math.cos(ang);
              const s = Math.sin(ang);
              const rx = px * c - py * s;
              const ry = px * s + py * c;
              px = lerp(px, rx, swirlFade * 0.5);
              py = lerp(py, ry, swirlFade * 0.5);
            }

            currentPos[i3] = px;
            currentPos[i3 + 1] = py;
            currentPos[i3 + 2] = pz;
            currentCol[i3] = envC[i3];
            currentCol[i3 + 1] = envC[i3 + 1];
            currentCol[i3 + 2] = envC[i3 + 2];
            currentSize[i] = envS[i];
            currentAlpha[i] = envA[i] * (0.45 + 0.55 * eased);
          }

          posAttr.needsUpdate = true;
          colAttr.needsUpdate = true;
          sizeAttr.needsUpdate = true;
          alphaAttr.needsUpdate = true;
          primaryUniforms.uIdleAmp.value = 0.0;
        }

        primaryUniforms.uGlobalAlpha.value = 1.0;
        primaryUniforms.uSizeScale.value = 1.05;

        stageGroup.rotation.y = lerp(stageGroup.rotation.y, pointerParallaxX * 0.065 * motionScale, 0.05);
        stageGroup.rotation.x = lerp(stageGroup.rotation.x, pointerParallaxY * 0.04 * motionScale, 0.05);
        stageGroup.rotation.z = lerp(stageGroup.rotation.z, 0, 0.06);
      } else if (activeStage === 'vortex') {
        const total = STAGE_TIMINGS.vortexDuration;
        const morphIn = easeInOutCubic(Math.min(1, stageT / 1.08));
        const unwindStart = total - 1.05;
        const unwindP = stageT > unwindStart ? easeInOutCubic((stageT - unwindStart) / 1.05) : 0;

        const curTiltX = lerp(peakTiltX, 0.28, unwindP);
        const cosTX = Math.cos(curTiltX);
        const sinTX = Math.sin(curTiltX);
        const cosTZ = Math.cos(peakTiltZ);
        const sinTZ = Math.sin(peakTiltZ);

        const stretchX = lerp(1.0, 1.48, unwindP);
        const squashY = lerp(1.0, 0.42, unwindP);

        const vR = vortexParams.radii;
        const vA = vortexParams.angles;
        const vH = vortexParams.heights;
        const vSp = vortexParams.speeds;
        const vC = vortexParams.colors;
        const vS = vortexParams.sizes;
        const vAl = vortexParams.alphas;
        const nameP = nameTarget.positions;
        const nameC = nameTarget.colors;

        const spinFactor = reducedMotion ? 0.35 : 1.0;
        const spinTime = stageT * (1.28 - 0.38 * unwindP) * spinFactor;

        for (let i = 0; i < N; i++) {
          const i3 = i * 3;
          const ang = vA[i] + spinTime * vSp[i];
          const rad = vR[i] * (1.0 + 0.08 * Math.sin(stageT * 2.2 + phases[i] * 6.28) * motionScale);

          const lx = Math.cos(ang) * rad * stretchX;
          const ly = Math.sin(ang) * rad * squashY;
          const lz = vH[i];

          const ty1 = ly * cosTX - lz * sinTX;
          const tz1 = ly * sinTX + lz * cosTX;

          const vx = lx * cosTZ - ty1 * sinTZ;
          const vy = lx * sinTZ + ty1 * cosTZ + 0.14;
          const vz = tz1;

          let px: number;
          let py: number;
          let pz: number;
          if (unwindP > 0.001) {
            const toName = Math.pow(unwindP, 1.35);
            px = lerp(vx, nameP[i3], toName);
            py = lerp(vy, nameP[i3 + 1], toName);
            pz = lerp(vz, nameP[i3 + 2], toName);
          } else {
            const burst = Math.sin(morphIn * Math.PI) * 0.35 * motionScale;
            px = lerp(snapshotPos[i3], vx, morphIn) + burstDirs[i3] * burst;
            py = lerp(snapshotPos[i3 + 1], vy, morphIn) + burstDirs[i3 + 1] * burst;
            pz = lerp(snapshotPos[i3 + 2], vz, morphIn) + burstDirs[i3 + 2] * burst;
          }

          currentPos[i3] = px;
          currentPos[i3 + 1] = py;
          currentPos[i3 + 2] = pz;

          const colMix = unwindP > 0.001 ? Math.pow(unwindP, 1.2) : 0;
          currentCol[i3] = lerp(lerp(snapshotCol[i3], vC[i3], morphIn), nameC[i3], colMix);
          currentCol[i3 + 1] = lerp(lerp(snapshotCol[i3 + 1], vC[i3 + 1], morphIn), nameC[i3 + 1], colMix);
          currentCol[i3 + 2] = lerp(lerp(snapshotCol[i3 + 2], vC[i3 + 2], morphIn), nameC[i3 + 2], colMix);
          currentSize[i] = lerp(snapshotSize[i], vS[i], morphIn);
          currentAlpha[i] = lerp(snapshotAlpha[i], vAl[i], morphIn);
        }

        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
        sizeAttr.needsUpdate = true;
        alphaAttr.needsUpdate = true;

        primaryUniforms.uIdleAmp.value = 0.0;
        primaryUniforms.uGlobalAlpha.value = 1.05;
        primaryUniforms.uSizeScale.value = 1.08;
        stageGroup.rotation.y = lerp(stageGroup.rotation.y, 0, 0.08);
        stageGroup.rotation.x = lerp(stageGroup.rotation.x, 0, 0.08);
      } else if (activeStage === 'name') {
        const settleP = Math.min(1, stageT / 0.78);

        if (settleP >= 1) {
          if (!ctrl.stageSettled) {
            commitTargetAttributes(nameTarget);
            ctrl.stageSettled = true;
          }
          primaryUniforms.uIdleAmp.value = 0.016 * motionScale;
          primaryUniforms.uIdleFreq.value = 2.0;
          primaryUniforms.uIdleAxisX.value = 0.0;
          primaryUniforms.uGlobalAlpha.value = 0.76;
        } else {
          const eased = easeOutCubic(settleP);
          const nameP = nameTarget.positions;
          const nameC = nameTarget.colors;
          const nameS = nameTarget.sizes;
          const nameA = nameTarget.alphas;

          for (let i = 0; i < N; i++) {
            const i3 = i * 3;
            currentPos[i3] = lerp(snapshotPos[i3], nameP[i3], eased);
            currentPos[i3 + 1] = lerp(snapshotPos[i3 + 1], nameP[i3 + 1], eased);
            currentPos[i3 + 2] = lerp(snapshotPos[i3 + 2], nameP[i3 + 2], eased);
            currentCol[i3] = lerp(snapshotCol[i3], nameC[i3], eased);
            currentCol[i3 + 1] = lerp(snapshotCol[i3 + 1], nameC[i3 + 1], eased);
            currentCol[i3 + 2] = lerp(snapshotCol[i3 + 2], nameC[i3 + 2], eased);
            currentSize[i] = lerp(snapshotSize[i], nameS[i], eased);
            currentAlpha[i] = lerp(snapshotAlpha[i], nameA[i], eased);
          }

          posAttr.needsUpdate = true;
          colAttr.needsUpdate = true;
          sizeAttr.needsUpdate = true;
          alphaAttr.needsUpdate = true;
          primaryUniforms.uIdleAmp.value = 0.0;
          primaryUniforms.uGlobalAlpha.value = lerp(1.0, 0.76, eased);
        }

        primaryUniforms.uSizeScale.value = 0.96;
        stageGroup.rotation.y = lerp(stageGroup.rotation.y, pointerParallaxX * 0.04 * motionScale, 0.05);
        stageGroup.rotation.x = lerp(stageGroup.rotation.x, pointerParallaxY * 0.025 * motionScale, 0.05);
      } else if (activeStage === 'flower') {
        stageGroup.scale.setScalar(lerp(stageGroup.scale.x, 1.0, 0.1));
        const bloomP = Math.min(1, stageT / STAGE_TIMINGS.flowerBloomDuration);

        const velvetFade = Math.max(0, Math.min(1, (bloomP - 0.34) / 0.58));
        const velvetOpacity = easeOutCubic(velvetFade) * 0.72;
        velvetRose.group.visible = velvetOpacity > 0.01;
        primaryMaterial.depthTest = velvetOpacity > 0.2;
        if (velvetRose.group.visible) {
          for (let m = 0; m < velvetRose.materials.length; m++) {
            velvetRose.materials[m].uniforms.uOpacity.value = velvetOpacity;
          }
          const meshScale = lerp(0.86, 1.0, easeOutCubic(velvetFade));
          velvetRose.group.scale.setScalar(meshScale);
        }

        if (bloomP >= 1) {
          if (!ctrl.stageSettled) {
            commitTargetAttributes(flowerTarget);
            ctrl.stageSettled = true;
          }
          primaryUniforms.uIdleAmp.value = 0.006 * motionScale;
          primaryUniforms.uIdleFreq.value = 1.35;
          primaryUniforms.uIdleAxisX.value = 0.5;
          primaryUniforms.uGlobalAlpha.value = 1.0;
        } else {
          const flP = flowerTarget.positions;
          const flC = flowerTarget.colors;
          const flS = flowerTarget.sizes;
          const flA = flowerTarget.alphas;
          const delays = flowerTarget.bloomDelays;

          for (let i = 0; i < N; i++) {
            const i3 = i * 3;
            const d = delays[i];
            const localP = Math.max(0, Math.min(1, (bloomP - d) / Math.max(0.18, 1 - d)));
            const eased = easeOutCubic(localP);

            const burstArc = Math.sin(Math.pow(localP, 0.75) * Math.PI) * (1 - eased) * 0.65 * motionScale;
            const spiralAngle = (1 - eased) * (0.45 + d * 1.4) * motionScale;
            const cosS = Math.cos(spiralAngle);
            const sinS = Math.sin(spiralAngle);

            const tx = flP[i3];
            const ty = flP[i3 + 1];
            const tz = flP[i3 + 2];
            const rotTx = tx * cosS - tz * sinS;
            const rotTz = tx * sinS + tz * cosS;

            currentPos[i3] = lerp(snapshotPos[i3], rotTx, eased) + burstDirs[i3] * burstArc;
            currentPos[i3 + 1] = lerp(snapshotPos[i3 + 1], ty, eased) + burstDirs[i3 + 1] * burstArc * 0.8 + burstArc * 0.35;
            currentPos[i3 + 2] = lerp(snapshotPos[i3 + 2], rotTz, eased) + burstDirs[i3 + 2] * burstArc;

            currentCol[i3] = lerp(snapshotCol[i3], flC[i3], eased);
            currentCol[i3 + 1] = lerp(snapshotCol[i3 + 1], flC[i3 + 1], eased);
            currentCol[i3 + 2] = lerp(snapshotCol[i3 + 2], flC[i3 + 2], eased);
            currentSize[i] = lerp(snapshotSize[i], flS[i], eased);
            currentAlpha[i] = lerp(snapshotAlpha[i], flA[i], eased);
          }

          posAttr.needsUpdate = true;
          colAttr.needsUpdate = true;
          sizeAttr.needsUpdate = true;
          alphaAttr.needsUpdate = true;
          primaryUniforms.uIdleAmp.value = 0.0;
          primaryUniforms.uGlobalAlpha.value = lerp(0.84, 1.0, easeOutCubic(bloomP));
        }

        primaryUniforms.uSizeScale.value = 1.04;

        if (!ctrl.isDragging) {
          ctrl.rotY += ctrl.velY;
          ctrl.rotX = Math.max(-0.42, Math.min(0.42, ctrl.rotX + ctrl.velX));
          ctrl.velY *= 0.935;
          ctrl.velX *= 0.9;

          if (!reducedMotion && !lockedRef.current && Math.abs(ctrl.velY) < 0.0005 && bloomP > 0.85) {
            ctrl.rotY += 0.0024;
          }
          ctrl.rotX = lerp(ctrl.rotX, 0.08, 0.015);
        }

        stageGroup.rotation.y = ctrl.rotY;
        stageGroup.rotation.x = ctrl.rotX;
        stageGroup.rotation.z = 0;
      } else {
        // Scene 5 ("Make a Wish"): Morphing Crimson Rose -> Floating 3D Crystal Crimson Heart
        const morphP = Math.min(1, stageT / STAGE_TIMINGS.heartMorphDuration);
        const eased = easeInOutCubic(morphP);

        crystalHeart.material.uniforms.uTime.value = elapsed;
        const crystalFade = Math.max(0, Math.min(1, (morphP - 0.35) / 0.6));
        const crystalOpacity = easeOutCubic(crystalFade) * 0.78;
        crystalHeart.mesh.visible = crystalOpacity > 0.01;
        primaryMaterial.depthTest = crystalOpacity > 0.22;
        if (crystalHeart.mesh.visible) {
          crystalHeart.material.uniforms.uOpacity.value = crystalOpacity;
          crystalHeart.mesh.scale.setScalar(lerp(0.84, 1.0, easeOutCubic(crystalFade)));
        }

        if (morphP >= 1) {
          if (!ctrl.stageSettled) {
            commitTargetAttributes(heartTarget);
            ctrl.stageSettled = true;
          }
          primaryUniforms.uIdleAmp.value = 0.008 * motionScale;
          primaryUniforms.uIdleFreq.value = 1.6;
          primaryUniforms.uIdleAxisX.value = 0.25;
          primaryUniforms.uGlobalAlpha.value = 1.0;

          // Gentle living heartbeat lub-dub pulse when settled
          if (!reducedMotion) {
            const beatCycle = (elapsed * 0.95) % 1;
            const lub = Math.exp(-Math.pow((beatCycle - 0.12) * 14, 2));
            const dub = Math.exp(-Math.pow((beatCycle - 0.26) * 16, 2)) * 0.55;
            const heartScale = 1.0 + (lub + dub) * 0.032;
            stageGroup.scale.setScalar(lerp(stageGroup.scale.x, heartScale, 0.25));
          } else {
            stageGroup.scale.setScalar(1.0);
          }
        } else {
          const htP = heartTarget.positions;
          const htC = heartTarget.colors;
          const htS = heartTarget.sizes;
          const htA = heartTarget.alphas;
          const swirlArc = Math.sin(morphP * Math.PI) * 0.72 * motionScale;

          for (let i = 0; i < N; i++) {
            const i3 = i * 3;
            const ang = swirlArc * (0.7 + phases[i] * 0.85);
            const c = Math.cos(ang);
            const s = Math.sin(ang);

            const mx = lerp(snapshotPos[i3], htP[i3], eased);
            const my = lerp(snapshotPos[i3 + 1], htP[i3 + 1], eased);
            const mz = lerp(snapshotPos[i3 + 2], htP[i3 + 2], eased);

            currentPos[i3] = mx * c - mz * s + burstDirs[i3] * swirlArc * 0.28;
            currentPos[i3 + 1] = my + burstDirs[i3 + 1] * swirlArc * 0.22;
            currentPos[i3 + 2] = mx * s + mz * c + burstDirs[i3 + 2] * swirlArc * 0.28;

            currentCol[i3] = lerp(snapshotCol[i3], htC[i3], eased);
            currentCol[i3 + 1] = lerp(snapshotCol[i3 + 1], htC[i3 + 1], eased);
            currentCol[i3 + 2] = lerp(snapshotCol[i3 + 2], htC[i3 + 2], eased);
            currentSize[i] = lerp(snapshotSize[i], htS[i], eased);
            currentAlpha[i] = lerp(snapshotAlpha[i], htA[i], eased);
          }

          posAttr.needsUpdate = true;
          colAttr.needsUpdate = true;
          sizeAttr.needsUpdate = true;
          alphaAttr.needsUpdate = true;
          primaryUniforms.uIdleAmp.value = 0.0;
          primaryUniforms.uGlobalAlpha.value = 1.0;
        }

        primaryUniforms.uSizeScale.value = 1.06;

        if (!ctrl.isDragging) {
          ctrl.rotY += ctrl.velY;
          ctrl.rotX = Math.max(-0.42, Math.min(0.42, ctrl.rotX + ctrl.velX));
          ctrl.velY *= 0.935;
          ctrl.velX *= 0.9;

          if (!reducedMotion && !lockedRef.current && Math.abs(ctrl.velY) < 0.0005 && morphP > 0.75) {
            ctrl.rotY += 0.0036;
          }
          ctrl.rotX = lerp(ctrl.rotX, 0.04, 0.02);
        }

        stageGroup.rotation.y = ctrl.rotY;
        stageGroup.rotation.x = ctrl.rotX;
        stageGroup.rotation.z = 0;
      }

      renderer.render(scene, camera);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      reducedMotionQuery.removeEventListener('change', onMotionPrefChange);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);
      container.removeEventListener('pointerdown', onPointerDown);
      container.removeEventListener('wheel', onWheel);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      starGeo.dispose();
      starMaterial.dispose();
      bokehGeo.dispose();
      bokehMaterial.dispose();
      meteorGeo.dispose();
      meteorMat.dispose();
      trailGeo.dispose();
      trailMaterial.dispose();
      primaryGeo.dispose();
      primaryMaterial.dispose();
      velvetRose.dispose();
      crystalHeart.dispose();
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
      controllerRef.current = null;
    };
  }, [recipientName]);

  useEffect(() => {
    stageRef.current = stage;
    controllerRef.current?.transitionTo(stage);
  }, [stage]);

  useEffect(() => {
    if (replayToken === 0) return;
    controllerRef.current?.resetToEnvelope();
  }, [replayToken]);

  if (webglUnavailable) {
    return (
      <div className="particle-canvas-fallback" role="status">
        <p>3D WebGL rendering is unavailable in this browser.</p>
      </div>
    );
  }

  const isInteractive = stage === 'flower' || stage === 'heart';

  return (
    <div
      ref={containerRef}
      className={`particle-canvas-host stage-${isInteractive ? 'flower' : stage}`}
      role={isInteractive ? 'region' : undefined}
      aria-roledescription={
        stage === 'heart'
          ? 'interactive 3D crystal heart'
          : stage === 'flower'
            ? 'interactive 3D rose'
            : undefined
      }
      aria-label={
        stage === 'heart'
          ? 'Interactive 3D glowing crystal crimson heart. Drag horizontally to rotate, scroll or double-tap to zoom.'
          : stage === 'flower'
            ? 'Interactive 3D glowing rose. Drag horizontally to rotate, scroll or double-tap to zoom.'
            : '3D glowing particle scene'
      }
    />
  );
}
