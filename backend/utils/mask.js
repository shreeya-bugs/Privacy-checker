exports.maskEmail = (e = '') => { const [u, d] = e.split('@'); return d ? `${u.slice(0, 2)}${'*'.repeat(Math.max(1, u.length - 2))}@${d}` : '***'; };
exports.maskPhone = (p = '') => p.length > 4 ? `${p.slice(0, 3)}${'*'.repeat(p.length - 5)}${p.slice(-2)}` : '***';
