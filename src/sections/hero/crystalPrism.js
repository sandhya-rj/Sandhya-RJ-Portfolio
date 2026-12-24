/**
 * Light splitting through cut crystal, for one press of a glass pill.
 *
 * A thin slanted beam leaves the pressed point and crosses the glass while a glint runs
 * around the bevel. Both have a white core with narrow dispersion fringes:
 *   amber-rose, white, ice blue, violet
 * Only light is written, so everything the beam does not touch stays fully transparent.
 * Lengths inside the shader are in pill half-heights unless marked px. Output is premultiplied.
 */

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

  uniform vec2 uSize;     // css px
  uniform float uDpr;
  uniform vec2 uOrigin;   // css px, where the glass was pressed
  uniform float uTravel;  // 0..1, how far the light has crossed the pill
  uniform float uSweep;   // beam strength
  uniform float uRim;     // bevel glint strength
  uniform float uTheme;

  varying vec2 vUv;

  const vec3 ROSE = vec3(1.00, 0.66, 0.56);
  const vec3 WHITE = vec3(1.0);
  const vec3 ICE = vec3(0.50, 0.84, 1.00);
  const vec3 VIOLET = vec3(0.68, 0.54, 1.00);
  const vec2 SLANT = vec2(0.906, -0.423); // beam normal, 25 degrees off vertical

  float line(float d, float width) {
    d /= width;
    return exp(-d * d);
  }

  // rgb: weighted light, a: total weight. Positive s is ahead of the beam.
  vec4 beam(float s, float spread) {
    vec4 light = vec4(WHITE, 1.0) * line(s, 0.075);
    light += vec4(ROSE, 1.0) * line(s + 0.17 * spread, 0.075 * spread) * 0.62;
    light += vec4(ICE, 1.0) * line(s - 0.16 * spread, 0.070 * spread) * 0.58;
    light += vec4(VIOLET, 1.0) * line(s - 0.30 * spread, 0.075 * spread) * 0.50;
    // A second facet, hair-thin, following behind
    light += vec4(WHITE, 1.0) * line(s + 0.62 * spread, 0.035) * 0.42;
    return light;
  }

  void main() {
    vec2 halfPx = uSize * 0.5;
    float unit = halfPx.y;
    vec2 p = (vUv * uSize - halfPx) / unit;
    vec2 o = (uOrigin - halfPx) / unit;

    float straight = max(halfPx.x / unit - 1.0, 0.0);
    float inset = 1.0 - length(vec2(max(abs(p.x) - straight, 0.0), p.y));
    float insetPx = inset * unit;
    float cover = clamp(insetPx * uDpr + 0.5, 0.0, 1.0);
    if (cover <= 0.0) {
      gl_FragColor = vec4(0.0);
      return;
    }

    // The main beam heads for the far end, a weaker internal reflection for the near one
    float heading = o.x > 0.0 ? -1.0 : 1.0;
    float reach = straight + 1.0 + abs(o.x) + 0.9;
    float nearReach = straight + 1.0 - abs(o.x) + 0.9;
    float across = dot(p - o, SLANT) * heading;
    // Thick glass at the bevel kinks the light, never the backdrop
    float bevel = 1.0 - smoothstep(0.0, 0.36, inset);
    float kink = bevel * bevel * 0.34;
    float spread = 1.0 + 0.45 * uTravel;
    vec4 light = beam(across + kink - uTravel * reach, spread) * uSweep;
    light += beam(-across + kink - uTravel * nearReach, spread) * uSweep * 0.38;

    // Type sits in the middle band: at night the beam turns to smoke-dark light there, so even
    // over a bright shaft it never drops light ink below 8:1
    float band = uTheme * (1.0 - smoothstep(8.5, 12.5, abs(p.y) * unit));
    light *= mix(1.0, 0.80, uTheme);
    light.rgb *= mix(1.0, 0.30, band);

    // Rim glint: brightest at the press, with a crest running around the curve
    float away = length(p - o);
    float crest = line(away - uTravel * reach, 0.95);
    float glow = exp(-away * away * 0.30) * (1.0 - uTravel * 0.55);
    float rim = uRim * min(crest + glow, 1.0);
    vec4 glint = vec4(ROSE, 1.0) * line(insetPx - 0.5, 0.65) * 0.75;
    glint += vec4(WHITE, 1.0) * line(insetPx - 1.35, 0.60);
    glint += vec4(ICE, 1.0) * line(insetPx - 2.2, 0.60) * 0.65;
    glint += vec4(VIOLET, 1.0) * line(insetPx - 3.0, 0.65) * 0.50;
    light += glint * rim;

    float alpha = min(light.a, 0.96);
    gl_FragColor = vec4(light.rgb / max(light.a, 1e-4) * alpha, alpha) * cover;
  }
`;

/** Draws into whatever viewport the caller has set. */
export function createCrystalPrism(gl) {
  const compile = (type, src) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      console.error('Prism shader compile error:', gl.getShaderInfoLog(shader));
    }
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
  gl.bindAttribLocation(program, 0, 'aCorner');
  gl.linkProgram(program);

  const loc = {};
  ['uSize', 'uDpr', 'uOrigin', 'uTravel', 'uSweep', 'uRim', 'uTheme'].forEach((name) => {
    loc[name] = gl.getUniformLocation(program, name);
  });

  const quad = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);

  return {
    draw({ width, height, dpr, origin, travel, sweep, rim, theme }) {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

      gl.uniform2f(loc.uSize, width, height);
      gl.uniform1f(loc.uDpr, dpr);
      gl.uniform2f(loc.uOrigin, origin.x, origin.y);
      gl.uniform1f(loc.uTravel, travel);
      gl.uniform1f(loc.uSweep, sweep);
      gl.uniform1f(loc.uRim, rim);
      gl.uniform1f(loc.uTheme, theme);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
