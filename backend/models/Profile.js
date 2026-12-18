const { Schema, model } = require('mongoose');
const s = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User', unique: true, required: true },
  email: { type: String, lowercase: true, trim: true },
  phone: { type: String, trim: true }, // E.164
  phoneCountry: String,
}, { timestamps: true });
module.exports = model('Profile', s);
