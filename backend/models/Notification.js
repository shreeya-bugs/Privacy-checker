const { Schema, model } = require('mongoose');
module.exports = model('Notification', new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  kind: { type: String, enum: ['new_finding', 'removal_update', 'info'], default: 'info' },
  message: String, read: { type: Boolean, default: false }, link: String,
}, { timestamps: true }));
