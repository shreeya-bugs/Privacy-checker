const Scan = require('../models/Scan');
const RR = require('../models/RemovalRequest');
const Profile = require('../models/Profile');
const Consent = require('../models/Consent');
const Notification = require('../models/Notification');
const DataUsageLog = require('../models/DataUsageLog');
const User = require('../models/User');
const PENDING = ['request_prepared', 'awaiting_approval', 'submitted', 'awaiting_verification', 'needs_user_action'];

exports.centre = async (req, res) => {
  const [latest, history, removals, profile] = await Promise.all([
    Scan.findOne({ user: req.userId }).sort({ createdAt: -1 }),
    Scan.find({ user: req.userId }).sort({ createdAt: 1 }).select('createdAt risk.score'),
    RR.find({ user: req.userId }).sort({ updatedAt: -1 }),
    Profile.findOne({ user: req.userId }),
  ]);
  const removalKeys = new Set(removals.map(r => r.findingId));
  const unresolved = latest ? latest.results.flatMap(r => r.findings.map(f => ({ scanId: latest._id, type: r.type, ...f.toObject(), removalStarted: removalKeys.has(f._id.toString()) }))) : [];
  const checklist = [
    { item: 'Add email and phone to your profile', done: !!(profile?.email && profile?.phone) },
    { item: 'Run your first privacy scan', done: !!latest },
    { item: 'Review every exposure in your latest report', done: !!latest && unresolved.length === 0 },
    { item: 'Start removal requests for removable exposures', done: unresolved.filter(f => f.removable).every(f => f.removalStarted) },
    { item: 'Change passwords for breached accounts and enable 2FA', done: false, manual: true },
    { item: 'Turn off location tagging in your camera app', done: false, manual: true },
    { item: 'Re-scan monthly to monitor changes', done: !!latest && Date.now() - latest.createdAt < 30 * 864e5 },
  ];
  res.json({
    risk: latest?.risk || null, latestScanId: latest?._id || null, lastScanAt: latest?.createdAt || null,
    exposureSummary: latest ? latest.results.map(r => ({ type: r.type, status: r.status, count: r.findings.length })) : [],
    recommendations: latest?.recommendations || [],
    removals: { pending: removals.filter(r => PENDING.includes(r.status)), completed: removals.filter(r => r.status === 'removal_confirmed'), rejected: removals.filter(r => r.status === 'rejected') },
    unresolved, checklist, scoreTrend: history.map(h => ({ at: h.createdAt, score: h.risk?.score ?? 0 })),
  });
};
exports.notifications = async (req, res) => res.json(await Notification.find({ user: req.userId }).sort({ createdAt: -1 }).limit(50));
exports.readAll = async (req, res) => { await Notification.updateMany({ user: req.userId, read: false }, { read: true }); res.json({ ok: true }); };
exports.usageLogs = async (req, res) => res.json(await DataUsageLog.find({ user: req.userId }).sort({ createdAt: -1 }).limit(200));
exports.exportData = async (req, res) => {
  const [user, profile, consents, scans, removals, logs] = await Promise.all([User.findById(req.userId), Profile.findOne({ user: req.userId }), Consent.find({ user: req.userId }), Scan.find({ user: req.userId }), RR.find({ user: req.userId }), DataUsageLog.find({ user: req.userId })]);
  res.attachment('my-privacy-data.json').json({ exportedAt: new Date(), user, profile, consents, scans, removalRequests: removals, dataUsageLogs: logs });
};
