import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { errMsg } from '../services/api'
import Logo from '../components/Logo'
import DotField from '../components/DotField'
import ThemeToggle from '../components/ThemeToggle'
import ui from '../styles/ui.module.css'
import s from './Auth.module.css'
export default function Auth({ mode }: { mode: 'login' | 'register' }) {
  const { user, login, register } = useAuth(); const nav = useNavigate()
  const [f, setF] = useState({ name: '', email: '', password: '' }); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false)
  if (user && !busy) return <Navigate to="/dashboard" replace />
  const submit = async (e: FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { mode === 'login' ? await login(f.email, f.password) : await register(f.name, f.email, f.password); nav(mode === 'login' ? '/dashboard' : '/profile') } catch (x) { setErr(errMsg(x)); setBusy(false) }
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  return <div className={s.wrap}>
   <aside className={s.side}>
    <DotField className={s.dots} />
    <Logo />
    <h1 className={s.big}>{mode === 'login' ? <>Welcome<br /><span>back.</span></> : <>Take your<br />data <span>back.</span></>}</h1>
    <p>{mode === 'login' ? 'Pick up where you left off: new findings, removal follow-ups and your risk score.' : 'Free account. Your consent before every check. Delete everything anytime.'}</p>
   </aside>
   <main className={s.main}>
    <div className={s.top}><ThemeToggle /></div>
   <div className={`${ui.card} ${ui.authBox}`}>
    <h2>{mode === 'login' ? 'Log in' : 'Create account'}</h2>
    <form onSubmit={submit}>
      {mode === 'register' && <><label>Name</label><input value={f.name} onChange={set('name')} required minLength={2} /></>}
      <label>Email</label><input type="email" value={f.email} onChange={set('email')} required autoComplete="email" />
      <label>Password</label><input type="password" value={f.password} onChange={set('password')} required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
      {mode === 'register' && <p className={ui.muted}>At least 8 characters with a letter and a number.</p>}
      {err && <div className={ui.error}>{err}</div>}
      <button disabled={busy} style={{ width: '100%', marginTop: '1rem' }}>{busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}</button>
    </form>
    <p className={ui.muted}>{mode === 'login' ? <>No account? <Link to="/register">Register</Link></> : <>Have an account? <Link to="/login">Log in</Link></>}</p>
  </div>
   </main>
  </div>
}
