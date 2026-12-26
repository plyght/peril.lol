// Fire, engine, bomb, now. Three fires seen head-on in the same framing, each
// held for less time than the one before. public/blast.mp4 is the edit, solved
// and rendered in Baku; this adds the captions, the white and the burn.

export const FILM = "/blast.mp4";

const at = (frame: number) => frame / 24;

type Shot = { start: number; name: string; year?: number; ago?: number };

export const SHOTS: Shot[] = [
  { start: at(0), name: "Fire", ago: 1_000_000 },
  { start: at(30), name: "Engine", year: 1781 },
  { start: at(50), name: "Fire", ago: 1_000_000 },
  { start: at(55), name: "Engine", year: 1781 },
  { start: at(59), name: "" },
  { start: at(64), name: "Bomb", year: 1945 },
  { start: at(107), name: "Now" },
];
export const BLAST = at(64);
export const WHITEOUT = at(105);
export const FILM_END = at(109);
export const BURN = at(118);
export const END = at(140);

const vertex = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const fragment = `
precision highp float;
uniform sampler2D film;
uniform vec2 size;
uniform float flash, jolt, burn, clock;

float hash(vec3 p) {
  p = fract(p * vec3(.1031, .1030, .0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x),
        mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
        mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float fbm(vec3 p) {
  float v = 0., a = .5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = p * 2.07 + vec3(3.1, 1.7, 5.3);
    a *= .5;
  }
  return v;
}
vec3 fire(float t) {
  vec3 c = mix(vec3(.012, .004, .003), vec3(.34, .045, .01), smoothstep(0., .3, t));
  c = mix(c, vec3(1., .3, .035), smoothstep(.22, .55, t));
  c = mix(c, vec3(1., .72, .28), smoothstep(.5, .8, t));
  return mix(c, vec3(1., .97, .88), smoothstep(.76, 1.05, t));
}

void main() {
  vec2 frag = gl_FragCoord.xy / size;
  vec2 uv = (gl_FragCoord.xy * 2. - size) / min(size.y, size.x * 1.25);

  // Cover the screen, but on a phone keep the whole flywheel in view and let
  // the picture fall off into black above and below.
  float aspect = size.x / size.y, wide = 16. / 9.;
  float view = aspect > wide ? wide / aspect : max(1., .92 / aspect);
  vec2 q = (frag - .5) * view * vec2(aspect / wide, 1.) + .5;
  q += jolt * vec2(sin(clock * 91.), cos(clock * 77.));
  vec3 color = texture2D(film, q).rgb;
  float soft = .22 * smoothstep(1., 1.15, view);
  color *= smoothstep(-.001, soft, q.y) * smoothstep(1.001, 1. - soft, q.y);

  // Blown out first, then the exposure falls back through orange.
  color = color * (1. + 1.6 * flash) + vec3(1., .5, .2) * flash * .4;
  // Film spills an overexposed channel into the others instead of clipping it.
  vec3 over = max(color - .82, 0.);
  color = min(color, .82) + .18 * (1. - exp(-over * 3.)) + dot(over, vec3(.34)) * vec3(.05, .16, .42);
  color = mix(color, vec3(1., .985, .95), smoothstep(.5, .97, flash));
  color += (hash(vec3(gl_FragCoord.xy, clock * 61.)) - .5) * .07;

  // The last frame burns away like film, and the page is behind it.
  float alpha = 1.;
  if (burn > 0.) {
    float n = fbm(vec3(uv * 2.6, 2.)) * .75 + noise(vec3(uv * 13., 4.)) * .12;
    float edge = n + length(uv) * .2 - burn * 1.25 + .12;
    alpha = smoothstep(0., .02, edge);
    float ember = smoothstep(.2, .0, edge);
    color = mix(color, fire(.95 - ember * .75), smoothstep(.34, .1, edge));
  }
  gl_FragColor = vec4(clamp(color, 0., 1.) * alpha, alpha);
}`;

export function shotAt(time: number) {
  return SHOTS.findLast((shot) => shot.start <= time) ?? SHOTS[0];
}

export function agoAt(time: number, year: number) {
  const shot = shotAt(time);
  const ago = shot.ago ?? (shot.year ? year - shot.year : 0);
  return ago ? `${ago.toLocaleString("en-US")} years ago` : "";
}

export function flashAt(time: number) {
  if (time < BLAST) return 0;
  if (time >= WHITEOUT) return Math.min(1, (time - WHITEOUT) / 0.12);
  return Math.exp((BLAST - time) * 7);
}

export function createBlast(canvas: HTMLCanvasElement, film: HTMLVideoElement) {
  const gl = canvas.getContext("webgl", { antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "p");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([-1, -1, 3, -1, -1, 3]),
    gl.STATIC_DRAW,
  );
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const size = uniform("size");
  const flash = uniform("flash");
  const burn = uniform("burn");
  const jolt = uniform("jolt");
  const clock = uniform("clock");
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  for (const [name, value] of [
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
  ])
    gl.texParameteri(gl.TEXTURE_2D, name, value);

  return {
    draw(time: number) {
      if (time < FILM_END)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, film);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      gl.uniform1f(flash, flashAt(time));
      gl.uniform1f(
        jolt,
        time < BLAST ? 0 : 0.014 * Math.exp((BLAST - time) * 4),
      );
      gl.uniform1f(burn, Math.max(0, (time - BURN) / (END - BURN)));
      // Film runs at 24, so grain and shake step with it.
      gl.uniform1f(clock, Math.floor(time * 24) / 24);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
