const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/auth');
const authMiddleware = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) return res.status(401).json({ error: 'No token provided' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); } catch { res.status(401).json({ error: 'Invalid token' }); }
};
const requireRole = (role) => (req, res, next) => req.user?.role === role ? next() : res.status(403).json({ error: 'Forbidden' });
module.exports = authMiddleware;
module.exports.requireRole = requireRole;
