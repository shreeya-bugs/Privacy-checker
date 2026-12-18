const exifr = require('exifr');
const DEVICE = ['Make', 'Model', 'LensModel', 'Software', 'SerialNumber', 'BodySerialNumber', 'HostComputer'];
module.exports = async function scanPhoto(buffer, originalName = 'photo') {
  const base = { type: 'photo', target: originalName.slice(0, 60), sourcesChecked: ['EXIF/XMP metadata (local)'] };
  let meta;
  try { meta = await exifr.parse(buffer, { gps: true, tiff: true, exif: true, xmp: true, iptc: true }); }
  catch (e) { return { ...base, status: 'scan_failed', findings: [], message: `Could not read image metadata: ${e.message}`, recommendations: [] }; }
  meta = meta || {};
  const findings = [];
  const hasGps = typeof meta.latitude === 'number' && typeof meta.longitude === 'number';
  if (hasGps) findings.push({ source: 'Photo metadata', title: 'GPS location embedded', dataClasses: ['Precise location'], evidence: `Lat ${meta.latitude.toFixed(4)}, Lon ${meta.longitude.toFixed(4)}`, verified: true, removable: true });
  const device = DEVICE.filter(k => meta[k]).map(k => `${k}: ${meta[k]}`);
  if (device.length) findings.push({ source: 'Photo metadata', title: 'Camera / device details', dataClasses: ['Device information'], evidence: device.join(', '), verified: true, removable: true });
  const when = meta.DateTimeOriginal || meta.CreateDate;
  if (when) findings.push({ source: 'Photo metadata', title: 'Capture date and time', dataClasses: ['Timestamp'], evidence: new Date(when).toISOString(), verified: true, removable: true });
  const status = hasGps ? 'exposure_detected' : findings.length ? 'potential_match' : 'no_match';
  const rec = [];
  if (hasGps) rec.push('Remove location data before sharing: disable camera location tagging, or strip metadata when exporting.');
  if (findings.length) rec.push('Use your phone/OS "remove location/metadata" share option or a metadata-stripping tool before posting photos.');
  else rec.push('No sensitive metadata found. Keep camera location tagging off.');
  rec.push('Use the Privacy Tools page to download a copy with all metadata removed (done in your browser) and to run a reverse image search (Google Lens, TinEye, Bing, Yandex) to see where the photo is published.');
  return { ...base, status, findings, details: { gps: hasGps, fields: Object.keys(meta).length }, message: hasGps ? 'Photo contains GPS coordinates.' : findings.length ? 'Photo contains identifying metadata (no GPS).' : 'No sensitive metadata found.', recommendations: rec };
};
