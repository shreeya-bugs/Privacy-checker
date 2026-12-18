const RR = require('../models/RemovalRequest');
const Scan = require('../models/Scan');
const User = require('../models/User');
const Notification = require('../models/Notification');
const svc = require('../services/removalService');
const dir = require('../data/optOutDirectory');
const AppError = require('../utils/AppError');
const mailer = require('../services/mailer');
const own = async (req) => { const r = await RR.findOne({ _id: req.params.id, user: req.userId }); if (!r) throw new AppError(404, 'Removal request not found'); return r; };
const withGuide = r => ({ ...r.toObject(), guidance: svc.guidance(dir.findByUrl(r.optOutUrl || r.siteUrl)), automationSupported: svc.automationSupported(r), emailConfigured: mailer.configured(), emailFrom: mailer.fromAddress() || null });

exports.directory = (_req, res) => res.json(Object.entries(dir).filter(([, v]) => v.domain).map(([key, v]) => ({ key, ...v })));
exports.list = async (req, res) => res.json(await RR.find({ user: req.userId }).sort({ updatedAt: -1 }));
exports.get = async (req, res) => res.json(withGuide(await own(req)));
exports.create = async (req, res) => {
  const user = await User.findById(req.userId);
  let { site, siteUrl, dataTypes = [], evidence, scanId, findingId, directoryKey, contactEmail } = req.body;
  if (scanId && findingId) {
    const scan = await Scan.findOne({ _id: scanId, user: req.userId }); if (!scan) throw new AppError(404, 'Scan not found');
    const f = scan.results.flatMap(r => r.findings).find(x => x._id.toString() === findingId); if (!f) throw new AppError(404, 'Finding not found');
    if (!f.removable) throw new AppError(400, 'This finding cannot be removed by request (e.g. breach data). Follow the recommendations instead.');
    site = f.source; siteUrl = f.sourceUrl; dataTypes = f.dataClasses; evidence = f.evidence; directoryKey = f.optOutKey;
  }
  const g = svc.guidance(directoryKey || dir.findByUrl(siteUrl));
  if (!site && g) site = g.site;
  if (!site) throw new AppError(400, 'Site name is required');
  const r = new RR({ user: req.userId, scan: scanId, findingId, site, siteUrl, optOutUrl: g?.optOutUrl, method: g?.method || 'manual', contactEmail: contactEmail || g?.privacyEmail || undefined, dataTypes, evidence, history: [{ status: 'not_started' }] });
  r.requestText = svc.buildLetter({ userName: user.name, site, siteUrl, dataTypes, evidence });
  svc.transition(r, 'request_prepared', 'Removal request generated');
  await r.save(); res.status(201).json(withGuide(r));
};
exports.editText = async (req, res) => { const r = await own(req); if (!['request_prepared', 'awaiting_approval', 'rejected'].includes(r.status)) throw new AppError(400, 'Request can no longer be edited'); r.requestText = req.body.requestText; if (r.status === 'rejected') svc.transition(r, 'request_prepared', 'Edited after rejection'); await r.save(); res.json(withGuide(r)); };
exports.review = async (req, res) => { const r = await own(req); svc.transition(r, 'awaiting_approval', 'Shown to user for approval'); await r.save(); res.json(withGuide(r)); };
exports.setContact = async (req, res) => {
  const r = await own(req);
  if (!['request_prepared', 'awaiting_approval', 'needs_user_action', 'rejected'].includes(r.status)) throw new AppError(400, 'Contact can no longer be changed');
  r.contactEmail = req.body.contactEmail || undefined; await r.save(); res.json(withGuide(r));
};
// Approval is the user's one-time consent to email this request (and the automatic follow-ups) to the contact shown.
exports.approve = async (req, res) => {
  const r = await own(req);
  if (svc.automationSupported(r)) {
    if (r.status !== 'awaiting_approval') throw new AppError(400, `Cannot approve from "${r.status}"`);
    const user = await User.findById(req.userId);
    const subject = 'Request to remove my personal information';
    const body = r.requestText.replace(/^Subject:.*\n+/, '');
    let messageId;
    try { messageId = await mailer.send({ to: r.contactEmail, replyTo: user.email, subject, text: body }); }
    catch (e) { throw new AppError(502, `Could not send the email: ${e.message}`); }
    r.method = 'email';
    r.emails.push({ kind: 'initial', to: r.contactEmail, subject, messageId }); r.lastEmailAt = new Date();
    svc.transition(r, 'submitted', `Approved and emailed to ${r.contactEmail}. Automatic follow-ups and listing checks are on.`);
  } else svc.transition(r, 'needs_user_action', 'Approved. No official removal API: submit through the site\'s own opt-out process, then mark as submitted.');
  await r.save(); res.json(withGuide(r));
};
exports.setStatus = async (req, res) => {
  const r = await own(req); svc.transition(r, req.body.status, req.body.note);
  await r.save();
  await Notification.create({ user: req.userId, kind: 'removal_update', message: `Removal request for ${r.site}: ${req.body.status.replace(/_/g, ' ')}`, link: `/removals/${r._id}` });
  res.json(withGuide(r));
};
exports.remove = async (req, res) => { await RR.deleteOne({ _id: req.params.id, user: req.userId }); res.status(204).end(); };
