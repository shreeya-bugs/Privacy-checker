const { Schema, model } = require('mongoose');
module.exports = model('DataUsageLog', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  scanType: String, service: String, dataSent: String, purpose: String, consent: { type: Schema.Types.ObjectId, ref: 'Consent' },
}, { timestamps: true }));
