import { useState, type FormEvent } from 'react'
import ui from '../styles/ui.module.css'

// Everything on this page runs in the browser. The password and the photo are never sent to our server.

async function sha1Hex(text: string) {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text))
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase()
}

// Have I Been Pwned "Pwned Passwords" k-anonymity range API: only the first 5 characters of the SHA-1 hash leave the browser.
async function pwnedCount(password: string) {
  const hash = await sha1Hex(password)
  const prefix = hash.slice(0, 5), suffix = hash.slice(5)
  const r = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, { headers: { 'Add-Padding': 'true' } })
  if (!r.ok) throw new Error(`Pwned Passwords responded ${r.status}`)
  for (const line of (await r.text()).split('\n')) {
    const [s, n] = line.trim().split(':')
    if (s === suffix) return Number(n)
  }
  return 0
}

// Re-drawing the image on a canvas and exporting it drops all EXIF/XMP/GPS metadata.
async function cleanCopy(file: File) {
  const bmp = await createImageBitmap(file)
  const c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height
  c.getContext('2d')!.drawImage(bmp, 0, 0)
  const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg'
  const blob = await new Promise<Blob | null>(res => c.toBlob(res, type, 0.92))
  if (!blob) throw new Error('Could not create the clean copy')
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
  a.download = file.name.replace(/\.[^.]+$/, '') + `-clean.${type === 'image/png' ? 'png' : 'jpg'}`
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

const SEARCH = [
  { name: 'Google Lens', url: 'https://lens.google.com/', how: 'Click the camera/upload button and choose your photo.' },
  { name: 'TinEye', url: 'https://tineye.com/', how: 'Click "Upload" and choose your photo. Shows exact copies and where they appear.' },
  { name: 'Bing Visual Search', url: 'https://www.bing.com/visualsearch', how: 'Drag your photo in or click "Browse".' },
  { name: 'Yandex Images', url: 'https://yandex.com/images/', how: 'Click the camera icon and upload. Often best at finding faces.' },
]

export default function Tools() {
  const [pw, setPw] = useState(''); const [pwRes, setPwRes] = useState<number | null>(null); const [pwErr, setPwErr] = useState(''); const [busy, setBusy] = useState(false)
  const [photoErr, setPhotoErr] = useState(''); const [photoOk, setPhotoOk] = useState('')
  const check = async (e: FormEvent) => {
    e.preventDefault(); setPwErr(''); setPwRes(null); setBusy(true)
    try { setPwRes(await pwnedCount(pw)) } catch (x) { setPwErr((x as Error).message) } finally { setBusy(false); setPw('') }
  }
  const clean = async (f: File | undefined) => {
    setPhotoErr(''); setPhotoOk(''); if (!f) return
    try { await cleanCopy(f); setPhotoOk('Clean copy downloaded. Share that file instead of the original.') }
    catch { setPhotoErr('This browser could not open that image (HEIC often fails). Convert it to JPEG first, or use your phone\'s "remove location" share option.') }
  }
  return <div className={ui.page}>
    <h1>Privacy tools</h1>
    <p className={ui.muted}>These tools run entirely in your browser. Your password and photos are never sent to our server or stored.</p>

    <form className={ui.card} onSubmit={check}>
      <h2>Has my password leaked?</h2>
      <p className={ui.muted}>Uses Have I Been Pwned "Pwned Passwords". Your password is hashed in your browser and only the first 5 characters of the hash are sent, so the service never learns your password.</p>
      <div className={ui.row}><input type="password" value={pw} onChange={e => setPw(e.target.value)} placeholder="Type a password to check" style={{ maxWidth: 320 }} autoComplete="off" required />
        <button disabled={busy || !pw}>{busy ? 'Checking…' : 'Check password'}</button></div>
      {pwErr && <div className={ui.error}>{pwErr}</div>}
      {pwRes !== null && (pwRes > 0
        ? <div className={ui.error}>This password has appeared {pwRes.toLocaleString()} times in data breaches. Stop using it everywhere and switch to a unique password from a password manager.</div>
        : <div className={ui.success}>This password was not found in known breaches. Keep it unique to one account.</div>)}
    </form>

    <div className={ui.card}>
      <h2>Download a photo without hidden data</h2>
      <p className={ui.muted}>Removes GPS location, camera details and timestamps by re-saving the image in your browser.</p>
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => clean(e.target.files?.[0])} />
      {photoOk && <div className={ui.success}>{photoOk}</div>}{photoErr && <div className={ui.error}>{photoErr}</div>}
    </div>

    <div className={ui.card}>
      <h2>Find where your photo is posted</h2>
      <p className={ui.muted}>Reverse image search shows other websites using the same photo. These are free sites you open yourself; this app does not upload your photo anywhere. Use the clean copy above when uploading.</p>
      <table className={ui.table}><tbody>{SEARCH.map(s => <tr key={s.name}><td><a href={s.url} target="_blank" rel="noreferrer">{s.name}</a></td><td>{s.how}</td></tr>)}</tbody></table>
      <p className={ui.muted}>Found your photo somewhere you did not allow? Open the Removal Assistant to prepare a takedown request for that site.</p>
    </div>
  </div>
}
