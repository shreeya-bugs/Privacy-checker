import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import StatusBadge, { statusLabel } from '../components/StatusBadge'
import { useAsync } from '../hooks/useAsync'
import { api, errMsg } from '../services/api'
import type { Removal, RemovalStatus } from '../types'
import ui from '../styles/ui.module.css'
const NEXT: Partial<Record<RemovalStatus, RemovalStatus[]>> = { needs_user_action: ['submitted'], submitted: ['awaiting_verification', 'rejected'], awaiting_verification: ['removal_confirmed', 'rejected', 'needs_user_action'], rejected: ['request_prepared'] }
export default function RemovalDetail() {
  const { id = '' } = useParams(); const nav = useNavigate()
  const { data: r, setData, loading, error } = useAsync(() => api.removal(id), [id])
  const [text, setText] = useState<string | null>(null); const [note, setNote] = useState(''); const [err, setErr] = useState(''); const [copied, setCopied] = useState(false); const [contact, setContact] = useState<string | null>(null)
  if (loading) return <div className={ui.page}>Loading…</div>
  if (error || !r) return <div className={ui.page}><div className={ui.error}>{error}</div></div>
  const act = async (p: Promise<Removal>) => { setErr(''); try { setData(await p); setText(null); setNote('') } catch (x) { setErr(errMsg(x)) } }
  const letter = text ?? r.requestText
  const editable = ['request_prepared', 'awaiting_approval'].includes(r.status)
  return <div className={ui.page}>
    <div className={ui.spread}><h1>Removal: {r.site}</h1><StatusBadge status={r.status} /></div>
    <div className={ui.card}><h3>Source & evidence</h3>
      <p>Listing: {r.siteUrl ? <a href={r.siteUrl} target="_blank" rel="noreferrer">{r.siteUrl}</a> : '—'}</p>
      <p>Data: {r.dataTypes.map(d => <span key={d} className={ui.tag}>{d}</span>)}</p>{r.evidence && <p className={ui.muted}>{r.evidence}</p>}
      {r.guidance ? <><h3>Official opt-out process</h3><p><a href={r.guidance.optOutUrl} target="_blank" rel="noreferrer">{r.guidance.optOutUrl}</a></p><ol className={ui.list}>{r.guidance.steps.map(s => <li key={s}>{s}</li>)}</ol></>
        : <p className={ui.notice}>This site isn't in our directory. Look for a "Privacy", "Do not sell my info" or "Opt-out" link on the site, or email its privacy/grievance officer with the letter below.</p>}
    </div>
    <div className={ui.card}><h3>Send by email automatically</h3>
      {!r.emailConfigured ? <p className={ui.muted}>Email sending isn't set up yet (SMTP settings in backend/.env). Until then, submit the request yourself and update the status here.</p> : <>
        <p className={ui.muted}>Enter the site's privacy or grievance officer email (find it in the site's Privacy Policy, usually under "Contact us" or "Grievance Officer"). When you approve, the request is emailed from <b>{r.emailFrom}</b>, follow-ups are sent automatically if there is no reply, and the listing is re-checked daily. Removal is only marked confirmed when you confirm it.</p>
        {['request_prepared', 'awaiting_approval', 'needs_user_action', 'rejected'].includes(r.status)
          ? <div className={ui.row}><input type="email" placeholder="privacy@example.com" value={contact ?? r.contactEmail ?? ''} onChange={e => setContact(e.target.value)} style={{ maxWidth: 320 }} />
              {contact !== null && contact !== (r.contactEmail ?? '') && <button className="secondary" onClick={() => act(api.setRemovalContact(r._id, contact)).then(() => setContact(null))}>Save contact</button>}</div>
          : <p>Sent to: <b>{r.contactEmail || '—'}</b></p>}
        {!!r.emails?.length && <ul className={ui.list}>{r.emails.map((m, i) => <li key={i}>{m.kind === 'initial' ? 'Request' : 'Follow-up'} emailed to {m.to} · {new Date(m.at).toLocaleString()}</li>)}</ul>}
        {r.lastCheck && <p className={ui.muted}>Last automatic listing check: {new Date(r.lastCheck.at).toLocaleString()} · {r.lastCheck.result === 'listing_gone' ? 'listing appears removed' : r.lastCheck.result === 'still_online' ? 'listing still online' : 'could not tell (site may block checks)'}</p>}
      </>}
      {!r.automationSupported && r.emailConfigured && <p className={ui.muted}>Add a contact email above to enable automatic sending. Otherwise approving gives you steps to submit it yourself.</p>}
    </div>
    <div className={ui.card}><div className={ui.spread}><h3>Removal request</h3><button className="secondary" onClick={() => { navigator.clipboard.writeText(letter); setCopied(true) }}>{copied ? 'Copied' : 'Copy'}</button></div>
      {editable ? <textarea rows={18} value={letter} onChange={e => setText(e.target.value)} style={{ fontFamily: 'ui-monospace,monospace', fontSize: '.85rem' }} /> : <div className={ui.pre}>{r.requestText}</div>}
      <div className={ui.row} style={{ marginTop: '.75rem' }}>
        {editable && text !== null && text !== r.requestText && <button className="secondary" onClick={() => act(api.editRemovalText(r._id, text))}>Save edits</button>}
        {r.status === 'request_prepared' && <button onClick={() => act(api.reviewRemoval(r._id))}>I've reviewed it</button>}
        {r.status === 'awaiting_approval' && <button onClick={() => { if (!r.automationSupported || confirm(`Send this request by email to ${r.contactEmail} now? Follow-ups will be sent automatically if they don't reply.`)) act(api.approveRemoval(r._id)) }}>{r.automationSupported ? `Approve and email to ${r.contactEmail}` : 'Approve request'}</button>}
      </div></div>
    {NEXT[r.status] && <div className={ui.card}><h3>Update progress</h3><input placeholder="Note (optional), e.g. confirmation number" value={note} onChange={e => setNote(e.target.value)} />
      <div className={ui.row} style={{ marginTop: '.75rem' }}>{NEXT[r.status]!.map(s => <button key={s} className={s === 'rejected' ? 'danger' : ''} onClick={() => { if (s !== 'removal_confirmed' || confirm('Only confirm after you checked the listing is really gone. Confirm removal?')) act(api.setRemovalStatus(r._id, s, note)) }}>Mark: {statusLabel(s)}</button>)}</div>
      {r.status === 'awaiting_verification' && <p className={ui.muted}>Re-check: open the listing URL. If your information is gone, confirm removal; if not, mark it as needing action.</p>}</div>}
    {err && <div className={ui.error}>{err}</div>}
    <div className={ui.card}><h3>Timeline</h3><ul className={ui.list}>{r.history.map((h, i) => <li key={i}><b>{statusLabel(h.status)}</b> · {new Date(h.at).toLocaleString()}{h.note && <span className={ui.muted}> · {h.note}</span>}</li>)}</ul></div>
    <button className="link" onClick={async () => { if (confirm('Delete this request record?')) { await api.deleteRemoval(r._id); nav('/removals') } }}>Delete request</button>
  </div>
}
