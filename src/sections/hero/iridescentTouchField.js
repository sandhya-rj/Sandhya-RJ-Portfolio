/**
 * Pearlescent liquid membrane, revealed only where a glass pill is touched.
 *
 * The surface is a height field: a domed film with a slow organic wobble, a dimple
 * under the pointer and rings travelling out from each contact. Its slope drives a
 * looping thin-film palette, so every ripple shows up as a moving opal contour.
 * Lengths inside the shader are in pill half-heights. Output is premultiplied.
 */

export const MAX_CONTACTS = 6;
export const CONTACT_LIFE = 1.6; // seconds until a ring has faded out

const VERTEX_SHADER = /* glsl */ `
  attribute vec2 aCorner;
  varying vec2 vUv;

  void main() {
    vUv = vec2(aCorner.x, 1.0 - aCorner.y);
    gl_Position = vec4(aCorner * 2.0 - 1.0, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  #define MAX_CONTACTS ${MAX_CONTACTS}
  #define CONTACT_LIFE ${CONTACT_LIFE.toFixed(2)}

  uniform vec2 uSize;         // css px
  uniform float uDpr;
  uniform float uTime;
  uniform float uSeed;
  uniform float uTouchEnergy; // 0 clear glass, 1 fully awake
  uniform float uReveal;      // how far the bloom has spread from uOrigin
  uniform float uPulse;       // press flash, decays to 0
  uniform vec2 uOrigin;       // css px, first contact
  uniform vec2 uPointer;      // css px, follows on a spring
  uniform vec2 uVelocity;     // half-heights per second
  uniform vec4 uContacts[MAX_CONTACTS]; // xy css px, age in seconds, strength
  uniform float uTheme;

  varying vec2 vUv;

  const float WOBBLE_FREQUENCY = 0.46;
  const float WOBBLE_HEIGHT = 0.78;
  const float WOBBLE_SPEED = 0.30;
  const float DIMPLE_DEPTH = 0.64;
  const float RING_SPEED = 6.0;
  const float RING_FREQUENCY = 2.8;
  const float RING_TIGHTNESS = 0.9;
  const float RING_FADE = 2.4;
  const float RING_HEIGHT = 0.22;
  const float FILM_THICKNESS = 0.42;
  const float FILM_ANGLE_SHIFT = 1.40;
  const float FILM_RIPPLE_SHIFT = 0.80;

  vec3 hash3(vec3 p) {
    p = vec3(
      dot(p, vec3(127.1, 311.7, 74.7)),
      dot(p, vec3(269.5, 183.3, 246.1)),
      dot(p, vec3(113.5, 271.9, 124.6))
    );
    return fract(sin(p) * 43758.5453) * 2.0 - 1.0;
  }

  // Gradient noise, roughly -1..1
  float noise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = p - i;
    vec3 w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec2 o = vec2(0.0, 1.0);
    float n = mix(
      mix(
        mix(dot(hash3(i), f), dot(hash3(i + o.yxx), f - o.yxx), w.x),
        mix(dot(hash3(i + o.xyx), f - o.xyx), dot(hash3(i + o.yyx), f - o.yyx), w.x), w.y),
      mix(
        mix(dot(hash3(i + o.xxy), f - o.xxy), dot(hash3(i + o.yxy), f - o.yxy), w.x),
        mix(dot(hash3(i + o.xyy), f - o.xyy), dot(hash3(i + o.yyy), f - o.yyy), w.x), w.y),
      w.z);
    return n * 1.25;
  }

  vec2 halfSize() { return uSize * 0.5; }
  vec2 toUnits(vec2 px) { return (px - halfSize()) / halfSize().y; }

  // Distance to the silhouette, negative inside
  float capsule(vec2 p) {
    float straight = max(halfSize().x / halfSize().y - 1.0, 0.0);
    return length(vec2(max(abs(p.x) - straight, 0.0), p.y)) - 1.0;
  }

  // Rings only: the film also shifts colour with this
  float rings(vec2 p) {
    float sum = 0.0;
    for (int i = 0; i < MAX_CONTACTS; i++) {
      vec4 c = uContacts[i];
      if (c.w <= 0.0 || c.z >= CONTACT_LIFE) continue;
      float offset = length(p - toUnits(c.xy)) - c.z * RING_SPEED;
      float life = 1.0 - smoothstep(CONTACT_LIFE * 0.6, CONTACT_LIFE, c.z);
      sum += sin(offset * RING_FREQUENCY) * exp(-offset * offset * RING_TIGHTNESS)
        * exp(-c.z * RING_FADE) * c.w * life;
    }
    return sum * RING_HEIGHT;
  }

  float surface(vec2 p) {
    vec2 toPointer = p - toUnits(uPointer);
    float near = exp(-dot(toPointer, toPointer) * 1.1);
    // The liquid is dragged along behind a moving pointer
    vec2 q = p - uVelocity * near * 0.045 + toPointer * near * 0.35;
    float wobble = noise(vec3(q * WOBBLE_FREQUENCY, uTime * WOBBLE_SPEED + uSeed));
    wobble += 0.16 * noise(vec3(q * WOBBLE_FREQUENCY * 2.1 + 7.3, uTime * WOBBLE_SPEED * 1.3 + uSeed));
    float inset = clamp(-capsule(p), 0.0, 1.0);
    float dome = 0.42 * sqrt(1.0 - (1.0 - inset) * (1.0 - inset) * 0.94);
    return dome + wobble * WOBBLE_HEIGHT - near * DIMPLE_DEPTH + rings(p);
  }

  // Five pearls in a loop, so the bands never end in a cut
  vec3 film(float t) {
    float x = fract(t) * 5.0;
    vec3 ice = mix(vec3(0.745, 0.880, 0.985), vec3(0.150, 0.270, 0.440), uTheme);
    vec3 pearl = mix(vec3(0.985, 0.980, 1.000), vec3(0.235, 0.270, 0.390), uTheme);
    vec3 lilac = mix(vec3(0.895, 0.850, 0.985), vec3(0.255, 0.205, 0.430), uTheme);
    vec3 peri = mix(vec3(0.755, 0.785, 0.980), vec3(0.150, 0.180, 0.420), uTheme);
    vec3 rose = mix(vec3(0.980, 0.910, 0.955), vec3(0.320, 0.220, 0.350), uTheme);
    vec3 c = mix(ice, pearl, smoothstep(0.0, 1.0, x));
    c = mix(c, lilac, smoothstep(1.0, 2.0, x));
    c = mix(c, peri, smoothstep(2.0, 3.0, x));
    c = mix(c, rose, smoothstep(3.0, 4.0, x));
    return mix(c, ice, smoothstep(4.0, 5.0, x));
  }

  void main() {
    vec2 px = vUv * uSize;
    vec2 p = toUnits(px);
    float edge = capsule(p);
    float cover = clamp(0.5 - edge * halfSize().y * uDpr, 0.0, 1.0);
    if (cover <= 0.0 || uTouchEnergy <= 0.0) {
      gl_FragColor = vec4(0.0);
      return;
    }

    float e = 0.035;
    float h = surface(p);
    vec2 slope = vec2(surface(p + vec2(e, 0.0)) - h, surface(p + vec2(0.0, e)) - h) / e;
    vec3 n = normalize(vec3(-slope, 1.0));
    float facing = n.z;
    float ripple = rings(p);

    float thickness = noise(vec3(p * vec2(0.34, 0.5) + n.xy * 0.16, uTime * 0.16 + uSeed + 4.0));
    vec3 color = film(
      0.22 + thickness * FILM_THICKNESS + (1.0 - facing) * FILM_ANGLE_SHIFT + ripple * FILM_RIPPLE_SHIFT);

    // Milky body: keeps the film luminous behind the label
    vec3 body = mix(vec3(0.975, 0.980, 1.000), vec3(0.105, 0.135, 0.235), uTheme);
    color = mix(body, color, 0.88);

    // Wet highlights from a soft light up and to the left
    vec3 halfway = normalize(normalize(vec3(-0.4, -0.6, 0.7)) + vec3(0.0, 0.0, 1.0));
    float gloss = pow(max(dot(n, halfway), 0.0), 70.0);
    color += gloss * mix(0.16, 0.08, uTheme);

    vec2 toPointer = p - toUnits(uPointer);
    float glow = exp(-dot(toPointer, toPointer) * 0.8);
    color += (glow * 0.05 + uPulse * exp(-dot(toPointer, toPointer) * 0.35) * 0.12) * mix(1.0, 0.45, uTheme);
    color = min(color, vec3(1.0));

    // Bloom: spreads out from the first contact with a loose liquid edge
    vec2 fromOrigin = p - toUnits(uOrigin);
    float reach = halfSize().x / halfSize().y + abs(toUnits(uOrigin).x) + 1.0;
    float front = uReveal * (reach + 2.4);
    float dist = length(fromOrigin) + noise(vec3(p * 1.3, uSeed + uTime * 0.5)) * 0.8;
    float bloom = 1.0 - smoothstep(front - 1.6, front, dist);

    // Thin out towards the rim, so the glass bevel keeps its own catchlights
    float rim = smoothstep(0.0, 0.34, -edge);
    float alpha = mix(0.42, 0.82, rim) + (1.0 - facing) * 0.10;
    alpha = clamp(alpha, 0.0, 0.94) * bloom * uTouchEnergy * cover;
    gl_FragColor = vec4(color * alpha, alpha);
  }
`;

