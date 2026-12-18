const Consent = require('../models/Consent');
const D = require('../data/disclosures');
const AppError = require('../utils/AppError');
exports.disclosures = (_req, res) => res.json({ version: D.VERSION, items: D.get() });
exports.list = async (req, res) => res.json(await Consent.find({ user: req.userId }).sort({ createdAt: -1 }));
exports.active = (userId) => Consent.find({ user: userId, revokedAt: null, version: D.VERSION });
exports.grant = async (req, res) => {
  const { scanType } = req.body;
  const existing = await Consent.findOne({ user: req.userId, scanType, revokedAt: null, version: D.VERSION });
  if (existing) return res.json(existing);
  res.status(201).json(await Consent.create({ user: req.userId, scanType, version: D.VERSION, disclosure: D.get()[scanType] }));
};
exports.revoke = async (req, res) => {
  const r = await Consent.updateMany({ user: req.userId, scanType: req.params.scanType, revokedAt: null }, { revokedAt: new Date() });
  if (!r.modifiedCount) throw new AppError(404, 'No active consent for this scan type');
  res.json({ revoked: r.modifiedCount });
};
