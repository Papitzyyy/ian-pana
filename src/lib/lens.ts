// Real refraction for the small floating controls. Chromium can bend what is behind an element with
// an SVG displacement map; other browsers keep the frosted glass from the stylesheet.
import { useEffect, type RefObject } from 'react'

let count = 0
let defs: SVGDefsElement | null = null
const NS = 'http://www.w3.org/2000/svg'

function canBend() {
  const chromium = 'chrome' in window || /Chrome\//.test(navigator.userAgent)
  return chromium && !matchMedia('(prefers-reduced-transparency: reduce)').matches
}

/** Red and green say how far to look sideways and up or down: not at all in the middle, most at the rim. */
function drawMap(width: number, height: number, radius: number, band: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ink = canvas.getContext('2d')!
  const image = ink.createImageData(width, height)
  const r = Math.min(radius, width / 2, height / 2)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const px = x + 0.5 - width / 2, py = y + 0.5 - height / 2
      const qx = Math.abs(px) - (width / 2 - r), qy = Math.abs(py) - (height / 2 - r)
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0)
      const reach = Math.hypot(ox, oy)
      const edge = reach + Math.min(Math.max(qx, qy), 0) - r
      let nx = 0, ny = 0
      if (qx > 0 && qy > 0) { nx = (ox / reach) * Math.sign(px); ny = (oy / reach) * Math.sign(py) }
      else if (qx > qy) nx = Math.sign(px)
      else ny = Math.sign(py)
      const t = Math.min(1, Math.max(0, 1 + edge / band))
      const bend = 1 - Math.sqrt(1 - t * t)
      const i = (y * width + x) * 4
      image.data[i] = 128 - nx * bend * 127
      image.data[i + 1] = 128 - ny * bend * 127
      image.data[i + 2] = 128
      image.data[i + 3] = 255
    }
  }
  ink.putImageData(image, 0, 0)
  return canvas.toDataURL()
}

export function useLens(ref: RefObject<HTMLElement | null>, { band = 18, strength = 46 } = {}) {
  useEffect(() => {
    const element = ref.current
    if (!element || !canBend()) return
    if (!defs) {
      const svg = document.createElementNS(NS, 'svg')
      svg.setAttribute('aria-hidden', 'true')
      svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'
      defs = document.createElementNS(NS, 'defs')
      svg.append(defs)
      document.body.append(svg)
    }
    const id = `lens-${++count}`
    const filter = document.createElementNS(NS, 'filter')
    filter.id = id
    for (const [name, value] of [['filterUnits', 'userSpaceOnUse'], ['primitiveUnits', 'userSpaceOnUse'], ['color-interpolation-filters', 'sRGB'], ['x', '0'], ['y', '0']]) filter.setAttribute(name, value)
    const image = document.createElementNS(NS, 'feImage')
    image.setAttribute('result', 'map')
    image.setAttribute('preserveAspectRatio', 'none')
    const bend = document.createElementNS(NS, 'feDisplacementMap')
    for (const [name, value] of [['in', 'SourceGraphic'], ['in2', 'map'], ['xChannelSelector', 'R'], ['yChannelSelector', 'G'], ['scale', String(strength)]]) bend.setAttribute(name, value)
    filter.append(image, bend)
    defs.append(filter)

    let size = ''
    const fit = () => {
      const width = Math.round(element.offsetWidth), height = Math.round(element.offsetHeight)
      if (!width || !height || size === `${width}x${height}`) return
      size = `${width}x${height}`
      const radius = parseFloat(getComputedStyle(element).borderTopLeftRadius) || height / 2
      image.setAttribute('href', drawMap(width, height, radius, band))
      for (const node of [filter, image]) { node.setAttribute('width', String(width)); node.setAttribute('height', String(height)) }
      element.style.setProperty('--lens', `url(#${id})`)
      element.dataset.lens = 'on'
    }
    fit()
    const observer = new ResizeObserver(fit)
    observer.observe(element)
    return () => {
      observer.disconnect()
      filter.remove()
      element.style.removeProperty('--lens')
      delete element.dataset.lens
    }
  }, [ref, band, strength])
}
