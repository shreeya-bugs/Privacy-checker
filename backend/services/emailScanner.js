const axios = require('axios');
const crypto = require('crypto');
const { hibpKey, xonEnabled, enzoicKey, enzoicSecret, hudsonRockEnabled, userAgent } = require('../config/env');
const { maskEmail } = require('../utils/mask');
const http = axios.create({ timeout: 15000, headers: { 'user-agent': userAgent }, validateStatus: s => s < 500 });

async function hibp(email) {
  const r = await http.get(`https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(email)}`, { params: { truncateResponse: false }, headers: { 'hibp-api-key': hibpKey } });
  if (r.status === 404) return [];
  if (r.status !== 200) throw new Error(`HIBP responded ${r.status}`);
  return r.data.map(b => ({ source: 'Have I Been Pwned', sourceUrl: `https://haveibeenpwned.com/PwnedWebsites#${b.Name}`, title: b.Title, date: b.BreachDate, dataClasses: b.DataClasses, verified: !!b.IsVerified, evidence: `Listed in breach "${b.Title}" (${b.Domain || 'no domain'})`, removable: false }));
}

async function xposedOrNot(email) {
  const r = await http.get('https://api.xposedornot.com/v1/breach-analytics', { params: { email } });
  if (r.status === 404 || r.data?.Error) return [];
  if (r.status !== 200) throw new Error(`XposedOrNot responded ${r.status}`);
  const list = r.data?.ExposedBreaches?.breaches_details || [];
  return list.map(b => ({ source: 'XposedOrNot', sourceUrl: 'https://xposedornot.com/xposed', title: b.breach, date: String(b.xposed_date || ''), dataClasses: String(b.xposed_data || '').split(';').map(s => s.trim()).filter(Boolean), verified: b.verified === 'Yes', evidence: `Listed in breach "${b.breach}"${b.domain ? ` (${b.domain})` : ''}`, removable: false }));
}

// Enzoic: only a SHA-256 hash of the lowercased email is sent, never the address itself.
async function enzoic(email) {
  const hash = crypto.createHash('sha256').update(email.trim().toLowerCase()).digest('hex');
  const r = await http.get('https://api.enzoic.com/v1/exposures-for-usernames', { params: { usernames: hash, includeExposureDetails: 1 }, auth: { username: enzoicKey, password: enzoicSecret } });
  if (r.status === 404) return [];
  if (r.status !== 200) throw new Error(`Enzoic responded ${r.status}`);
  const list = (Array.isArray(r.data) ? r.data : [r.data]).flatMap(u => u?.exposures || []).filter(x => x && typeof x === 'object');
  return list.map(b => ({ source: 'Enzoic', sourceUrl: 'https://www.enzoic.com', title: b.title || 'Unnamed exposure', date: b.date ? String(b.date).slice(0, 10) : '', dataClasses: b.exposedData || [], verified: true, evidence: `Exposure "${b.title || 'unnamed'}"${b.source ? ` (found via ${b.source})` : ''}`, removable: false }));
}

// Hudson Rock (free Cavalier OSINT endpoint): infostealer malware logs. Only counts and dates are kept;
// computer names, IPs, masked passwords and logins in the response are discarded.
async function hudsonRock(email) {
  const r = await http.get('https://cavalier.hudsonrock.com/api/json/v2/osint-tools/search-by-email', { params: { email } });
  if (r.status === 404) return [];
  if (r.status !== 200) throw new Error(`Hudson Rock responded ${r.status}`);
  const stealers = Array.isArray(r.data?.stealers) ? r.data.stealers : [];
  if (!stealers.length) return [];
  const dates = stealers.map(x => x.date_compromised).filter(Boolean).sort();
  const latest = dates.length ? String(dates[dates.length - 1]).slice(0, 10) : '';
  return [{ source: 'Hudson Rock', sourceUrl: 'https://www.hudsonrock.com/free-tools', title: 'Email found in info-stealer malware logs', date: latest, dataClasses: ['Saved passwords', 'Browser logins', 'Browser cookies'], verified: true, kind: 'infostealer', evidence: `Linked to ${stealers.length} infected computer(s)${latest ? `, most recent ${latest}` : ''}. Logins saved in those browsers may be exposed.`, removable: false }];
}

