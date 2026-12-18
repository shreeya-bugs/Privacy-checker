import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import Logo from '../components/Logo'
import ThemeToggle from '../components/ThemeToggle'
import DotField from '../components/DotField'
import { useAuth } from '../context/AuthContext'
import s from './Landing.module.css'

const STEPS = [
  ['01', 'Detect', 'Check your email against breach and malware-log databases, look up your phone number and inspect photo metadata.'],
  ['02', 'Understand', 'See what was exposed, where, the evidence, and a risk score that explains itself.'],
  ['03', 'Remove', 'Generate removal requests, email them to the site with one approval, and get automatic follow-ups.'],
  ['04', 'Protect', 'Track every request, follow clear recommendations and compare scans over time.'],
]
const SOURCES = ['XposedOrNot', 'Have I Been Pwned', 'Hudson Rock', 'Enzoic', 'Veriphone', 'IPQualityScore', 'Pwned Passwords']
// Illustrative demo output for the hero terminal (sample data, not a real result).
const DEMO = [
  '$ exposurecheck scan --email j***@mail.com',
  '[ok] consent verified',
  '[..] querying breach databases',
  '[!!] found in 4 breaches: Passwords, Phone numbers',
  '[..] checking info-stealer logs',
  '[ok] no malware logs found',
  '[=>] risk score 58/100 · MEDIUM',
  '[=>] 3 actions recommended',
]

// Types the demo out line by line, then loops.
function useTyping(lines: string[]) {
  const [state, setState] = useState({ line: 0, ch: 0 })
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setState({ line: lines.length, ch: 0 }); return }
    const id = setInterval(() => setState(({ line, ch }) => {
      if (line >= lines.length) return { line: 0, ch: 0 }
      if (ch < lines[line].length) return { line, ch: ch + 2 }
      return { line: line + 1, ch: 0 }
    }), 38)
    return () => clearInterval(id)
  }, [lines])
  return [...lines.slice(0, state.line), state.line < lines.length ? lines[state.line].slice(0, state.ch) : null].filter(x => x !== null) as string[]
}

export default function Landing() {
  const { user } = useAuth()
  const typed = useTyping(DEMO)
  if (user) return <Navigate to="/dashboard" replace />
  return <div className={s.wrap}>
    <header className={s.nav}>
      <Logo />
      <nav className={s.links}><a href="#how">How it works</a><a href="#sources">Sources</a><a href="#privacy">Your privacy</a></nav>
      <div className={s.navRight}><Link to="/login" className={s.login}>Log in</Link><Link to="/register"><button className="accent">Sign up</button></Link></div>
    </header>

    <section className={s.hero}>
      <div className={s.left}>
        <span className={s.badge}><i /> Free privacy check · no card needed</span>
        <h1 className={s.title}>
          <span>Your data,</span>
          <span className={s.withToggle}><ThemeToggle big /> back in</span>
          <span className={s.hot}>your control</span>
        </h1>
        <p className={s.sub}>Find where your personal information is exposed, understand the risk, and get it removed, with your consent at every step.</p>
        <div className={s.ctas}><Link to="/register"><button className={s.cta}>Run a free check ▸</button></Link><a href="#how" className={s.ghost}>How it works</a></div>
        <p className={s.hint}>Tip: flip the switch to try dark mode.</p>
      </div>

      <div className={s.right} aria-hidden>
        <div className={s.term}>
          <div className={s.termBar}><i /><i /><i /><span>exposurecheck — demo</span></div>
          <pre>{typed.map((l, i) => <div key={i} className={l.startsWith('[!!]') ? s.warnLine : l.startsWith('[ok]') ? s.okLine : l.startsWith('$') ? s.cmdLine : ''}>{l}</div>)}<span className={s.caret}>█</span></pre>
        </div>
        <div className={`${s.float} ${s.f1}`}><b>@</b><span>email</span></div>
        <div className={`${s.float} ${s.f2}`}><b>☎</b><span>phone</span></div>
        <div className={`${s.float} ${s.f3}`}><b>◉</b><span>photo</span></div>
        <div className={s.shield}><svg viewBox="0 0 64 72"><path d="M32 3 6 13v19c0 17 11 30 26 37 15-7 26-20 26-37V13L32 3Z" /><path d="m21 36 8 8 15-16" className={s.tick} /></svg></div>
      </div>
    </section>

    <section className={s.stats} aria-label="At a glance">
      <div className={s.stat}><small>Checks</small><b>3</b><span>Email, phone number and photo</span></div>
      <div className={s.stat}><small>Free sources</small><b>7</b><span>Breach, malware-log and phone databases</span></div>
      <div className={s.stat}><small>Passwords sent</small><b>0</b><span>Password checks run in your browser</span></div>
      <div className={`${s.stat} ${s.statDark}`}><DotField className={s.statDots} /><small>Your consent</small><b>100%</b><span>Asked before every single check</span></div>
    </section>

    <section id="sources" className={s.marquee} aria-label="Integrated sources"><div className={s.track}>{[...SOURCES, ...SOURCES].map((x, i) => <span key={i}>{x}<em>◆</em></span>)}</div></section>

    <section id="how" className={s.section}>
      <h2 className={s.h2}>Four steps to a <span>smaller footprint</span></h2>
      <div className={s.steps}>{STEPS.map(([n, t, d]) => <div key={t} className={s.step}><span className={s.num}>{n}</span><h3>{t}</h3><p>{d}</p></div>)}</div>
    </section>

    <section id="privacy" className={s.trust}>
      <DotField className={s.trustDots} />
      <div className={s.trustText}><h2 className={s.h2}>Honest by <span>design</span></h2>
        <p>We only report results from sources that are actually integrated. Passwords never leave your browser, and photos are discarded right after a check. Removal requests can be rejected by websites, so nothing is marked removed until you confirm it.</p></div>
      <ul>
        <li><b>Consent first</b><span>Nothing is sent anywhere until you approve each check.</span></li>
        <li><b>No raw leaks</b><span>We show which kinds of data leaked, never the leaked values.</span></li>
        <li><b>Delete anytime</b><span>Export or erase everything with one click.</span></li>
      </ul>
    </section>
    <footer className={s.foot}><div className={s.footRow}><Logo /><span>Final-year project · built with consent and transparency</span></div><div className={s.word} aria-hidden>ExposureCheck</div></footer>
  </div>
}
