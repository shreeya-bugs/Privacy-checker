const AppError = require('../utils/AppError');
module.exports = (schema, where = 'body') => (req, _res, next) => {
  const r = schema.safeParse(req[where]);
  if (!r.success) throw new AppError(400, 'Validation failed', r.error.issues.map(i => ({ path: i.path.join('.'), message: i.message })));
  if (where === 'body') req.body = r.data; else req.valid = r.data;
  next();
};
