const express = require('express');
const { query } = require('../db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.get('/dashboard', requireAuth, async (req, res) => {
  const today = new Date().toISOString().slice(0, 10);

  const ordersTodayResult = await query(
    `SELECT COUNT(*) AS count FROM orders WHERE created_at::date = $1`,
    [today],
  );

  const activeOrdersResult = await query(
    `SELECT COUNT(*) AS count FROM orders WHERE status IN ('new', 'confirmed', 'preparing', 'ready')`,
  );

  const reservationsTodayResult = await query(
    `SELECT COUNT(*) AS count FROM reservations WHERE reservation_date = $1`,
    [today],
  );

  const revenueTodayResult = await query(
    `SELECT COALESCE(SUM(total_amount), 0) AS revenue FROM orders WHERE created_at::date = $1`,
    [today],
  );

  const revenueTotalResult = await query(
    `SELECT COALESCE(SUM(total_amount), 0) AS revenue FROM orders`,
  );

  return res.json({
    orders_today: Number(ordersTodayResult.rows[0].count),
    active_orders: Number(activeOrdersResult.rows[0].count),
    reservations_today: Number(reservationsTodayResult.rows[0].count),
    revenue_today: Number(revenueTodayResult.rows[0].revenue),
    revenue_total: Number(revenueTotalResult.rows[0].revenue),
  });
});

router.get('/sales/daily', requireAuth, async (req, res) => {
  const days = Number(req.query.days) || 30;
  const result = await query(
    `SELECT created_at::date AS day,
      COUNT(id) AS orders,
      COALESCE(SUM(total_amount), 0) AS revenue
     FROM orders
     WHERE status != 'cancelled' AND created_at::date >= CURRENT_DATE - $1::int
     GROUP BY created_at::date
     ORDER BY created_at::date ASC`,
    [days],
  );

  return res.json(result.rows.map((row) => ({
    date: row.day.toISOString().slice(0, 10),
    orders: Number(row.orders),
    revenue: Number(row.revenue),
  })));
});

router.get('/products/top', requireAuth, async (req, res) => {
  const limit = Number(req.query.limit) || 10;
  const result = await query(
    `SELECT p.id, p.name,
      COALESCE(SUM(oi.quantity), 0) AS total_sold,
      COALESCE(SUM(oi.subtotal), 0) AS total_revenue
     FROM products p
     JOIN order_items oi ON oi.product_id = p.id
     JOIN orders o ON o.id = oi.order_id
     WHERE o.status != 'cancelled'
     GROUP BY p.id, p.name
     ORDER BY total_sold DESC
     LIMIT $1`,
    [limit],
  );

  return res.json(result.rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    total_sold: Number(row.total_sold),
    total_revenue: Number(row.total_revenue),
  })));
});

module.exports = router;
