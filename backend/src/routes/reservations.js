const express = require('express');
const { query } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const validateReservationStatus = (status) => {
  return ['pending', 'confirmed', 'rejected', 'completed'].includes(status);
};

router.get('/', requireAuth, async (req, res) => {
  const skip = Number(req.query.skip) || 0;
  const limit = Number(req.query.limit) || 50;
  const status = req.query.status || null;
  const forDate = req.query.for_date || null;
  const customerId = req.query.customer_id ? Number(req.query.customer_id) : null;

  const conditions = [];
  const params = [];

  if (status) {
    params.push(status);
    conditions.push(`status = $${params.length}`);
  }

  if (forDate) {
    params.push(forDate);
    conditions.push(`reservation_date = $${params.length}`);
  }

  if (customerId) {
    params.push(customerId);
    conditions.push(`customer_id = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const result = await query(
    `SELECT * FROM reservations ${whereClause} ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, skip],
  );

  return res.json(result.rows);
});

router.post('/', async (req, res) => {
  const { customer_id, reservation_date, reservation_time, guest_count, notes } = req.body;

  if (!customer_id || !reservation_date || !reservation_time || !guest_count) {
    return res.status(400).json({ detail: 'customer_id, reservation_date, reservation_time, and guest_count are required' });
  }

  const customer = await query('SELECT id FROM customers WHERE id = $1', [customer_id]);
  if (!customer.rows.length) {
    return res.status(404).json({ detail: 'Customer not found' });
  }

  const result = await query(
    'INSERT INTO reservations (customer_id, reservation_date, reservation_time, guest_count, status, notes) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
    [customer_id, reservation_date, reservation_time, guest_count, 'pending', notes || null],
  );

  return res.status(201).json(result.rows[0]);
});

router.get('/:reservationId', requireAuth, async (req, res) => {
  const { reservationId } = req.params;
  const result = await query('SELECT * FROM reservations WHERE id = $1', [reservationId]);
  if (!result.rows.length) {
    return res.status(404).json({ detail: 'Reservation not found' });
  }
  return res.json(result.rows[0]);
});

router.put('/:reservationId', requireAuth, async (req, res) => {
  const { reservationId } = req.params;
  const { status, reservation_date, reservation_time, guest_count, notes } = req.body;

  if (status && !validateReservationStatus(status)) {
    return res.status(400).json({ detail: 'Invalid status' });
  }

  const existing = await query('SELECT * FROM reservations WHERE id = $1', [reservationId]);
  if (!existing.rows.length) {
    return res.status(404).json({ detail: 'Reservation not found' });
  }

  const updated = await query(
    `UPDATE reservations SET
      status = COALESCE($1, status),
      reservation_date = COALESCE($2, reservation_date),
      reservation_time = COALESCE($3, reservation_time),
      guest_count = COALESCE($4, guest_count),
      notes = COALESCE($5, notes)
     WHERE id = $6 RETURNING *`,
    [status, reservation_date, reservation_time, guest_count, notes, reservationId],
  );

  return res.json(updated.rows[0]);
});

module.exports = router;
