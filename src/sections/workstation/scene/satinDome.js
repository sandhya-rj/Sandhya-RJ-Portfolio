import * as THREE from 'three';
import {
  FULLSCREEN_VERT,
  BG_VERT,
  FLUID_FRAG,
  HEIGHT_FRAG,
  BLUR_FRAG,
  SURFACE_FRAG,
  COMPOSITE_FRAG,
  createPingPongTargets,
} from './satinFluid.js';

/**
 * Zero-noise multi-pass WebGL2 fluid + polished liquid-satin background simulation.
 *   Pass 1: Fluid advection, divergence/pressure & segment brush (RGBA16F, LinearFilter)
 *   Pass 2: Smooth low-frequency silk heightfield with bicubic B-spline warp (RGBA16F, LinearFilter)
 *   Pass 2B: Separable 9-tap Gaussian blur H + V on heightfield (RGBA16F, LinearFilter)
 *   Pass 3: Wide ±3px Sobel normals, anisotropic liquid-satin sheen & temporal blend (RGBA16F, LinearFilter)
 *   Pass 4: Sculpted glacial icy-blue satin color ramp rendered behind the 3D desk scene (zero grain/dither)
 */
const DEFAULT_CONFIG = {
  exposure: 0.94,
  speed: 1.0,
  maxPixelRatio: 2,
  surface: {
    blend: 0.16,
    resolution: 0.85,
  },
  fluid: {
    brushSize: 28,
    brushStrength: 0.55,
    distortion: 2.2,
    decay: 0.98,
    trail: 0.82,
    stopDecay: 0.86,
    resolution: 0.5,
  },
};

