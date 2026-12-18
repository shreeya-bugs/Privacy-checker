const M = ['Profile', 'Consent', 'Scan', 'RemovalRequest', 'DataUsageLog', 'Notification'].map(n => require(`../models/${n}`));
const User = require('../models/User');
module.exports = async (userId, { account = false } = {}) => {
  await Promise.all(M.map(m => m.deleteMany({ user: userId })));
  if (account) await User.findByIdAndDelete(userId);
};
