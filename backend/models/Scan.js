const { Schema, model } = require('mongoose');
const STATUS = ['no_match', 'exposure_detected', 'potential_match', 'unable_to_verify', 'scan_failed', 'skipped'];
const finding = new Schema({
  source: String, sourceUrl: String, title: String, date: String,
  dataClasses: [String], evidence: String, verified: Boolean,
  removable: Boolean, optOutKey: String,
  kind: String, // 'breach' (default) | 'infostealer' | 'reputation'
}, { _id: true });
const result = new Schema({
  type: { type: String, enum: ['email', 'phone', 'photo'] },
  status: { type: String, enum: STATUS },
  target: String, // masked
  sourcesChecked: [String],
  findings: [finding],
  details: Object,
  message: String,
  recommendations: [String],
}, { _id: false });
const s = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  results: [result],
  risk: { score: Number, level: String, breakdown: [{ rule: String, points: Number }] },
  recommendations: [String],
  comparison: Object,
}, { timestamps: true });
module.exports = model('Scan', s);
module.exports.STATUS = STATUS;
