import { useEffect, useRef } from 'react'

// A slowly moving wave of purple and amber dots, drawn on a canvas.
// Used as a background on dark panels. Stops when off-screen; static if the user prefers reduced motion.
export default function DotField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current!, ctx = c.getContext('2d')!
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0, visible = true, t = 0
    const size = () => { const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); c.width = r.width * d; c.height = r.height * d; ctx.setTransform(d, 0, 0, d, 0, 0) }
    const draw = () => {
      const w = c.clientWidth, h = c.clientHeight
      ctx.clearRect(0, 0, w, h)
      const gap = 11, cols = Math.ceil(w / gap) + 1, rows = 15
      for (let i = 0; i < cols; i++) {
        const x = i * gap, k = i / cols
        // Height of the wave at this column: two overlapping sine waves.
        const crest = Math.sin(k * 5 + t) * 0.5 + Math.sin(k * 11 - t * 1.3) * 0.25 + 0.6
        for (let j = 0; j < rows; j++) {
          const f = j / rows
          const y = h - 8 - f * crest * h * 0.62
          const r = 0.6 + (1 - f) * 1.9
          const gold = (i * 7 + j * 13) % 9 === 0
          ctx.fillStyle = gold ? `rgba(232,170,80,${0.35 + f * 0.55})` : `rgba(${150 - f * 40},${110 - f * 60},${235},${0.25 + f * 0.7})`
          ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill()
        }
      }
    }
    const loop = () => { t += 0.008; draw(); if (visible) raf = requestAnimationFrame(loop) }
    size(); draw()
    const ro = new ResizeObserver(() => { size(); draw() }); ro.observe(c)
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; cancelAnimationFrame(raf); if (visible && !still) loop() })
    io.observe(c)
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect() }
  }, [])
  return <canvas ref={ref} className={className} aria-hidden />
}
