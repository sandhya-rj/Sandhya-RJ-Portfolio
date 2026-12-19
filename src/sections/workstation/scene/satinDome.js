import * as THREE from 'three';
import {
  FULLSCREEN_VERT,
  BG_VERT,
  FLUID_FRAG,
  HEIGHT_FRAG,
  SURFACE_FRAG,
  COMPOSITE_FRAG,
  createPingPongTargets,
} from './satinFluid.js';

/**
 * Exact 4-pass WebGL2 ping-pong FBO fluid + satin background simulation.
 *   Pass 1: Fluid advection, triangle-area divergence/pressure & segment brush (RGBA16F, REPEAT, res * 0.5)
 *   Pass 2: Height field with bicubic B-spline fluid warp (R32F / RGBA16F fallback)
 *   Pass 3: Finite-difference normal, jittered key/rim/ambient lighting & temporal accumulation (RGBA16F)
 *   Pass 4: Composite Icy Blue Satin color ramp + filmGrain rendered behind the 3D desk scene
 *
 * Only the final color output is remapped to the Icy Blue Satin palette:
 *   #264E86 -> #3D72B4 -> #8DC2F0 -> #B5D9F8 -> #ECF6FF
 */
const DEFAULT_CONFIG = {
  ambient: '#121212',
  keyLight: '#333333',
  rim: '#4d4d4d',
  exposure: 1.3,
  speed: 1.0,
  maxPixelRatio: 2,
  surface: {
    roughness: 0.25,
    samples: 1,
    blend: 0.1,
    resolution: 0.75,
  },
  grain: {
    amount: 0.0085,
    size: 1.0,
    fps: 12.0,
    shadows: 0.3,
    chroma: 0.0,
  },
  fluid: {
    brushSize: 25,
    brushStrength: 0.5,
    distortion: 2.5,
    decay: 0.98,
    trail: 0.8,
    stopDecay: 0.85,
    resolution: 0.5,
  },
};

function hexToLinearRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(
    ((n >> 16) & 255) / 255,
    ((n >> 8) & 255) / 255,
    (n & 255) / 255,
  );
}

