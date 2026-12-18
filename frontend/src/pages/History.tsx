import { Link } from 'react-router-dom'
import StatusBadge from '../components/StatusBadge'
import { useAsync } from '../hooks/useAsync'
import { api } from '../services/api'
import ui from '../styles/ui.module.css'
export default function History() {
  const { data, loading, reload } = useAsync(api.scans, [])
  const del = async (id: string) => { if (confirm('Delete this scan report?')) { await api.deleteScan(id); reload() } }
  const delAll = async () => { if (confirm('Delete your entire scan history?')) { await api.deleteAllScans(); reload() } }
  if (loading) return <div className={ui.page}>Loading…</div>
  return <div className={ui.page}>
    <div className={ui.spread}><h1>Scan history</h1>{!!data?.length && <button className="danger" onClick={delAll}>Delete all</button>}</div>
    {!data?.length ? <div className={ui.card}>No scans yet. <Link to="/scan">Run your first scan</Link>.</div> :
      <div className={ui.card}><table className={ui.table}><thead><tr><th>Date</th><th>Risk</th><th>Change</th><th>Checks</th><th></th></tr></thead><tbody>
        {data.map(s => <tr key={s._id}><td><Link to={`/reports/${s._id}`}>{new Date(s.createdAt).toLocaleString()}</Link></td><td>{s.risk.score} ({s.risk.level})</td>
          <td>{s.comparison ? `${s.comparison.scoreChange > 0 ? '+' : ''}${s.comparison.scoreChange}` : '—'}</td>
          <td>{s.results.map(r => <div key={r.type}>{r.type}: <StatusBadge status={r.status} /></div>)}</td>
          <td><button className="link" onClick={() => del(s._id)}>Delete</button></td></tr>)}
      </tbody></table></div>}
  </div>
}
