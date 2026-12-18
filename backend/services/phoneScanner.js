const axios = require('axios');
const { parsePhoneNumberFromString } = require('libphonenumber-js/max');
const { veriphoneKey, ipqsKey, userAgent } = require('../config/env');
const { maskPhone } = require('../utils/mask');
const http = axios.create({ timeout: 15000, headers: { 'user-agent': userAgent }, validateStatus: s => s < 500 });
const LOCAL = 'libphonenumber (local validation)';

// Veriphone: carrier / line type / region lookup. Adds details, not an exposure finding.
async function veriphone(e164) {
  const r = await http.get('https://api.veriphone.io/v2/verify', { params: { phone: e164, key: veriphoneKey } });
  if (r.status !== 200 || r.data?.status !== 'success') throw new Error(`Veriphone responded ${r.status}${r.data?.status ? ` (${r.data.status})` : ''}`);
  const d = r.data;
  return { details: { carrier: d.carrier || 'unknown', lineType: d.phone_type || 'unknown', region: d.phone_region || '' }, findings: [] };
}

// IPQualityScore: spam / fraud reputation of the number. A finding only when the number is flagged.
async function ipqs(e164) {
  const r = await http.get(`https://www.ipqualityscore.com/api/json/phone/${encodeURIComponent(ipqsKey)}/${encodeURIComponent(e164)}`);
  if (r.status !== 200 || r.data?.success === false) throw new Error(`IPQualityScore: ${r.data?.message || `responded ${r.status}`}`);
  const d = r.data;
  const details = { fraudScore: d.fraud_score, recentAbuse: !!d.recent_abuse, voip: !!d.VOIP, spammer: !!d.spammer };
  const flagged = d.recent_abuse || d.fraud_score >= 85 || d.spammer;
  const findings = flagged ? [{
    source: 'IPQualityScore', sourceUrl: 'https://www.ipqualityscore.com/free-phone-number-lookup', title: 'Number reported for spam or fraud activity',
    dataClasses: ['Phone number'], verified: false, removable: false, kind: 'reputation',
    evidence: `Fraud score ${d.fraud_score}/100${d.recent_abuse ? ', recent abuse reported' : ''}${d.spammer ? ', listed as spammer' : ''}`,
  }] : [];
  return { details, findings };
}

const providers = () => [
  veriphoneKey && { name: 'Veriphone', fn: veriphone },
  ipqsKey && { name: 'IPQualityScore', fn: ipqs },
].filter(Boolean);

module.exports = async function scanPhone(e164) {
  const p = parsePhoneNumberFromString(e164 || '');
  const base = { type: 'phone', target: maskPhone(e164) };
  if (!p || !p.isValid()) return { ...base, status: 'scan_failed', sourcesChecked: [LOCAL], findings: [], message: 'Phone number is not valid for its country code.', recommendations: ['Re-enter your number with the correct country code.'] };
  const details = { country: p.country, type: p.getType() || 'unknown', international: p.formatInternational().replace(/\d(?=\d{2})/g, '•') };
  const findings = [], checked = [LOCAL], errors = [];
  const settled = await Promise.allSettled(providers().map(pr => pr.fn(p.number)));
  providers().forEach((pr, i) => {
    const s = settled[i];
    if (s.status === 'fulfilled') { checked.push(pr.name); Object.assign(details, s.value.details); findings.push(...s.value.findings); }
    else errors.push(`${pr.name}: ${s.reason?.message || 'failed'}`);
  });
  if (errors.length) details.errors = errors;
  const rec = ['Avoid publishing your number on public profiles and listings.', 'Check people-search sites manually and use the Removal Assistant if you find a listing.', 'Enable spam-call protection from your carrier or phone.'];
  if (findings.length) rec.unshift('Your number has spam/fraud reports: be extra careful with unknown calls and SMS links, and ask your carrier about spam blocking.');
  // Only IPQualityScore checks exposure/reputation; Veriphone and local validation only describe the number.
  const reputationChecked = checked.includes('IPQualityScore');
  const note = errors.length ? ` Some sources failed: ${errors.join('; ')}.` : '';
  if (!reputationChecked) return { ...base, details, status: 'unable_to_verify', sourcesChecked: checked, findings, message: `Number is valid. No phone reputation/exposure source ${ipqsKey ? 'responded' : 'is configured'}, so exposure could not be verified.${note}`, recommendations: rec };
  return { ...base, details, status: findings.length ? 'exposure_detected' : 'no_match', sourcesChecked: checked, findings, message: (findings.length ? 'Number has spam/fraud reports.' : 'No spam/fraud reports found in the checked sources.') + note, recommendations: rec };
};
module.exports.providerNames = () => providers().map(p => ({ name: p.name, dataSent: 'Phone number' }));
