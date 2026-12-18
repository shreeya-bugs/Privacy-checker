const { Schema, model } = require('mongoose');
const s = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  emailAlerts: { type: Boolean, default: false },
}, { timestamps: true });
module.exports = model('User', s);
