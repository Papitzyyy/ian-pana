// The name, cast in red glass and laid on the water.
//
// The heading stays ordinary text in the page. This draws the same letters, in the same places, as
// one distance field: how far every point is from the nearest edge. A field can be thickened,
// thinned and merged with drops, and its slope is the shape of the glass, which is all the light
// needs to know.
import { WATER_GLSL, compile, feed, fullScreen, type Pool } from './water'

export const MAX_DROPS = 14

const VERTEX = `#version 300 es
in vec2 aPos;
void main() { gl_Position = vec4(aPos, 0., 1.); }`

// The letters as one field. Used twice: for the shadow on the pool floor and for the glass itself.
const FIELD = /* glsl */ `
uniform sampler2D uField;   // distance to the edge of the letters, css px, negative inside
uniform vec2  uSize;        // canvas, css px
uniform float uBevel;       // how far in from the edge the glass is still curving, css px
uniform float uThin;        // css px taken off every edge (the letters pour in from thin to full)
uniform float uMelt;        // how readily drops and letters run together, css px
uniform vec4  uTilde;       // centre and half size of the wave over the n
uniform float uWave;        // its height, css px
uniform vec3  uDrop[${MAX_DROPS}]; // x, y, radius
uniform int   uDrops;
uniform float uClear;       // 1 on phones: the same glass with less shadow and glare, so it reads when small

float melt(float a, float b) {
  float e = clamp(.5 + .5 * (b - a) / uMelt, 0., 1.);
  return mix(b, a, e) - uMelt * e * (1. - e);
}

float field(vec2 p, float time) {
  vec2 z = abs(p - uTilde.xy) / uTilde.zw;
  p.y += smoothstep(1.4, 1., max(z.x, z.y)) * uWave * sin((p.x - uTilde.x) / uTilde.z * 2.7 - time * 2.4);
  float d = texture(uField, p / uSize).r + uThin;
  for (int i = 0; i < ${MAX_DROPS}; i++) {
    if (i >= uDrops) break;
    d = melt(d, length(p - uDrop[i].xy) - uDrop[i].z);
  }
  return d;
}
`

// The water under the name. Its alpha holds how much of the light the name keeps from the floor.
const FLOOR = `#version 300 es
precision highp float;
out vec4 colour;
uniform vec2 uRes, uOrigin;
${WATER_GLSL}
${FIELD}
void main() {
  vec2 css = gl_FragCoord.xy / uRes * uSize;
  vec3 c = water(css + uOrigin);
  float d = field(css + gBend * 1.6 - vec2(.62, 1.30) * uBevel * (1. - .9 * uClear), uTime);
  float shade = smoothstep(uBevel * .75, -uBevel * .55, d) * (1. - .9 * uClear);
  colour = vec4(c, shade);
}`

