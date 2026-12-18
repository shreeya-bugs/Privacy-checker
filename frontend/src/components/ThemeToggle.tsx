import { useState, type MouseEvent } from 'react'
import { getTheme, toggleTheme, type Theme } from '../theme/theme'
import s from './ThemeToggle.module.css'

const SUN = <svg viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="4.2" fill="currentColor" /><g stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" /></g></svg>
const MOON = <svg viewBox="0 0 24 24" aria-hidden><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="currentColor" /></svg>

// The pill switch from the hero, reused everywhere. Click it and the other theme spreads out like ink.
export default function ThemeToggle({ big = false }: { big?: boolean }) {
  const [theme, setTheme] = useState<Theme>(getTheme)
  const dark = theme === 'dark'
  const click = (e: MouseEvent<HTMLButtonElement>) => {
    const knob = e.currentTarget.querySelector('span')!.getBoundingClientRect()
    toggleTheme({ x: knob.left + knob.width / 2, y: knob.top + knob.height / 2 }, setTheme)
  }
  return <button type="button" role="switch" aria-checked={dark} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
    title={dark ? 'Light mode' : 'Dark mode'} className={`plain ${s.toggle} ${big ? s.big : ''} ${dark ? s.on : ''}`} onClick={click}>
    <span className={s.knob}>{dark ? MOON : SUN}</span>
  </button>
}
