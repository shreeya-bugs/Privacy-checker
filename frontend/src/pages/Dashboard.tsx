import { Link } from 'react-router-dom'
import { Bento, BentoTile } from '../components/Bento'
import RiskGauge from '../components/RiskGauge'
import StatusBadge from '../components/StatusBadge'
import { useAsync } from '../hooks/useAsync'
import { api } from '../services/api'
import ui from '../styles/ui.module.css'
import s from './Dashboard.module.css'

// Tiny trend line of past risk scores.
function Spark({ points }: { points: number[] }) {
  if (points.length < 2) return <p className={ui.muted}>Run another scan to see your trend.</p>
  const w = 220, h = 60, step = w / (points.length - 1)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${(i * step).toFixed(1)},${(h - (p / 100) * h).toFixed(1)}`).join(' ')
  return <svg viewBox={`0 0 ${w} ${h + 4}`} className={s.spark} role="img" aria-label={`Risk trend: ${points.join(', ')}`}>
    <path d={`${d} L${w},${h} L0,${h} Z`} className={s.area} /><path d={d} className={s.line} />
    {points.map((p, i) => <circle key={i} cx={i * step} cy={h - (p / 100) * h} r="2.6" className={s.dot} />)}
  </svg>
}

export default function Dashboard() {
  const { data: d, loading, error } = useAsync(api.centre, [])
  if (loading) return <div className={ui.page}>Loading…</div>
  if (error || !d) return <div className={ui.page}><div className={ui.error}>{error}</div></div>
  const done = d.checklist.filter(c => c.done).length
  const pending = d.removals.pending, completed = d.removals.completed
  const unresolvedList = <ul className={ui.list}>{d.unresolved.map(f => <li key={f._id}><b>{f.title}</b> <span className={ui.muted}>({f.source})</span>{f.removalStarted ? <span className={ui.tag}>removal started</span> : f.removable && f.type !== 'photo' ? <span className={ui.tag}>removable</span> : null}</li>)}</ul>
  return <div className={ui.page}>
    <div className={ui.spread}><h1>Protection centre</h1><Link to="/scan"><button>New scan ▸</button></Link></div>
    <p className={ui.muted}>Click a tile to see more.{d.lastScanAt && <> Last scan {new Date(d.lastScanAt).toLocaleString()}.</>}</p>

    <Bento>
      <BentoTile id="risk" title="Overall privacy risk" label="Threat" size="big"
        footer={d.latestScanId ? <Link to={`/reports/${d.latestScanId}`}>open latest report →</Link> : undefined}>
        <RiskGauge risk={d.risk} />
      </BentoTile>

      <BentoTile id="summary" title="Exposure summary" label="Signals" size="wide">
        {d.exposureSummary.length ? d.exposureSummary.map(e => <div key={e.type} className={s.sig}><span className={s.sigName}>{e.type}</span><span className={s.count}>{e.count}</span><StatusBadge status={e.status} /></div>)
          : <p className={ui.muted}>Run a scan to see your exposure.</p>}
      </BentoTile>

      <BentoTile id="trend" title="Risk trend" label="History"><Spark points={d.scoreTrend.map(t => t.score)} /></BentoTile>

      <BentoTile id="checklist" title="Hardening" label={`${done}/${d.checklist.length}`}
        expanded={<ul className={s.check}>{d.checklist.map(c => <li key={c.item} className={c.done ? s.ok : ''}><span>{c.done ? '✓' : '○'}</span>{c.item}{c.manual && <em> (do it yourself)</em>}</li>)}</ul>}>
        <div className={s.meter}><div style={{ width: `${(done / Math.max(1, d.checklist.length)) * 100}%` }} /></div>
        <p className={ui.muted}>{done} of {d.checklist.length} protections in place.</p>
      </BentoTile>

      <BentoTile id="unresolved" title="Unresolved exposure" label={`${d.unresolved.length} open`} size="tall" expanded={d.unresolved.length ? unresolvedList : undefined}>
        {d.unresolved.length ? <ul className={ui.list}>{d.unresolved.slice(0, 7).map(f => <li key={f._id}><b>{f.title}</b> <span className={ui.muted}>({f.source})</span></li>)}</ul> : <p className={ui.muted}>Nothing unresolved.</p>}
        {d.unresolved.length > 7 && <p className={s.more}>+{d.unresolved.length - 7} more · click to see all</p>}
      </BentoTile>

      <BentoTile id="recs" title="Recommended actions" label="Next steps" size="wide"
        expanded={<ul className={ui.list}>{d.recommendations.map(r => <li key={r}>{r}</li>)}</ul>}>
        {d.recommendations.length ? <ul className={ui.list}>{d.recommendations.slice(0, 3).map(r => <li key={r}>{r}</li>)}</ul> : <p className={ui.muted}>No recommendations yet.</p>}
        {d.recommendations.length > 3 && <p className={s.more}>+{d.recommendations.length - 3} more</p>}
      </BentoTile>

      <BentoTile id="removals" title="Removal requests" label="Takedowns">
        <div className={s.nums}><div><b>{pending.length}</b><span>pending</span></div><div><b>{completed.length}</b><span>done</span></div></div>
        {pending.slice(0, 2).map(r => <div key={r._id} className={ui.spread}><Link to={`/removals/${r._id}`}>{r.site}</Link><StatusBadge status={r.status} /></div>)}
      </BentoTile>
    </Bento>
  </div>
}
