// Project-defined risk scoring rules (NOT an industry standard). Score capped at 100.
const SENSITIVE = ['password', 'security question', 'credit card', 'bank', 'passport', 'government', 'social security', 'aadhaar', 'pan'];
const RULES = {
  breachEach: { points: 8, max: 40, label: 'Email found in a data breach (8 per breach, max 40)' },
  sensitiveData: { points: 20, label: 'Breach exposed passwords or financial/identity data' },
  recentBreach: { points: 10, label: 'A breach occurred within the last 2 years' },
  infostealer: { points: 25, label: 'Email found in info-stealer malware logs (saved logins stolen from a device)' },
  phoneExposed: { points: 15, label: 'Phone number flagged or found on a checked source (per source, max 30)', max: 30 },
  photoGps: { points: 20, label: 'Photo contains GPS location' },
  photoDevice: { points: 5, label: 'Photo contains device/camera details' },
  unverified: { points: 5, label: 'A check could not be verified (uncertainty)' },
};
function compute(results) {
  const b = [];
  const add = (k, n = 1) => { const r = RULES[k]; const pts = Math.min(r.points * n, r.max ?? Infinity); if (pts > 0) b.push({ rule: r.label, points: pts }); };
  const email = results.find(r => r.type === 'email');
  const breaches = (email?.findings || []).filter(f => f.kind !== 'infostealer');
  if (email?.findings?.some(f => f.kind === 'infostealer')) add('infostealer');
  if (breaches.length) {
    add('breachEach', breaches.length);
    if (breaches.some(f => f.dataClasses.some(c => SENSITIVE.some(s => c.toLowerCase().includes(s))))) add('sensitiveData');
    const cutoff = Date.now() - 2 * 365 * 864e5;
    if (breaches.some(f => Date.parse(f.date) > cutoff)) add('recentBreach');
  }
  const phone = results.find(r => r.type === 'phone');
  if (phone?.findings?.length) add('phoneExposed', phone.findings.length);
  const photo = results.find(r => r.type === 'photo');
  if (photo?.details?.gps) add('photoGps');
  if (photo?.findings?.some(f => f.title.startsWith('Camera'))) add('photoDevice');
  if (results.some(r => r.status === 'unable_to_verify')) add('unverified');
  const score = Math.min(100, b.reduce((s, x) => s + x.points, 0));
  const level = score >= 60 ? 'high' : score >= 30 ? 'medium' : score > 0 ? 'low' : 'minimal';
  return { score, level, breakdown: b };
}
module.exports = { compute, RULES };
