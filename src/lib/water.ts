// The water behind the page. A pool floor seen through a moving surface: the surface is a sum of
// small waves plus the ripples people make, and the bright net on the floor is where that surface
// focuses the light. Everything is worked out per pixel, so there is no picture to load.

export const MAX_RIPPLES = 10

/** Shared by the page-wide water and the glass name, so the glass bends the same water. */
export const WATER_GLSL = /* glsl */ `
uniform float uTime;
uniform float uDark;        // 0 light, 1 dark
uniform float uTile;        // size of a pool tile, css px
uniform vec2  uView;        // window size, css px
uniform vec2  uPointer;     // window px
uniform float uHush;        // window y where the calm water starts
uniform float uWake;        // window y where it gets lively again
uniform float uDrift;       // how far the pool floor has moved with the scroll, css px
uniform vec4  uQuiet;       // centre and half size (window px) of the words, where the water stays calm
uniform vec4  uRipple[${MAX_RIPPLES}]; // x, y (window px), age in seconds, strength
uniform int   uRipples;

const int WAVES = 10;
const vec4 WAVE[WAVES] = vec4[WAVES](
  // direction * wave number, height, phase
  vec4( 1.91,  0.62, .150, 0.0), vec4(-1.22,  1.74, .135, 1.7),
  vec4( 0.44, -2.58, .105, 4.1), vec4( 2.72, -1.38, .080, 2.2),
  vec4(-3.31, -0.86, .066, 5.3), vec4( 1.36,  3.60, .052, 0.9),
  vec4(-2.61,  3.38, .043, 3.6), vec4( 4.62,  1.71, .036, 1.1),
  vec4(-0.93, -5.31, .031, 2.9), vec4( 5.10, -3.42, .024, 4.7)
);

// Slope and curvature of the surface at q.
void surface(vec2 q, float t, out vec2 slope, out vec3 bend) {
  slope = vec2(0.); bend = vec3(0.);
  q += .16 * sin(q.yx * vec2(1.31, 1.07) + vec2(.11, -.09) * t);
  for (int i = 0; i < WAVES; i++) {
    vec2 k = WAVE[i].xy;
    float a = k.x * q.x + k.y * q.y + sqrt(length(k)) * .82 * t + WAVE[i].w;
    float s = sin(a) * WAVE[i].z, c = cos(a) * WAVE[i].z;
    slope += k * c;
    bend -= vec3(k.x * k.x, k.x * k.y, k.y * k.y) * s;
  }
}

// Rings spreading from every tap.
void rings(vec2 win, out vec2 slope, out vec3 bend) {
  slope = vec2(0.); bend = vec3(0.);
  for (int i = 0; i < ${MAX_RIPPLES}; i++) {
    if (i >= uRipples) break;
    vec4 r = uRipple[i];
    vec2 v = win - r.xy;
    float dist = max(length(v), .5), front = r.z * 330.;
    float x = (dist - front) / 46.;
    if (abs(x) > 3.2) continue;
    float env = exp(-x * x) * r.w * exp(-r.z * 1.35) * smoothstep(0., 60., dist);
    vec2 n = v / dist;
    float ph = x * 3.1;
    slope += n * env * cos(ph);
    bend -= vec3(n.x * n.x, n.x * n.y, n.y * n.y) * env * sin(ph) * 2.4;
  }
}

vec2 gBend; // how far the surface moved what we see of the floor, css px

// Colour of the water at a window position.
vec3 water(vec2 win) {
  float unit = uTile * .98;
  float hush = smoothstep(-160., 420., win.y - uHush) * (1. - smoothstep(-340., 260., win.y - uWake));
  vec2 words = max(abs(win - uQuiet.xy) - uQuiet.zw, 0.) / 150.;
  hush = max(hush, .82 * exp(-dot(words, words)) * step(1., uQuiet.z));
  vec2 p = vec2(win.x, win.y + uDrift);
  vec2 q = p / unit;

  vec2 ringSlope; vec3 ringBend;
  rings(win, ringSlope, ringBend);

  // Where the eye lands on the floor after the surface bends the view.
  vec2 slope; vec3 bend;
  surface(q, uTime, slope, bend);
  vec2 f = q + slope * .10 + ringSlope * .20;
  gBend = (f - q) * unit;

  // Light: walk back from the floor to the point of the surface it came through.
  const float D = .34;
  vec2 s = f;
  for (int i = 0; i < 2; i++) { surface(s, uTime, slope, bend); s = f + slope * D; }
  surface(s, uTime, slope, bend);
  bend += ringBend * 1.1;
  float det = (1. - D * bend.x) * (1. - D * bend.z) - D * D * bend.y * bend.y;
  float light = 1. / (.15 + (det > 0. ? det : -det * .22)); // where the net folds over itself it is brightest
  float net = pow(clamp(light * .16, 0., 1.), 1.35);
  float core = net * net * net;
  net *= mix(1., .34, hush);
  core *= 1. - hush;

  // Pool tiles.
  vec2 cell = abs(fract(f * unit / uTile) - .5);
  float grout = smoothstep(.5 - 2.2 / uTile, .5 - .4 / uTile, max(cell.x, cell.y)) * mix(1., .4, hush);

  float down = clamp(win.y / uView.y, 0., 1.), side = win.x / uView.x;
  float lamp = exp(-dot((win - uPointer) / 340., (win - uPointer) / 340.));

  vec3 day = mix(vec3(.690, .925, .935), vec3(.525, .842, .880), down * .75 + .25 * side);
  day = mix(day, vec3(.880, .968, .968), hush * .80);
  day += vec3(.44, .20, .17) * net * 1.25 + vec3(.25, .12, .10) * core;
  day = mix(day, vec3(.955, 1., 1.), grout * .50);
  day *= 1. - .10 * smoothstep(1.2, .3, light) * (1. - hush);
  day += .03 * lamp;

  vec3 night = mix(vec3(.018, .115, .143), vec3(.006, .046, .062), down * .8 + .2 * side);
  night = mix(night, vec3(.014, .070, .086), hush * .85);
  night += vec3(.050, .330, .355) * net * 1.35 + vec3(.34, .42, .40) * core;
  night += vec3(.018, .115, .130) * grout * .75;
  night += vec3(.020, .100, .105) * lamp;

  return mix(day, night, uDark);
}
`

