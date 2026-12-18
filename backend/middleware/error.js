module.exports = (err, _req, res, _next) => {
  if (err.code === 11000) return res.status(409).json({ message: 'Already exists' });
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  if (err.name === 'MulterError') return res.status(400).json({ message: err.message });
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ message: status >= 500 ? 'Internal server error' : err.message, details: err.details });
};