/** Draws into whatever viewport the caller has set. */
export function createIridescentTouchField(gl) {
  const compile = (type, src) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      console.error('Touch field shader compile error:', gl.getShaderInfoLog(shader));
    }
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
  gl.bindAttribLocation(program, 0, 'aCorner');
  gl.linkProgram(program);

  const loc = {};
  ['uSize', 'uDpr', 'uTime', 'uSeed', 'uTouchEnergy', 'uReveal', 'uPulse', 'uOrigin', 'uPointer', 'uVelocity',
    'uContacts', 'uTheme'].forEach((name) => {
    loc[name] = gl.getUniformLocation(program, name);
  });

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  const packed = new Float32Array(MAX_CONTACTS * 4);

  return {
    draw({ width, height, dpr, time, seed, energy, reveal, pulse, origin, pointer, velocity, contacts, theme }) {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      packed.fill(0);
      contacts.forEach((c, i) => packed.set([c.x, c.y, time - c.time, c.strength], i * 4));

      gl.uniform2f(loc.uSize, width, height);
      gl.uniform1f(loc.uDpr, dpr);
      gl.uniform1f(loc.uTime, time);
      gl.uniform1f(loc.uSeed, seed);
      gl.uniform1f(loc.uTouchEnergy, energy);
      gl.uniform1f(loc.uReveal, reveal);
      gl.uniform1f(loc.uPulse, pulse);
      gl.uniform2f(loc.uOrigin, origin.x, origin.y);
      gl.uniform2f(loc.uPointer, pointer.x, pointer.y);
      gl.uniform2f(loc.uVelocity, velocity.x, velocity.y);
      gl.uniform4fv(loc.uContacts, packed);
      gl.uniform1f(loc.uTheme, theme);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
