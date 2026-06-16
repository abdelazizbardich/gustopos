const express = require('express');
const { query } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  const skip = Number(req.query.skip) || 0;
  const limit = Number(req.query.limit) || 100;

  const result = await query('SELECT * FROM customers ORDER BY created_at DESC LIMIT $1 OFFSET $2', [limit, skip]);
  return res.json(result.rows);
});

router.post('/', async (req, res) => {
  const { telegram_id, full_name, phone_number } = req.body;
  if (!full_name) {
    return res.status(400).json({ detail: 'full_name is required' });
  }

  const result = await query(
    'INSERT INTO customers (telegram_id, full_name, phone_number) VALUES ($1, $2, $3) RETURNING *',
    [telegram_id || null, full_name, phone_number || null],
  );

  return res.status(201).json(result.rows[0]);
});

router.get('/:customerId', requireAuth, async (req, res) => {
  const { customerId } = req.params;
  const result = await query('SELECT * FROM customers WHERE id = $1', [customerId]);
  if (!result.rows.length) {
    return res.status(404).json({ detail: 'Customer not found' });
  }
  return res.json(result.rows[0]);
});

router.put('/:customerId', requireAuth, async (req, res) => {
  const { customerId } = req.params;
  const { telegram_id, full_name, phone_number } = req.body;
  const existing = await query('SELECT * FROM customers WHERE id = $1', [customerId]);

  if (!existing.rows.length) {
    return res.status(404).json({ detail: 'Customer not found' });
  }

  const updated = await query(
    `UPDATE customers SET
      telegram_id = COALESCE($1, telegram_id),
      full_name = COALESCE($2, full_name),
      phone_number = COALESCE($3, phone_number)
     WHERE id = $4 RETURNING *`,
    [telegram_id || null, full_name, phone_number || null, customerId],
  );

  return res.json(updated.rows[0]);
});

module.exports = router;
