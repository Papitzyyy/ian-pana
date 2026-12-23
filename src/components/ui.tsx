import { useId, useRef, type ComponentType, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from 'react'
import type { JiggiconHandle, JiggiconProps } from 'jiggicons-react'
import { tastie } from 'tastie'
import { useDrop } from '../lib/drop'
import { useLens } from '../lib/lens'
import { jiggle } from '../lib/spring'

export type Jiggly = ComponentType<JiggiconProps & { ref?: Ref<JiggiconHandle> }>

// The Mono icons (MIT, shipbits.dev), redrawn in the colour of the text around them.
const files = import.meta.glob('../assets/mono/*.svg', { query: '?raw', import: 'default', eager: true }) as Record<string, string>
const mono = new Map(Object.entries(files).map(([path, svg]) => [
  path.split('/').pop()!.replace('.svg', ''),
  svg.replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '')
    .replace(/#505050/g, 'currentColor')
    .replace(/#A6A6A6/g, 'var(--mono-2)'),
]))

export function Mono({ name, size = 26 }: { name: string; size?: number }) {
  // The agent is drawn smaller than the others in its set.
  return <svg className="mono" width={size} height={size} viewBox={name === 'agents' ? '2.4 2.4 19.4 19.4' : '0 0 24 24'} fill="none" aria-hidden="true" dangerouslySetInnerHTML={{ __html: mono.get(name) ?? '' }} />
}

export const Arrow = () => (
  <svg className="arrow" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 11.5l7-7M5.8 4.5h5.7v5.7" /></svg>
)

type PressProps = {
  tone?: 'red' | 'clear'
  icon?: Jiggly
  mono?: string
  href?: string
  onClick?: () => void
  children: ReactNode
  label?: string
  disabled?: boolean
  className?: string
}

/** A glass button. The light on it follows the pointer, and it wobbles when it is let go. */
export function Press({ tone = 'clear', icon: Icon, mono: monoName, href, onClick, children, label, disabled, className = '' }: PressProps) {
  const element = useRef<HTMLElement>(null)
  const icon = useRef<JiggiconHandle>(null)
  useLens(element, { band: 15, strength: 40 })
  const outside = href?.startsWith('http')
  const shared = {
    className: `press press-${tone} ${className}`,
    'aria-label': label,
    onClick,
    onPointerEnter: () => icon.current?.play(),
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const box = event.currentTarget.getBoundingClientRect()
      event.currentTarget.style.setProperty('--mx', `${event.clientX - box.left}px`)
      event.currentTarget.style.setProperty('--my', `${event.clientY - box.top}px`)
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => { jiggle(event.currentTarget); icon.current?.play() },
  }
  const inside = <>
    {Icon && <Icon ref={icon} size={20} variant="solid" animate="none" />}
    {monoName && <Mono name={monoName} size={20} />}
    <span>{children}</span>
    {outside && <Arrow />}
  </>
  if (href) {
    return <a {...shared} ref={element as Ref<HTMLAnchorElement>} href={href} {...(outside ? { target: '_blank', rel: 'noreferrer' } : {})}>{inside}{outside && <span className="sr"> (opens in a new tab)</span>}</a>
  }
  return <button {...shared} ref={element as Ref<HTMLButtonElement>} type="button" disabled={disabled}>{inside}</button>
}

type SegmentedProps<T extends string> = {
  label: string
  options: Array<{ value: T; label: string }>
  value: T
  onChange: (value: T) => void
}

/** A row of choices with one drop of glass on the chosen one. */
export function Segmented<T extends string>({ label, options, value, onChange }: SegmentedProps<T>) {
  const bar = useRef<HTMLDivElement>(null), drop = useRef<HTMLSpanElement>(null), copy = useRef<HTMLSpanElement>(null)
  const active = Math.max(0, options.findIndex((option) => option.value === value))
  useDrop({ bar, drop, copy, active, onPick: (index) => onChange(options[index].value) })
  const keys = (event: KeyboardEvent) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
    if (!by) return
    event.preventDefault()
    const next = (active + by + options.length) % options.length
    onChange(options[next].value)
    bar.current?.querySelectorAll<HTMLElement>('[data-tab]')[next]?.focus()
  }
  return (
    <div className="seg" role="radiogroup" aria-label={label} ref={bar} onKeyDown={keys} data-dry>
      <div className="drop-base">
        {options.map((option, i) => (
          <button key={option.value} type="button" role="radio" aria-checked={i === active} tabIndex={i === active ? 0 : -1} data-tab onClick={() => onChange(option.value)}>{option.label}</button>
        ))}
      </div>
      <span className="drop" ref={drop} aria-hidden="true"><span className="drop-copy" ref={copy}>{options.map((option) => <span key={option.value}>{option.label}</span>)}</span></span>
    </div>
  )
}

export function Switch({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (checked: boolean) => void }) {
  const id = useId()
  return (
    <div className="switch-row">
      <span id={id}><b>{label}</b>{hint && <small>{hint}</small>}</span>
      <button type="button" role="switch" className="switch" aria-checked={checked} aria-labelledby={id} onClick={() => onChange(!checked)}><i /></button>
    </div>
  )
}

export async function copyText(text: string, title: string) {
  let done = false
  try {
    await navigator.clipboard.writeText(text)
    done = true
  } catch {
    const box = document.createElement('textarea')
    box.value = text
    box.style.cssText = 'position:fixed;opacity:0'
    document.body.append(box)
    box.select()
    done = document.execCommand('copy')
    box.remove()
  }
  if (done) tastie.success({ title, message: text })
  else tastie.error({ title: 'Could not copy', message: text })
}
