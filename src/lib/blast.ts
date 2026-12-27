// Stillness, then six blasts cut behind one pinned mark, then the page. The
// face is drawn live so its lines and grain stay sharp. public/blast.mp4 holds
// black for as long as the face is up, so one film keeps time for all of it.

export const FILM = "/blast.mp4";
export const FACE = "/blast-face.webp";
export const GRAIN = "/blast-grain.png";
export const LINE = "death is the real engine";

const at = (frame: number) => frame / 24;

/** The face goes, and the line hangs on black. */
export const DARK = at(42);
export const BLAST = at(44);
export const WHITEOUT = at(95);
/** The page takes over while the mark flies to its place in it. */
export const LAND = at(99);
export const END = at(115);

// Each push in snaps, then creeps.
const PUSHES = [
  { start: 0, zoom: 1.5 },
  { start: 16, zoom: 1.85 },
  { start: 31, zoom: 2.35 },
];
const SNAP = [10, 5, 1.5];

const clamp = (value: number) => Math.min(1, Math.max(0, value));

function fade(value: number) {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
}

export function faceAt(time: number) {
  // The nudge keeps a time that sits exactly on a frame from rounding down.
  const frame = Math.floor(time * 24 + 1e-4);
  const push = PUSHES.findLastIndex(({ start }) => start <= frame);
  const { start, zoom } = PUSHES[push];
  const since = frame - start;
  return {
    push,
    zoom: zoom * (1 + since * 0.0012),
    blur: push ? (SNAP[since] ?? 0) : 0,
    light: fade(time / at(9)),
    heat: clamp((frame - 12) / 28) ** 2,
  };
}

export function lineAt(time: number) {
  return time < BLAST ? fade((time * 24 - 4) / 6) : 0;
}

/** How far the mark has flown from the centre to its place in the page. */
export function flightAt(time: number) {
  return 1 - (1 - clamp((time - LAND) / (END - LAND))) ** 4;
}

type Bounds = Pick<DOMRect, "x" | "y" | "width" | "height">;

export function markAt(time: number, from: Bounds, to: Bounds, width: number) {
  const flown = flightAt(time);
  const mix = (start: number, end: number) => start + (end - start) * flown;
  return {
    x: mix(from.x, to.x + (to.width - width) / 2),
    y: mix(from.y, to.y + (to.height - width) / 2),
    size: mix(from.width, width),
  };
}

const vertex = `attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }`;

const fragment = `
precision highp float;
uniform sampler2D film, face, grain;
uniform vec2 size;
uniform float scene, push, zoom, blur, light, heat, dot, paper;

const vec2 STAGE = vec2(1280., 720.);

vec4 drawing() {
  // The stage is 1280 by 720. A narrow screen crops its sides, not the eyes.
  float unit = min(size.y / STAGE.y, size.x / 700.);
  vec2 frag = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 at = (frag - size * .5) / unit + STAGE * .5;
  if (at.y < 0. || at.y > STAGE.y) return vec4(0.);
  vec2 origin = vec2(640. - 922. * zoom, min(0., 280. - 255. * zoom));

  float ink = 0.;
  for (int i = 0; i < 16; i++) {
    float a = float(i) * 2.39996;
    vec2 off = vec2(cos(a), sin(a)) * sqrt(float(i) / 16.) * blur * 1.6;
    vec2 uv = (at + off - origin) / zoom / vec2(1500., 500.);
    vec2 inside = step(vec2(0.), uv) * step(uv, vec2(1.));
    ink += texture2D(face, vec2(uv.x, 1. - uv.y)).r * inside.x * inside.y;
  }
  ink /= 16.;

  // Shadow is stippled like ink, so it thickens into the black of the drawing.
  float d = length((at - vec2(690., 40. + 20. * push)) / vec2(1.25, 1.));
  float lit = 1. - smoothstep(250. + 60. * heat, 520. + 100. * heat, d);
  lit *= 1. - smoothstep(410., 535., at.y);
  // Where the screen is taller than the stage, its top edge falls off too.
  lit *= smoothstep(0., 130., at.y);
  lit *= light;
  float n = texture2D(grain, (frag / dot + push * vec2(47., 83.)) / 128.).r;
  float tone = smoothstep(-.1, .1, lit * 1.2 - .1 - n);
  vec3 cool = mix(vec3(.69, .706, .745), vec3(.18, .20, .24), paper);
  vec3 hot = mix(vec3(1., .588, .259), vec3(.72, .25, .06), paper);
  float coverage = mix(ink, 1. - ink, paper);
  return coverage * tone * vec4(mix(cool, hot, heat), 1.);
}

vec3 footage() {
  // Cover the screen, but on a phone keep most of the blast in view, as
  // a strip of film with clean edges.
  float aspect = size.x / size.y, wide = STAGE.x / STAGE.y;
  float view = aspect > wide ? wide / aspect : max(1., .8 / aspect);
  vec2 q = (gl_FragCoord.xy / size - .5) * view * vec2(aspect / wide, 1.) + .5;
  return texture2D(film, q).rgb * step(0., q.y) * step(q.y, 1.);
}

void main() {
  gl_FragColor = scene < .5 ? drawing() : scene < 1.5 ? vec4(0.) :
    scene < 2.5 ? vec4(footage(), 1.) : vec4(1.);
}`;

export function createBlast(
  canvas: HTMLCanvasElement,
  film: HTMLVideoElement,
  face: HTMLImageElement,
  grain: HTMLImageElement,
) {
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

  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  // The film goes last, so its texture stays bound for each new frame.
  for (const [unit, name, image, wrap] of [
    [2, "grain", grain, gl.REPEAT],
    [1, "face", face, gl.CLAMP_TO_EDGE],
    [0, "film", null, gl.CLAMP_TO_EDGE],
  ] as const) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (image)
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.LUMINANCE,
        gl.LUMINANCE,
        gl.UNSIGNED_BYTE,
        image,
      );
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
  }

  const size = gl.getUniformLocation(program, "size");
  const lightTheme = matchMedia("(prefers-color-scheme: light)");
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  const set = (name: string, value: number) => {
    if (!uniforms.has(name))
      uniforms.set(name, gl.getUniformLocation(program, name));
    gl.uniform1f(uniforms.get(name) ?? null, value);
  };

  return {
    draw(time: number, density: number) {
      const scene = [DARK, BLAST, WHITEOUT].filter((cut) => time >= cut).length;
      if (scene === 2)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, film);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(size, canvas.width, canvas.height);
      set("scene", scene);
      set("paper", Number(lightTheme.matches));
      for (const [name, value] of Object.entries(faceAt(time)))
        set(name, value);
      // Dots keep their size on screen however dense its pixels are.
      set("dot", Math.max(1, density * 0.7));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    destroy() {
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
