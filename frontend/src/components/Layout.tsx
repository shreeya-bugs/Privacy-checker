import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useAsync } from '../hooks/useAsync'
import { api } from '../services/api'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import s from './Layout.module.css'
const LINKS = [['/dashboard', 'Overview'], ['/scan', 'Scan'], ['/history', 'History'], ['/removals', 'Removals'], ['/tools', 'Tools'], ['/profile', 'Profile'], ['/settings', 'Settings']]
export default function Layout() {
  const { user, logout } = useAuth(); const nav = useNavigate()
  const { data: notes, reload } = useAsync(api.notifications, [])
  const unread = notes?.filter(n => !n.read) || []
  return <>
    <header className={s.header}><div className={s.inner}>
      <Logo to="/dashboard" />
      <nav className={s.nav}>{LINKS.map(([to, l]) => <NavLink key={to} to={to} className={({ isActive }) => isActive ? s.active : ''}>{l}</NavLink>)}</nav>
      <div className={s.right}>
        <details className={s.bell}><summary>🔔{unread.length > 0 && <span className={s.dot}>{unread.length}</span>}</summary>
          <div className={s.menu}>{notes?.length ? notes.slice(0, 8).map(n => <Link key={n._id} to={n.link || '/dashboard'} className={n.read ? '' : s.unread}>{n.message}<small>{new Date(n.createdAt).toLocaleString()}</small></Link>) : <p>No notifications</p>}
            {unread.length > 0 && <button className="link" onClick={() => api.readAll().then(reload)}>Mark all read</button>}</div></details>
        <ThemeToggle /><span className={s.user} title={user?.email}>{user?.name?.[0]?.toUpperCase()}</span><button className="secondary" onClick={() => { logout(); nav('/') }}>Log out</button>
      </div></div></header>
    <main><Outlet /></main>
  </>
}
