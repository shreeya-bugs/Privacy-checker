import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAsync } from '../hooks/useAsync'
import { api, errMsg } from '../services/api'
import ui from '../styles/ui.module.css'
export default function Profile() {
  const { data, setData, loading } = useAsync(api.profile, [])
  const [f, setF] = useState({ email: '', phone: '' }); const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  useEffect(() => { if (data) setF({ email: data.email || '', phone: data.phone || '' }) }, [data])
  const save = async (e: FormEvent) => { e.preventDefault(); setErr(''); setMsg(''); try { setData(await api.saveProfile(f)); setMsg('Saved.') } catch (x) { setErr(errMsg(x)) } }
  const clear = async () => { if (!confirm('Delete your stored email and phone?')) return; await api.deleteProfile(); setData({}); setMsg('Personal information deleted.') }
  if (loading) return <div className={ui.page}>Loading…</div>
  return <div className={ui.page}>
    <h1>Personal information</h1><p className={ui.muted}>Used only for the checks you consent to. You can change or delete it anytime.</p>
    <form className={ui.card} onSubmit={save}>
      <label>Email address to check</label><input type="email" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} placeholder="you@example.com" />
      <label>Phone number (with country code)</label><input value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} placeholder="+91 98765 43210" />
      {data?.phoneCountry && <p className={ui.muted}>Detected country: {data.phoneCountry}</p>}
      <p className={ui.muted}>Photos are uploaded only at scan time and are never stored.</p>
      {err && <div className={ui.error}>{err}</div>}{msg && <div className={ui.success}>{msg} <Link to="/scan">Start a scan →</Link></div>}
      <div className={ui.row} style={{ marginTop: '1rem' }}><button>Save</button><button type="button" className="danger" onClick={clear}>Delete my information</button></div>
    </form>
  </div>
}
