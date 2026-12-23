import { useHome } from '../lib/page'

/** Back to the list of projects on the home page. */
export function Back() {
  return (
    <a className="back" href={`${useHome()}#work`}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" /></svg>
      All work
    </a>
  )
}
