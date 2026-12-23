const SVG_NS = 'http://www.w3.org/2000/svg';
const LENS_ID = 'hero-glass-lens';
const BEVEL_PX = 15; // width of the curved edge that bends light
const LENS_STRENGTH = 44; // peak displacement range in CSS px
const NEAR_RADIUS_PX = 150; // the glass starts reacting this far from its edge
const REST_ANGLE = 132; // resting direction of the prism rim highlight, in deg

// Signed shortest rotation between two angles, so the rim never spins the long way
const turn = (from, to) => ((((to - from) % 360) + 540) % 360) - 180;

// Only Chromium renders url() inside backdrop-filter. Safari and Firefox can
// parse it yet drop the whole filter, so CSS.supports is not enough.
function canRefract() {
  return Boolean(navigator.userAgentData?.brands?.some((b) => b.brand === 'Chromium'));
}

// Encodes a pill shaped lens: red/green hold the x/y offset, 128 is neutral.
// Pixels near the edge sample from further inside, as thick curved glass does.
function drawLensMap(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(width, height);
  const radius = height / 2;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const px = x + 0.5;
      const py = y + 0.5;
      const axisX = Math.max(radius, Math.min(width - radius, px));
      const dx = px - axisX;
      const dy = py - radius;
      const dist = Math.hypot(dx, dy) || 1;
      const depth = Math.max(0, radius - dist);
      const bend = Math.max(0, 1 - depth / BEVEL_PX) ** 2;
      const i = (y * width + x) * 4;
      image.data[i] = 128 - (dx / dist) * bend * 127;
      image.data[i + 1] = 128 - (dy / dist) * bend * 127;
      image.data[i + 2] = 128;
      image.data[i + 3] = 255;
    }
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

function createLensFilter() {
  const make = (name, attrs) => {
    const el = document.createElementNS(SVG_NS, name);
    Object.entries(attrs).forEach(([key, value]) => el.setAttribute(key, value));
    return el;
  };
  const svg = make('svg', { width: 0, height: 0, 'aria-hidden': 'true' });
  svg.style.position = 'absolute';
  const filter = make('filter', {
    id: LENS_ID,
    filterUnits: 'userSpaceOnUse',
    primitiveUnits: 'userSpaceOnUse',
    'color-interpolation-filters': 'sRGB',
    x: 0,
    y: 0,
  });
  const map = make('feImage', { x: 0, y: 0, preserveAspectRatio: 'none', result: 'lens' });
  filter.append(
    map,
    make('feDisplacementMap', {
      in: 'SourceGraphic',
      in2: 'lens',
      scale: LENS_STRENGTH,
      xChannelSelector: 'R',
      yChannelSelector: 'G',
    })
  );
  svg.append(filter);

  return {
    svg,
    resize(width, height) {
      [filter, map].forEach((el) => {
        el.setAttribute('width', width);
        el.setAttribute('height', height);
      });
      map.setAttribute('href', drawLensMap(width, height));
    },
  };
}

/** Edge refraction plus cursor reactive caustic and prism rim for the Open Workstation CTA. */
export function createGlassOptics(heroEl, btn, { reducedMotion = false } = {}) {
  if (!btn) return { dispose() {} };

  let resizeObserver = null;
  let lens = null;
  if (canRefract()) {
    lens = createLensFilter();
    heroEl.appendChild(lens.svg);
    resizeObserver = new ResizeObserver(() => {
      const width = Math.round(btn.offsetWidth);
      const height = Math.round(btn.offsetHeight);
      if (!width || !height) return;
      lens.resize(width, height);
      btn.classList.add('has-refraction');
    });
    resizeObserver.observe(btn);
  }

  const REST = { mx: 30, my: 20, near: 0 };
  const SETTLE = { mx: 0.1, my: 0.1, near: 0.004, angle: 0.2 };
  const current = { ...REST, angle: REST_ANGLE };
  let target = { ...REST, angle: REST_ANGLE };
  let pointer = null;
  let raf = 0;

  const frame = () => {
    raf = 0;
    if (pointer) {
      // Single layout read per frame, always before the style writes below
      const r = btn.getBoundingClientRect();
      if (r.width && r.height) {
        const gapX = Math.max(r.left - pointer.x, 0, pointer.x - r.right);
        const gapY = Math.max(r.top - pointer.y, 0, pointer.y - r.bottom);
        const near = Math.max(0, 1 - Math.hypot(gapX, gapY) / NEAR_RADIUS_PX);
        if (near > 0) {
          const mx = Math.max(0, Math.min(100, ((pointer.x - r.left) / r.width) * 100));
          const my = Math.max(0, Math.min(100, ((pointer.y - r.top) / r.height) * 100));
          // Normalised to the pill, so the highlight turns evenly along its length
          const facing = (Math.atan2(my - 50, mx - 50) * 180) / Math.PI + 90;
          target = {
            mx,
            my,
            near: near * near,
            angle: reducedMotion ? REST_ANGLE : REST_ANGLE + turn(REST_ANGLE, facing) * near,
          };
        } else {
          target = { ...REST, angle: REST_ANGLE };
        }
      }
      pointer = null;
    }

    const ease = reducedMotion ? 1 : 0.2;
    let moving = false;
    Object.keys(current).forEach((key) => {
      const delta = key === 'angle'
        ? turn(current.angle, target.angle)
        : target[key] - current[key];
      const settled = Math.abs(delta) < SETTLE[key];
      current[key] = settled ? target[key] : current[key] + delta * ease;
      if (!settled) moving = true;
    });
    btn.style.setProperty('--mx', `${current.mx.toFixed(2)}%`);
    btn.style.setProperty('--my', `${current.my.toFixed(2)}%`);
    btn.style.setProperty('--near', current.near.toFixed(3));
    btn.style.setProperty('--prism-angle', `${current.angle.toFixed(2)}deg`);
    if (moving) schedule();
  };

  function schedule() {
    if (!raf) raf = requestAnimationFrame(frame);
  }

  const onMove = (e) => {
    if (e.pointerType === 'touch') return;
    pointer = { x: e.clientX, y: e.clientY };
    schedule();
  };
  const onLeave = () => {
    pointer = null;
    target = { ...REST, angle: REST_ANGLE };
    schedule();
  };

  heroEl.addEventListener('pointermove', onMove, { passive: true });
  heroEl.addEventListener('pointerleave', onLeave);

  return {
    dispose() {
      cancelAnimationFrame(raf);
      heroEl.removeEventListener('pointermove', onMove);
      heroEl.removeEventListener('pointerleave', onLeave);
      resizeObserver?.disconnect();
      lens?.svg.remove();
    },
  };
}
