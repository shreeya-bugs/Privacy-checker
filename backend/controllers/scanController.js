const Scan = require('../models/Scan');
const Profile = require('../models/Profile');
const AppError = require('../utils/AppError');
const { active } = require('./consentController');
const orchestrator = require('../services/scanOrchestrator');

exports.start = async (req, res) => {
  let types; try { types = JSON.parse(req.body.types || '[]'); } catch { types = []; }
  types = [...new Set(types)].filter(t => ['email', 'phone', 'photo'].includes(t));
  if (!types.length) throw new AppError(400, 'Select at least one check');
  const consents = Object.fromEntries((await active(req.userId)).map(c => [c.scanType, c]));
  const missing = types.filter(t => !consents[t]);
  if (missing.length) throw new AppError(403, `Consent required before scanning: ${missing.join(', ')}`);
  const profile = await Profile.findOne({ user: req.userId }) || {};
  if (types.includes('email') && !profile.email) throw new AppError(400, 'Add an email address to your profile first');
  if (types.includes('phone') && !profile.phone) throw new AppError(400, 'Add a phone number to your profile first');
  if (types.includes('photo') && !req.file) throw new AppError(400, 'Upload a photo for the photo check');
  const scan = await orchestrator.run({ userId: req.userId, types, profile, photo: req.file, consents });
  if (req.file) req.file.buffer = null; // photo discarded, never written to disk/DB
  res.status(201).json(scan);
};
exports.list = async (req, res) => res.json(await Scan.find({ user: req.userId }).sort({ createdAt: -1 }).select('createdAt risk results.type results.status comparison.scoreChange'));
exports.get = async (req, res) => { const s = await Scan.findOne({ _id: req.params.id, user: req.userId }); if (!s) throw new AppError(404, 'Scan not found'); res.json(s); };
exports.remove = async (req, res) => { await Scan.deleteOne({ _id: req.params.id, user: req.userId }); res.status(204).end(); };
exports.removeAll = async (req, res) => { await Scan.deleteMany({ user: req.userId }); res.status(204).end(); };
exports.riskRules = (_req, res) => res.json(require('../utils/riskScore').RULES);
