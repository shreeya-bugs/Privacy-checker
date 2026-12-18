const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config/env');
const AppError = require('../utils/AppError');
module.exports = (req, _res, next) => {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) throw new AppError(401, 'Authentication required');
  try { req.userId = jwt.verify(token, jwtSecret).sub; next(); } catch { throw new AppError(401, 'Invalid or expired token'); }
};
