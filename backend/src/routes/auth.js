const express = require('express');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { query } = require('../db');
const config = require('../config');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();

const signToken = (user) => {
  return jwt.sign({ sub: String(user.id), role: user.role }, config.SECRET_KEY, {
    expiresIn: `${config.ACCESS_TOKEN_EXPIRE_MINUTES}m`,
  });
};

const sanitizeUser = (user) => {
  const { password_hash, ...payload } = user;
  return payload;
};

router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ detail: 'Email and password are required' });
  }

  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
  const user = rows[0];

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ detail: 'Invalid credentials' });
  }

  if (!user.is_active) {
    return res.status(403).json({ detail: 'Account is disabled' });
  }

  const access_token = signToken(user);
  return res.json({ access_token, user: sanitizeUser(user) });
});

router.get('/me', requireAuth, (req, res) => {
  return res.json(req.user);
});

router.post('/users', requireAdmin, async (req, res) => {
  const { name, email, password, role } = req.body;
  const allowedRoles = ['admin', 'staff'];

  if (!name || !email || !password || !role) {
    return res.status(400).json({ detail: 'Name, email, password, and role are required' });
  }

  if (!allowedRoles.includes(role)) {
    return res.status(400).json({ detail: 'Invalid role' });
  }

  const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rows.length > 0) {
    return res.status(400).json({ detail: 'Email already registered' });
  }

  const password_hash = bcrypt.hashSync(password, 10);
  const result = await query(
    'INSERT INTO users (name, email, password_hash, role, is_active) VALUES ($1, $2, $3, $4, true) RETURNING id, name, email, role, is_active, created_at',
    [name, email.toLowerCase(), password_hash, role],
  );

  return res.status(201).json(result.rows[0]);
});

module.exports = router;
