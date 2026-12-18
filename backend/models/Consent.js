const { Schema, model } = require('mongoose');
const s = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  scanType: { type: String, enum: ['email', 'phone', 'photo'], required: true },
  version: { type: String, required: true },
  disclosure: { type: Object, required: true }, // snapshot of what the user was shown
  grantedAt: { type: Date, default: Date.now },
  revokedAt: Date,
}, { timestamps: true });
s.virtual('active').get(function () { return !this.revokedAt; });
s.set('toJSON', { virtuals: true });
module.exports = model('Consent', s);
