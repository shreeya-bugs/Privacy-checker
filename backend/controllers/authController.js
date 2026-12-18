const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { jwtSecret, jwtExpiresIn } = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const deleteUserData = require('../services/deleteUserData');
const sign = u => jwt.sign({ sub: u._id.toString() }, jwtSecret, { expiresIn: jwtExpiresIn });
const pub = u => ({ id: u._id, name: u.name, email: u.email, emailAlerts: u.emailAlerts, createdAt: u.createdAt });

exports.register = async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email })) throw new AppError(409, 'An account with this email already exists');
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  res.status(201).json({ token: sign(user), user: pub(user) });
};
exports.login = async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) throw new AppError(401, 'Invalid email or password');
  res.json({ token: sign(user), user: pub(user) });
};
exports.me = async (req, res) => { const u = await User.findById(req.userId); if (!u) throw new AppError(404, 'User not found'); res.json(pub(u)); };
exports.update = async (req, res) => { const u = await User.findByIdAndUpdate(req.userId, req.body, { new: true }); res.json(pub(u)); };
exports.changePassword = async (req, res) => {
  const u = await User.findById(req.userId).select('+passwordHash');
  if (!(await bcrypt.compare(req.body.currentPassword, u.passwordHash))) throw new AppError(400, 'Current password is incorrect');
  u.passwordHash = await bcrypt.hash(req.body.newPassword, 12); await u.save(); res.json({ ok: true });
};
exports.remove = async (req, res) => {
  const u = await User.findById(req.userId).select('+passwordHash');
  if (!(await bcrypt.compare(req.body.password, u.passwordHash))) throw new AppError(400, 'Password is incorrect');
  await deleteUserData(req.userId, { account: true }); res.status(204).end();
};
