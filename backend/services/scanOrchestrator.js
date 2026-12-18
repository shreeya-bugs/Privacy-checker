const Scan = require('../models/Scan');
const DataUsageLog = require('../models/DataUsageLog');
const Notification = require('../models/Notification');
const scanEmail = require('./emailScanner');
const scanPhone = require('./phoneScanner');
const scanPhoto = require('./photoScanner');
const risk = require('../utils/riskScore');
const dir = require('../data/optOutDirectory');

const fkey = f => `${f.source}|${f.title}`;
function compare(prev, results, score) {
  if (!prev) return null;
  const old = new Set(prev.results.flatMap(r => r.findings.map(fkey)));
  const now = new Set(results.flatMap(r => r.findings.map(fkey)));
  return { previousScan: prev._id, previousScore: prev.risk?.score ?? 0, scoreChange: score - (prev.risk?.score ?? 0), newFindings: [...now].filter(k => !old.has(k)), resolvedFindings: [...old].filter(k => !now.has(k)) };
}

exports.run = async ({ userId, types, profile, photo, consents }) => {
  const log = (scanType, service, dataSent, purpose) => DataUsageLog.create({ user: userId, scanType, service, dataSent, purpose, consent: consents[scanType]?._id });
  const jobs = types.map(async t => {
    if (t === 'email') { for (const p of scanEmail.providerNames()) await log('email', p.name, p.dataSent, p.name === 'Hudson Rock' ? 'Info-stealer malware log lookup' : 'Breach lookup'); return scanEmail(profile.email); }
    if (t === 'phone') { for (const p of scanPhone.providerNames()) await log('phone', p.name, p.dataSent, p.name === 'Veriphone' ? 'Carrier and line-type lookup' : 'Spam/fraud reputation lookup'); return scanPhone(profile.phone); }
    if (t === 'photo') return scanPhoto(photo.buffer, photo.originalname);
  });
  const settled = await Promise.allSettled(jobs); // independent & parallel
  const results = settled.map((s, i) => s.status === 'fulfilled' ? s.value : { type: types[i], status: 'scan_failed', findings: [], sourcesChecked: [], message: s.reason?.message || 'Scan failed', recommendations: [] });
  for (const r of results) for (const f of r.findings) { const k = dir.findByUrl(f.sourceUrl); if (k) { f.optOutKey = k; f.removable = true; } }
  const rk = risk.compute(results);
  const prev = await Scan.findOne({ user: userId }).sort({ createdAt: -1 });
  const comparison = compare(prev, results, rk.score);
  const recommendations = [...new Set(results.flatMap(r => r.recommendations || []))];
  const scan = await Scan.create({ user: userId, results, risk: rk, recommendations, comparison });
  if (comparison?.newFindings.length) await Notification.create({ user: userId, kind: 'new_finding', message: `${comparison.newFindings.length} new finding(s) since your last scan.`, link: `/reports/${scan._id}` });
  return scan;
};
