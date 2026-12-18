const { Schema, model } = require('mongoose');
const STATUSES = ['not_started', 'request_prepared', 'awaiting_approval', 'submitted', 'awaiting_verification', 'removal_confirmed', 'rejected', 'needs_user_action'];
const s = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  scan: { type: Schema.Types.ObjectId, ref: 'Scan' },
  findingId: String,
  site: { type: String, required: true },
  siteUrl: String,
  optOutUrl: String,
  method: { type: String, enum: ['web_form', 'email', 'manual'], default: 'manual' },
  dataTypes: [String],
  evidence: String,
  requestText: String,
  status: { type: String, enum: STATUSES, default: 'not_started' },
  history: [{ status: String, note: String, at: { type: Date, default: Date.now } }],
  submittedAt: Date, confirmedAt: Date,
  contactEmail: String, // privacy / grievance officer address the request is emailed to (user-supplied or from directory)
  emails: [{ kind: { type: String, enum: ['initial', 'followup'] }, to: String, subject: String, messageId: String, at: { type: Date, default: Date.now } }],
  lastEmailAt: Date,
  followUps: { type: Number, default: 0 },
  lastCheck: { at: Date, httpStatus: Number, result: String }, // automatic re-check of the listing URL
}, { timestamps: true });
module.exports = model('RemovalRequest', s);
module.exports.STATUSES = STATUSES;