const GLASS = `#version 300 es
precision highp float;
out vec4 colour;
uniform sampler2D uFloor;   // the water under the letters, with their shadow in alpha
uniform vec2  uRes;         // canvas, device px
uniform float uDark, uTime;
${FIELD}

float dome(float d) {
  float x = clamp(-d / uBevel, 0., 1.);
  return sqrt(x * (2. - x));
}

// Red light on the floor where the glass stands in the way of white light.
vec3 shaded(vec4 f) {
  vec3 kept = mix(vec3(1.0, .52, .56), vec3(2.2, .34, .42), uDark);
  vec3 extra = mix(vec3(.085, .0, .005), vec3(.150, .004, .016), uDark);
  return mix(f.rgb, f.rgb * kept + extra, f.a * mix(.66, .80, uDark));
}

vec3 through(vec2 p, vec2 bend) { return shaded(texture(uFloor, clamp((p + bend) / uSize, .002, .998))); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes * uSize;
  vec4 under = texture(uFloor, p / uSize);
  float d = field(p, uTime);
  vec4 floorPart = vec4(shaded(under), 1.) * smoothstep(0., .06, under.a);
  float edge = max(fwidth(d), 1e-4);
  float cover = clamp(.5 - d / edge, 0., 1.);
  if (cover <= 0.) { colour = floorPart; return; }

  // The shape of the glass here.
  const float E = 1.;
  float h = dome(d);
  vec2 grad = vec2(dome(field(p + vec2(E, 0.), uTime)) - dome(field(p - vec2(E, 0.), uTime)),
                   dome(field(p + vec2(0., E), uTime)) - dome(field(p - vec2(0., E), uTime))) * uBevel / (2. * E);
  float steep = length(grad);
  grad *= min(1., 3. / max(steep, 1e-3));
  vec3 n = normalize(vec3(-grad, 1.));
  vec2 lamp = normalize(vec2(-.62, -.78));             // where the light comes from

  // What shows through it, bent, with the colours pulled slightly apart.
  float deep = uBevel * (1.3 + 1.9 * h) * (1. - .7 * uClear);
  vec3 r = refract(vec3(0., 0., -1.), n, 1. / 1.42);
  vec3 g = refract(vec3(0., 0., -1.), n, 1. / 1.50);
  vec3 b = refract(vec3(0., 0., -1.), n, 1. / 1.60);
  vec3 seen = vec3(through(p, r.xy / -r.z * deep).r,
                   through(p, g.xy / -g.z * deep).g,
                   through(p, b.xy / -b.z * deep).b);

  // Red glass: the longer the way through, the redder.
  float way = (.42 + .95 * h) / max(-g.z, .45);
  vec3 glass = seen * exp(-vec3(.045, 1.66, 1.42) * way) * mix(1.06, 1.5, uDark);
  glass += mix(vec3(.115, .0, .006), vec3(.44, .016, .040), uDark) * mix(.55 + .45 * h, .50 + .50 * h, uDark);

  // Small letters keep one even red, so their shapes stay whole.
  vec3 solid = mix(vec3(.80, .030, .115), vec3(.95, .165, .255), uDark) * (.90 + .16 * h);
  glass = mix(glass, solid, .68 * uClear);

  // Light that entered at the lamp's side gathers on the far side, just inside the edge.
  float far = max(dot(n.xy, -lamp), 0.), near = max(dot(n.xy, lamp), 0.);
  glass += vec3(1., .36, .30) * pow(far, 1.6) * mix(.46, .62, uDark) * (1. - .35 * h) * (1. - .45 * uClear);
  glass *= 1. - .30 * near * near;

  // Reflections: the sky at grazing angles, one soft lamp, and its small echo.
  float fres = .02 + .62 * pow(1. - n.z, 3.6);
  glass = mix(glass, mix(vec3(.90, .985, 1.), vec3(.16, .40, .46), uDark), clamp(fres, 0., .5) * (1. - .65 * uClear));
  vec3 halfway = normalize(vec3(lamp * .80, 1.62));
  float gleam = dot(n, halfway);
  float spot = smoothstep(.926, .966, gleam) * .74 + smoothstep(.78, .97, gleam) * .16;
  vec3 back = normalize(vec3(-lamp * 1.25, 1.35));
  spot += smoothstep(.955, .985, dot(n, back)) * .20;
  spot *= 1. - .38 * uClear;
  glass += spot * mix(vec3(1., .985, .97), vec3(.98, .90, .90), uDark) * mix(1., .80, uDark);

  // The bright hairline along an edge that faces the lamp or its far side.
  float line = smoothstep(1.7, .2, abs(d + 1.));
  float facing = abs(dot(normalize(n.xy + 1e-4), lamp));
  glass += line * pow(facing, 3.) * .55 * (1. - .3 * uClear);
  // A deeper rim draws the outline against the pale water.
  glass *= 1. - .22 * uClear * smoothstep(2.2, .3, -d) * (1. - uDark);

  colour = mix(floorPart, vec4(min(glass, 1.), 1.), cover);
}`

/** Squared distance transform of one row or column (Felzenszwalb and Huttenlocher). */
function transform(f: Float64Array, d: Float64Array, v: Uint16Array, z: Float64Array, n: number) {
  let k = 0
  v[0] = 0
  z[0] = -1e20
  z[1] = 1e20
  for (let q = 1; q < n; q++) {
    let s = 0
    do {
      const r = v[k]
      s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2
    } while (s <= z[k] && --k > -1)
    k++
    v[k] = q
    z[k] = s
    z[k + 1] = 1e20
  }
  k = 0
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++
    const r = v[k]
    d[q] = f[r] + (q - r) * (q - r)
  }
}

function distances(grid: Float64Array, w: number, h: number) {
  const n = Math.max(w, h)
  const f = new Float64Array(n), d = new Float64Array(n), v = new Uint16Array(n), z = new Float64Array(n + 1)
  for (let x = 0; x < w; x++) {
    for (let y = 0; y < h; y++) f[y] = grid[y * w + x]
    transform(f, d, v, z, h)
    for (let y = 0; y < h; y++) grid[y * w + x] = d[y]
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) f[x] = grid[y * w + x]
    transform(f, d, v, z, w)
    for (let x = 0; x < w; x++) grid[y * w + x] = Math.sqrt(d[x])
  }
}

