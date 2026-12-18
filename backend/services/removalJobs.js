// Daily background job for emailed removal requests:
// 1) re-checks the listing URL and, if it is gone (404/410), asks the user to verify (never auto-confirms);
// 2) sends a polite follow-up if there is no outcome after REMOVAL_FOLLOWUP_DAYS, up to REMOVAL_MAX_FOLLOWUPS times;
// 3) after the last follow-up goes unanswered, moves the request to "needs user action" with escalation advice.
const cron = require('node-cron');
const axios = require('axios');
const RR = require('../models/RemovalRequest');
const User = require('../models/User');
const Notification = require('../models/Notification');
const svc = require('./removalService');
const mailer = require('./mailer');
const { followUpDays, maxFollowUps, userAgent } = require('../config/env');
const DAY = 864e5;

async function checkListing(r) {
  if (!r.siteUrl) return;
  let status = 0;
  try { status = (await axios.get(r.siteUrl, { timeout: 15000, maxRedirects: 5, headers: { 'user-agent': userAgent }, validateStatus: () => true })).status; } catch { status = 0; }
  const gone = status === 404 || status === 410;
  r.lastCheck = { at: new Date(), httpStatus: status, result: gone ? 'listing_gone' : status >= 200 && status < 300 ? 'still_online' : 'unknown' };
  if (gone && r.status === 'submitted') {
    svc.transition(r, 'awaiting_verification', `Automatic check: the listing URL now returns ${status}. Please open it and confirm the removal yourself.`);
    await Notification.create({ user: r.user, kind: 'removal_update', message: `${r.site}: your listing seems to be gone. Please check and confirm.`, link: `/removals/${r._id}` });
  }
}

async function followUp(r) {
  if (r.status !== 'submitted' || !r.contactEmail || !r.lastEmailAt) return;
  if (Date.now() - r.lastEmailAt.getTime() < followUpDays * DAY) return;
  if (r.followUps >= maxFollowUps) {
    svc.transition(r, 'needs_user_action', `No reply after ${r.followUps} follow-up(s). Consider a complaint to the data protection authority (India: Data Protection Board; EU: your national DPA; California: CPPA).`);
    await Notification.create({ user: r.user, kind: 'removal_update', message: `${r.site} has not responded to your removal request. Next steps are in the request.`, link: `/removals/${r._id}` });
    return;
  }
  const user = await User.findById(r.user);
  if (!user) return;
  const subject = `Follow-up: Request to remove my personal information (sent ${r.submittedAt.toISOString().slice(0, 10)})`;
  const text = svc.buildFollowUp({ userName: user.name, site: r.site, siteUrl: r.siteUrl, sentAt: r.submittedAt, n: r.followUps + 1 });
  const messageId = await mailer.send({ to: r.contactEmail, replyTo: user.email, subject, text });
  r.emails.push({ kind: 'followup', to: r.contactEmail, subject, messageId });
  r.followUps += 1; r.lastEmailAt = new Date();
  r.history.push({ status: r.status, note: `Follow-up #${r.followUps} emailed to ${r.contactEmail}` });
}

exports.runOnce = async () => {
  const list = await RR.find({ status: { $in: ['submitted', 'awaiting_verification'] }, method: 'email' });
  for (const r of list) {
    try { await checkListing(r); if (mailer.configured()) await followUp(r); await r.save(); }
    catch (e) { console.error(`Removal job failed for ${r._id}:`, e.message); }
  }
  return list.length;
};
exports.start = () => cron.schedule('0 9 * * *', () => exports.runOnce().catch(e => console.error('Removal job:', e.message))); // every day at 09:00 local time
