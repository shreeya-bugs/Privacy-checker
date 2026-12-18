import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import { useAsync } from '../hooks/useAsync'
import { api, errMsg } from '../services/api'
import ui from '../styles/ui.module.css'
export default function Removals() {
  const nav = useNavigate()
  const { data, loading } = useAsync(() => Promise.all([api.removals(), api.directory()]), [])
  const [f, setF] = useState({ directoryKey: '', site: '', siteUrl: '', dataTypes: 'Phone number', evidence: '' }); const [err, setErr] = useState('')
  if (loading || !data) return <div className={ui.page}>Loading…</div>
  const [list, dir] = data
  const create = async (e: FormEvent) => {
    e.preventDefault(); setErr('')
    try { const r = await api.createRemoval({ directoryKey: f.directoryKey || undefined, site: f.site || undefined, siteUrl: f.siteUrl || undefined, evidence: f.evidence || undefined, dataTypes: f.dataTypes.split(',').map(s => s.trim()).filter(Boolean) }); nav(`/removals/${r._id}`) }
    catch (x) { setErr(errMsg(x)) }
  }
  return <div className={ui.page}>
    <h1>Personal Data Removal Assistant</h1>
    <p className={ui.notice}>This app cannot force a website to delete your data. It prepares your request and guides you through the site's official opt-out process. "Submitted" does not mean deleted: only mark a removal confirmed after you have checked the listing is gone.</p>
    <div className={ui.card}><h3>Your requests</h3>{list.length ? <table className={ui.table}><thead><tr><th>Site</th><th>Status</th><th>Updated</th></tr></thead><tbody>{list.map(r => <tr key={r._id}><td><Link to={`/removals/${r._id}`}>{r.site}</Link></td><td><StatusBadge status={r.status} /></td><td>{new Date(r.updatedAt).toLocaleDateString()}</td></tr>)}</tbody></table> : <p className={ui.muted}>No requests yet.</p>}</div>
    <form className={ui.card} onSubmit={create}><h3>Found your information on a website?</h3>
      <label>Supported site</label><select value={f.directoryKey} onChange={e => setF({ ...f, directoryKey: e.target.value })}><option value="">Other website…</option>{dir.map(d => <option key={d.key} value={d.key}>{d.site} ({d.domain})</option>)}</select>
      {!f.directoryKey && <><label>Website name</label><input value={f.site} onChange={e => setF({ ...f, site: e.target.value })} placeholder="e.g. ExamplePeopleSearch" /></>}
      <label>URL where your information appears</label><input type="url" value={f.siteUrl} onChange={e => setF({ ...f, siteUrl: e.target.value })} placeholder="https://…" />
      <label>Information to remove (comma separated)</label><input value={f.dataTypes} onChange={e => setF({ ...f, dataTypes: e.target.value })} />
      <label>Evidence / notes (optional)</label><textarea rows={2} value={f.evidence} onChange={e => setF({ ...f, evidence: e.target.value })} />
      {err && <div className={ui.error}>{err}</div>}<button style={{ marginTop: '1rem' }}>Prepare removal request</button></form>
  </div>
}