export function createSatinInfinityDome(scene) {
  const cfg = DEFAULT_CONFIG;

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
  const fluidScene = new THREE.Scene();
  fluidScene.add(new THREE.Mesh(quadGeo, fluidMat));

  // Pass 2 — Smooth silk heightfield with bicubic B-spline fluid distortion
  const heightMat = new THREE.ShaderMaterial({
    uniforms: {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uFluid: { value: null },
      uDistortion: { value: 1.65 },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: HEIGHT_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const heightScene = new THREE.Scene();
  heightScene.add(new THREE.Mesh(quadGeo, heightMat));

  // Pass 2B — Separable 9-tap Gaussian blur (eliminates any micro-slope noise before normals)
  const blurMat = new THREE.ShaderMaterial({
    uniforms: {
      uTexture: { value: null },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uDirection: { value: new THREE.Vector2(1, 0) },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: BLUR_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const blurScene = new THREE.Scene();
  blurScene.add(new THREE.Mesh(quadGeo, blurMat));

  // Pass 3 — Wide Sobel normal, anisotropic liquid-satin lighting & temporal accumulation ping-pong
  const surfaceMat = new THREE.ShaderMaterial({
    uniforms: {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uTime: { value: 0 },
      uBlend: { value: cfg.surface.blend },
      uPrevious: { value: null },
      uHeight: { value: null },
    },
    vertexShader: FULLSCREEN_VERT,
    fragmentShader: SURFACE_FRAG,
    depthTest: false,
    depthWrite: false,
  });
  const surfaceScene = new THREE.Scene();
  surfaceScene.add(new THREE.Mesh(quadGeo, surfaceMat));

  // Pass 4 — Fullscreen background quad behind desk & shadow floor
  const compositeMat = new THREE.ShaderMaterial({
    uniforms: {
      uResolution: { value: new THREE.Vector2(1, 1) },
      uExposure: { value: cfg.exposure },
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

  // Grounded shadow floor under the 24" Ice-Blue iMac
  const shadowMat = new THREE.ShadowMaterial({
    color: 0x16396b,
    opacity: 0.16,
  });
  const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), shadowMat);
  shadowFloor.rotation.x = -Math.PI / 2;
  shadowFloor.position.y = 0.001;
  shadowFloor.receiveShadow = true;
  scene.add(shadowFloor);

  // FBO target state
  let fluidTargets = [];
  let heightTarget = null;
  let heightBlurTemp = null;
  let heightBlurTarget = null;
  let surfaceTargets = [];
  let fluidSize = { w: 0, h: 0 };
  let surfaceSize = { w: 0, h: 0 };
  let cssWidth = Math.max(1, window.innerWidth);
  let cssHeight = Math.max(1, window.innerHeight);
  let fluidScale = 0.5;
  let frameCount = 0;
  let needsWarmup = true;
  let activePassMode = 'rgba16f';
  let lastFluidTex = null;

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
    if (heightBlurTemp) heightBlurTemp.dispose();
    if (heightBlurTarget) heightBlurTarget.dispose();
    fluidTargets = [];
    surfaceTargets = [];
    heightTarget = null;
    heightBlurTemp = null;
    heightBlurTarget = null;
  }

  function detectTargetType(renderer) {
    const gl = renderer.getContext();
    const hasFloat = Boolean(gl.getExtension('EXT_color_buffer_float'));
    const hasHalf = hasFloat || Boolean(gl.getExtension('EXT_color_buffer_half_float'));
    // Always use RGBAFormat + HalfFloatType (linearly filterable by spec in WebGL2)
    return hasHalf ? THREE.HalfFloatType : THREE.UnsignedByteType;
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
    const surfaceChanged =
      sW !== surfaceSize.w ||
      sH !== surfaceSize.h ||
      surfaceTargets.length === 0 ||
      !heightTarget ||
      !heightBlurTemp ||
      !heightBlurTarget;

    if (!fluidChanged && !surfaceChanged) return;

    const rtType = detectTargetType(renderer);
    activePassMode = rtType === THREE.HalfFloatType ? 'rgba16f' : 'rgba8';

    const commonOpts = {
      type: rtType,
      format: THREE.RGBAFormat,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false,
    };

    if (fluidChanged) {
      for (const rt of fluidTargets) rt.dispose();
      fluidSize = { w: fW, h: fH };
      fluidTargets = createPingPongTargets(fW, fH, commonOpts);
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
    heightMat.uniforms.uDistortion.value = (0.35 * cfg.fluid.distortion) / Math.max(0.01, fluidScale);

    if (surfaceChanged) {
      for (const rt of surfaceTargets) rt.dispose();
      if (heightTarget) heightTarget.dispose();
      if (heightBlurTemp) heightBlurTemp.dispose();
      if (heightBlurTarget) heightBlurTarget.dispose();
      surfaceSize = { w: sW, h: sH };

      heightTarget = new THREE.WebGLRenderTarget(sW, sH, commonOpts);
      heightBlurTemp = new THREE.WebGLRenderTarget(sW, sH, commonOpts);
      heightBlurTarget = new THREE.WebGLRenderTarget(sW, sH, commonOpts);
      surfaceTargets = createPingPongTargets(sW, sH, commonOpts);

      const prevTarget = renderer.getRenderTarget();
      const prevClear = renderer.getClearColor(new THREE.Color());
      const prevAlpha = renderer.getClearAlpha();
      renderer.setClearColor(0x000000, 1);
      for (const rt of [heightTarget, heightBlurTemp, heightBlurTarget, ...surfaceTargets]) {
        renderer.setRenderTarget(rt);
        renderer.clear();
      }
      renderer.setClearColor(prevClear, prevAlpha);
      renderer.setRenderTarget(prevTarget);

      heightMat.uniforms.uResolution.value.set(sW, sH);
      blurMat.uniforms.uResolution.value.set(sW, sH);
      surfaceMat.uniforms.uResolution.value.set(sW, sH);
      needsWarmup = true;
    }
  }

  function stepSurface(renderer, simTime) {
    const [prevSurf, nextSurf] = surfaceTargets;

    // Pass 2: smooth silk heightfield
    heightMat.uniforms.uTime.value = simTime;
    heightMat.uniforms.uFluid.value = fluidTargets[0].texture;
    renderer.setRenderTarget(heightTarget);
    renderer.render(heightScene, orthoCam);

    // Pass 2B: separable Gaussian blur (horizontal then vertical)
    blurMat.uniforms.uTexture.value = heightTarget.texture;
    blurMat.uniforms.uDirection.value.set(1.5, 0.0);
    renderer.setRenderTarget(heightBlurTemp);
    renderer.render(blurScene, orthoCam);

    blurMat.uniforms.uTexture.value = heightBlurTemp.texture;
    blurMat.uniforms.uDirection.value.set(0.0, 1.5);
    renderer.setRenderTarget(heightBlurTarget);
    renderer.render(blurScene, orthoCam);

    // Pass 3: wide ±3px Sobel normals + anisotropic silk lighting
    surfaceMat.uniforms.uTime.value = simTime;
    frameCount = (frameCount + 1) % 100000;
    surfaceMat.uniforms.uPrevious.value = prevSurf.texture;
    surfaceMat.uniforms.uHeight.value = heightBlurTarget.texture;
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
        const prevBlend = surfaceMat.uniforms.uBlend.value;
        surfaceMat.uniforms.uBlend.value = 1.0;
        stepSurface(renderer, simTime);
        surfaceMat.uniforms.uBlend.value = prevBlend;
        stepSurface(renderer, simTime);
      } else {
        stepFluid(renderer, performance.now());
        stepSurface(renderer, elapsedSec * cfg.speed);
      }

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
        gaussianBlurPass: true,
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
      blurMat.dispose();
      surfaceMat.dispose();
      compositeMat.dispose();
      shadowFloor.geometry.dispose();
      shadowMat.dispose();
    },
  };
}