export function createSatinInfinityDome(scene) {
  const cfg = DEFAULT_CONFIG;

  // Offscreen fullscreen scenes & shared quad geometry
  const orthoCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quadGeo = new THREE.PlaneGeometry(2, 2);

  // Pass 1 — Fluid advection/pressure/brush ping-pong
  const fluidMat = new THREE.ShaderMaterial({
    uniforms: {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uPrevious: { value: null },
      uMouse: { value: new THREE.Vector4(0, 0, 0, 0) },
      uMouseActive: { value: 0 },
      uScale: { value: 0.5 },
      uBrushSize: { value: Math.max(cfg.fluid.brushSize, 0.01) },
      uBrushStrength: { value: cfg.fluid.brushStrength },
      uDecay: { value: cfg.fluid.decay },
      uPressureDecay: { value: cfg.fluid.trail },
      uStopDecay: { value: cfg.fluid.stopDecay },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: FLUID_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const fluidMesh = new THREE.Mesh(quadGeo, fluidMat);
  const fluidScene = new THREE.Scene();
  fluidScene.add(fluidMesh);

  // Pass 2 — Height field with bicubic B-spline fluid distortion
  const heightMat = new THREE.ShaderMaterial({
    uniforms: {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uFluid: { value: null },
      uDistortion: { value: 1.875 },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: HEIGHT_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const heightMesh = new THREE.Mesh(quadGeo, heightMat);
  const heightScene = new THREE.Scene();
  heightScene.add(heightMesh);

  // Pass 3 — Surface normal, lighting & temporal accumulation ping-pong
  const surfaceMat = new THREE.ShaderMaterial({
    uniforms: {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uFrame: { value: 0 },
      uBlend: { value: cfg.surface.blend },
      uRoughness: { value: cfg.surface.roughness },
      uSamples: { value: Math.min(Math.max(Math.round(cfg.surface.samples), 1), 16) },
      uPrevious: { value: null },
      uHeight: { value: null },
      uAmbient: { value: hexToLinearRgb(cfg.ambient) },
      uKey: { value: hexToLinearRgb(cfg.keyLight) },
      uRim: { value: hexToLinearRgb(cfg.rim) },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: SURFACE_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const surfaceMesh = new THREE.Mesh(quadGeo, surfaceMat);
  const surfaceScene = new THREE.Scene();
  surfaceScene.add(surfaceMesh);

  // Pass 4 — Fullscreen background quad inside main 3D scene behind desk & shadow floor
  const compositeMat = new THREE.ShaderMaterial({
    uniforms: {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uExposure: { value: cfg.exposure },
      uGrainAmount: { value: cfg.grain.amount },
      uGrainSize: { value: cfg.grain.size },
      uGrainFps: { value: cfg.grain.fps },
      uGrainShadows: { value: cfg.grain.shadows },
      uGrainChroma: { value: cfg.grain.chroma },
      uImage: { value: null },
    },
    vertexShader: BG_VERT,
    fragmentShader: COMPOSITE_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const bgQuad = new THREE.Mesh(quadGeo, compositeMat);
  bgQuad.renderOrder = -100;
  bgQuad.frustumCulled = false;
  scene.add(bgQuad);

  // Shadow floor so the 24" Ice-Blue iMac casts a soft grounded shadow onto the satin
  const shadowMat = new THREE.ShadowMaterial({
    color: 0x16396b,
    opacity: 0.13,
  });
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), shadowMat);
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = 0.001;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  // FBO target state
  let fluidTargets = [];
  let heightTarget = null;
  let surfaceTargets = [];
  let fluidSize = { w: 0, h: 0 };
  let surfaceSize = { w: 0, h: 0 };
  let cssWidth = Math.max(1, window.innerWidth);
  let cssHeight = Math.max(1, window.innerHeight);
  let fluidScale = 0.5;
  let frameCount = 0;
  let needsWarmup = true;
  let activePassMode = 'fbo';
  let lastFluidTex = null;

  // Damped pointer & touch interaction state
  const ptr = {
    x: 0,
    y: 0,
    previousX: 0,
    previousY: 0,
    lastMove: 0,
    seen: false,
    activeFlag: 0,
  };

  function disposeTargets() {
    for (const rt of fluidTargets) rt.dispose();
    for (const rt of surfaceTargets) rt.dispose();
    if (heightTarget) heightTarget.dispose();
    fluidTargets = [];
    surfaceTargets = [];
    heightTarget = null;
  }

  function detectFloatFormats(renderer) {
    const gl = renderer.getContext();
    const hasFloat = Boolean(gl.getExtension('EXT_color_buffer_float'));
    const hasHalf = hasFloat || Boolean(gl.getExtension('EXT_color_buffer_half_float'));
    return {
      fluidType: hasHalf ? THREE.HalfFloatType : THREE.UnsignedByteType,
      surfaceType: hasHalf ? THREE.HalfFloatType : THREE.UnsignedByteType,
      heightFormat: hasFloat ? THREE.RedFormat : THREE.RGBAFormat,
      heightType: hasFloat ? THREE.FloatType : (hasHalf ? THREE.HalfFloatType : THREE.UnsignedByteType),
    };
  }

  function ensureTargets(renderer, w, h) {
    const safeW = Math.max(1, Math.round(w));
    const safeH = Math.max(1, Math.round(h));
    const dpr = Math.min(window.devicePixelRatio || 1, cfg.maxPixelRatio);
    const drawW = Math.max(1, Math.round(safeW * dpr));
    const drawH = Math.max(1, Math.round(safeH * dpr));

    cssWidth = safeW;
    cssHeight = safeH;
    compositeMat.uniforms.uResolution.value.set(drawW, drawH);

    const fW = Math.max(1, Math.round(safeW * cfg.fluid.resolution));
    const fH = Math.max(1, Math.round(safeH * cfg.fluid.resolution));
    const sW = Math.max(1, Math.round(drawW * cfg.surface.resolution));
    const sH = Math.max(1, Math.round(drawH * cfg.surface.resolution));

    const fluidChanged = fW !== fluidSize.w || fH !== fluidSize.h || fluidTargets.length === 0;
    const surfaceChanged = sW !== surfaceSize.w || sH !== surfaceSize.h || surfaceTargets.length === 0 || !heightTarget;

    if (!fluidChanged && !surfaceChanged) return;

    const fmts = detectFloatFormats(renderer);
    activePassMode = fmts.fluidType === THREE.HalfFloatType ? 'rgba16f' : 'rgba8';

    if (fluidChanged) {
      for (const rt of fluidTargets) rt.dispose();
      fluidSize = { w: fW, h: fH };
      fluidTargets = createPingPongTargets(fW, fH, {
        type: fmts.fluidType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        depthBuffer: false,
        stencilBuffer: false,
      });
      fluidMat.uniforms.uResolution.value.set(fW, fH);
      const prevTarget = renderer.getRenderTarget();
      const prevClear = renderer.getClearColor(new THREE.Color());
      const prevAlpha = renderer.getClearAlpha();
      renderer.setClearColor(0x000000, 1);
      for (const rt of fluidTargets) {
        renderer.setRenderTarget(rt);
        renderer.clear();
      }
      renderer.setClearColor(prevClear, prevAlpha);
      renderer.setRenderTarget(prevTarget);
    }

    fluidScale = fH / Math.max(safeH, 1);
    fluidMat.uniforms.uScale.value = fluidScale;
    fluidMat.uniforms.uBrushSize.value = Math.max(cfg.fluid.brushSize, 0.01);
    fluidMat.uniforms.uBrushStrength.value = cfg.fluid.brushStrength;
    fluidMat.uniforms.uDecay.value = cfg.fluid.decay;
    fluidMat.uniforms.uPressureDecay.value = cfg.fluid.trail;
    fluidMat.uniforms.uStopDecay.value = cfg.fluid.stopDecay;
    heightMat.uniforms.uDistortion.value = (0.375 * cfg.fluid.distortion) / Math.max(0.01, fluidScale);

    if (surfaceChanged) {
      for (const rt of surfaceTargets) rt.dispose();
      if (heightTarget) heightTarget.dispose();
      surfaceSize = { w: sW, h: sH };

      heightTarget = new THREE.WebGLRenderTarget(sW, sH, {
        type: fmts.heightType,
        format: fmts.heightFormat,
        minFilter: THREE.NearestFilter,
        magFilter: THREE.NearestFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        depthBuffer: false,
        stencilBuffer: false,
      });

      surfaceTargets = createPingPongTargets(sW, sH, {
        type: fmts.surfaceType,
        format: THREE.RGBAFormat,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
        wrapS: THREE.ClampToEdgeWrapping,
        wrapT: THREE.ClampToEdgeWrapping,
        depthBuffer: false,
        stencilBuffer: false,
      });

      const prevTarget = renderer.getRenderTarget();
      const prevClear = renderer.getClearColor(new THREE.Color());
      const prevAlpha = renderer.getClearAlpha();
      renderer.setClearColor(0x000000, 1);
      renderer.setRenderTarget(heightTarget);
      renderer.clear();
      for (const rt of surfaceTargets) {
        renderer.setRenderTarget(rt);
        renderer.clear();
      }
      renderer.setClearColor(prevClear, prevAlpha);
      renderer.setRenderTarget(prevTarget);

      heightMat.uniforms.uResolution.value.set(sW, sH);
      surfaceMat.uniforms.uResolution.value.set(sW, sH);
      needsWarmup = true;
    }
  }

  function stepSurface(renderer, simTime) {
    const [prevSurf, nextSurf] = surfaceTargets;

    // Pass 2: height with bicubic fluid warp
    heightMat.uniforms.uTime.value = simTime;
    heightMat.uniforms.uFluid.value = fluidTargets[0].texture;
    renderer.setRenderTarget(heightTarget);
    renderer.render(heightScene, orthoCam);

    // Pass 3: normal + jittered lighting + temporal accumulation
    surfaceMat.uniforms.uTime.value = simTime;
    surfaceMat.uniforms.uFrame.value = frameCount++ % 100000;
    surfaceMat.uniforms.uPrevious.value = prevSurf.texture;
    surfaceMat.uniforms.uHeight.value = heightTarget.texture;
    renderer.setRenderTarget(nextSurf);
    renderer.render(surfaceScene, orthoCam);

    surfaceTargets = [nextSurf, prevSurf];
  }

  function stepFluid(renderer, nowMs) {
    const [prevFluid, nextFluid] = fluidTargets;
    const active = ptr.seen && nowMs - ptr.lastMove < 100;
    ptr.activeFlag = active ? 1 : 0;

    const mx = ptr.x * fluidScale;
    const my = (cssHeight - ptr.y) * fluidScale;
    const pmx = ptr.previousX * fluidScale;
    const pmy = (cssHeight - ptr.previousY) * fluidScale;

    fluidMat.uniforms.uMouse.value.set(mx, my, pmx, pmy);
    fluidMat.uniforms.uMouseActive.value = ptr.activeFlag;
    fluidMat.uniforms.uPrevious.value = prevFluid.texture;

    renderer.setRenderTarget(nextFluid);
    renderer.render(fluidScene, orthoCam);

    fluidTargets = [nextFluid, prevFluid];
    lastFluidTex = nextFluid.texture;
    ptr.previousX = ptr.x;
    ptr.previousY = ptr.y;
  }

  return {
    /**
     * Feed desktop mouse or mobile touch coordinates in CSS pixels.
     */
    setPointerClient(clientX, clientY, isStart = false) {
      ptr.x = clientX;
      ptr.y = clientY;
      if (!ptr.seen || isStart) {
        ptr.previousX = clientX;
        ptr.previousY = clientY;
        ptr.seen = true;
      }
      ptr.lastMove = performance.now();
    },

    clearPointer() {
      ptr.lastMove = 0;
      ptr.seen = false;
      ptr.activeFlag = 0;
    },

    resize(renderer, w, h) {
      if (!renderer) return;
      ensureTargets(renderer, w, h);
    },

    /**
     * Advance fluid + height + surface FBO passes and bind result to the background quad.
     * Must be called right before renderer.render(scene, camera).
     */
    updateAndRender(renderer, elapsedSec) {
      if (!renderer) return;
      ensureTargets(renderer, cssWidth, cssHeight);

      const prevTarget = renderer.getRenderTarget();
      const prevAutoClear = renderer.autoClear;
      const prevShadowAuto = renderer.shadowMap.autoUpdate;
      renderer.autoClear = false;
      renderer.shadowMap.autoUpdate = false;

      if (needsWarmup) {
        needsWarmup = false;
        const simTime = elapsedSec * cfg.speed;
        for (let i = 0; i < 40; i++) {
          stepSurface(renderer, simTime);
        }
      } else {
        stepFluid(renderer, performance.now());
        stepSurface(renderer, elapsedSec * cfg.speed);
      }

      compositeMat.uniforms.uTime.value = elapsedSec;
      compositeMat.uniforms.uImage.value = surfaceTargets[0].texture;

      renderer.shadowMap.autoUpdate = prevShadowAuto;
      renderer.autoClear = prevAutoClear;
      renderer.setRenderTarget(prevTarget);
    },

    getDebugState() {
      return {
        mode: activePassMode,
        fluidSize: { ...fluidSize },
        surfaceSize: { ...surfaceSize },
        fluidScale: Number(fluidScale.toFixed(4)),
        distortion: Number(heightMat.uniforms.uDistortion.value.toFixed(4)),
        mouseActive: ptr.activeFlag,
        pointer: {
          x: Math.round(ptr.x),
          y: Math.round(ptr.y),
          prevX: Math.round(ptr.previousX),
          prevY: Math.round(ptr.previousY),
        },
        frameCount,
        hasFluidTex: Boolean(lastFluidTex),
        removedLegacyRipples: true,
      };
    },

    dispose() {
      disposeTargets();
      scene.remove(bgQuad);
      scene.remove(shadowFloor);
      quadGeo.dispose();
      fluidMat.dispose();
      heightMat.dispose();
      surfaceMat.dispose();
      compositeMat.dispose();
      shadowFloor.geometry.dispose();
      shadowMat.dispose();
    },
  };
}