function soften(field: Float32Array, w: number, h: number, radius: number) {
  const out = new Float32Array(field.length)
  const size = radius * 2 + 1
  for (let pass = 0; pass < 2; pass++) {
    for (let y = 0; y < h; y++) {
      let sum = 0
      for (let x = -radius; x <= radius; x++) sum += field[y * w + Math.min(w - 1, Math.max(0, x))]
      for (let x = 0; x < w; x++) {
        out[y * w + x] = sum / size
        sum += field[y * w + Math.min(w - 1, x + radius + 1)] - field[y * w + Math.max(0, x - radius)]
      }
    }
    for (let x = 0; x < w; x++) {
      let sum = 0
      for (let y = -radius; y <= radius; y++) sum += out[Math.min(h - 1, Math.max(0, y)) * w + x]
      for (let y = 0; y < h; y++) {
        field[y * w + x] = sum / size
        sum += out[Math.min(h - 1, y + radius + 1) * w + x] - out[Math.max(0, y - radius) * w + x]
      }
    }
  }
}

export type Shape = {
  width: number
  height: number
  bevel: number
  fontSize: number
  /** Centre and half size of the ñ's wave, css px in the canvas. */
  tilde: [number, number, number, number]
  /** Points well inside the letters, where falling drops land. */
  seeds: Array<[number, number]>
  data: Float32Array
  texWidth: number
  texHeight: number
  clear: boolean
}

/** Reads the heading as it is laid out in the page and turns it into a distance field. */
export function castLetters(heading: HTMLElement, frame: DOMRect, clear = false): Shape | null {
  const style = getComputedStyle(heading)
  const fontSize = parseFloat(style.fontSize)
  // Phone screens pack two or three dots into each css px, so their field is drawn finer.
  const scale = Math.min(clear ? 2 : 1, 900 / frame.width)
  const w = Math.ceil(frame.width * scale), h = Math.ceil(frame.height * scale)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ink = canvas.getContext('2d', { willReadFrequently: true })
  if (!ink) return null
  ink.scale(scale, scale)
  ink.font = `${style.fontWeight} expanded ${fontSize}px ${style.fontFamily}`
  ink.textBaseline = 'alphabetic'
  ink.fillStyle = '#000'
  const ascent = ink.measureText('n').fontBoundingBoxAscent

  // Every letter is drawn where the page put it, so kerning and line breaks always agree.
  const letters: Array<{ char: string; x: number; y: number; width: number }> = []
  const walker = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const text = node.nodeValue ?? ''
    for (let i = 0; i < text.length; i++) {
      if (!text[i].trim()) continue
      range.setStart(node, i)
      range.setEnd(node, i + 1)
      const box = range.getBoundingClientRect()
      const middle = box.top + box.height / 2
      const size = ink.measureText('n')
      const content = size.fontBoundingBoxAscent + size.fontBoundingBoxDescent
      letters.push({ char: text[i], x: box.left - frame.left, y: middle - content / 2 + ascent - frame.top, width: box.width })
    }
  }
  if (!letters.length) return null

  // Safari on iPhone can ignore `expanded` on a canvas and draw narrow letters, which leaves gaps.
  // So each letter is widened to the room the page gave it.
  const spacing = parseFloat(style.letterSpacing) || 0
  const room = letters.reduce((sum, letter) => sum + letter.width - spacing, 0)
  const wide = room / letters.reduce((sum, letter) => sum + ink.measureText(letter.char).width, 0)
  const write = (letter: { char: string; x: number; y: number }) => {
    ink.save()
    ink.translate(letter.x, letter.y)
    ink.scale(wide, 1)
    ink.fillText(letter.char, 0, 0)
    ink.restore()
  }

  const alpha = (draw: () => void) => {
    ink.clearRect(0, 0, frame.width, frame.height)
    draw()
    return ink.getImageData(0, 0, w, h).data
  }
  // The wave over the n: everything above the first empty row of the ñ.
  let tilde: Shape['tilde'] = [-1e4, -1e4, 1, 1]
  const enye = letters.find((letter) => letter.char === 'ñ')
  if (enye) {
    const pixels = alpha(() => write(enye))
    let left = w, right = 0, top = h, bottom = 0
    for (let y = 0; y < h; y++) {
      let empty = true
      for (let x = 0; x < w; x++) {
        if (pixels[(y * w + x) * 4 + 3] < 128) continue
        empty = false
        left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y)
      }
      if (empty && right > left) break
    }
    if (right > left) tilde = [(left + right) / 2 / scale, (top + bottom) / 2 / scale, (right - left) / 2 / scale, (bottom - top) / 2 / scale]
  }

  const pixels = alpha(() => letters.forEach(write))
  const FAR = 1e20
  const outer = new Float64Array(w * h), inner = new Float64Array(w * h)
  for (let i = 0; i < w * h; i++) {
    const a = pixels[i * 4 + 3] / 255
    const off = 0.5 - a
    outer[i] = a === 1 ? 0 : a === 0 ? FAR : Math.max(0, off) ** 2
    inner[i] = a === 1 ? FAR : a === 0 ? 0 : Math.max(0, -off) ** 2
  }
  distances(outer, w, h)
  distances(inner, w, h)

  const bevel = fontSize * (clear ? 0.085 : 0.105)
  const data = new Float32Array(w * h)
  const seeds: Shape['seeds'] = []
  let state = 7
  const random = () => ((state = (state * 16807) % 2147483647) / 2147483647)
  for (let i = 0; i < data.length; i++) {
    const distance = (outer[i] - inner[i]) / scale
    data[i] = Math.max(-bevel * 1.05, distance)
    if (distance < -bevel * 0.72 && random() < 0.004) seeds.push([(i % w) / scale, Math.floor(i / w) / scale])
  }
  // Rounds the ridge down the middle of each stroke, and the corners with it: glass has no creases.
  soften(data, w, h, Math.max(1, Math.round(bevel * scale * 0.16)))
  return { width: frame.width, height: frame.height, bevel, fontSize, tilde, seeds, data, texWidth: w, texHeight: h, clear }
}