const VERTEX = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0., 1.); }`

const FRAGMENT = `#version 300 es
precision highp float;
out vec4 colour;
uniform vec2 uRes;
${WATER_GLSL}
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
void main() {
  vec2 win = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes * uView;
  colour = vec4(water(win) + (grain(gl_FragCoord.xy) - .5) / 255., 1.);
}`

/** Everything the shaders need to know about this moment. One object feeds both canvases. */
export type Pool = {
  time: number
  dark: number
  tile: number
  width: number
  height: number
  pointerX: number
  pointerY: number
  hush: number
  wake: number
  drift: number
  quiet: [number, number, number, number]
  ripples: Array<{ x: number; y: number; start: number; strength: number }>
}

/** Builds a program. Where the browser allows it the driver works in the background, so the page stays quick. */
export async function compile(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()
  const shaders = ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, source]) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    return shader
  })
  gl.bindAttribLocation(program, 0, 'aPos')
  gl.linkProgram(program)
  const background = gl.getExtension('KHR_parallel_shader_compile')
  if (background) while (!gl.isContextLost() && !gl.getProgramParameter(program, background.COMPLETION_STATUS_KHR)) await new Promise((next) => setTimeout(next, 8))
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(shaders.map((shader) => gl.getShaderInfoLog(shader)).join('') || 'The shader did not link')
  const places = new Map<string, WebGLUniformLocation | null>()
  return {
    program,
    at: (name: string) => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name))
      return places.get(name)!
    },
  }
}

/** One triangle that covers the whole canvas. */
export function fullScreen(gl: WebGL2RenderingContext) {
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
}

const rippleData = new Float32Array(MAX_RIPPLES * 4)

export function feed(gl: WebGL2RenderingContext, at: (name: string) => WebGLUniformLocation, pool: Pool) {
  gl.uniform1f(at('uTime'), pool.time)
  gl.uniform1f(at('uDark'), pool.dark)
  gl.uniform1f(at('uTile'), pool.tile)
  gl.uniform2f(at('uView'), pool.width, pool.height)
  gl.uniform2f(at('uPointer'), pool.pointerX, pool.pointerY)
  gl.uniform1f(at('uHush'), pool.hush)
  gl.uniform1f(at('uWake'), pool.wake)
  gl.uniform1f(at('uDrift'), pool.drift)
  gl.uniform4f(at('uQuiet'), ...pool.quiet)
  pool.ripples.forEach((ripple, i) => rippleData.set([ripple.x, ripple.y, pool.time - ripple.start, ripple.strength], i * 4))
  gl.uniform4fv(at('uRipple[0]'), rippleData)
  gl.uniform1i(at('uRipples'), pool.ripples.length)
}

/** No graphics card: the processor would have to draw every frame itself. */
function drawnByProcessor(gl: WebGL2RenderingContext) {
  let name = String(gl.getParameter(gl.RENDERER))
  if (/^webkit/i.test(name)) {
    const info = gl.getExtension('WEBGL_debug_renderer_info')
    if (info) name = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  }
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)
}

export async function createWater(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false })
  if (!gl) return null
  const { program, at } = await compile(gl, VERTEX, FRAGMENT)
  fullScreen(gl)
  gl.useProgram(program)
  return {
    byProcessor: drawnByProcessor(gl),
    /** The water is soft, so it is drawn small and stretched. */
    resize(width: number, height: number, scale: number) {
      canvas.width = Math.max(2, Math.round(width * scale))
      canvas.height = Math.max(2, Math.round(height * scale))
      gl.viewport(0, 0, canvas.width, canvas.height)
    },
    draw(pool: Pool) {
      feed(gl, at, pool)
      gl.uniform2f(at('uRes'), canvas.width, canvas.height)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