const PROVIDERS = () => [
  hibpKey && { name: 'Have I Been Pwned', fn: hibp, dataSent: 'Email address' },
  !hibpKey && xonEnabled && { name: 'XposedOrNot', fn: xposedOrNot, dataSent: 'Email address' },
  enzoicKey && enzoicSecret && { name: 'Enzoic', fn: enzoic, dataSent: 'SHA-256 hash of email address' },
  hudsonRockEnabled && { name: 'Hudson Rock', fn: hudsonRock, dataSent: 'Email address' },
].filter(Boolean);

// The same breach can be listed by several sources: keep one entry, note the other sources.
function dedupe(findings) {
  const out = new Map();
  for (const f of findings) {
    const k = f.kind === 'infostealer' ? 'infostealer' : String(f.title).toLowerCase().replace(/[^a-z0-9]/g, '');
    const prev = out.get(k);
    if (!prev) { out.set(k, f); continue; }
    if (!prev.source.split(', ').includes(f.source)) prev.source += `, ${f.source}`;
    prev.dataClasses = [...new Set([...prev.dataClasses, ...f.dataClasses])];
  }
  return [...out.values()];
}

function recommendations(findings) {
  const classes = new Set(findings.flatMap(f => f.dataClasses.map(c => c.toLowerCase())));
  const rec = [];
  if (!findings.length) return ['Keep using unique passwords and enable two-factor authentication.'];
  rec.push('Change the password of every affected account, and anywhere you reused it.');
  rec.push('Turn on two-factor authentication for your email and important accounts.');
  if (findings.some(f => f.kind === 'infostealer')) rec.unshift('Malware stole saved logins from a device that used this email: scan your devices with antivirus, then change passwords from a clean device and sign out of all sessions.');
  if ([...classes].some(c => c.includes('password'))) rec.push('Passwords were exposed: use a password manager to create unique passwords.');
  if ([...classes].some(c => c.includes('phone'))) rec.push('Your phone number was also exposed: expect more spam/scam calls and SMS phishing.');
  if ([...classes].some(c => c.includes('address') && !c.includes('email') && !c.includes('ip'))) rec.push('A physical address was exposed: be cautious of mail and delivery scams.');
  rec.push('Breach data cannot be deleted from leak copies; focus on securing accounts.');
  return rec;
}

module.exports = async function scanEmail(email) {
  const base = { type: 'email', target: maskEmail(email) };
  const providers = PROVIDERS();
  if (!providers.length) return { ...base, status: 'unable_to_verify', sourcesChecked: [], findings: [], message: 'No email breach provider is configured.', recommendations: [] };
  const all = [], checked = [], errors = [];
  const settled = await Promise.allSettled(providers.map(p => p.fn(email)));
  providers.forEach((p, i) => { const s = settled[i]; if (s.status === 'fulfilled') { all.push(...s.value); checked.push(p.name); } else errors.push(`${p.name}: ${s.reason?.message || 'failed'}`); });
  if (!checked.length) return { ...base, status: 'scan_failed', sourcesChecked: [], findings: [], message: errors.join('; '), recommendations: [] };
  const findings = dedupe(all);
  const breaches = findings.filter(f => f.kind !== 'infostealer').length, stealer = findings.some(f => f.kind === 'infostealer');
  const parts = [breaches && `Found in ${breaches} breach(es).`, stealer && 'Found in info-stealer malware logs.'].filter(Boolean);
  const note = errors.length ? ` Some sources failed: ${errors.join('; ')}.` : '';
  return { ...base, status: findings.length ? 'exposure_detected' : 'no_match', sourcesChecked: checked, findings, message: (parts.length ? parts.join(' ') : 'No matching record in the checked sources.') + note, recommendations: recommendations(findings) };
};
module.exports.providerNames = () => PROVIDERS().map(p => ({ name: p.name, dataSent: p.dataSent }));