export type Look = {
  thin: number
  wave: number
  melt: number
  drops: Array<[number, number, number]>
}

export async function createLetters(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false })
  if (!gl) return null
  const [floor, glass] = await Promise.all([compile(gl, VERTEX, FLOOR), compile(gl, VERTEX, GLASS)])
  fullScreen(gl)

  const makeTexture = () => {
    const texture = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, texture)
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, key, value)
    return texture
  }
  const fieldTexture = makeTexture(), floorTexture = makeTexture()
  const buffer = gl.createFramebuffer()
  let shape: Shape | null = null
  let floorWidth = 0, floorHeight = 0
  const dropData = new Float32Array(MAX_DROPS * 3)

  const form = (at: (name: string) => WebGLUniformLocation, from: Shape, look: Look) => {
    gl.activeTexture(gl.TEXTURE0)
    gl.bindTexture(gl.TEXTURE_2D, fieldTexture)
    gl.uniform1i(at('uField'), 0)
    gl.uniform2f(at('uSize'), from.width, from.height)
    gl.uniform1f(at('uBevel'), from.bevel)
    gl.uniform1f(at('uClear'), from.clear ? 1 : 0)
    gl.uniform1f(at('uThin'), look.thin)
    gl.uniform1f(at('uMelt'), Math.max(1, look.melt))
    gl.uniform4f(at('uTilde'), ...from.tilde)
    gl.uniform1f(at('uWave'), look.wave)
    const drops = look.drops.slice(0, MAX_DROPS)
    drops.forEach((drop, i) => dropData.set(drop, i * 3))
    gl.uniform3fv(at('uDrop[0]'), dropData)
    gl.uniform1i(at('uDrops'), drops.length)
  }

  return {
    setShape(next: Shape, density: number) {
      shape = next
      canvas.width = Math.round(next.width * density)
      canvas.height = Math.round(next.height * density)
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, fieldTexture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, next.texWidth, next.texHeight, 0, gl.RED, gl.FLOAT, next.data)
      floorWidth = Math.round(next.width * 0.6)
      floorHeight = Math.round(next.height * 0.6)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, floorTexture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, floorWidth, floorHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, floorTexture, 0)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    },
    /** `left` and `top` say where the canvas is in the window right now. */
    draw(pool: Pool, look: Look, left: number, top: number) {
      if (!shape) return
      gl.disable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
      gl.viewport(0, 0, floorWidth, floorHeight)
      gl.useProgram(floor.program)
      feed(gl, floor.at, pool)
      gl.uniform2f(floor.at('uRes'), floorWidth, floorHeight)
      gl.uniform2f(floor.at('uOrigin'), left, top)
      form(floor.at, shape, look)
      gl.drawArrays(gl.TRIANGLES, 0, 3)

      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.useProgram(glass.program)
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, floorTexture)
      gl.uniform1i(glass.at('uFloor'), 1)
      gl.uniform2f(glass.at('uRes'), canvas.width, canvas.height)
      gl.uniform1f(glass.at('uDark'), pool.dark)
      gl.uniform1f(glass.at('uTime'), pool.time)
      form(glass.at, shape, look)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
