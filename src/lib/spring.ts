/** A damped spring, stepped in small slices so it moves the same on 60 and 120 Hz screens. */
export class Spring {
  value: number
  target: number
  velocity = 0
  constructor(value: number, public stiffness = 340, public damping = 25) {
    this.value = value
    this.target = value
  }
  step(seconds: number) {
    const slices = Math.max(1, Math.ceil(seconds / 0.004))
    const dt = seconds / slices
    for (let i = 0; i < slices; i++) {
      this.velocity += ((this.target - this.value) * this.stiffness - this.velocity * this.damping) * dt
      this.value += this.velocity * dt
    }
    return this.value
  }
  jump(value: number) {
    this.value = this.target = value
    this.velocity = 0
  }
  resting(near = 0.05) {
    return Math.abs(this.velocity) < near * 4 && Math.abs(this.target - this.value) < near
  }
}

export const reducedMotion = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** The small wobble everything on this page gives when it is let go. */
export function jiggle(element: Element | null | undefined, amount = 1) {
  if (!element || reducedMotion()) return
  const s = (x: number, y: number) => `${1 + x * amount} ${1 + y * amount}`
  element.animate(
    [{ scale: s(-0.05, -0.05) }, { scale: s(0.055, -0.03), offset: 0.22 }, { scale: s(-0.024, 0.03), offset: 0.45 }, { scale: s(0.012, -0.009), offset: 0.68 }, { scale: '1 1' }],
    { duration: 560, easing: 'ease-out' },
  )
}
