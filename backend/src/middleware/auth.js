const jwt = require('jsonwebtoken');
const { query } = require('../db');
const config = require('../config');

const getToken = (req) => {
  const authHeader = req.headers.authorization || '';
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return null;
  }
  return parts[1];
};

const getUserFromToken = async (token) => {
  if (!token) {
    return null;
  }

  try {
    const payload = jwt.verify(token, config.SECRET_KEY);
    const userId = Number(payload.sub);
    if (!userId) {
      return null;
    }

    const { rows } = await query(
      'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = $1',
      [userId],
    );

    const user = rows[0];
    if (!user || !user.is_active) {
      return null;
    }
    return user;
  } catch (error) {
    return null;
  }
};

const requireAuth = async (req, res, next) => {
  const token = getToken(req);
  const user = await getUserFromToken(token);

  if (!user) {
    return res.status(401).json({ detail: 'Authentication required' });
  }

  req.user = user;
  return next();
};

const requireAdmin = async (req, res, next) => {
  const token = getToken(req);
  const user = await getUserFromToken(token);

  if (!user) {
    return res.status(401).json({ detail: 'Authentication required' });
  }

  if (user.role !== 'admin') {
    return res.status(403).json({ detail: 'Admin access required' });
  }

  req.user = user;
  return next();
};

module.exports = {
  requireAuth,
  requireAdmin,
};
