require('dotenv').config();
const need = (k, d) => { const v = process.env[k] ?? d; if (v === undefined) throw new Error(`Missing env ${k}`); return v; };
module.exports = {
  port: Number(process.env.PORT || 5000),
  mongoUri: need('MONGODB_URI', 'mongodb://127.0.0.1:27017/privacy_checker'),
  jwtSecret: need('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  hibpKey: process.env.HIBP_API_KEY || '',
  xonEnabled: (process.env.XPOSEDORNOT_ENABLED || 'true') === 'true',
  enzoicKey: process.env.ENZOIC_API_KEY || '',
  enzoicSecret: process.env.ENZOIC_API_SECRET || '',
  hudsonRockEnabled: (process.env.HUDSONROCK_ENABLED || 'true') === 'true',
  veriphoneKey: process.env.VERIPHONE_API_KEY || '',
  ipqsKey: process.env.IPQS_API_KEY || '',
  smtp: {
    host: process.env.SMTP_HOST || '', port: Number(process.env.SMTP_PORT || 465),
    user: process.env.SMTP_USER || '', pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
  },
  followUpDays: Number(process.env.REMOVAL_FOLLOWUP_DAYS || 30),
  maxFollowUps: Number(process.env.REMOVAL_MAX_FOLLOWUPS || 2),
  removalJobsEnabled: (process.env.REMOVAL_JOBS_ENABLED || 'true') === 'true',
  userAgent: 'PrivacyExposureChecker-StudentProject',
};
