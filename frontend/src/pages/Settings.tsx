import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAsync } from '../hooks/useAsync'
import { api, errMsg } from '../services/api'
import type { ScanType } from '../types'
import ui from '../styles/ui.module.css'
export default function Settings() {
  const { user, setUser, logout } = useAuth(); const nav = useNavigate()
  const { data, reload } = useAsync(() => Promise.all([api.profile(), api.consents(), api.usageLogs()]), [])
  const [name, setName] = useState(user?.name || ''); const [pw, setPw] = useState({ currentPassword: '', newPassword: '' }); const [delPw, setDelPw] = useState('')
  const [msg, setMsg] = useState(''); const [err, setErr] = useState('')
  const run = async (fn: () => Promise<unknown>, ok: string) => { setErr(''); setMsg(''); try { await fn(); setMsg(ok); reload() } catch (x) { setErr(errMsg(x)) } }
  const exportData = () => run(async () => { const b = await api.exportData(); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'my-privacy-data.json'; a.click(); URL.revokeObjectURL(a.href) }, 'Export downloaded.')
  const [profile, consents, logs] = data || [{}, [], []]
  const active = consents.filter(c => !c.revokedAt)
  return <div className={ui.page}>
    <h1>Privacy settings & control</h1>
    {msg && <div className={ui.success}>{msg}</div>}{err && <div className={ui.error}>{err}</div>}
    <div className={ui.grid}>
      <div className={ui.card}><h3>Your stored information</h3><p>Account: {user?.name} · {user?.email}</p><p>Email to check: {profile.email || '—'}</p><p>Phone: {profile.phone || '—'}</p><p className={ui.muted}>Photos: never stored.</p><button className="secondary" onClick={exportData}>Download all my data (JSON)</button></div>
      <form className={ui.card} onSubmit={(e: FormEvent) => { e.preventDefault(); run(async () => setUser(await api.updateAccount({ name })), 'Name updated.') }}><h3>Account</h3><label>Name</label><input value={name} onChange={e => setName(e.target.value)} /><button style={{ marginTop: '.75rem' }}>Save</button></form>
    </div>
    <div className={ui.card}><h3>Consents</h3>{active.length ? <table className={ui.table}><thead><tr><th>Check</th><th>Version</th><th>Granted</th><th></th></tr></thead><tbody>{active.map(c => <tr key={c._id}><td>{c.scanType}</td><td>{c.version}</td><td>{new Date(c.grantedAt).toLocaleString()}</td><td><button className="link" onClick={() => run(() => api.revoke(c.scanType as ScanType), `Consent for ${c.scanType} revoked.`)}>Revoke</button></td></tr>)}</tbody></table> : <p className={ui.muted}>No active consents.</p>}
      {consents.length > active.length && <p className={ui.muted}>{consents.length - active.length} revoked consent record(s) kept for audit.</p>}</div>
    <div className={ui.card}><h3>Data usage log</h3><p className={ui.muted}>Every time your data was sent to an external service.</p>{logs.length ? <table className={ui.table}><thead><tr><th>When</th><th>Service</th><th>Data</th><th>Purpose</th></tr></thead><tbody>{logs.map(l => <tr key={l._id}><td>{new Date(l.createdAt).toLocaleString()}</td><td>{l.service}</td><td>{l.dataSent}</td><td>{l.purpose}</td></tr>)}</tbody></table> : <p className={ui.muted}>Your data has not been sent to any external service.</p>}</div>
    <form className={ui.card} onSubmit={(e: FormEvent) => { e.preventDefault(); run(() => api.changePassword(pw).then(() => setPw({ currentPassword: '', newPassword: '' })), 'Password changed.') }}><h3>Change password</h3>
      <label>Current password</label><input type="password" value={pw.currentPassword} onChange={e => setPw({ ...pw, currentPassword: e.target.value })} required />
      <label>New password</label><input type="password" value={pw.newPassword} onChange={e => setPw({ ...pw, newPassword: e.target.value })} required minLength={8} /><button style={{ marginTop: '.75rem' }}>Change password</button></form>
    <div className={ui.card}><h3>Delete data</h3><div className={ui.row}>
      <button className="danger" onClick={() => confirm('Delete all scan history?') && run(api.deleteAllScans, 'Scan history deleted.')}>Delete scan history</button>
      <button className="danger" onClick={() => confirm('Delete stored email and phone?') && run(api.deleteProfile, 'Personal information deleted.')}>Delete personal information</button></div>
      <h3 style={{ marginTop: '1.25rem' }}>Delete account</h3><p className={ui.muted}>Permanently deletes your account, profile, consents, scans, removal requests, logs and notifications.</p>
      <div className={ui.row}><input type="password" placeholder="Confirm with your password" value={delPw} onChange={e => setDelPw(e.target.value)} style={{ maxWidth: 280 }} />
        <button className="danger" disabled={!delPw} onClick={() => confirm('This cannot be undone. Delete account?') && run(async () => { await api.deleteAccount(delPw); logout(); nav('/') }, '')}>Delete my account</button></div></div>
  </div>
}
