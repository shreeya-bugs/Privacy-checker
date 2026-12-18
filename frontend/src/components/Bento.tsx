import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import s from './Bento.module.css'

// Bento grid: tiles show a preview; clicking one blurs the rest and pops it open in front.
// Esc, the close button or a click outside closes it, and focus goes back to the tile.

type Open = { id: string; from: DOMRect } | null
interface Ctx { open: Open; show: (id: string, el: HTMLElement) => void; close: () => void }
const BentoCtx = createContext<Ctx | null>(null)
// Lets content inside an open tile close it (e.g. after "Add to scan").
export const useBentoClose = () => useContext(BentoCtx)?.close ?? (() => {})

export function Bento({ children, className = '' }: { children: ReactNode; className?: string }) {
  const [open, setOpen] = useState<Open>(null)
  const show = useCallback((id: string, el: HTMLElement) => setOpen({ id, from: el.getBoundingClientRect() }), [])
  const close = useCallback(() => setOpen(null), [])
  useEffect(() => {
    if (!open) return
    const k = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') close() }
    document.addEventListener('keydown', k); document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', k); document.body.style.overflow = '' }
  }, [open, close])
  return <BentoCtx.Provider value={{ open, show, close }}>
    <div className={`${s.grid} ${open ? s.dim : ''} ${className}`}>{children}</div>
  </BentoCtx.Provider>
}

interface TileProps {
  id: string; title: string; label?: string; size?: 'wide' | 'tall' | 'big' | 'full'
  children: ReactNode; expanded?: ReactNode; active?: boolean; footer?: ReactNode
}
export function BentoTile({ id, title, label, size, children, expanded, active, footer }: TileProps) {
  const ctx = useContext(BentoCtx)!
  const ref = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const isOpen = ctx.open?.id === id
  const wasOpen = useRef(false)
  useEffect(() => { if (wasOpen.current && !isOpen) btn.current?.focus({ preventScroll: true }); wasOpen.current = isOpen }, [isOpen])
  const openIt = () => ref.current && ctx.show(id, ref.current)
  // Cursor spotlight + slight 3D tilt (switched off for reduced motion in CSS).
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget, r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    el.style.setProperty('--mx', `${x * 100}%`); el.style.setProperty('--my', `${y * 100}%`)
    el.style.setProperty('--rx', `${(0.5 - y) * 4}deg`); el.style.setProperty('--ry', `${(x - 0.5) * 5}deg`)
  }
  const leave = (e: PointerEvent<HTMLDivElement>) => { e.currentTarget.style.setProperty('--rx', '0deg'); e.currentTarget.style.setProperty('--ry', '0deg') }
  return <>
    {/* The whole tile is clickable with a mouse; keyboard and screen-reader users use the expand button in its header. */}
    <div ref={ref} onClick={e => { if (!(e.target as HTMLElement).closest('a,button,input,select,textarea,summary')) openIt() }} onPointerMove={move} onPointerLeave={leave}
      className={`${s.tile} ${size ? s[size] : ''} ${active ? s.active : ''} ${isOpen ? s.source : ''}`}>
      <div className={s.head}>{label && <span className={s.label}>{label}</span>}<h3>{title}</h3><button ref={btn} type="button" className={`plain ${s.open}`} aria-haspopup="dialog" aria-expanded={isOpen} aria-label={`Open ${title}`} onClick={openIt}>⤢</button></div>
      <div className={s.body}>{children}</div>
      {footer && <div className={s.foot}>{footer}</div>}
    </div>
    {isOpen && <Dialog title={title} label={label} from={ctx.open!.from} onClose={ctx.close}>{expanded ?? children}</Dialog>}
  </>
}

function Dialog({ title, label, from, children, onClose }: { title: string; label?: string; from: DOMRect; children: ReactNode; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => { box.current?.focus() }, [])
  // The pop-up grows out of the tile's position on screen.
  const w = Math.min(780, innerWidth * 0.92)
  const style = { '--dx': `${from.left + from.width / 2 - innerWidth / 2}px`, '--dy': `${from.top + from.height / 2 - innerHeight / 2}px`, '--sc': `${Math.min(1, Math.max(0.3, from.width / w))}` } as CSSProperties
  return createPortal(<div className={s.backdrop} onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
    <div ref={box} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} className={s.dialog} style={style}>
      <div className={s.dhead}>{label && <span className={s.label}>{label}</span>}<h2>{title}</h2>
        <button type="button" className={`plain ${s.close}`} onClick={onClose} aria-label="Close">✕ <kbd>Esc</kbd></button></div>
      <div className={s.dbody}>{children}</div>
    </div>
  </div>, document.body)
}
