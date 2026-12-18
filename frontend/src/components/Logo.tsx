import { Link } from 'react-router-dom'
import s from './Logo.module.css'
export default function Logo({ to = '/' }: { to?: string }) {
  return <Link to={to} className={s.logo} aria-label="Privacy Exposure Checker home">
    <svg className={s.mark} viewBox="0 0 64 72" aria-hidden><path d="M32 3 6 13v19c0 17 11 30 26 37 15-7 26-20 26-37V13L32 3Z" /><circle cx="32" cy="34" r="7" /></svg>
    <span>Exposure<b>Check</b></span></Link>
}
