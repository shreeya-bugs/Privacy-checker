export type Theme = 'light' | 'dark'
const KEY = 'pec_theme'
export const getTheme = (): Theme => (document.documentElement.dataset.theme as Theme) || 'light'
const apply = (t: Theme) => { document.documentElement.dataset.theme = t; localStorage.setItem(KEY, t) }

// "Ink" theme switch: the new theme spreads out from the toggle like a drop of ink.
// Uses the View Transitions API; browsers without it (or with reduced motion) switch instantly.
export function toggleTheme(origin?: { x: number; y: number }, onDone?: (t: Theme) => void) {
  const next: Theme = getTheme() === 'dark' ? 'light' : 'dark'
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } }
  if (!doc.startViewTransition || reduce) { apply(next); onDone?.(next); return }
  const x = origin?.x ?? innerWidth / 2, y = origin?.y ?? 0
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  const vt = doc.startViewTransition(() => { apply(next); onDone?.(next) })
  vt.ready.then(() => {
    document.documentElement.animate(
      // A slightly wobbly ink edge: overshoot then settle.
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r * 0.18}px at ${x}px ${y}px)`, `circle(${r * 1.04}px at ${x}px ${y}px)`] },
      { duration: 700, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' },
    )
  }).catch(() => {})
}
