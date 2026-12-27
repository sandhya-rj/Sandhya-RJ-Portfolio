import * as THREE from 'three';

/**
 * Workstation camera rig: three views and the glides between them.
 *
 *   idle     the whole desk in three-quarter view, circling it with the cursor at a fixed distance.
 *   desk     in front of the Mac, following the cursor.
 *   monitor  locked onto the display.
 *
 * The overview is in world units. The desk view is authored in its own units, with a display 1024 units
 * tall centred on (0, 950, 255), and `toWorld` maps those onto the real display.
 */
const DISPLAY_UNITS = { height: 1024, y: 950, z: 255 };

const IDLE = {
  offset: new THREE.Vector3(-2.6, 1.26, 3.12), // resting three-quarter view, relative to the target
  target: new THREE.Vector3(0, 0.78, 0),
  portraitTargetY: 0.82,
  closer: 0.85, // distance scale from tablet width up, where the desk has room to spare across
  fullWidthAspect: 1.45, // narrower viewports step back to fit the desk across
  // Camera travel at the viewport's edge, as a fraction of its distance. The desk view's own angles, up to these.
  maxAcross: 0.143,
  maxLift: 0.081,
  gazeLead: 0.15, // how much of the sideways travel the focal point shares
  // The front desk leg rests just inside the frame. Dipping the gaze as the camera leaves the resting pose
  // keeps it there, a touch more towards the left, where that leg is nearest.
  dip: { across: 0.4, left: 0.025, lift: 0.075 },
};
const IDLE_BACK = IDLE.offset.clone().normalize();
const IDLE_RIGHT = new THREE.Vector3(0, 1, 0).cross(IDLE_BACK).normalize();
const IDLE_UP = IDLE_BACK.clone().cross(IDLE_RIGHT);

// The overview holds still where there is no cursor to follow
const hasCursor = window.matchMedia('(hover: hover) and (pointer: fine)');
const TOUCH_LAYOUT_WIDTH = 768;

// The cursor offset is in CSS pixels, one rig unit per pixel. The focal point leads and the body follows.
const DESK = {
  z: 3700,
  zPerAspect: 3000,
  // Close framing, easing back to the full distance on viewports narrower than `closeAspect`
  closer: 0.86,
  closeAspect: 1.5,
  closeLift: -50, // moves the camera and its gaze together
  // Share of the focal point's travel that turns the close camera, so the lamp, headphones and iMac stay in frame
  closeGaze: { across: 0.25, up: 0.35 },
  focalDamp: 0.05,
  bodyDamp: 0.025,
};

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
  // Damped cursor for the overview, -1 to 1 from the centre of the viewport to its edges
  let idleFocalX = 0;
  const idleBody = { x: 0, y: 0 };
  let entryFrameAt = 0;
  let glide = null;

  function poseIdle() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Narrow viewports step back along the same direction until the whole desk fits across
    const aspect = Math.max(0.38, Math.min(2.6, w / h || 1.6));
    const widthScale = aspect < IDLE.fullWidthAspect ? Math.min(2.55, IDLE.fullWidthAspect / aspect) : 1;
    const closer = w >= TOUCH_LAYOUT_WIDTH ? IDLE.closer : 1;
    const distance = IDLE.offset.length() * closer * widthScale * (aspect < 0.8 ? 1.08 : 1);

    const deskZ = DESK.z + DESK.zPerAspect * (h / w);
    const across = Math.min(IDLE.maxAcross, w / 2 / deskZ);
    const lift = Math.min(IDLE.maxLift, h / 2 / deskZ);
    const u = idleBody.x * across;
    const v = idleBody.y * lift;

    goalTarget.copy(IDLE.target);
    if (aspect < 0.85) goalTarget.y = IDLE.portraitTargetY;

    // Restoring the length keeps the camera on a sphere around the desk, so it never closes in
    goalPos
      .copy(IDLE_BACK)
      .addScaledVector(IDLE_RIGHT, u)
      .addScaledVector(IDLE_UP, v)
      .setLength(distance)
      .add(goalTarget);

    const dip = IDLE.dip.across * u * u - IDLE.dip.left * u + IDLE.dip.lift * v;
    goalTarget
      .addScaledVector(IDLE_RIGHT, IDLE.gazeLead * idleFocalX * across * distance)
      .addScaledVector(IDLE_UP, -dip * distance);
  }

  function updateGoal() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (view === 'idle') {
      poseIdle();
    } else if (view === 'desk') {
      const closer = Math.min(1, DESK.closer * Math.max(1, DESK.closeAspect * (h / w)));
      const close = (1 - closer) / (1 - DESK.closer);
      const lift = DESK.closeLift * close;
      const gazeX = focal.x * THREE.MathUtils.lerp(1, DESK.closeGaze.across, close);
      const gazeY = h / 2 + (focal.y - h / 2) * THREE.MathUtils.lerp(1, DESK.closeGaze.up, close);
      toWorld(goalPos, body.x, body.y + lift, (DESK.z + DESK.zPerAspect * (h / w)) * closer);
      toWorld(goalTarget, gazeX, gazeY + lift, 0);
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

  function followCursorAroundDesk(dt) {
    const still = isReducedMotion();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const follows = !still && w >= TOUCH_LAYOUT_WIDTH && hasCursor.matches;
    const x = follows ? THREE.MathUtils.clamp((cursor.x - w / 2) / (w / 2), -1, 1) : 0;
    const y = follows ? THREE.MathUtils.clamp((h / 2 - cursor.y) / (h / 2), -1, 1) : 0;
    const kFocal = still ? 1 : damp(DESK.focalDamp, dt);
    const kBody = still ? 1 : damp(DESK.bodyDamp, dt);
    idleFocalX += (x - idleFocalX) * kFocal;
    idleBody.x += (x - idleBody.x) * kBody;
    idleBody.y += (y - idleBody.y) * kBody;
  }

  function settle() {
    updateGoal();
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

    /** The entry flight is over: `update` advances the overview from here. */
    restartIdle() {
      entryFrameAt = 0;
    },

    /** Changes view with no motion. The camera itself only moves when `place` is true. */
    cut(nextView, place = true) {
      view = nextView;
      glide = null;
      if (place) settle();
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
      followCursorAroundDesk(dt);
      if (!glide) {
        settle();
        return 1;
      }
      updateGoal();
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

    /** Where the entry flight lands, called once per frame of it. Already following, so the landing has no seam. */
    getIdleOpeningPose(now = performance.now()) {
      followCursorAroundDesk(entryFrameAt ? Math.min(0.05, Math.max(0, now - entryFrameAt) / 1000) : 0);
      entryFrameAt = now;
      poseIdle();
      return { pos: goalPos.clone(), target: goalTarget.clone() };
    },
  };
}
