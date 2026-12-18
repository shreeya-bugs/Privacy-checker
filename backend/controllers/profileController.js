const { parsePhoneNumberFromString } = require('libphonenumber-js/max');
const Profile = require('../models/Profile');
const AppError = require('../utils/AppError');
exports.get = async (req, res) => res.json(await Profile.findOne({ user: req.userId }) || {});
exports.upsert = async (req, res) => {
  const { email, phone } = req.body; const upd = {}, unset = {};
  if (email !== undefined) email ? upd.email = email : unset.email = 1;
  if (phone !== undefined) {
    if (!phone) { unset.phone = 1; unset.phoneCountry = 1; }
    else { const p = parsePhoneNumberFromString(phone); if (!p || !p.isValid()) throw new AppError(400, 'Invalid phone number. Include the country code, e.g. +91 98765 43210'); upd.phone = p.number; upd.phoneCountry = p.country; }
  }
  res.json(await Profile.findOneAndUpdate({ user: req.userId }, { $set: upd, $unset: unset }, { new: true, upsert: true }));
};
exports.remove = async (req, res) => { await Profile.deleteOne({ user: req.userId }); res.status(204).end(); };
