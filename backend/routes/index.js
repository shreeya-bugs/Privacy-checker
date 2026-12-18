const { Router } = require('express');
const multer = require('multer');
const { rateLimit } = require('express-rate-limit');
const auth = require('../middleware/auth');
const v = require('../middleware/validate');
const S = require('../utils/schemas');
const A = require('../controllers/authController');
const P = require('../controllers/profileController');
const C = require('../controllers/consentController');
const Sc = require('../controllers/scanController');
const R = require('../controllers/removalController');
const D = require('../controllers/dashboardController');
const AppError = require('../utils/AppError');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_q, f, cb) => /^image\/(jpeg|png|heic|heif|tiff|webp)$/.test(f.mimetype) ? cb(null, true) : cb(new AppError(400, 'Only JPEG, PNG, HEIC, TIFF or WebP images are allowed')) });
const authLimit = rateLimit({ windowMs: 15 * 60e3, limit: 20, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts, try again later' } });
const scanLimit = rateLimit({ windowMs: 60 * 60e3, limit: 10, keyGenerator: q => q.userId, message: { message: 'Scan limit reached (10/hour)' } });

const r = Router();
r.get('/health', (_q, s) => s.json({ ok: true }));
r.post('/auth/register', authLimit, v(S.register), A.register);
r.post('/auth/login', authLimit, v(S.login), A.login);
r.use(auth);
r.get('/auth/me', A.me);
r.patch('/account', v(S.account), A.update);
r.post('/account/password', v(S.changePassword), A.changePassword);
r.delete('/account', v(S.deleteAccount), A.remove);
r.get('/account/export', D.exportData);
r.get('/account/usage-logs', D.usageLogs);

r.get('/profile', P.get);
r.put('/profile', v(S.profile), P.upsert);
r.delete('/profile', P.remove);

r.get('/consents/disclosures', C.disclosures);
r.get('/consents', C.list);
r.post('/consents', v(S.consent), C.grant);
r.delete('/consents/:scanType', C.revoke);

r.post('/scans', scanLimit, upload.single('photo'), Sc.start);
r.get('/scans', Sc.list);
r.get('/scans/risk-rules', Sc.riskRules);
r.delete('/scans', Sc.removeAll);
r.get('/scans/:id', Sc.get);
r.delete('/scans/:id', Sc.remove);

r.get('/removals/directory', R.directory);
r.get('/removals', R.list);
r.post('/removals', v(S.removalCreate), R.create);
r.get('/removals/:id', R.get);
r.put('/removals/:id/text', v(S.removalText), R.editText);
r.put('/removals/:id/contact', v(S.removalContact), R.setContact);
r.post('/removals/:id/review', R.review);
r.post('/removals/:id/approve', R.approve);
r.post('/removals/:id/status', v(S.removalStatus), R.setStatus);
r.delete('/removals/:id', R.remove);

r.get('/dashboard', D.centre);
r.get('/notifications', D.notifications);
r.post('/notifications/read-all', D.readAll);
module.exports = r;
