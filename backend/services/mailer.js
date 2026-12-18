// Sends removal requests by email through the SMTP account configured in .env (e.g. a Gmail app password).
const nodemailer = require('nodemailer');
const { smtp } = require('../config/env');
let transport;
exports.configured = () => !!(smtp.host && smtp.user && smtp.pass && smtp.from);
exports.fromAddress = () => smtp.from;
exports.send = async ({ to, replyTo, subject, text }) => {
  if (!exports.configured()) throw new Error('Email sending is not configured (SMTP settings missing in backend/.env)');
  transport ||= nodemailer.createTransport({ host: smtp.host, port: smtp.port, secure: smtp.port === 465, auth: { user: smtp.user, pass: smtp.pass } });
  const info = await transport.sendMail({ from: smtp.from, to, replyTo, subject, text });
  return info.messageId;
};
