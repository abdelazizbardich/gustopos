const express = require('express');
const { query } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const validateOrderStatus = (status) => {
  return ['new', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'].includes(status);
};

router.get('/', requireAuth, async (req, res) => {
  const skip = Number(req.query.skip) || 0;
  const limit = Number(req.query.limit) || 50;
  const status = req.query.status || null;
  const customerId = req.query.customer_id ? Number(req.query.customer_id) : null;
  const dateFrom = req.query.date_from || null;
  const dateTo = req.query.date_to || null;

  const conditions = [];
  const params = [];

  if (status) {
    params.push(status);
    conditions.push(`o.status = $${params.length}`);
  }

  if (customerId) {
    params.push(customerId);
    conditions.push(`o.customer_id = $${params.length}`);
  }

  if (dateFrom) {
    params.push(dateFrom);
    conditions.push(`o.created_at::date >= $${params.length}`);
  }

  if (dateTo) {
    params.push(dateTo);
    conditions.push(`o.created_at::date <= $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const orders = await query(
    `SELECT o.*, c.full_name AS customer_full_name, c.phone_number AS customer_phone_number
     FROM orders o
     JOIN customers c ON c.id = o.customer_id
     ${whereClause}
     ORDER BY o.created_at DESC
     LIMIT $${params.length + 1} OFFSET $${params.length + 2}`,
    [...params, limit, skip],
  );

  const rows = await Promise.all(orders.rows.map(async (order) => {
    const items = await query('SELECT oi.*, p.name AS product_name, p.description AS product_description FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = $1', [order.id]);
    return {
      ...order,
      total_amount: Number(order.total_amount),
      items: items.rows.map((item) => ({
        ...item,
        quantity: Number(item.quantity),
        unit_price: Number(item.unit_price),
        subtotal: Number(item.subtotal),
      })),
    };
  }));

  return res.json(rows);
});

router.post('/', async (req, res) => {
  const { customer_id, order_type = 'pickup', notes = null, items } = req.body;

  if (!customer_id || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ detail: 'customer_id and items are required' });
  }

  const customer = await query('SELECT id FROM customers WHERE id = $1', [customer_id]);
  if (!customer.rows.length) {
    return res.status(404).json({ detail: 'Customer not found' });
  }

  const validOrderTypes = ['delivery', 'pickup'];
  if (!validOrderTypes.includes(order_type)) {
    return res.status(400).json({ detail: 'Invalid order_type' });
  }

  let totalAmount = 0;
  const orderItems = items.map((item) => {
    const quantity = Number(item.quantity);
    const unit_price = Number(item.unit_price);
    const subtotal = Number((quantity * unit_price).toFixed(2));
    totalAmount += subtotal;
    return {
      product_id: item.product_id,
      quantity,
      unit_price,
      subtotal,
    };
  });

  const orderResult = await query(
    'INSERT INTO orders (customer_id, status, order_type, total_amount, notes) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [customer_id, 'new', order_type, totalAmount.toFixed(2), notes],
  );

  const order = orderResult.rows[0];
  for (const item of orderItems) {
    await query(
      'INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal) VALUES ($1, $2, $3, $4, $5)',
      [order.id, item.product_id, item.quantity, item.unit_price, item.subtotal],
    );
  }

  const createdItems = await query('SELECT * FROM order_items WHERE order_id = $1', [order.id]);
  return res.status(201).json({
    ...order,
    total_amount: Number(order.total_amount),
    items: createdItems.rows,
  });
});

router.get('/:orderId', requireAuth, async (req, res) => {
  const { orderId } = req.params;
  const orderResult = await query('SELECT * FROM orders WHERE id = $1', [orderId]);
  if (!orderResult.rows.length) {
    return res.status(404).json({ detail: 'Order not found' });
  }

  const order = orderResult.rows[0];
  const items = await query('SELECT * FROM order_items WHERE order_id = $1', [order.id]);

  return res.json({
    ...order,
    total_amount: Number(order.total_amount),
    items: items.rows,
  });
});

router.put('/:orderId/status', requireAuth, async (req, res) => {
  const { orderId } = req.params;
  const { status, notes } = req.body;

  if (!status || !validateOrderStatus(status)) {
    return res.status(400).json({ detail: 'Valid status is required' });
  }

  const existing = await query('SELECT * FROM orders WHERE id = $1', [orderId]);
  if (!existing.rows.length) {
    return res.status(404).json({ detail: 'Order not found' });
  }

  const updated = await query(
    'UPDATE orders SET status = $1, notes = COALESCE($2, notes), updated_at = now() WHERE id = $3 RETURNING *',
    [status, notes || null, orderId],
  );

  return res.json({ ...updated.rows[0], total_amount: Number(updated.rows[0].total_amount) });
});

module.exports = router;
