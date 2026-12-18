const AppError = require('../utils/AppError');
const dir = require('../data/optOutDirectory');
const NEXT = {
  not_started: ['request_prepared'],
  request_prepared: ['awaiting_approval', 'request_prepared'],
  awaiting_approval: ['submitted', 'needs_user_action', 'request_prepared'],
  needs_user_action: ['submitted', 'request_prepared'],
  submitted: ['awaiting_verification', 'rejected', 'needs_user_action'],
  awaiting_verification: ['removal_confirmed', 'rejected', 'needs_user_action'],
  rejected: ['request_prepared'],
  removal_confirmed: [],
};
exports.canMove = (from, to) => (NEXT[from] || []).includes(to);
exports.transition = (req, to, note) => {
  if (!exports.canMove(req.status, to)) throw new AppError(400, `Cannot move from "${req.status}" to "${to}"`);
  req.status = to; req.history.push({ status: to, note });
  if (to === 'submitted') req.submittedAt = new Date();
  if (to === 'removal_confirmed') req.confirmedAt = new Date();
};
exports.buildLetter = ({ userName, site, siteUrl, dataTypes, evidence }) => `Subject: Request to remove my personal information

To the Privacy Team at ${site},

I am writing to request the removal of my personal information from your website and any associated databases.

Listing / page: ${siteUrl || '[URL of the listing]'}
Information to remove: ${(dataTypes?.length ? dataTypes : ['[e.g. phone number]']).join(', ')}
${evidence ? `Details: ${evidence}\n` : ''}
I did not consent to the publication of this information. Under applicable data-protection law (for example the GDPR, CCPA/CPRA or India's Digital Personal Data Protection Act, 2023, as applicable to you), I request that you:
1. Delete the information listed above and stop displaying it.
2. Stop selling or sharing it with third parties.
3. Confirm in writing when the removal is complete.

Please contact me only to verify my identity if strictly required.

Sincerely,
${userName}`;
exports.buildFollowUp = ({ userName, site, siteUrl, sentAt, n }) => `To the Privacy Team at ${site},

This is follow-up #${n} to my request sent on ${new Date(sentAt).toISOString().slice(0, 10)} asking you to delete my personal information${siteUrl ? ` (listing: ${siteUrl})` : ''}.

I have not yet received confirmation that the information was removed. Data-protection laws (such as India's DPDP Act, 2023, the GDPR and the CCPA/CPRA) require a response within a set period (generally one month under the GDPR and 45 days under the CCPA). Please complete the deletion and confirm in writing.

If I do not receive a response, I may raise a complaint with the relevant data protection authority.

Sincerely,
${userName}`;
exports.guidance = (key) => key && dir[key] ? { ...dir[key], key } : null;
// Removal can be sent automatically by email when SMTP is configured and a privacy contact email is known.
exports.automationSupported = (r) => require('./mailer').configured() && !!r?.contactEmail;
