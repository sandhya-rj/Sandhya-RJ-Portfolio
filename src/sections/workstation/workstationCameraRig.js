import * as THREE from 'three';

/**
 * Workstation camera rig: three views and the glides between them.
 *
 *   idle     the whole desk from afar, drifting slowly on its own. It ignores the cursor.
 *   desk     in front of the Mac, following the cursor.
 *   monitor  locked onto the display.
 *
 * The rig is authored in its own units, with a display 1024 units tall centred on (0, 950, 255).
 * `toWorld` maps those units onto the real display.
 */
const DISPLAY_UNITS = { height: 1024, y: 950, z: 255 };

const IDLE = {
  position: { x: -20000, y: 9000, z: 20000 },
  focal: { x: 0, y: -1000, z: 0 },
  swayRate: 8e-5, // radians per ms
  swayOffset: 19000,
  liftAmplitude: 4000,
  liftRate: 4e-6,
  liftOffset: 1000,
};

// The cursor offset is in CSS pixels, one rig unit per pixel. The focal point leads and the body follows.
const DESK = { z: 3700, zPerAspect: 3000, focalDamp: 0.05, bodyDamp: 0.025 };

const GLIDE_TO_MONITOR_MS = 2000;
const GLIDE_MS = 1000;

export function easeQuintInOut(t) {
  return t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
}

function cubicBezier(x1, y1, x2, y2) {
  const sample = (a, b, t) => ((1 + 3 * a - 3 * b) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (sample(x1, x2, mid) < x) lo = mid;
      else hi = mid;
    }
    return sample(y1, y2, (lo + hi) / 2);
  };
}

const easeToMonitor = cubicBezier(0.13, 0.99, 0, 1);

// The monitor curve has a long flat tail: past this point the remaining travel is well under a pixel
const MONITOR_SETTLED = 1 - 4e-6;

/** Per-frame damping factor authored at 60fps, corrected for the real frame time. */
const damp = (factor, dt) => 1 - Math.pow(1 - factor, dt * 60);

/**
 * @param display           { height, centerY, z } of the display in world units
 * @param getMonitorPose    exact framing of the focused display, as { pos, target } in world units
 * @param isReducedMotion   when true the views hold still and changes between them are cuts
 */
export function createWorkstationCameraRig({ display, getMonitorPose, isReducedMotion }) {
  const unit = display.height / DISPLAY_UNITS.height;
  const toWorld = (out, x, y, z) =>
    out.set(x * unit, display.centerY + (y - DISPLAY_UNITS.y) * unit, display.z + (z - DISPLAY_UNITS.z) * unit);

  const cursor = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
  const focal = { x: 0, y: 500 };
  const body = { x: 0, y: 1800 };

  const position = new THREE.Vector3();
  const target = new THREE.Vector3();
  const goalPos = new THREE.Vector3();
  const goalTarget = new THREE.Vector3();
  const fromPos = new THREE.Vector3();
  const fromTarget = new THREE.Vector3();

  let view = 'monitor';
  let idleSince = performance.now();
  let glide = null;

  function poseIdle(ms) {
    const sway = Math.sin(IDLE.swayRate * (ms + IDLE.swayOffset));
    const lift = Math.sin(IDLE.liftRate * (ms + IDLE.liftOffset));
    toWorld(goalPos, IDLE.position.x * sway, IDLE.position.y + IDLE.liftAmplitude * lift, IDLE.position.z);
    toWorld(goalTarget, IDLE.focal.x, IDLE.focal.y, IDLE.focal.z);
  }

  function updateGoal(now) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (view === 'idle') {
      poseIdle(isReducedMotion() ? 0 : Math.max(0, now - idleSince));
    } else if (view === 'desk') {
      toWorld(goalPos, body.x, body.y, DESK.z + DESK.zPerAspect * (h / w));
      toWorld(goalTarget, focal.x, focal.y, 0);
    } else {
      const pose = getMonitorPose();
      goalPos.copy(pose.pos);
      goalTarget.copy(pose.target);
    }
  }

  /** Runs in every view, so a glide to the desk always lands on a pose that is already following. */
  function followCursor(dt) {
    const still = isReducedMotion();
    const x = still ? 0 : cursor.x - window.innerWidth / 2;
    const y = still ? window.innerHeight / 2 : cursor.y;
    const kFocal = still ? 1 : damp(DESK.focalDamp, dt);
    const kBody = still ? 1 : damp(DESK.bodyDamp, dt);
    focal.x += (x - focal.x) * kFocal;
    focal.y += (window.innerHeight - y - focal.y) * kFocal;
    body.x += (x - body.x) * kBody;
    body.y += (2 * window.innerHeight - y - body.y) * kBody;
  }

  function settle(now) {
    updateGoal(now);
    position.copy(goalPos);
    target.copy(goalTarget);
  }

  return {
    cursor,
    position,
    target,
    get view() {
      return view;
    },
    get gliding() {
      return Boolean(glide);
    },

    /** Restarts the overview drift from its opening angle. */
    restartIdle(now = performance.now()) {
      idleSince = now;
    },

    /** Changes view with no motion. The camera itself only moves when `place` is true. */
    cut(nextView, place = true) {
      view = nextView;
      glide = null;
      if (place) settle(performance.now());
    },

    /** Interruptible: always starts from the exact current camera. */
    glideTo(nextView) {
      view = nextView;
      if (isReducedMotion()) {
        this.cut(nextView);
        return;
      }
      fromPos.copy(position);
      fromTarget.copy(target);
      const toMonitor = nextView === 'monitor';
      glide = {
        startedAt: performance.now(),
        duration: toMonitor ? GLIDE_TO_MONITOR_MS : GLIDE_MS,
        ease: toMonitor ? easeToMonitor : easeQuintInOut,
      };
    },

    /** Advances one frame and returns the glide's eased progress, 1 when the view is settled. */
    update(dt, now = performance.now()) {
      followCursor(dt);
      if (!glide) {
        settle(now);
        return 1;
      }
      updateGoal(now);
      const p = Math.min(1, Math.max(0, now - glide.startedAt) / glide.duration);
      let e = glide.ease(p);
      if (p >= 1 || (view === 'monitor' && e >= MONITOR_SETTLED)) {
        e = 1;
        glide = null;
      }
      position.lerpVectors(fromPos, goalPos, e);
      target.lerpVectors(fromTarget, goalTarget, e);
      return e;
    },

    /** Where the overview opens. */
    getIdleOpeningPose() {
      poseIdle(0);
      return { pos: goalPos.clone(), target: goalTarget.clone() };
    },
  };
}
