import { useEffect, useState } from 'react'
import type { Risk } from '../types'
import s from './RiskGauge.module.css'

// Counts from 0 up to the score (instant when the user prefers reduced motion).
function useCountUp(target: number, ms = 1100) {
  const [n, setN] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches ? target : 0)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setN(target); return }
    let raf = 0; const t0 = performance.now()
    const tick = (t: number) => { const p = Math.min(1, (t - t0) / ms); setN(Math.round(target * (1 - Math.pow(1 - p, 3)))); if (p < 1) raf = requestAnimationFrame(tick) }
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return n
}

export default function RiskGauge({ risk, showBreakdown = true }: { risk: Risk | null; showBreakdown?: boolean }) {
  const n = useCountUp(risk?.score ?? 0)
  if (!risk) return <p className={s.empty}>No scan yet. Run one to get your risk score.</p>
  const R = 52, C = 2 * Math.PI * R
  return <div>
    <div className={s.wrap}>
      <svg className={`${s.ring} ${s[risk.level]}`} viewBox="0 0 120 120" role="img" aria-label={`Risk score ${risk.score} out of 100, ${risk.level} risk`}>
        <circle className={s.ticks} cx="60" cy="60" r="58" />
        <circle className={s.track} cx="60" cy="60" r={R} />
        <circle className={s.arc} cx="60" cy="60" r={R} strokeDasharray={C} strokeDashoffset={C * (1 - n / 100)} />
        <text x="60" y="58" className={s.num}>{n}</text><text x="60" y="78" className={s.of}>/ 100</text>
      </svg>
      <div><span className={s.kicker}>Threat level</span><strong className={`${s.level} ${s[risk.level]}`}>{risk.level}</strong></div>
    </div>
    {showBreakdown && <details className={s.why}><summary>Why this score?</summary>
      {risk.breakdown.length ? <ul>{risk.breakdown.map(b => <li key={b.rule}><b>+{b.points}</b> {b.rule}</li>)}</ul> : <p>No risk rules triggered.</p>}
      <p className={s.note}>Calculated with this project's own documented rules, not an official industry standard.</p></details>}
  </div>
}
