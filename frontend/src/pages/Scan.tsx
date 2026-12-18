import { useEffect, useState } from 'react'
import DotField from '../components/DotField'
import { Link, useNavigate } from 'react-router-dom'
import { Bento, BentoTile, useBentoClose } from '../components/Bento'
import { useAsync } from '../hooks/useAsync'
import { api, errMsg } from '../services/api'
import type { Consent, Disclosure, Profile, ScanType } from '../types'
import ui from '../styles/ui.module.css'
import s from './Scan.module.css'

const TYPES: ScanType[] = ['email', 'phone', 'photo']
const META: Record<ScanType, { icon: string; label: string; size: 'big' | 'wide' }> = {
  email: { icon: '@', label: 'Breach + malware', size: 'big' },
  phone: { icon: '☎', label: 'Number intel', size: 'wide' },
  photo: { icon: '◉', label: 'Metadata', size: 'wide' },
}

export default function Scan() {
  const nav = useNavigate()
  const { data, loading, error } = useAsync(() => Promise.all([api.disclosures(), api.consents(), api.profile()]), [])
  const [sel, setSel] = useState<Record<ScanType, boolean>>({ email: false, phone: false, photo: false })
  const [agree, setAgree] = useState<Record<ScanType, boolean>>({ email: false, phone: false, photo: false })
  const [photo, setPhoto] = useState<File | null>(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('')
  if (loading) return <div className={ui.page}>Loading…</div>
  if (error || !data) return <div className={ui.page}><div className={ui.error}>{error}</div></div>
  const [disc, consents, profile] = data
  const active = (t: ScanType) => consents.find(c => c.scanType === t && !c.revokedAt && c.version === disc.version)
  const missing = (t: ScanType) => t === 'email' ? !profile.email : t === 'phone' ? !profile.phone : !photo
  const chosen = TYPES.filter(t => sel[t])
  const ready = chosen.length > 0 && chosen.every(t => (active(t) || agree[t]) && !missing(t))
  const start = async () => {
    setErr(''); setBusy(true)
    try { for (const t of chosen) if (!active(t)) await api.grant(t); const scan = await api.startScan(chosen, sel.photo ? photo : null); nav(`/reports/${scan._id}`) }
    catch (x) { setErr(errMsg(x)); setBusy(false) }
  }
  return <div className={ui.page}>
    <h1>Start a privacy scan</h1>
    <p className={ui.muted}>Open a check to see exactly what it does and who receives your data, then add it to the scan. Nothing is sent anywhere until you press <b>Start scan</b>.</p>

    <Bento>
      {TYPES.map(t => <BentoTile key={t} id={t} title={disc.items[t].title} label={META[t].label} size={META[t].size} active={sel[t]}
        footer={sel[t] ? <span className={s.on}>✓ Added to scan</span> : <span>Review and add →</span>}
        expanded={<CheckDetail t={t} d={disc.items[t]} consent={active(t)} profile={profile} photo={photo} setPhoto={setPhoto}
          agreed={agree[t]} setAgreed={v => setAgree({ ...agree, [t]: v })} selected={sel[t]} setSelected={v => setSel({ ...sel, [t]: v })} missing={missing(t)} />}>
        <div className={s.preview}>
          <span className={`${s.icon} ${t === 'email' ? s.iconBig : ''}`}>{META[t].icon}</span>
          <div className={s.pv}>
            <code className={s.target}>{t === 'email' ? profile.email || 'no email set' : t === 'phone' ? profile.phone || 'no phone set' : photo?.name || 'choose a photo'}</code>
            <div className={s.services}>{disc.items[t].services.length ? disc.items[t].services.map(x => <span key={x.name} className={ui.tag}>{x.name}</span>) : <span className={ui.tag}>on-device only</span>}</div>
            {t === 'email' && <p className={ui.muted}>{disc.items[t].checks}</p>}
          </div>
        </div>
      </BentoTile>)}
    </Bento>
    <div className={s.launch}>
      <DotField className={s.launchDots} />
      <div><span className={s.kicker}>Queue</span>
        <p className={s.queue}>{chosen.length ? chosen.map(t => <span key={t} className={s.chip}>{t}</span>) : <span className={ui.muted}>No checks added yet</span>}</p>
        {chosen.some(missing) && <p className={ui.muted}>Add the missing information: <Link to="/profile">Profile</Link>{chosen.includes('photo') && !photo ? ', or choose a photo' : ''}.</p>}
        {chosen.length > 0 && !ready && !chosen.some(missing) && <p className={ui.muted}>Open each added check and tick the consent box.</p>}</div>
      <button disabled={!ready || busy} onClick={start} className={s.go}>{busy ? 'Scanning…' : 'Start scan ▸'}</button>
    </div>
    {err && <div className={ui.error}>{err}</div>}
    {busy && <ScanProgress types={chosen} services={chosen.flatMap(t => disc.items[t].services.map(x => x.name))} />}
  </div>
}

function CheckDetail({ t, d, consent, profile, photo, setPhoto, agreed, setAgreed, selected, setSelected, missing }: {
  t: ScanType; d: Disclosure; consent?: Consent; profile: Profile; photo: File | null; setPhoto: (f: File | null) => void
  agreed: boolean; setAgreed: (v: boolean) => void; selected: boolean; setSelected: (v: boolean) => void; missing: boolean
}) {
  const close = useBentoClose()
  return <div>
    <table className={`${ui.table} ${s.disc}`}><tbody>
      <tr><th>What is checked</th><td>{d.checks}</td></tr>
      <tr><th>Who receives data</th><td>{d.services.length ? d.services.map(x => <div key={x.name}><a href={x.url} target="_blank" rel="noreferrer">{x.name}</a> receives: {x.receives}</div>) : 'Nobody. Processed on our server only.'}</td></tr>
      <tr><th>Why</th><td>{d.why}</td></tr><tr><th>What we keep</th><td>{d.retained}</td></tr><tr><th>How long</th><td>{d.retention}</td></tr>
    </tbody></table>
    {t !== 'photo' && <p className={ui.muted}>Checking: <code>{t === 'email' ? profile.email || '—' : profile.phone || '—'}</code>{missing && <> · <Link to="/profile">add it in your profile</Link></>}</p>}
    {t === 'photo' && <><label>Photo (JPEG, PNG, HEIC, TIFF, WebP · max 10 MB)</label><input type="file" accept="image/*" onChange={e => setPhoto(e.target.files?.[0] || null)} />{photo && <p className={ui.muted}>Selected: {photo.name}</p>}</>}
    {consent ? <p className={ui.success}>Consent given on {new Date(consent.grantedAt).toLocaleDateString()}.</p>
      : <label className={s.pick}><input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} /> I have read the above and consent to this check.</label>}
    <div className={ui.row} style={{ marginTop: '1rem' }}>
      {selected ? <button className="secondary" onClick={() => { setSelected(false); close() }}>Remove from scan</button>
        : <button disabled={!(consent || agreed) || missing} onClick={() => { setSelected(true); close() }}>Add to scan</button>}
      <button className="secondary" onClick={close}>Close</button>
    </div>
  </div>
}

// Terminal-style progress shown while the real scan request runs.
function ScanProgress({ types, services }: { types: ScanType[]; services: string[] }) {
  const lines = [
    '> establishing secure session…',
    ...types.map(t => `> queued ${t} check`),
    ...services.map(x => `> querying ${x}…`),
    ...(types.includes('photo') ? ['> reading photo metadata in memory…'] : []),
    '> scoring exposure…', '> compiling report…',
  ]
  const [n, setN] = useState(1)
  useEffect(() => { const id = setInterval(() => setN(v => Math.min(lines.length, v + 1)), 650); return () => clearInterval(id) }, [lines.length])
  return <div className={s.overlay} role="status" aria-live="polite">
    <div className={s.console}>
      <div className={s.radar} aria-hidden><span /></div>
      <pre>{lines.slice(0, n).join('\n')}<span className={s.caret}>█</span></pre>
    </div>
  </div>
}
