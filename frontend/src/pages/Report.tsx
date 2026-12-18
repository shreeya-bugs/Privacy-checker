import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import RiskGauge from '../components/RiskGauge'
import StatusBadge from '../components/StatusBadge'
import { useAsync } from '../hooks/useAsync'
import { api, errMsg } from '../services/api'
import type { Finding } from '../types'
import ui from '../styles/ui.module.css'
const TITLE = { email: '📧 Email exposure', phone: '📱 Phone exposure', photo: '🖼️ Photo privacy' }
export default function Report() {
  const { id = '' } = useParams(); const nav = useNavigate()
  const { data: scan, loading, error } = useAsync(() => api.scan(id), [id]); const [err, setErr] = useState('')
  if (loading) return <div className={ui.page}>Loading…</div>
  if (error || !scan) return <div className={ui.page}><div className={ui.error}>{error}</div></div>
  const remove = async (f: Finding) => { try { const r = await api.createRemoval({ scanId: scan._id, findingId: f._id }); nav(`/removals/${r._id}`) } catch (x) { setErr(errMsg(x)) } }
  const c = scan.comparison
  return <div className={ui.page}>
    <div className={ui.spread}><h1>Unified privacy report</h1><span className={ui.muted}>{new Date(scan.createdAt).toLocaleString()}</span></div>
    <div className={ui.grid}>
      <div className={ui.card}><h3>Overall risk</h3><RiskGauge risk={scan.risk} /></div>
      <div className={ui.card}><h3>Summary</h3>{scan.results.map(r => <div key={r.type} className={ui.spread} style={{ margin: '.4rem 0' }}><span>{TITLE[r.type]}</span><StatusBadge status={r.status} /></div>)}
        {c && <p className={ui.muted}>vs previous scan: score {c.scoreChange > 0 ? '+' : ''}{c.scoreChange}, {c.newFindings.length} new, {c.resolvedFindings.length} no longer found.</p>}</div>
    </div>
    {err && <div className={ui.error}>{err}</div>}
    {scan.results.map(r => <div key={r.type} className={ui.card}>
      <div className={ui.spread}><h2>{TITLE[r.type]}</h2><StatusBadge status={r.status} /></div>
      <p><b>{r.target}</b> · {r.message}</p>
      <p className={ui.muted}>Sources checked: {r.sourcesChecked.length ? r.sourcesChecked.join(', ') : 'none'}</p>
      {r.details && r.type === 'phone' && <p className={ui.muted}>Country: {String(r.details.country)} · Line type: {String(r.details.lineType ?? r.details.type)}{r.details.carrier ? ` · Carrier: ${String(r.details.carrier)}` : ''}{typeof r.details.fraudScore === 'number' ? ` · Spam/fraud score: ${r.details.fraudScore}/100` : ''}</p>}
      {r.type === 'photo' && <p className={ui.muted}>Want a copy without this hidden data, or to see where the photo is posted? Use <Link to="/tools">Privacy Tools</Link>.</p>}
      {r.type === 'email' && r.findings.length > 0 && <div className={ui.notice}><b>Leaked data cannot be deleted from leak copies.</b> Secure your accounts instead: 1) change the password on each affected site and anywhere you reused it, 2) turn on two-factor authentication (2FA) for your email first, 3) use a password manager, 4) check your passwords on the <Link to="/tools">Privacy Tools</Link> page.</div>}
      {r.findings.length > 0 && <table className={ui.table}><thead><tr><th>Source</th><th>Finding</th><th>Date</th><th>Exposed data</th><th>Verified</th><th></th></tr></thead><tbody>
        {r.findings.map(f => <tr key={f._id}><td>{f.sourceUrl ? <a href={f.sourceUrl} target="_blank" rel="noreferrer">{f.source}</a> : f.source}</td><td>{f.title}<div className={ui.muted}>{f.evidence}</div></td><td>{f.date || '—'}</td>
          <td>{f.dataClasses.map(d => <span key={d} className={ui.tag}>{d}</span>)}</td><td>{f.verified ? 'Yes' : 'No'}</td>
          <td>{f.removable && r.type !== 'photo' ? <button className="secondary" onClick={() => remove(f)}>Request removal</button> : r.type === 'email' ? <span className={ui.muted}>Not removable: secure account</span> : null}</td></tr>)}
      </tbody></table>}
      {r.recommendations.length > 0 && <><h3>What to do</h3><ul className={ui.list}>{r.recommendations.map(x => <li key={x}>{x}</li>)}</ul></>}
    </div>)}
    <div className={ui.row}><Link to="/dashboard"><button className="secondary">Protection Centre</button></Link><Link to="/removals"><button className="secondary">Removal Assistant</button></Link></div>
  </div>
}
